// js/vision-engine.js - Vision engine: the can photographs from the line camera, their MobileNet description and the model the team trains.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// The photos come only from assets/vision-generated/web/ (manifest.json + WebP files over HTTP, photos.js on file://).
// When they cannot load, the vision lab shows an error: there are no drawn stand-in cans.
// The model is real: js/vision-tf.js (MobileNet from TensorFlow.js describes every photo with 256 numbers, the team trains
// its own last layer on those numbers). Needs js/tf-core.js and js/vision-tf.js loaded before this file.
// ─── Constants ───
const VIS_CLASSES=['ok','dent','label','code'];
// The two camera exports of line 2 on the company drive; the training pool is split between them in file order.
const VIS_CAM=['cam2a','cam2b'];
// ─── Photo set ───
const visionItems=()=>[...VIS.train,...VIS.val,...VIS.test];
// The training pool the team may use: photos from the camera folders it marked on the Data page, minus the ones it set aside.
const visPoolAll=(t=team())=>VIS.train.filter(it=>(t.dataFolders||[]).includes(it.folder));
const visPool=(L=lab().vision,t=team())=>{const ex=new Set(L.excl||[]);return visPoolAll(t).filter(it=>!ex.has(it.id))};
const visionPhotoStatus=()=>VIS.status==='error'?T('Nie udało się wczytać zdjęć puszek, więc model nie ma na czym się uczyć.','The can photos could not be loaded, so the model has nothing to learn from.')+' '+(VIS.fallbackReason==='file'?T('Strona jest otwarta z dysku (file://), a brakuje pliku assets/vision-generated/web/photos.js. Zbudujcie go poleceniem node tools/vision-bundle.mjs albo otwórzcie aplikację przez HTTP.','The page is opened from disk (file://) and assets/vision-generated/web/photos.js is missing. Build it with node tools/vision-bundle.mjs or open the app over HTTP.'):T(`Szczegóły: ${VIS.error||'brak pliku'}. Odświeżcie stronę; jeśli to nie pomoże, powiedzcie prowadzącemu.`,`Details: ${VIS.error||'missing file'}. Reload the page; if that does not help, tell the trainer.`))
 :VIS.loading||VIS.status!=='ready'?T(`Wczytywanie zdjęć z kamery: ${VIS.photoCount}/${VIS.expectedPhotoCount}…`,`Loading the camera photos: ${VIS.photoCount}/${VIS.expectedPhotoCount}…`)
 :T(`Zdjęcia z kamery linii 2: ${VIS.photoCount}. Etykiety nadali operatorzy przy linii; typy wad pochodzą z opisu przy generowaniu obrazów i nie zostały sprawdzone przez dział jakości.`,`Line 2 camera photos: ${VIS.photoCount}. The labels were given by the line operators; the defect types come from the image-generation prompts and were not checked by the quality department.`);
const visionStatusInner=()=>`<b>${visionPhotoStatus()}</b>`;
const visionAssetStatusHtml=()=>`<div id="visionAssetStatus" class="callout ${VIS.status==='error'?'tone-red':'tone-stone'} edu-block" role="status">${visionStatusInner()}</div>`;
// Loading state as data attributes (read by the tests and the recording tool) plus the visible status box.
function publishVisionContract(){
 Object.assign(document.body.dataset,{visionStatus:VIS.status,visionPhotos:VIS.photoCount,visionExpected:VIS.expectedPhotoCount,visionDataset:VIS.datasetKey,visionEmbed:VIS.embed.state});
 document.documentElement.dataset.visionFeatures=VIS.featureSource;
 const el=$('#visionAssetStatus');if(el){el.innerHTML=visionStatusInner();el.classList.toggle('tone-red',VIS.status==='error');el.classList.toggle('tone-stone',VIS.status!=='error')}}
