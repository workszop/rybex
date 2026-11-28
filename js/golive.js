// js/golive.js - View: architecture and the go-live decisions.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// ─── View: architecture ───
// ─── Go-live decisions (spec 4.12): four choices, each with its consequence; answers in team().arch.decisions = {id: option id} ───
// runWhere and the infrastructure chips are one model: answering runWhere writes arch.infra, the chips write the answer.
// A team's default (or earlier) infra alone is not an answer. No right or wrong marks: each consequence states the trade-off.
// Decision 3 follows the track: the two measures that fit it, then "nothing". Option ids stay falseAlarms/refusals/photoDrift/nothing
// for stored answers; where an id's name does not fit, it carries the track's measure that is closest.
function MONITOR_OPTIONS(t){const A={
  falseAlarms:{id:'falseAlarms',t:T('Odsetek fałszywych alarmów'),fb:T('Widzicie, czy operatorzy nie toną w alarmach – gdy odsetek rośnie, przestaną na nie patrzeć. Nie zobaczycie za to przeoczeń: wada, której system nie zgłosił, nie trafia do żadnej statystyki alarmów.')},
  refusals:{id:'refusals',t:T('Liczbę odmów asystenta'),fb:T('Rosnąca liczba odmów mówi, że pytania wyszły poza procedury albo dokumenty się zestarzały. Nie pokaże jednak odpowiedzi pewnych, a błędnych – te trzeba sprawdzać na próbce.')},
  photoDrift:{id:'photoDrift',t:T('Dryf jakości zdjęć'),fb:T('Brudny obiektyw, nowe oświetlenie albo inna etykieta po cichu psują wyniki modelu. Patrząc na zdjęcia, zauważycie to, zanim przybędzie reklamacji, ale nie zobaczycie, ile alarmów było niepotrzebnych.')},
  nothing:{id:'nothing',t:T('Nic – system działa, nie ruszamy go'),fb:T('Nikt nie zauważy, że wyniki spadają: nowa etykieta, brudna kamera albo zmiana procedury psują system po cichu. Pierwszym sygnałem będzie kolejny zwrot partii z sieci.')}},o=(id,a,b)=>({id,t:a,fb:b}),k=t.track,
 own={rag:[A.refusals,o('falseAlarms',T('Odpowiedzi bez źródła w procedurach'),T('Co tydzień sprawdzacie próbkę odpowiedzi: te bez trafnego źródła mogą być halucynacjami. To wymaga czasu kogoś z działu jakości, ale tylko tak zobaczycie odpowiedzi pewne, a błędne. Nie zobaczycie za to pytań, na które asystent odmówił, choć odpowiedź była w dokumentach.'))]};
 const L=Object.hasOwn(own,k)?own[k]:[A.falseAlarms,A.photoDrift],v=t.arch.decisions.monitor;
 // An answer stored before the options followed the track stays valid and visible under its old wording.
 if(typeof v==='string'&&Object.hasOwn(A,v)&&!L.concat(A.nothing).some(o=>o.id===v))L.push(A[v]);
 return[...L,A.nothing]}
// What the go-live consequences name, per track: [the data that stays or leaves, what changes in production]; [pl, en] pairs.
const GL_WORDS=k=>({
 rag:[['Procedury i pytania pracowników','The procedures and the staff questions'],['pytanie pracownika z fragmentem procedury','a staff question with a passage of a procedure'],['zmieni się procedura albo instrukcja stanowiskowa','a procedure or a workstation instruction changes']]})[k];
