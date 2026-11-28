// js/views-start.js - Views: home, brief, data folder.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// ─── View: home ───
// The memo of the one task here (knowledge assistant): the returned lot seen by the quality manager.
const MEMO_TAIL=()=>T('To ćwiczenie na danych warsztatowych: decyzje podejmujcie tak, jak w swoim zakładzie.');
const TASK_MEMOS=()=>({
 rag:{sender:T('Piotr Zielak, kierownik ds. jakości i bezpieczeństwa żywności, Rybex, Mirszyce'),
  subject:T(`zwrot partii ${LOT}: zmiana nie wiedziała, co mówi procedura`,`return of batch ${LOT}: the shift did not know what the procedure says`),
  summary:T(`Kiedy wróciła paleta „Szprota w oleju” z partii ${LOT}, zmiana długo szukała w segregatorach, które puszki odizolować i komu zgłosić sprawę. Odpowiedzi są w dokumentach firmy: procedurach PROCES-01…08, instrukcji przy zamykarce, FAQ działu jakości i komunikacie o zmianie procedury. Mało kto zna je na pamięć, a na nocnej zmianie nie ma kogo zapytać.`,`After the pallet of “Sprat in oil” from batch ${LOT} came back, the shift spent a long time searching binders for which cans to isolate and whom to notify. The answers are in the company documents: procedures PROCES-01…08, the instruction next to the seamer, the quality FAQ and the notice about a procedure change. Hardly anyone knows them by heart, and on the night shift there is nobody to ask.`),
  question:T('Sprawdźcie w ciągu warsztatów, czy asystent znajdzie właściwy fragment procedury i poda jego numer. Zbierzcie pytania, na które odpowiada źle albo pisze coś, czego w dokumentach nie ma. Potem oceńcie uczciwie, czy pracownicy mogą na nim polegać.')}});
function memoHTML(){const k=team().track,M=TASK_MEMOS();
 if(!Object.hasOwn(M,k))return'';
 const tm=M[k],s={...STORY(),...tm,question:tm.question+' '+MEMO_TAIL()},row=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;
 return`<article class="card memo" id="memo" data-lot="${s.lot}" data-product="${s.product}" data-task="${k}"><div class="card-head"><span class="tile-h">${badge('mail','red')}<h2>${T('Notatka służbowa')}</h2></span><span class="edu-chip tone-stone">${T('Zadanie')}: ${trMeta()[k].title}</span></div><div class="card-body"><dl class="memo-meta">${row(T('Od'),s.sender)}${row(T('Do'),s.to)}${row(T('Data'),s.date)}${row(T('Temat'),s.subject)}</dl><p>${glh(s.summary)}</p><p>${glh(s.question)}</p></div><div class="card-foot"><a class="btn-ghost btn-sm" id="memoSite" href="#/rybex/news" data-href="#/rybex/news">${ic('globe')}${T('Otwórzcie stronę firmy Rybex')}</a></div></article>`}
// Start page: a still preview of the company site (decorative, inert) with one button that opens the site on the notice about the returned lot.
function sitePreviewHTML(){const R=RYBEX_SITE(),h=R.home;
 return`<article class="card site-prev" id="sitePreview"><div class="card-head"><span class="tile-h">${badge('globe','blue')}<h2>${R.title}</h2></span></div>
 <div class="rybex-frame sp-frame" aria-hidden="true" inert><div class="rf-chrome"><div class="rf-tabs"><span class="rf-dots"><i></i><i></i><i></i></span><span class="rf-tab">${RYBEX_FISH}<span>${R.tagline.replace(/\.$/,'')}</span></span></div>
 <div class="rf-bar"><span class="rf-nav">${ic('arrow-left')}${ic('arrow-right')}</span><span class="rf-url">${ic('lock')}<b>rybex.example/${R.addr.home}</b></span></div></div>
 <div class="rf-page"><div class="rf-hero"><div><p class="sp-name">Rybex</p><p class="rf-lead">${h.lead}</p><p>${h.p[0]}</p></div><div class="rf-hero-pic">${rybexHeroImg()}</div></div>
 <div class="rf-teaser"><p><b>${h.news[0]}</b> ${h.news[1]}</p></div></div></div>
 <div class="card-foot"><a class="btn-ghost btn-sm" id="siteOpen" href="#/rybex/news">${ic('globe')}${T('Otwórzcie stronę firmową')}</a></div></article>`}
