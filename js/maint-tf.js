// js/maint-tf.js - Machine-failure alarm on TensorFlow.js: a small neural network learns from labelled minutes when a machine is failing.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// Needs js/tf-core.js (tfReady, tfInit, tfStats, tfZ) loaded before it; call tfReady() before mtfTrainer (it trains on the CPU backend).
// ─── Constants ───
// Minutes 0–299 are for learning (with their failure labels), 300–599 are the check. The window choices (MT_WINS) live in js/lab-maint.js.
const MTF_TRAIN=300,MTF_LR=.01;
// ─── Inputs ───
// For minute i and each chosen sensor, over the last `win` minutes: the average, the spread (max − min) and the change (last − first).
// Short windows react fast but are fooled by one noisy reading; long ones are calm but notice a failure later.
function mtfFeatures(rows,keys,win){const D=keys.length*3,a=new Float32Array(rows.length*D);
 rows.forEach((_,i)=>{const s=Math.max(0,i-win+1);keys.forEach((k,j)=>{let sum=0,mn=1e9,mx=-1e9;for(let q=s;q<=i;q++){const v=rows[q][k];sum+=v;if(v<mn)mn=v;if(v>mx)mx=v}
  a[i*D+j*3]=sum/(i-s+1);a[i*D+j*3+1]=mx-mn;a[i*D+j*3+2]=rows[i][k]-rows[s][k]})});return{a,D}}
// ─── The team's model ───
// cfg: {f: {sensor: 1|0}, win, hidden: units of the hidden layer (0 = logistic regression), rounds}. rows: DATA.sensors (600 minutes).
// Failures are rare (about 1 minute in 7), so each failure minute counts as much as all normal minutes together in the loss.
// step(k): k rounds of Adam over minutes 0–299; curve[r] = [share wrong on the learning minutes, on the check minutes] at threshold .5.
// p: the model's failure score (shown as a probability; inflated by the class weights above) for each of the 600 minutes, after the last step. evaluate(thr) gives the shop-floor numbers.
function mtfTrainer(cfg,rows){const keys=Object.keys(cfg.f).filter(k=>cfg.f[k]),F=mtfFeatures(rows,keys,cfg.win),D=F.D,N=rows.length,st=tfStats(F.a.subarray(0,MTF_TRAIN*D),MTF_TRAIN,D);
 const Z=tfZ(F.a,N,D,st),XA=tf.tensor2d(Z,[N,D]),X=XA.slice([0,0],[MTF_TRAIN,D]),yl=rows.map(r=>r.anomaly?1:0),pos=yl.slice(0,MTF_TRAIN).reduce((a,b)=>a+b,0)||1;
 const Y=tf.tensor2d(yl.slice(0,MTF_TRAIN),[MTF_TRAIN,1]),Wt=tf.tensor2d(yl.slice(0,MTF_TRAIN).map(v=>v?(MTF_TRAIN-pos)/pos:1),[MTF_TRAIN,1]),net=tf.sequential();
 if(cfg.hidden>0)net.add(tf.layers.dense({inputShape:[D],units:cfg.hidden,activation:'relu',kernelInitializer:tfInit(0)}));
 net.add(tf.layers.dense({...(cfg.hidden>0?{}:{inputShape:[D]}),units:1,activation:'sigmoid',kernelInitializer:tfInit(1)}));
 const opt=tf.train.adam(MTF_LR),all=()=>{const t=tf.tidy(()=>net.predict(XA)),d=Array.from(t.dataSync());t.dispose();return d};
 const wrong=(p,a,b)=>{let w=0;for(let i=a;i<b;i++)if((p[i]>=.5?1:0)!==yl[i])w++;return w/(b-a)};
 const M={cfg:{...cfg,keys},round:0,curve:[],net,p:null,
  step(k){for(let it=0;it<k&&M.round<cfg.rounds;it++){opt.minimize(()=>tf.losses.logLoss(Y,net.apply(X),Wt));M.round++;
    if(M.round%Math.ceil(cfg.rounds/50)===0||M.round===cfg.rounds){const p=all();M.curve.push([wrong(p,0,MTF_TRAIN),wrong(p,MTF_TRAIN,Math.min(N,600))])}}M.p=all();return M.round>=cfg.rounds},
  // Shop-floor measures on minutes a..b-1 (default 300–599, the control minutes; the final test passes
  // 600–899 of rows that include the held-back shift): minute counts and whole breakdowns caught, alarm delay.
  evaluate(thr,a=MTF_TRAIN,b=Math.min(N,600)){const p=M.p||all(),bands=[];for(let i=a,s=-1;i<b;i++){if(rows[i].anomaly&&s<0)s=i;if(s>=0&&(!rows[i].anomaly||i===b-1)){bands.push([s,rows[i].anomaly?i:i-1]);s=-1}}
   let tp=0,fp=0,fn=0,tn=0;for(let i=a;i<b;i++){const a=p[i]>=thr,y=yl[i];if(a&&y)tp++;else if(a)fp++;else if(y)fn++;else tn++}
   const d=bands.map(([s,e])=>{for(let i=s;i<=e;i++)if(p[i]>=thr)return i-s;return null}).filter(x=>x!=null);
   return{tp,fp,fn,tn,ev:{caught:d.length,total:bands.length,delay:d.length?d.reduce((a,b)=>a+b,0)/d.length:null}}},
  dispose(){[XA,X,Y,Wt].forEach(t=>t.dispose());net.dispose();opt.dispose()}};
 return M}