function GO_LIVE_DECISIONS(t=team()){const c=t.track==='complaints',W=GL_WORDS(t.track).map(x=>T(...x)),Wl=W[0].charAt(0).toUpperCase()+W[0].slice(1),llm=!t.track||AI_TRACKS.includes(t.track);return[
 {id:'runWhere',q:c?T('Reklamacje z danymi kontaktowymi klienta: gdzie ma działać model?'):T('Gdzie ma działać model: w zakładzie czy w chmurze?'),options:[
  {id:'local',t:T('Lokalnie, na serwerze w zakładzie'),fb:T(`${Wl} nie wychodzą z zakładu, więc rozmowa z działem RODO jest prosta. Za to serwer, aktualizacje i awarie są wasze: gdy serwer stanie w nocy, ktoś z IT musi przyjechać${llm?', a duży model językowy może tu działać wolniej albo wcale':''}.`,`${Wl} never leave the plant, so the talk with the data protection officer is simple. But the server, the updates and the breakdowns are yours: when the server stops at night someone from IT has to drive in${llm?', and a large language model may run slower here or not at all':''}.`)},
  {id:'cloud',t:T('W chmurze, przez API dostawcy'),fb:T(`Najszybszy start i najmocniejsze modele, płacicie za użycie. Ale wszystko, co wysyłacie – ${W[1]} – trafia do innej firmy, a bez łącza z internetem system przy linii nie działa.`,`The fastest start and the strongest models, you pay per use. But everything you send – ${W[1]} – goes to another company, and without an internet link the system by the line does not work.`)},
  {id:'hybrid',t:T('Hybrydowo: wrażliwe lokalnie, reszta w chmurze'),fb:T('Kompromis: to, co wrażliwe, zostaje w zakładzie, cięższe zadania idą do chmury. Płacicie złożonością: ktoś musi pilnować, co dokładnie przechodzi przez granicę, i utrzymywać dwa miejsca naraz.')}]},
 {id:'stopAuthority',...STOP_DECISION(t)},
 {id:'monitor',q:T('Po wdrożeniu: co oglądacie co tydzień?'),options:MONITOR_OPTIONS(t)},
 {id:'reviewEvery',q:T('Jak często wracacie do oceny modelu?'),options:[
  {id:'weekly',t:T('Co tydzień'),fb:T('Szybko łapiecie zmiany, ale ktoś musi co tydzień poświęcić godzinę na nowe przykłady i pomyłki. Bez wyznaczonej osoby ten przegląd zniknie z kalendarza po miesiącu.')},
  {id:'quarterly',t:T('Raz na kwartał'),fb:T(`Mniej pracy i spokojny rytm. Jeśli jednak ${W[2]}, system może się mylić tygodniami, zanim ktoś to zauważy – chyba że monitoring zgłosi to wcześniej.`,`Less work and a calm rhythm. But if ${W[2]}, the system may be wrong for weeks before anyone notices – unless monitoring flags it earlier.`)},
  {id:'never',t:T('Nie wracamy – oceniliśmy go przed startem'),fb:T('Ocena sprzed startu mówi, jak system działał na danych z warsztatów. Produkty, procedury i klienci się zmieniają, a bez ponownej oceny nikt nie powie, czy liczby z raportu są jeszcze prawdziwe.')}]}]}
