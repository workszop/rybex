// js/tf-core.js - Loads TensorFlow.js once, on demand, for the labs that train a real model (vision, forecast, machine failures).
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// TF.js (vendor/tfjs/tf.min.js, 1.1 MB) is added as a script only when a lab first needs it, so the other pages stay light
// and file:// works (no fetch). The small models train on the CPU backend: for a few hundred numbers it is faster than the GPU
// (no transfers) and gives the same digits on every laptop. Only MobileNet (vision photos) runs on WebGL when it starts.
// ─── State ───
// state: idle → loading → ready | error; gpu = 'webgl' when it started, else 'cpu'; published on <html data-tf="…" data-tf-gpu="…">.
const TFC={state:'idle',p:null,gpu:'',error:''};
// ─── Helpers ───
// Pages outside the app folder (test harnesses) set window.RYBEX_ASSET_BASE to reach vendor/.
const tfAssetBase=()=>window.RYBEX_ASSET_BASE||'';
const tfScript=src=>new Promise((res,rej)=>{if(document.querySelector(`script[data-tf-src="${src}"]`))return res();const s=document.createElement('script');s.src=tfAssetBase()+src;s.dataset.tfSrc=src;s.onload=()=>res();s.onerror=()=>rej(new Error('script_'+src));document.head.appendChild(s)});
function tfPublish(){const d=document.documentElement.dataset;d.tf=TFC.state;if(TFC.gpu)d.tfGpu=TFC.gpu}
// Switches the active backend ('cpu' or TFC.gpu); tensors made on the other one move over when used.
async function tfUse(name){if(tf.getBackend()!==name)await tf.setBackend(name)}
// Runs fn on the GPU backend and switches back to the CPU after it. The GPU sections (MobileNet load, embedding, the
// occlusion map) run one after another, so one section never switches the backend under another that is still running.
let tfGpuQ=Promise.resolve();
function tfOnGpu(fn){const run=tfGpuQ.then(async()=>{await tfUse(TFC.gpu);try{return await fn()}finally{await tfUse('cpu')}});tfGpuQ=run.catch(()=>{});return run}
// ─── Loading ───
function tfReady(){if(TFC.p)return TFC.p;TFC.state='loading';tfPublish();
 return TFC.p=(async()=>{await tfScript('vendor/tfjs/tf.min.js');TFC.gpu=(await tf.setBackend('webgl').catch(()=>false))?'webgl':'cpu';
  await tf.setBackend('cpu');await tf.ready();TFC.state='ready';tfPublish();return tf})()
  .catch(e=>{TFC.state='error';TFC.error=e&&e.message||'load';TFC.p=null;tfPublish();throw e})}
// ─── Shared training pieces ───
// Seeded Glorot initialiser: the same settings give the same starting weights, so a team's run is repeatable.
const tfInit=s=>tf.initializers.glorotUniform({seed:7+s});
// Column means and spreads of a row-major Float32Array (n rows × d columns), for z-scoring with the training rows only.
function tfStats(a,n,d){const mu=new Float32Array(d),sd=new Float32Array(d);for(let i=0;i<n;i++)for(let j=0;j<d;j++)mu[j]+=a[i*d+j]/n;for(let i=0;i<n;i++)for(let j=0;j<d;j++)sd[j]+=(a[i*d+j]-mu[j])**2/n;for(let j=0;j<d;j++)sd[j]=Math.sqrt(sd[j])+1e-3;return{mu,sd}}
const tfZ=(a,n,d,st)=>{const o=new Float32Array(n*d);for(let i=0;i<n;i++)for(let j=0;j<d;j++)o[i*d+j]=(a[i*d+j]-st.mu[j])/st.sd[j];return o};