// The workshop description stays on the start page for good: inside the onboarding card first, then as its own card.
const aboutParas=()=>`<p>${glh(T('Pracujecie jako zespół AI w firmie Rybex, która produkuje konserwy rybne. Zakład ma kłopot: sieć handlowa zwróciła partię puszek. Na początek przeczytacie o tym komunikat na stronie firmy.'))}</p>
 <p>${glh(T('Potem zbudujecie asystenta wiedzy firmowej na dokumentach warsztatowych i zmierzycie, jak działa. Na koniec zaprojektujecie architekturę, ocenicie ryzyka i wyeksportujecie raport. Pasek u góry strony pokazuje, który krok jest następny.','Then you build a company knowledge assistant on the workshop documents and measure how well it works. Finally you design the architecture, assess the risks and export the report. The bar at the top of the page shows the next step.'))}</p>
 <p class="hint">${T('Wasza praca zapisuje się tylko w tej przeglądarce. Zanim zmienicie komputer, pobierzcie plik zespołu.')}</p>`;
const aboutHTML=()=>`<div class="card" id="about"><div class="card-head"><span class="tile-h">${badge('info','yellow')}<h2>${T('O warsztatach')}</h2></span></div><div class="card-body">${aboutParas()}</div></div>`;
function onboardHTML(){return`<div class="card" id="onboard"><div class="card-head"><span class="tile-h">${badge('hand','yellow')}<h2>${T('Zanim zaczniecie')}</h2></span></div><div class="card-body ob-grid"><div>${aboutParas()}</div>
 <div><div class="field"><label for="onboardName">${T('Nazwa zespołu')}</label><input id="onboardName" class="input" type="text" maxlength="120" value="${esc(team().name)}" placeholder="${T('Np. Zespół Szprot')}" aria-describedby="onboardNameMsg"><p class="hint" id="onboardNameMsg" aria-live="polite"></p></div>
</div></div>
 <div class="card-foot"><button type="button" class="btn-ink" id="onboardGo">${T('Zaczynamy')} ${ic('arrow-down')}</button></div></div>`}
function bindOnboard(){const n=$('#onboardName');if(!n)return;n.oninput=e=>{if(e.target.value.trim()){n.removeAttribute('aria-invalid');$('#onboardNameMsg').textContent=''}team().name=e.target.value;$('#teamName').value=e.target.value;save();renderTeamOptions();renderProg()};
 // An empty name keeps the card open: the message sits under the visible field, which gets the cursor.
 $('#onboardGo').onclick=()=>{if(!team().name.trim()){n.setAttribute('aria-invalid','true');$('#onboardNameMsg').textContent=T('Wpiszcie nazwę zespołu, np. Zespół Szprot – trafi na okładkę raportu.');n.scrollIntoView({block:'center'});n.focus({preventScroll:true});return}
  team().onboardedAt=new Date().toISOString();save();$('#onboard').outerHTML=aboutHTML();icons($('#about'));renderPathBar();const m=$('#sitePreview');if(m){m.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});m.setAttribute('tabindex','-1');m.focus({preventScroll:true})}}}