// Decision 2 follows the track: who confirms the system's output before it acts. Option ids stay system/operator/quality.
function STOP_DECISION(t){const k=t.track,hitl=!!t.arch.sel.hitl,o=(a,b,c)=>[{id:'system',t:a[0],fb:a[1]},{id:'operator',t:b[0],fb:b[1]},{id:'quality',t:c[0],fb:c[1]}],
 D={rag:{q:T('Asystent odpowiada na pytanie o procedurę. Kto sprawdza odpowiedź, zanim pracownik zacznie według niej działać?'),lead:T('Procedura wykonana według błędnej odpowiedzi trafia od razu na linię.'),options:o(
   [T('Nikt – pracownik działa od razu'),T('Odpowiedź jest od razu, nocna zmiana nie czeka na nikogo. Ale gdy asystent pomyli procedurę albo poda starą wersję, pracownik wykona ją na linii, a w dokumentacji nie będzie śladu, kto ją sprawdził.')],
   [T('Brygadzista zmiany'),T('Brygadzista zna linię i w kilka minut porówna odpowiedź ze źródłem, które wskazuje asystent. Ale to on bierze decyzję na siebie i musi mieć czas, żeby naprawdę zajrzeć do procedury, a nie tylko kliknąć „zgoda”.')],
   [T('Dział jakości, właściciel procedur'),T('Najpewniejsza kontrola, bo sprawdza ją autor procedur. Ale na nocnej zmianie nikogo z jakości nie ma, a pytanie o mycie albo przezbrojenie czeka do rana. To pasuje do pytań o bezpieczeństwo żywności, nie do codziennych.')])}};
 d=Object.hasOwn(D,k)?D[k]:{q:T('Alarm wizyjny zatrzymuje linię. Kto ma prawo to potwierdzić?'),lead:T('W żywności fałszywy alarm kosztuje godzinę produkcji, ale pomyłka systemu bez człowieka może wypuścić partię albo zbędnie zatrzymać zakład.'),options:o(
   [T('Tylko system'),T('Linia staje od razu, bez czekania na człowieka. Każdy fałszywy alarm to godzina produkcji w plecy, a gdy system przeoczy wadę, nikt nie zatrzyma partii. Dział zgodności zapyta, kto zatrzymał linię, a za tę decyzję nie odpowiada żaden człowiek.')],[T('Operator na tablecie'),T('Operator przy linii patrzy na zdjęcie i potwierdza w kilka sekund, więc fałszywy alarm kosztuje chwilę, nie godzinę. Ale na nocnej zmianie to on bierze decyzję na siebie: musi wiedzieć, na co patrzeć, i mieć prawo zatrzymać linię.')],[T('Dział jakości'),T('Najbardziej fachowa decyzja, ale dział jakości nie stoi przy linii. W nocy ktoś musi zadzwonić i obudzić kierownika jakości, a linia w tym czasie czeka. Pewność kosztuje czas, więc to pasuje do rzadkich, poważnych alarmów.')])};
 return{q:d.q,note:d.lead+' '+(hitl?T('W schemacie macie już komponent „Weryfikacja przez człowieka”.'):T('W schemacie nie ma jeszcze komponentu „Weryfikacja przez człowieka” – możecie go dodać.')),fix:hitl?null:'hitl',options:d.options}}
// The stored answer when it is one of the decision's options, else null.
function goLiveAns(t,id){const d=GO_LIVE_DECISIONS(t).find(x=>x.id===id),v=Object.hasOwn(t.arch.decisions,id)?t.arch.decisions[id]:null;return d&&d.options.some(o=>o.id===v)?v:null}
const goLiveCount=t=>GO_LIVE_DECISIONS(t).filter(d=>goLiveAns(t,d.id)).length;
// Consistency with the diagram (LANES ids): personal data leaving the plant needs 'anon' (access control 'acl' only
// governs who inside the plant sees the data, so it does not clear the warning); human verification is 'hitl'.
function goLiveWarnings(t){const a=t.arch,rw=goLiveAns(t,'runWhere'),w=[];
 if(t.track==='rag'&&(rw==='cloud'||rw==='hybrid')&&!a.sel.anon)w.push('privacy');
 if(goLiveAns(t,'stopAuthority')&&!a.sel.hitl)w.push('hitl');
 if(goLiveAns(t,'monitor')==='nothing')w.push('monitor');
 // Complaints and the knowledge assistant are built with the language model: a diagram with components but without its block says something else.
 if(AI_TRACKS.includes(t.track)&&!a.sel.llm&&Object.values(a.sel).some(Boolean))w.push('method');return w}