// Redraws a lab part while keeping what is being typed in the note field: its text, caret and focus.
function keepNote(draw){const e=$('#expNote'),v=e&&[e.value,e.selectionStart,e.selectionEnd,document.activeElement===e];draw();const n=$('#expNote');if(!v||!n)return;n.value=v[0];if(v[3]){n.focus({preventScroll:true});n.setSelectionRange(v[1],v[2])}}
// The photos (or their descriptions) arrived: redraw what shows them, keeping the keyboard focus where it was.
function visionRefresh(){publishVisionContract();if(VIS.loading)return;
 if(S.view==='golive'&&typeof X.vdRedraw==='function'){X.vdRedraw();return}
 if(S.view==='data'&&typeof vData==='function'&&(FSEL==='can_images/ (210)'||/^zdjecia_L2_/.test(String(FSEL))||String(FSEL).startsWith('img:'))){vData();icons(mainEl);return}
 if(S.view==='lab'&&S.sub.lab==='vision'&&($('#proto')||$('#visTrain'))){const fa=document.activeElement,had=!!fa&&fa!==document.body,fid=had?fa.id:null;if(typeof X.labRedraw==='function')keepNote(X.labRedraw);
  if(X.room&&X.room.track==='vision'){X.room.handle.setData(roomData('vision'));X.room.handle.refresh()}
  if(had&&(!document.activeElement||document.activeElement===document.body))(fid&&document.getElementById(fid)||mainEl).focus({preventScroll:true})}}
function dataUrlFromBlob(blob){return new Promise((resolve,reject)=>{const rd=new FileReader();rd.onerror=()=>reject(rd.error||new Error('file_read'));rd.onload=()=>resolve(String(rd.result));rd.readAsDataURL(blob)})}
// file:// pages cannot fetch local files, so there the photos come from photos.js (built by tools/vision-bundle.mjs)
// as data: URLs, the same bytes the WebP files give over HTTP.
function visionBundle(){const ok=b=>isObj(b)&&isObj(b.manifest)&&isObj(b.images)?b:null;if(ok(window.RYBEX_VISION_BUNDLE))return Promise.resolve(window.RYBEX_VISION_BUNDLE);return new Promise(res=>{const s=document.createElement('script');s.src=VISION_ASSET_DIR+'photos.js';s.onload=()=>res(ok(window.RYBEX_VISION_BUNDLE));s.onerror=()=>res(null);document.head.appendChild(s)})}
async function visionPhotoData(file,url,bundle){if(bundle){const d=bundle.images[file];return typeof d==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(d)?d:null}const r=await fetch(url);if(!r.ok)return null;return dataUrlFromBlob(await r.blob())}
// One manifest row → one photo item. trap: blur, dup (a copy of a practice-set photo), mislabel (truth = the real type),
// line (another product from line 3); every trap is in the training pool, nowhere else.
function visItem(e){const type=e.type,trap=['blur','dup','mislabel','line'].includes(e.trap)?e.trap:'';return{id:e.id,split:e.split,type,bad:type!=='ok',file:e.file,url:'',source:'',trap,
 truth:trap==='mislabel'&&VIS_CLASSES.includes(e.truth)?e.truth:type,dupOf:trap==='dup'?String(e.dupOf||''):''}}
async function loadVisionAssets(){
 const bundle=location.protocol==='file:'?await visionBundle():null;
 try{if(location.protocol==='file:'&&!bundle){VIS.fallbackReason='file';throw new Error('photos.js')}
  let manifest;if(bundle)manifest=bundle.manifest;else{const mr=await fetch(VISION_ASSET_DIR+'manifest.json',{cache:'no-cache'});if(!mr.ok)throw new Error(`manifest_http_${mr.status}`);manifest=await mr.json()}
  if(!isObj(manifest)||manifest.version!==1||!Array.isArray(manifest.images))throw new Error('manifest_shape');VIS.manifestVersion=manifest.version;
  const rows=manifest.images.filter(e=>isObj(e)&&VISION_SPLITS.includes(e.split)&&typeof e.id==='string'&&VIS_CLASSES.includes(e.type)&&/^[A-Za-z0-9_-]+\.(png|jpe?g|webp)$/i.test(String(e.file||'')));
  VISION_SPLITS.forEach(s=>{VIS[s]=rows.filter(e=>e.split===s).map(visItem)});
  const clean=VIS.train.filter(i=>!i.trap).length;if(clean!==VISION_SPLIT_COUNTS.train||VIS.val.length!==VISION_SPLIT_COUNTS.val||VIS.test.length!==VISION_SPLIT_COUNTS.test)throw new Error('manifest_counts');
  // The pool is split between the two camera exports in file order (first half: October, second: November).
  const half=Math.ceil(VIS.train.length/2);VIS.train.forEach((it,i)=>{it.folder=VIS_CAM[i<half?0:1];it.n=i+1});
  VIS.expectedPhotoCount=visionItems().length;VIS.datasetKey=`vision-photo-v3:${hashStr(visionItems().map(i=>i.id+':'+i.type+':'+i.trap).join('|'))}`;publishVisionContract();
  const todo=visionItems();let cursor=0;const worker=async()=>{while(cursor<todo.length){const it=todo[cursor++],url=VISION_ASSET_DIR+it.file,d=await visionPhotoData(it.file,url,bundle);if(!d)throw new Error('photo_'+it.file);it.url=d;it.source='photo';VIS.photoCount++;publishVisionContract()}};
  await Promise.all(Array.from({length:6},worker));
  VIS.status='ready';VIS.featureSource='photo'}
 catch(e){VIS.status='error';VIS.error=e&&e.message||'manifest';VIS.featureSource='none';if(location.protocol==='file:'&&!bundle)VIS.fallbackReason='file'}
 VIS.loading=false;publishVisionContract();visionRefresh()}