function vHome(){const desc={brief:T('Zadanie i wymagania projektu końcowego dla firmy Rybex.'),
 data:T('Dokumenty Rybex: procedury, instrukcja stanowiskowa, FAQ działu jakości, komunikat o zmianie i jedna wersja archiwalna.','Rybex documents: procedures, a workstation instruction, the quality FAQ, a change notice and one archived version.'),
 demos:T('Animowane wyjaśnienia: cykl projektu, tokeny, RAG, podział danych, miary jakości.'),
 lab:T('Asystent wiedzy firmowej (RAG): budujecie bazę wiedzy, uruchamiacie prototyp i mierzycie wyniki.','Company knowledge assistant (RAG): you build the knowledge base, run the prototype and measure the results.'),
 arch:T('Zbudujcie schemat blokowy architektury i wyeksportujcie go jako SVG lub PNG.'),
 deliver:T('Lista kontrolna, notatki, dziennik wyników i eksport raportu.')};
 const tones=SEC_TONES,keys=['brief','data','demos','lab','arch','deliver'];
 let t0=0;const ag=PATH_STEPS().map(p=>{const a=[t0,p.min,p];t0+=p.min;return a}),tot=t0,stIc=p=>(NAV.find(n=>n[0]===p.go[0])||[0,'globe'])[1],nx=pathState(team()).next;
 const tm=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0'),ob=!team().onboardedAt&&!hasWork({...team(),name:''});
 mainEl.innerHTML=(ob?`<h1 class="sr-only">${T('Jak prowadzić projekt AI w firmie')}</h1>`:pageHead(T('Jak prowadzić projekt AI w firmie'),T('Warsztaty na przykładzie firmy Rybex – producenta konserw rybnych. Od wyboru zadania i danych, przez architekturę i prototyp, po ocenę działania i plan wdrożenia.'),`<p class="mt"><button type="button" class="btn" id="heroNext" data-go="${nx?nx.go.join('/'):'deliver'}">${nx?nextLabel(nx):T('Przejdźcie do raportu')} ${ic('arrow-right')}</button></p>`))
 +`<section class="sec${ob?' ob-sec':''}"><h2 class="sr-only">${T('Sprawa zakładu')}</h2><div class="wrap ob-pair">${ob?onboardHTML():aboutHTML()}${sitePreviewHTML()}</div>${S.example?'':`<div class="wrap"><p class="row ex-entry">${exampleBtn()}<span class="hint">${T('Podgląd skończonego, niedoskonałego projektu innego zespołu. Wasza praca zostaje nietknięta.')}</span></p></div>`}</section>`
 // The six "what is in the workshop" cards repeated the top menu item for item; the menu is the menu.
 +sectionBand('calendar-clock',T(`Proponowany przebieg warsztatów (ok. ${Math.floor(tot/60)} godz.${tot%60?` ${tot%60} min`:''})`,`Suggested workshop flow (about ${Math.floor(tot/60)} h${tot%60?` ${tot%60} min`:''})`),`<div class="card" id="agenda"><div class="card-body flush" style="padding:6px 8px">${ag.map(([a,m,p],i)=>`<button type="button" class="g-row" data-step="${p.id}" data-go="${p.go.join('/')}"><span class="g-label">${badge(stIc(p),tones[i%tones.length])}<span><span class="g-name">${p.label}</span><span class="g-time">${tm(a)}–${tm(a+m)}</span></span></span><span class="g-track" aria-hidden="true"><span class="g-bar" style="left:${a/tot*100}%;width:${m/tot*100}%"></span></span></button>`).join('')}</div></div>`);
 $$('[data-go]',mainEl).forEach(b=>b.onclick=()=>go(...b.dataset.go.split('/')));const hn=$('#heroNext');if(hn&&nx)hn.onclick=()=>{const b=$('#pathNext');if(b)b.click();else go(...hn.dataset.go.split('/'))};bindExampleBtn();bindOnboard()}
const exampleBtn=()=>`<button type="button" class="btn-ghost" id="showExample">${ic('eye')}${T('Pokażcie przykład zespołu')}</button>`;
function bindExampleBtn(){const b=$('#showExample');if(b)b.onclick=enterExample}