// Which decision each warning sits next to, and the diagram component its button adds (none for monitoring).
// The human-in-the-loop button sits in decision 2's note while the diagram lacks the component, so the warning does not repeat it.
const GL_WARN_AT={privacy:'runWhere',hitl:'stopAuthority',monitor:'monitor',method:'runWhere'},GL_FIX={privacy:['anon','local']};
const glFixBtn=f=>`<button type="button" class="btn-ghost btn-sm" data-fix="${f}">${ic(f==='local'?'server':'plus')}${GL_FIX_TXT(f)}</button>`;
function GO_LIVE_WARN_TXT(t,k){return({privacy:()=>(t.track==='rag'?T('Pytania pracowników i dokumenty mogą zawierać nazwiska i dane osobowe.'):T('Reklamacje zawierają dane kontaktowe klientów.'))
  +' '+T('Przy tym wyborze trafią do modelu poza zakładem. Wytnijcie lub zamaskujcie dane osobowe przed wysłaniem albo przetwarzajcie lokalnie.')
  +(goLiveAns(t,'runWhere')==='hybrid'?' '+T('W wariancie hybrydowym pilnujcie, co przechodzi przez granicę zakładu.'):'')
  +(t.arch.sel.acl?' '+T('Uprawnienia i audyt mówią, kto w zakładzie widzi dane – nie zmieniają tego, co wychodzi na zewnątrz.'):''),
 hitl:()=>hitlWarn(t),
 method:()=>T('Uwaga: wasze rozwiązanie korzysta z modelu językowego, a w schemacie nie ma bloku „Model językowy (API)”. Schemat i laboratorium mówią co innego.'),
 monitor:()=>T('Uwaga: bez monitoringu spadek jakości zobaczycie dopiero w zwrotach i reklamacjach od sieci.')})[k]()}
// The human-check warning follows decision 2's wording (knowledge assistant; the fallback keeps the line-stop text).
function hitlWarn(t){const sys=goLiveAns(t,'stopAuthority')==='system',W={rag:[T('Uwaga: pracownik działa według odpowiedzi o procedurze, której nikt nie sprawdził, a w schemacie nie ma weryfikacji przez człowieka. Pomylonej albo nieaktualnej procedury nikt nie wyłapie.'),T('Uwaga: odpowiedź o procedurze ma sprawdzać człowiek, ale w schemacie nie ma komponentu „Weryfikacja przez człowieka”. Schemat i decyzja mówią co innego.')]};
 w=Object.hasOwn(W,t.track)?W[t.track]:[T('Uwaga: system sam zatrzymuje linię, a w schemacie nie ma weryfikacji przez człowieka. Fałszywego alarmu nikt nie odwoła, a przeoczenia nikt nie zauważy.'),T('Uwaga: zatrzymanie ma potwierdzać człowiek, ale w schemacie nie ma komponentu „Weryfikacja przez człowieka”. Schemat i decyzja mówią co innego.')];
 return w[sys?0:1]}
const GL_FIX_TXT=k=>({anon:T('Dodajcie do schematu: anonimizacja danych osobowych'),local:T('Przełącz na przetwarzanie lokalne'),hitl:T('Dodajcie do schematu: weryfikacja przez człowieka')})[k];
function goLiveHTML(){const D=GO_LIVE_DECISIONS();
 return`<div id="goLive" data-total="${D.length}" data-answered="0" data-warn="">${personaQuote('hanna','go_live')}<p class="gl-lead">${T('Cztery decyzje przed wejściem na linię. Nie ma tu dobrych ani złych odpowiedzi – każda ma swoją cenę, którą zobaczycie od razu. Odpowiedź można zmienić; wszystkie trafiają do raportu.')}</p><div class="gl-list">`
 +D.map((d,i)=>`<div class="gl-d" data-d="${d.id}">${card('signpost',`${i+1}. ${glx(d.q)}`,`${d.note?`<div class="gl-note"></div>`:''}<div class="gl-opts" role="group" aria-label="${esc(d.q)}">${d.options.map(o=>`<button type="button" class="btn-ghost gl-o" data-o="${o.id}" aria-pressed="false">${o.t}</button>`).join('')}</div><p class="fb" aria-live="polite"></p><div class="gl-warn" aria-live="polite"></div>`)}</div>`).join('')+`</div></div>`}
