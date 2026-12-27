// js/vision-tf.js - Vision model on TensorFlow.js: a pretrained MobileNet describes every photo, the team trains its own last layer.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// TF.js (via js/tf-core.js) and the MobileNet weights (vendor/tfjs/mobilenet-v1-025.js, 0.6 MB, built by
// tools/mobilenet-bundle.mjs) are loaded only when the vision lab first needs them, as scripts, so file:// works too.
// Needs js/tf-core.js (tfReady, tfInit) loaded before it.
// ─── Constants ───
const VTF_SIZE=224,VTF_DIM=256,VTF_K=4,VTF_LR=.05;
// ─── State ───
// state: idle → loading → ready | error; ext = the MobileNet feature extractor (published on <html data-vision-tf>).
const VTF={state:'idle',p:null,ext:null,error:''};
// ─── Loading ───
const vtfBytes=b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
function vtfPublish(){document.documentElement.dataset.visionTf=VTF.state}
// Loads TF.js and MobileNet once; resolves to the extractor.
function vtfLoad(){if(VTF.p)return VTF.p;VTF.state='loading';vtfPublish();
 return VTF.p=(async()=>{await tfReady();await tfScript('vendor/tfjs/mobilenet-v1-025.js');
  await tfOnGpu(async()=>{const B=window.RYBEX_MOBILENET;VTF.ext=await tf.loadLayersModel(tf.io.fromMemory({modelTopology:B.modelTopology,weightSpecs:B.weightSpecs,weightData:vtfBytes(B.weightData)}));
   tf.tidy(()=>VTF.ext.predict(tf.zeros([1,VTF_SIZE,VTF_SIZE,3])))});VTF.state='ready';vtfPublish();return VTF.ext})()
  .catch(e=>{VTF.state='error';VTF.error=e&&e.message||'load';VTF.p=null;vtfPublish();throw e})}
// ─── Photo → 256 numbers ───
// The photo (320×400, portrait) is drawn whole onto a 224×224 square and scaled to [-1,1], as MobileNet was trained.
const vtfImage=url=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('image_decode'));im.src=url});
// A photo of another shape (a team's own upload) is first cut to the same 4:5 frame, from its middle: squeezed differently than
// the training photos, a good can would look deformed to the model.
function vtfCanvas(im){const c=document.createElement('canvas');c.width=c.height=VTF_SIZE;const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,r=W/H/.8,w=r>1.02?H*.8:W,h=r<.98?W/.8:H;c.getContext('2d').drawImage(im,(W-w)/2,(H-h)/2,w,h,0,0,VTF_SIZE,VTF_SIZE);return c}
// Embeds many photos in batches of 16; onProgress(done,total). Returns one Float32Array(256) per url, rounded to 4 decimals
// so tiny GPU differences between laptops do not change a team's result. The trainer below runs on the CPU backend.
async function vtfEmbedAll(urls,onProgress){const ext=await vtfLoad(),out=[],B=16;await tfOnGpu(async()=>{
 for(let i=0;i<urls.length;i+=B){const ims=await Promise.all(urls.slice(i,i+B).map(u=>vtfImage(u).then(vtfCanvas)));
  const t=tf.tidy(()=>ext.predict(tf.stack(ims.map(c=>tf.browser.fromPixels(c).toFloat().div(127.5).sub(1)))).reshape([ims.length,VTF_DIM]));
  const d=await t.data();t.dispose();for(let k=0;k<ims.length;k++)out.push(Float32Array.from(d.subarray(k*VTF_DIM,(k+1)*VTF_DIM),v=>Math.round(v*1e4)/1e4));
  if(onProgress)onProgress(Math.min(urls.length,i+B),urls.length);await new Promise(r=>setTimeout(r))}
 });
 return out}