// ─── View: brief ───
const GOAL_EX=()=>T('Np. asystent odpowiada poprawnie na 9 z 10 pytań o procedury i odmawia, gdy odpowiedzi nie ma w dokumentach');
function vBrief(){const M=trMeta(),t=team();
 mainEl.innerHTML=pageHead(T('Projekt końcowy – część technologiczna'),T('Budujecie asystenta wiedzy firmowej – resztę przeprowadzi was pasek u góry. Zespół buduje dla firmy <b>Rybex – producenta konserw rybnych</b> mały działający próbny system (<b>PoC</b>), który odpowiada na pytania pracowników z dokumentów firmy i podaje źródło.','You are building a company knowledge assistant – the bar at the top guides you through the rest. For <b>Rybex, a fish-can manufacturer</b>, the team builds a small working trial system (<b>PoC</b>) that answers employees’ questions from the company documents and names the source.'))
 +sectionBand('target',T('Zadanie','Task'),`<div class="grid3 wide"><div class="chip on" data-t="rag" style="margin:0;border-radius:var(--r-lg);padding:14px 16px;align-items:flex-start;gap:12px;cursor:default">${badge(M.rag.ic,TONE.rag)}<span><b>${M.rag.title}</b><br>${M.rag.inp} → ${M.rag.out}</span></div></div>`)
 +`<section class="sec"><h2 class="sr-only">${T('Sprawa zakładu')}</h2><div class="wrap">${memoHTML()}${t.track?`<div class="mt">${personaQuote('hanna','brief')}</div>`:''}<div class="field mt" style="max-width:860px"><label for="goal">${T('Kryterium sukcesu jednym zdaniem')}</label><input id="goal" class="input" type="text" maxlength="300" value="${esc(t.goal)}" placeholder="${esc(GOAL_EX(t.track))}"></div></div></section>`
 +`<section class="sec"><div class="wrap"><details id="briefReq"><summary>${T('Czego oczekujemy w części technologicznej projektu końcowego (lista dla zespołu, nie trzeba jej teraz czytać)')}</summary><div class="grid3 wide">${SEC().map((s,i)=>card(SEC_ICONS[i],s.t,`<ul style="margin:0;padding-left:20px">${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>`,{tone:SEC_TONES[i]})).join('')}</div></details></div></section>`;
 $('#goal').oninput=e=>{team().goal=e.target.value;save();renderPathBar()}}

// ─── View: data folder ───
function dataCard(k){const c=CARDS()[k];return`<div class="card">${`<div class="card-head"><span class="tile-h">${badge('file-text','stone')}<h3>${T('Karta zbioru danych')}</h3></span></div>`}<div class="card-body flush"><div class="tscroll" style="border:0"><table><tbody>${[[T('Źródło'),c.src],[T('Rozmiar'),c.n],[T('Przygotowanie'),c.prep],[T('Podział'),c.split],[T('Ograniczenia'),glh(c.lim)],[T('Zgodność z Rybex'),glh(c.proxy)]].map(r=>`<tr><td style="width:170px">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div></div></div>`}
function table(rows,n,mask,head){const k=Object.keys(rows[0]);return`<div class="tscroll tall"><table><thead><tr>${k.map(c=>`<th>${esc(head&&head[c]||c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,n).map((r,i)=>`<tr>${k.map(c=>`<td>${esc(mask?mask(r,c,i):r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function briefMD(){return S.lang==='pl'?BRIEF_PL:BRIEF_EN}
const mdEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const mdInline=s=>mdEsc(s).replace(/\s*\n\s*/g,' ');
function logMD(){const t=team();return `# ${T('Dziennik zespołu')}: ${t.name||T('Zespół')+' '+S.team}\n\n`+(t.log.length?t.log.map(logLineMD).join('\n'):T('(brak wpisów)'))}
function logLineMD(l){return`- **${fmtTs(l.ts)}** [${mdInline(l.text?l.track:trackName(l.track))}] ${mdInline(logText(l))}${l.testViews?` (${T('test końcowy oglądany')}: ${l.testViews})`:''}${l.note?`\n  - ${T('Notatka')}: ${mdInline(l.note)}`:''}`}