// Runs on the first visit to the vision lab, the vision data or the Proces demos that show photos, not at startup:
// other pages need neither the photo download (about 4 MB) nor TensorFlow.js.
function visInit(){if(VIS.initialized){publishVisionContract();return VIS.readyPromise}VIS.initialized=true;VIS.loading=true;VIS.status='loading';VIS.photoCount=0;publishVisionContract();return VIS.readyPromise=loadVisionAssets()}
const visKey=()=>`<span><i class="tp"></i>TP – ${T('wada wykryta','defect caught')}</span><span><i class="fn"></i>FN – ${T('wada przeoczona','defect missed')}</span><span><i class="fp"></i>FP – ${T('fałszywy alarm','false alarm')}</span><span><i></i>TN – ${T('poprawnie OK','correctly OK')}</span>`;
// ─── MobileNet descriptions (it.emb), once per photo set ───
// Every photo goes once through MobileNet (WebGL when it starts, else CPU); progress in VIS.embed for the station panels.
let visEmbP=null;
const visFeatOk=()=>VIS.status==='ready'&&VIS.featKey===VIS.datasetKey;
function visFeatures(){if(visFeatOk())return Promise.resolve();if(visEmbP)return visEmbP;
 return visEmbP=(async()=>{await visInit();if(VIS.status!=='ready')throw new Error('photos');const key=VIS.datasetKey,all=visionItems();
  VIS.embed={state:'loading',done:0,total:all.length,ms:0,error:''};publishVisionContract();visEmbPaint();const t0=performance.now();
  await vtfLoad();VIS.embed.state='embedding';visEmbPaint();
  const out=await vtfEmbedAll(all.map(i=>i.url),(d,n)=>{VIS.embed.done=d;VIS.embed.total=n;visEmbPaint()});
  all.forEach((it,i)=>{it.emb=out[i]});VIS.featKey=key;VIS.embed.state='ready';VIS.embed.ms=Math.round(performance.now()-t0);publishVisionContract();visEmbPaint();visionRefresh()})()
  .catch(e=>{VIS.embed.state='error';VIS.embed.error=e&&e.message||'tf';publishVisionContract();visEmbPaint();throw e}).finally(()=>{visEmbP=null})}
// The engine line ("Silnik"): what is loading now. Drawn into every #visEmb on screen.
const visEmbText=()=>{const E=VIS.embed;return VIS.status==='error'?visionPhotoStatus():VIS.status!=='ready'?T(`Wczytywanie zdjęć z kamery: ${VIS.photoCount}/${VIS.expectedPhotoCount}…`,`Loading the camera photos: ${VIS.photoCount}/${VIS.expectedPhotoCount}…`)
 :E.state==='loading'?T('Wczytywanie TensorFlow.js i sieci MobileNet (ok. 1,8 MB, raz na sesję)…','Loading TensorFlow.js and the MobileNet network (about 1.8 MB, once a session)…')
 :E.state==='embedding'?T(`MobileNet opisuje zdjęcia: ${E.done}/${E.total}…`,`MobileNet describes the photos: ${E.done}/${E.total}…`)
 :E.state==='error'?T(`Nie udało się uruchomić TensorFlow.js (${E.error}). Odświeżcie stronę; jeśli to nie pomoże, użyjcie innej przeglądarki (Chrome, Edge, Firefox).`,`TensorFlow.js could not start (${E.error}). Reload the page; if that does not help, use another browser (Chrome, Edge, Firefox).`)
 :E.state==='ready'?T(`Silnik gotowy: ${E.total} zdjęć opisanych przez MobileNet (${num(E.ms/1000,1)} s, ${TFC.gpu==='webgl'?'karta graficzna':'procesor'}).`,`Engine ready: ${E.total} photos described by MobileNet (${num(E.ms/1000,1)} s, ${TFC.gpu==='webgl'?'graphics card':'processor'}).`)
 :T('Silnik uruchomi się przy wejściu do laboratorium.','The engine starts when you enter the lab.')};