function paintGoLive(){const box=$('#goLive');if(!box)return;const t=team(),w=goLiveWarnings(t);box.dataset.answered=goLiveCount(t);box.dataset.warn=w.join(' ');
 GO_LIVE_DECISIONS(t).forEach(d=>{const c=$(`[data-d="${d.id}"]`,box),a=goLiveAns(t,d.id),o=d.options.find(x=>x.id===a),fb=$('.fb',c),wb=$('.gl-warn',c);if(a)c.dataset.choice=a;else delete c.dataset.choice;
  const nt=$('.gl-note',c),ns=d.note?d.note+'|'+d.fix:'';if(nt&&nt.dataset.sig!==ns){nt.dataset.sig=ns;nt.innerHTML=`<p class="hint">${glx(d.note)}</p>${d.fix?`<div class="row gl-fix">${glFixBtn(d.fix)}</div>`:''}`;icons(nt)}
  $$('[data-o]',c).forEach(b=>{const s=b.dataset.o===a;b.classList.toggle('sel',s);b.setAttribute('aria-pressed',s)});{const f=o?o.fb:'';if(fb.dataset.sig!==f){fb.dataset.sig=f;fb.innerHTML=glx(f)}}
  const k=w.find(x=>GL_WARN_AT[x]===d.id),sig=k?k+':'+GO_LIVE_WARN_TXT(t,k):'';if(wb.dataset.sig===sig)return;wb.dataset.sig=sig;
  wb.innerHTML=k?`<p class="gl-w" data-w="${k}">${ic('triangle-alert')}<span>${glx(GO_LIVE_WARN_TXT(t,k))}</span></p>${GL_FIX[k]?`<div class="row gl-fix">${GL_FIX[k].map(glFixBtn).join('')}</div>`:''}`:'';icons(wb)})}
// Report section "Decyzje wdrożeniowe": each question with the chosen option or that no decision was taken, plus active warnings.
const GL_H=()=>T('Decyzje wdrożeniowe'),GL_NONE=()=>T('(nie podjęto decyzji)');
function goLiveReport(){const t=team();return{rows:GO_LIVE_DECISIONS(t).map(d=>{const a=goLiveAns(t,d.id);return[d.q,a?d.options.find(o=>o.id===a).t:null]}),warn:goLiveWarnings(t).map(k=>GO_LIVE_WARN_TXT(t,k)),n:goLiveCount(t)}}
const GL_WARN_H=()=>T('Ostrzeżenia'),GL_NOWARN=()=>T('Brak ostrzeżeń.');
function wrapLabel(s,max=25){const out=[];let cur='';s.split(' ').forEach(w=>{if((cur+' '+w).trim().length>max&&cur){out.push(cur);cur=w}else cur=(cur+' '+w).trim()});if(cur)out.push(cur);return out}
const ARCH_FILL=[LINE,YELLOW,'#BFE0EE','#BDE3CC','#DDD3F0','#EAE6E0'];
function archActive(){const t=team(),L=LANES();return L.map((l,i)=>[i,l[2].filter(o=>t.arch.sel[o[0]])]).filter(x=>x[1].length)}
function archWidth(){return archActive().length*214+20}
function archSVG(){const t=team(),L=LANES(),act=archActive();if(!act.length)return'';
 const cw=170,gap=44,bh=44,bg=10,H=Math.max(...act.map(x=>x[1].length))*(bh+bg)+90,W=act.length*(cw+gap)+20;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" font-family="'IBM Plex Sans',Arial,sans-serif" font-size="12" role="img" aria-label="${esc(T('Schemat blokowy architektury'))}"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="${INK}"/></marker></defs><rect width="${W}" height="${H}" fill="${PAPER}"/>`;
 const mid=(H-30)/2+30;act.forEach(([li,c],ci)=>{const x=10+ci*(cw+gap),h0=c.length*(bh+bg)-bg,y0=mid-h0/2,head=wrapLabel(L[li][1],24);s+=`<text x="${x+cw/2}" y="20" text-anchor="middle" font-weight="700" fill="${INK}">${esc(head.join(' '))}</text>`;
  c.forEach((o,j)=>{const y=y0+j*(bh+bg),ln=wrapLabel(o[1]);s+=`<rect x="${x}" y="${y}" width="${cw}" height="${bh}" rx="8" fill="${ARCH_FILL[li]}" stroke="${INK}"/><text x="${x+cw/2}" text-anchor="middle" fill="${INK}">${ln.map((l,n)=>`<tspan x="${x+cw/2}" y="${y+bh/2+4+(n-(ln.length-1)/2)*15}">${esc(l)}</tspan>`).join('')}</text>`});
  if(ci<act.length-1)s+=`<line x1="${x+cw+4}" y1="${mid}" x2="${x+cw+gap-6}" y2="${mid}" stroke="${INK}" stroke-width="2" marker-end="url(#ar)"/>`});
 s+=`<text x="${W-10}" y="${H-8}" text-anchor="end" fill="${INK3}">${esc(T('Infrastruktura'))}: ${esc(infraName(t.arch.infra))}</text></svg>`;return s}
