// js/forecast-tf.js - Demand forecast on TensorFlow.js: a small neural network learns next month's sales from the previous months.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// Needs js/tf-core.js (tfReady, tfInit, tfStats, tfZ) loaded before it; call tfReady() before ftfTrainer (it trains on the CPU backend).
// ─── Constants ───
// The series start in November (month index 0 = calendar month 10). The window choices (FC_WINS) live in js/lab-forecast.js.
const FTF_START=10,FTF_LR=.01;
// ─── Samples ───
// One sample per month t of the training part: inputs = the previous `win` months (each product scaled by its own training
// mean, so products of different size can learn together) + 12 numbers saying which calendar month t is; target = month t.
function ftfSamples(series,cut,win){const xs=[],ys=[];
 series.forEach(y=>{const sc=y.slice(0,cut).reduce((a,b)=>a+b,0)/cut;for(let t=win;t<cut;t++){const m=(FTF_START+t)%12;xs.push([...y.slice(t-win,t).map(v=>v/sc),...Array.from({length:12},(_,k)=>k===m?1:0)]);ys.push(y[t]/sc)}});
 return{xs,ys}}
// ─── The team's model ───
// cfg: {win: past months seen, hidden: units of the hidden layer (0 = a straight linear model), pool: 1 = learn from all four
// products, 0 = only from the forecast product, rounds}. y: the forecast product's 36 months; others: the other products' series.
// h: the last h months are hidden from the model (for every product: no peeking into any product's future).
// step(k) runs k rounds (one round = one Adam step over all samples); curve[r] = [error % on the training months,
// error % on the hidden months (null when h = 0)]; forecast(ahead = h) = the next months after the training part, predicted one
// after another (each prediction feeds the next). h = 0 trains on every month (the go-live planner forecasts forecast(6)).
// A forecast is kept between 0 and 3 × the best training month: sales cannot be negative, and an overfitted model fed with
// its own forecasts can run away. M.clamped = it happened in the last forecast (the lab then says so).
function ftfTrainer(cfg,y,others,h){const cut=y.length-h,win=Math.min(cfg.win,cut-2),series=cfg.pool?[y,...others]:[y],S=ftfSamples(series,cut,win),n=S.ys.length,D=win+12;
 const flat=new Float32Array(n*D);S.xs.forEach((x,i)=>flat.set(x,i*D));const st=tfStats(flat,n,D);for(let j=win;j<D;j++){st.mu[j]=0;st.sd[j]=1}
 const X=tf.tensor2d(tfZ(flat,n,D,st),[n,D]),Y=tf.tensor2d(S.ys,[n,1]),sc=y.slice(0,cut).reduce((a,b)=>a+b,0)/cut,net=tf.sequential();
 if(cfg.hidden>0)net.add(tf.layers.dense({inputShape:[D],units:cfg.hidden,activation:'relu',kernelInitializer:tfInit(0)}));
 net.add(tf.layers.dense({...(cfg.hidden>0?{}:{inputShape:[D]}),units:1,kernelInitializer:tfInit(1)}));
 const opt=tf.train.adam(FTF_LR),one=x=>{const t=tf.tensor2d(tfZ(Float32Array.from(x),1,D,st),[1,D]),p=tf.tidy(()=>net.predict(t)),v=p.dataSync()[0];t.dispose();p.dispose();return v};
 // In-sample fit for the product's own training months (one step ahead), and the recursive forecast of the hidden months.
 const own=ftfSamples([y],cut,win),on=own.ys.length,OX=tf.tensor2d(tfZ(Float32Array.from(own.xs.flat()),on,D,st),[on,D]);
 const fitted=()=>{const p=tf.tidy(()=>net.predict(OX)),d=p.dataSync();p.dispose();return Array.from(d,v=>v*sc)};
 const top=3*Math.max(...y.slice(0,cut))/sc,forecast=(ahead=h)=>{const hist=y.slice(0,cut).map(v=>v/sc),o=[];M.clamped=false;for(let k=0;k<ahead;k++){const t=cut+k,m=(FTF_START+t)%12,raw=one([...hist.slice(hist.length-win),...Array.from({length:12},(_,j)=>j===m?1:0)]),v=Math.min(top,Math.max(0,raw));if(v!==raw)M.clamped=true;hist.push(v);o.push(v*sc)}return o};
 // Error % over the months with sales; a month at 0 (e.g. a gap left as 0) has no percentage error and is skipped.
 const pct=(a,b)=>{let s=0,n=0;a.forEach((v,i)=>{if(b[i]>0){s+=Math.abs(v-b[i])/b[i];n++}});return n?s/n*100:null};
 const M={cfg:{...cfg,win},n,round:0,curve:[],net,fitted,forecast,
  step(k){for(let it=0;it<k&&M.round<cfg.rounds;it++){opt.minimize(()=>tf.losses.meanSquaredError(Y,net.apply(X)));M.round++;
    if(M.round%Math.ceil(cfg.rounds/50)===0||M.round===cfg.rounds)M.curve.push([pct(fitted(),y.slice(win,cut)),h?pct(forecast(),y.slice(cut)):null])}return M.round>=cfg.rounds},
  dispose(){X.dispose();Y.dispose();OX.dispose();net.dispose();opt.dispose()}};
 return M}