// ─── The team's trained layer ───
// Same contract as visTrainer in js/vision-engine.js: trainF/evalF = [{e: Float32Array(256), y: class index}];
// step(k) runs k rounds (one round = one gradient step over all training photos, plain SGD, fixed seed, so the same
// settings give the same model); curve[r] = [share wrong on training photos, on the practice set] at the alarm threshold thr,
// curveAt(th) the same at another threshold; prob(e) = 4 confidences.
// The last layer gives raw scores (the loss applies softmax itself); softmax turns them into confidences when predicting.
// cfg.hidden: 0 = one softmax layer on the MobileNet numbers; n > 0 = an extra layer of n units (more capacity, overfits sooner).
function vtfTrainer(cfg,trainF,evalF,thr=.5){const snaps=[];const n=trainF.length,mu=new Float32Array(VTF_DIM),sd=new Float32Array(VTF_DIM);
 trainF.forEach(t=>{for(let d=0;d<VTF_DIM;d++)mu[d]+=t.e[d]/n});trainF.forEach(t=>{for(let d=0;d<VTF_DIM;d++)sd[d]+=(t.e[d]-mu[d])**2/n});for(let d=0;d<VTF_DIM;d++)sd[d]=Math.sqrt(sd[d])+.05;
 const z=rows=>{const a=new Float32Array(rows.length*VTF_DIM);rows.forEach((r,i)=>{for(let d=0;d<VTF_DIM;d++)a[i*VTF_DIM+d]=(r[d]-mu[d])/sd[d]});return tf.tensor2d(a,[rows.length,VTF_DIM])};
 const X=z(trainF.map(t=>t.e)),Y=tf.tidy(()=>tf.oneHot(tf.tensor1d(trainF.map(t=>t.y),'int32'),VTF_K).toFloat()),XE=evalF.length?z(evalF.map(t=>t.e)):null,YE=evalF.map(t=>t.y),YT=trainF.map(t=>t.y);
 const init=tfInit,net=tf.sequential();
 if(cfg.hidden>0)net.add(tf.layers.dense({inputShape:[VTF_DIM],units:cfg.hidden,activation:'relu',kernelInitializer:init(0)}));
 net.add(tf.layers.dense({...(cfg.hidden>0?{}:{inputShape:[VTF_DIM]}),units:VTF_K,activation:'linear',kernelInitializer:cfg.hidden>0?init(1):'zeros'}));
 const opt=tf.train.sgd(VTF_LR),probs=T=>{const p=tf.tidy(()=>tf.softmax(net.predict(T))),d=p.dataSync();p.dispose();return d};
 // Share of wrong answers at threshold th, from the confidences d (one row of VTF_K per photo).
 const wrongAt=(d,Ys,th)=>{if(!d||!Ys.length)return 0;let w=0;Ys.forEach((y,i)=>{if(visAnswer(Array.from(d.subarray(i*VTF_K,(i+1)*VTF_K)),th)!==y)w++});return w/Ys.length};
 const M={cfg,n,D:VTF_DIM,round:0,curve:[],net,
  prob(e){const t=z([e]),d=probs(t);t.dispose();return Array.from(d)},
  probAll(es){if(!es.length)return[];const t=z(es),d=probs(t);t.dispose();return es.map((_,i)=>Array.from(d.subarray(i*VTF_K,(i+1)*VTF_K)))},
  step(k){for(let it=0;it<k&&M.round<cfg.rounds;it++){opt.minimize(()=>tf.losses.softmaxCrossEntropy(Y,net.apply(X)));M.round++;
    // The curve is measured at most 50 times per run (and always at the end): long runs stay fast.
    // The confidences are kept, so the curve can be redrawn at another alarm threshold without training again (curveAt).
    if(M.round%Math.ceil(cfg.rounds/50)===0||M.round===cfg.rounds){const sn=[probs(X),XE?probs(XE):null];snaps.push(sn);M.curve.push([wrongAt(sn[0],YT,thr),wrongAt(sn[1],YE,thr)])}}return M.round>=cfg.rounds},
  curveAt(th){return th===thr?M.curve:snaps.map(sn=>[wrongAt(sn[0],YT,th),wrongAt(sn[1],YE,th)])},
  dispose(){[X,Y,XE].forEach(t=>t&&t.dispose());net.dispose();opt.dispose()}};
 return M}