const infraName=k=>({local:T('lokalna'),cloud:T('chmurowa'),hybrid:T('hybrydowa')}[k]||T('nie wybrano','not chosen'));
function vArch(){const L=LANES(),t=team();
 mainEl.innerHTML=pageHead(nm('arch'),T('Wybierzcie komponenty swojego rozwiązania, a schemat blokowy przepływu danych (źródło → przygotowanie → model → przechowywanie → interfejs → integracje) powstanie automatycznie. Każdy wybór musicie uzasadnić w dokumentacji.'))
 +sectionBand('network',T('Schemat blokowy'),card('network',T('Podgląd'),`<div id="archOut" class="diagram" aria-live="polite"></div>`,{tone:'ink',foot:`<div class="row"><button type="button" class="btn" id="dsv">${ic('download')}SVG</button><button type="button" class="btn-ghost" id="dpn">${ic('download')}PNG</button><span class="hint" id="archHint" style="margin:0"></span></div>`})+`<div class="mt">${trackQuote('arch')}</div>`)
+sectionBand('layout-template',T('Komponenty'),`<p class="hint" style="margin-top:0">${T('Złóżcie schemat sami: dla każdej grupy zastanówcie się, czego wasz asystent potrzebuje, a czego nie. Nie ma gotowego szablonu – to część zadania.','Build the diagram yourselves: for each group think about what your assistant needs and what it does not. There is no ready-made template – that is part of the task.')}</p>`+`<div class="mt">${card('blocks',T('Wybór komponentów'),`<div id="archMini" class="arch-mini" aria-live="polite"></div><div class="lane-bar"><button type="button" class="linkbtn" id="laneAll">${T('Rozwiń wszystkie grupy')}</button> <button type="button" class="linkbtn" id="clr">${T('Wyczyść schemat','Clear the diagram')}</button></div>`+L.map(l=>{const sel=l[2].filter(o=>t.arch.sel[o[0]]).length;return`<details class="lane"${sel?' open':''}><summary><b>${l[1]}</b> <span class="lane-n">${sel}/${l[2].length}</span></summary><div class="lane-chips">${l[2].map(o=>`<button type="button" class="chip" data-o="${o[0]}" aria-pressed="${!!t.arch.sel[o[0]]}">${o[1]}</button>`).join('')}</div></details>`}).join('')+`<details class="lane" open><summary><b>${T('Infrastruktura')}</b> <span class="lane-n">1/${INFRA.length}</span></summary><div class="lane-chips">${INFRA.map(k=>`<button type="button" class="chip" data-i="${k}" aria-pressed="${t.arch.infra===k}">${infraName(k).replace(/^./,c=>c.toUpperCase())}</button>`).join('')}</div></details>`)}</div>`)

 +sectionBand('rocket',GL_H(),goLiveHTML(),'red');
 const draw=()=>{const s=archSVG(),o=$('#archOut');o.style.setProperty('--dw',archWidth()+'px');o.dataset.selected=Object.values(team().arch.sel).filter(Boolean).length;o.dataset.empty=s?'false':'true';o.innerHTML=s||`<p>${T('Wybierzcie komponenty w grupach poniżej – schemat narysuje się tutaj.')}</p>`;$('#dsv').disabled=$('#dpn').disabled=!s;$('#archHint').textContent=s?'':T('Eksport będzie dostępny po wybraniu komponentów.');const mi=$('#archMini');if(mi){const nm=Object.fromEntries(LANES().flatMap(l=>l[2]).concat(INFRA.map(k=>[k,infraName(k)]))),pick=[...LANES().flatMap(l=>l[2]).map(o=>o[0]),...INFRA].filter(k=>team().arch.sel[k]||team().arch.infra===k);mi.dataset.n=pick.length;const shown=pick.slice(0,4),rest=pick.length-shown.length;mi.innerHTML=pick.length?`<span class="am-k">${T('Wasz przepływ')} (${pick.length})</span>${shown.map(k=>`<span class="am-i">${esc(nm[k]||k)}</span>`).join('<span class="am-a" aria-hidden="true">→</span>')}${rest?`<span class="am-rest">+${rest}</span>`:''}`:`<span class="am-hint">${T('Nic jeszcze nie wybrano – każdy wybór pojawi się tutaj i w schemacie na dole strony.')}</span>`;icons(mi)}paintGoLive();renderProg()};
 draw();
 const pressInfra=()=>$$('.chip[data-i]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.i===team().arch.infra));
 $('#goLive').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=team().arch;
  if(b.dataset.fix){const f=b.dataset.fix,d=f==='hitl'?'stopAuthority':'runWhere';if(f==='local'){a.infra=a.decisions.runWhere='local';pressInfra()}else{a.sel[f]=true;$(`.chip[data-o="${f}"]`).setAttribute('aria-pressed','true')}save();draw();announce(GL_FIX_TXT(f));($(`#goLive [data-d="${d}"] .gl-o.sel`)||$(`#goLive [data-d="${d}"] .gl-o`)).focus();return}
  const d=b.closest('[data-d]');if(!d||!b.dataset.o)return;a.decisions[d.dataset.d]=b.dataset.o;
  if(d.dataset.d==='runWhere'){a.infra=b.dataset.o;pressInfra();save();draw()}else{save();paintGoLive();renderProg()}};
 $$('.chip[data-o]').forEach(c=>c.onclick=()=>{const a=team().arch;a.sel[c.dataset.o]=!a.sel[c.dataset.o];c.setAttribute('aria-pressed',!!a.sel[c.dataset.o]);const lane=c.closest('details.lane');if(lane)lane.querySelector('.lane-n').textContent=lane.querySelectorAll('.chip[aria-pressed="true"]').length+'/'+lane.querySelectorAll('.chip').length;save();draw()});
 $('#laneAll').onclick=()=>{const ds=$$('#main details.lane'),expand=ds.some(d=>!d.open);ds.forEach(d=>d.open=expand);$('#laneAll').textContent=expand?T('Zwiń wszystkie grupy'):T('Rozwiń wszystkie grupy')};
 $$('.chip[data-i]').forEach(c=>c.onclick=()=>{const a=team().arch;a.infra=a.decisions.runWhere=c.dataset.i;pressInfra();save();draw()});
 $('#clr').onclick=()=>withUndo(T('Wyczyszczono schemat.'),()=>{team().arch.sel={}});
 $('#dsv').onclick=()=>{const s=archSVG();if(s)dl('architecture.svg',s,'image/svg+xml')};
 $('#dpn').onclick=()=>{const s=archSVG();if(!s)return;const im=new Image(),vb=s.match(/viewBox="0 0 (\d+) (\d+)"/);im.onload=()=>{const c=document.createElement('canvas');c.width=vb[1]*2;c.height=vb[2]*2;const x=c.getContext('2d');x.scale(2,2);x.drawImage(im,0,0,+vb[1],+vb[2]);c.toBlob(b=>dl('architecture.png',b))};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('width="100%"',`width="${vb[1]}" height="${vb[2]}"`))}}