function visEmbPaint(){const E=VIS.embed,p=E.total?Math.round(E.done/E.total*100):0;$$('.vis-emb').forEach(el=>{el.dataset.state=E.state;const b=el.querySelector('.vis-emb-t');if(b)b.textContent=visEmbText();const bar=el.querySelector('progress');if(bar){bar.value=E.state==='ready'?100:p;bar.hidden=E.state==='ready'||E.state==='error'||VIS.status==='error'}})}
const visEmbHtml=()=>`<div class="vis-emb" role="status" aria-live="polite" data-state="${VIS.embed.state}"><p class="vis-emb-t" style="margin:0">${esc(visEmbText())}</p><progress max="100" value="0" style="width:100%"></progress></div>`;
// ─── The team's model ───
// The training choices: how many labelled photos, how many rounds, and an optional extra layer (32 units) on top of MobileNet.
const visCfg=L=>({n:VIS_NS.includes(L.n)?L.n:VIS_DEF.n,rounds:VIS_ROUNDS.includes(L.rounds)?L.rounds:VIS_DEF.rounds,hidden:VIS_HIDDEN.includes(L.hidden)?L.hidden:0});
const visThr=L=>typeof L.thr==='number'&&L.thr>=.1&&L.thr<=.9?Math.round(L.thr*10)/10:VIS_DEF.thr;
// The model's answer: a defect when its confidence that the can is defective (1 − confidence of OK) reaches the threshold; then the most likely defect type.
function visAnswer(p,thr){if(1-p[0]<thr)return 0;let d=1;for(let k=2;k<4;k++)if(p[k]>p[d])d=k;return d}
// The training photos the model gets: the first of every class in pool order, 7 good cans for every 3 defective ones (one of each defect type), as on the line.
// The clean pool holds 62 good cans and 90 photos need 63: when one good can is missing, one more dented can takes its place.
function visPick(items,n){const k=Math.round(n/10),by=t=>items.filter(i=>i.type===t),ok=by('ok').slice(0,n-3*k);return[...ok,...by('dent').slice(0,n-2*k-ok.length),...by('label').slice(0,k),...by('code').slice(0,k)]}
// Can the pool give n photos in that mix? (Unmarking a camera folder or setting photos aside leaves fewer.)
const visNOk=(n,pool)=>{const k=Math.round(n/10),c=t=>pool.filter(i=>i.type===t).length;const miss=Math.max(0,n-3*k-c('ok'));return miss<=1&&c('dent')>=k+miss&&['label','code'].every(t=>c(t)>=k)};
const visPickNow=(L=lab().vision,t=team())=>visPick(visPool(L,t),visCfg(L).n);
// The training covers the photos (which ones, how many), the rounds and the layer; the threshold only tunes the trained model.
const visSig=(L=lab().vision,t=team())=>{const c=visCfg(L);return[c.n,c.rounds,c.hidden,hashStr(visPickNow(L,t).map(i=>i.id).join(','))].join('|')};
const visTrained=(L=lab().vision)=>!!L.fit&&L.fit===visSig(L);
const visData=items=>items.map(it=>({e:it.emb,y:VIS_CLASSES.indexOf(it.type)}));
// The learning curve counts a wrong answer at the team's alarm threshold (M.curveAt redraws it when the threshold moves).
const visNewTrainer=L=>{const c=visCfg(L);return vtfTrainer(c,visData(visPickNow(L)),visData(VIS.val),visThr(L))};
// Keep one trained model in memory; the tensors of the one it replaces are freed.
function visKeep(sig,M){const o=X.visModel;if(o&&o.M!==M)try{o.M.dispose()}catch(e){}X.visModel=M?{sig,M}:null}
// The team's trained model. The weights are never stored: the same settings and photos give the same weights, so after a
// reload (or a version pick) the model trains again here, silently, a few rounds per frame; null until then.
function visModel(L=lab().vision){if(!visTrained(L)||!visFeatOk())return null;const sig=L.fit+'@'+VIS.datasetKey;if(X.visModel&&X.visModel.sig===sig)return X.visModel.M;visRetrain(L,sig);return null}
// A failed retrain is not repeated for the same settings (X.visReFail): the lab then shows the model as not ready.
function visRetrain(L,sig){if(X.visRe===sig||X.visBusy||X.visReFail===sig)return;X.visRe=sig;let M=null;
 const fail=e=>{console.error('visRetrain',e);if(M)try{M.dispose()}catch(_){}if(X.visRe===sig)X.visRe=null;X.visReFail=sig};
 try{M=visNewTrainer(L)}catch(e){fail(e);return}
 const step=()=>{try{if(X.visRe!==sig){M.dispose();return}const fin=M.step(Math.max(5,Math.ceil(M.cfg.rounds/8)));if(!fin){setTimeout(step,0);return}
  X.visRe=null;if(visTrained(lab().vision)&&lab().vision.fit+'@'+VIS.datasetKey===sig){visKeep(sig,M);visionRefresh()}else M.dispose()}catch(e){fail(e)}};setTimeout(step,0)}
// The model's answers on one data part: m = counts and measures, types = [type, flagged as a defect, all of that type, type named correctly], preds = [{d: answer, p: confidence per class}].
function visEval(M,set,thr){let tp=0,fp=0,fn=0,tn=0,ok=0;const P=M.probAll(set.map(it=>it.emb)),preds=set.map((it,i)=>{const p=P[i],a=visAnswer(p,thr),bad=a>0;if(bad&&it.bad)tp++;else if(bad)fp++;else if(it.bad)fn++;else tn++;if(VIS_CLASSES[a]===it.type)ok++;return{d:VIS_CLASSES[a],p}}),m=prf(tp,fp,fn,tn);
 return{m:{tp,fp,fn,tn,p:f0(m.p),r:f0(m.r),f1:f0(m.f1),acc:m.acc},typeOk:ok,n:set.length,preds,types:['dent','label','code'].map(t=>{const ix=set.map((it,i)=>it.type===t?i:-1).filter(i=>i>=0);return[t,ix.filter(i=>preds[i].d!=='ok').length,ix.length,ix.filter(i=>preds[i].d===t).length]})}}
// ─── Where the model looks: an occlusion map for one photo ───
// The photo is cut into a 4 × 5 grid; each cell in turn is painted grey and the masked photo goes through MobileNet and the
// team's layer again. The drop in the model's confidence of a defect says how much that cell mattered (20 photos in one batch).
const VO_W=4,VO_H=5;
async function visOcclusion(M,it){const t0=performance.now(),ext=await vtfLoad(),im=await vtfImage(it.url),S2=VTF_SIZE,cw=S2/VO_W,ch=S2/VO_H,cs=[];
 for(let y=0;y<VO_H;y++)for(let x=0;x<VO_W;x++){const c=vtfCanvas(im),g=c.getContext('2d');g.fillStyle='rgb(128,128,128)';g.fillRect(x*cw,y*ch,cw+1,ch+1);cs.push(c)}
 const d=await tfOnGpu(async()=>{const tt=tf.tidy(()=>ext.predict(tf.stack(cs.map(c=>tf.browser.fromPixels(c).toFloat().div(127.5).sub(1)))).reshape([cs.length,VTF_DIM]));const a=await tt.data();tt.dispose();return a});
 const es=cs.map((_,k)=>Float32Array.from(d.subarray(k*VTF_DIM,(k+1)*VTF_DIM),v=>Math.round(v*1e4)/1e4)),base=1-M.prob(it.emb)[0],P=M.probAll(es),drop=P.map(p=>base-(1-p[0]));
 return{drop,base,ms:Math.round(performance.now()-t0)}}
