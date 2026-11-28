// js/site-personas.js - The company site (#/rybex/<page>), the people of the plant (personas) and the data viewer.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// ─── View: company site (#/rybex/<page>) ───
// Texts of the company site. Home and news follow the spec drafts verbatim; the incident facts come from STORY.
function RYBEX_SITE(){const s=STORY(),lot=s.lot;return{town:'Mirszyce',
 tagline:T('Rybex – konserwy z polskiego wybrzeża.'),
 menu:{home:T('Strona główna'),about:T('O firmie'),products:T('Produkty'),quality:T('Jakość'),news:T('Aktualności'),contact:T('Kontakt'),career:T('Kariera'),intranet:'Intranet'},
 addr:{home:'',about:'o-firmie',products:'produkty',quality:'jakosc',news:'aktualnosci/zwrot-partii-'+lot.toLowerCase(),contact:'kontakt',career:'kariera',intranet:'intranet'},
 home:{lead:T('Konserwy rybne z Mirszyc.'),p:[T('Od pokoleń – w wersji warsztatowej od dziś rana – pakujemy szprota, makrelę, śledzia i tuńczyka tak, żeby dało się odczytać kod partii i zaufać szwowi puszki.'),
  T('Zakład w Mirszycach, na polskim wybrzeżu, łączy linię zamykania i sterylizacji z laboratorium jakości. Jesteśmy poligonem, na którym zespół AI uczy się prowadzić projekt od incydentu do uczciwej oceny.')],
  news:[T('Aktualność:'),T(`Sieć handlowa zwraca partię ${lot}.`,`A retail chain returns lot ${lot}.`),T('Czytaj komunikat.')],prods:T('Nasze produkty')},
 about:{h:T('O firmie'),p:[T('Rybex zaczynał jako mała wędzarnia przy porcie w Mirszycach. Dziś to średniej wielkości zakład, który zamyka w puszkach szprota, makrelę, śledzia i tuńczyka dla sieci handlowych w całym kraju.'),
  T('Zakład w Mirszycach ma linię zamykania puszek, retortę do sterylizacji i własne laboratorium jakości. Pracuje na zmiany, a każda puszka dostaje nadrukowany kod partii.'),
  T('Nasze wartości to jakość, bezpieczeństwo żywności i identyfikowalność partii. Po kodzie partii da się ustalić, kiedy i na której linii powstała puszka – dlatego nieczytelny kod traktujemy jak poważną wadę, a nie drobiazg na etykiecie.')]},
 products:{h:T('Produkty'),lead:T('Cztery konserwy, jedna linia zamykania. Każda puszka ma nadrukowany kod partii.')},
 quality:{h:T('Jakość i bezpieczeństwo żywności'),p:[T('Konserwa jest bezpieczna, kiedy puszka jest szczelna, a jej zawartość przeszła pełną sterylizację. Dlatego co 30 minut mierzymy szew puszki na każdej zamykarce, a przebieg każdego cyklu w retorcie trafia do dziennika partii.'),
  T('Kod partii na puszce pozwala odnaleźć każdą puszkę, jeśli coś pójdzie nie tak. Zgłoszenia o zapachu albo wybrzuszonej puszce traktujemy jako możliwe zagrożenie i przekazujemy do działu jakości w ciągu doby.')],
  docs:T('Nasze procedury (w folderze zespołu)'),rag:T('Zapytajcie asystenta wiedzy o procedury')},
 news:{h:T(`Zwrot partii <span class="rf-nb">${lot}</span>`,`Lot <span class="rf-nb">${lot}</span> returned`),p:[T(`Jedna z sieci handlowych zwróciła paletę „Szprota w oleju” z partii ${lot}. W oględzinach wskazano wgniecenia korpusu i nieczytelny kod partii. Dział jakości wstrzymał dalsze wydania tej partii do wyjaśnienia. Równolegle skrzynka reklamacji odnotowuje więcej zgłoszeń niż w typowym tygodniu, w tym sygnały dotyczące zapachu i świeżości.`,`A retail chain has returned a pallet of “Sprat in oil” from lot ${lot}. The inspection found dented can bodies and an unreadable lot code. The quality department has stopped further releases of this lot until the matter is cleared up. Meanwhile the complaints inbox is logging more reports than in a typical week, including signals about smell and freshness.`),
  T('W zakładzie powstaje doraźny zespół ds. rozwiązań AI. Ma sprawdzić, czy asystent, który odpowiada na pytania pracowników z procedur firmy, w ogóle pomaga – i gdzie się myli.','The plant is setting up an ad hoc AI solutions team. It is to check whether an assistant that answers employees’ questions from the company procedures helps at all – and where it goes wrong.'),
  T('Kontakt dla mediów i klientów: formularz w zakładce Kontakt.')],
  facts:T('W skrócie')},
 career:{h:T('Kariera'),tag:T('Nowa komórka'),title:T('Zespół AI'),p:[T('W zakładzie właśnie powstał zespół ds. rozwiązań AI:'),T('Zespół sprawdzi, czy asystent wiedzy pomaga pracownikom znaleźć odpowiedź w procedurach – i gdzie się myli. Wyniki przedstawi dyrekcji zakładu.','The team will check whether a knowledge assistant helps employees find the answer in the procedures – and where it goes wrong. It will present the results to the plant management.')]},
 contact:{h:T('Kontakt i reklamacje'),lead:T('Coś jest nie tak z naszą konserwą? Opiszcie, co się stało. Zgłoszenie trafi do skrzynki działu reklamacji.','Something wrong with one of our cans? Tell us what happened. Your report goes to the complaints department’s inbox.'),
  product:T('Produkt'),cat:T('Kategoria'),catPick:T('Wybierzcie kategorię'),text:T('Treść zgłoszenia','Your report'),hint:T('Nie wpisujcie prawdziwych danych osobowych.'),
  send:T('Wyślij zgłoszenie'),errCat:T('Wybierzcie kategorię zgłoszenia.'),errText:T('Opiszcie, co się stało.'),
  done:T('Zgłoszenie zapisane w skrzynce reklamacji.'),doneP:T('Dział reklamacji odpowie w ciągu 14 dni (PROCES-04).','The complaints department answers within 14 days (PROCES-04).'),
  again:T('Napiszcie kolejne zgłoszenie')},
 intranet:{h:T('Intranet pracowniczy'),hello:T('Witajcie w intranecie, zespole'),note:T('Wersja szkoleniowa: bez logowania i bez hasła.'),
  queue:T('Kolejka spraw'),docs:T('Baza procedur'),rag:T('Zapytajcie asystenta wiedzy'),inbox:T('Skrzynka formularza www'),
  form:T('Formularz kontaktowy'),people:T('Ludzie zakładu'),
  cases:[['piotr','rag',T('Operatorzy pytają, co zrobić z wybrzuszoną puszką i kto decyduje o wstrzymaniu partii. Odpowiedzi są w procedurach PROCES-01…08, instrukcji przy zamykarce i FAQ, a w archiwum leży jeszcze stara wersja kontroli szwu. Nikt nie chce tego czytać na zmianie.')]]},
 staff:T('Wejście pracownika'),
 title:T('Strona firmy Rybex'),intro:T('Tak wygląda witryna zakładu, w którym pracuje wasz zespół. Klikajcie jak zwykły gość strony.'),
 back:T('Wróćcie do warsztatów'),menuBtn:'Menu',menuLabel:T('Menu strony Rybex'),logo:T('Rybex – strona główna')}}
const RYBEX_FISH='<svg class="rf-fish" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#FFD500"/><path d="M13 7.5c2-2.5 5.5-3 8-2-1.5 1.2-2.4 2.8-2.6 4.6z" fill="#1C1917"/><path d="M2.5 16.5C4.5 7.5 15.5 5 22 12.5l6.5-5.5c-.9 3-1.4 6-1.4 9.5s.5 6.5 1.4 9.5L22 20.5C15.5 28 4.5 25.5 2.5 16.5z" fill="#1C1917"/><circle cx="9.5" cy="14.5" r="2.8" fill="#FFD500"/></svg>';
const RYBEX_PACKSHOTS=['szprot-w-oleju','makrela-w-pomidorach','sledz-po-kaszubsku','tunczyk-w-sosie-wlasnym'];
function rybexHeroImg(){return`<img data-slot="hero" src="assets/images/rybex-hero-fishing-boat.webp" alt="${esc(T('Kuter rybacki na Morzu Bałtyckim'))}" width="960" height="960" decoding="async">`}
function rybexImg(slot,pi){const nm2=PRODUCTS[pi];return`<img data-slot="${slot}" data-product="${pi}" src="assets/products/${RYBEX_PACKSHOTS[pi]}.webp" alt="${esc(T(`Puszka Rybex: ${nm2[0]}`,`Rybex can: ${nm2[1]}`))}" width="1122" height="1402"${slot[0]==='p'?' loading="lazy"':''}>`}
// A packshot that fails to load becomes a neutral tile with the product name (same slot, size and accessible name).
addEventListener('error',e=>{const i=e.target;if(!(i instanceof HTMLImageElement)||!i.matches('.rybex-frame img[data-product]'))return;const pi=+i.dataset.product,f=document.createElement('span');
 f.className='rf-ph';f.setAttribute('role','img');f.setAttribute('aria-label',i.alt);f.dataset.slot=i.dataset.slot;f.dataset.product=pi;f.dataset.failed='true';f.textContent=T(PRODUCTS[pi][0],PRODUCTS[pi][1]);i.replaceWith(f)},true);
function rybexChrome(page,inner){const R=RYBEX_SITE(),back=(id,cls)=>`<button type="button" class="btn btn-sm rf-back${cls}"${id?` id="${id}"`:''} aria-label="${R.back}">${ic('arrow-left')}<span class="t">${R.back}</span></button>`;
 return`<div class="rybex-frame" data-page="${page}"><div class="rf-chrome sym-bar"><span class="sym-tag">${ic('globe')}${T('rybex.example — symulacja strony firmowej')}</span><span class="sym-addr" data-addr>rybex.example/${R.addr[page]}</span>${back('backToWs','')}</div><div class="rf-head"><button type="button" class="rf-logo" data-rp="home" aria-label="${R.logo}">${RYBEX_FISH}<span><strong>Rybex</strong><small>${R.tagline}</small></span></button>
 <button type="button" class="rf-toggle" aria-expanded="false" aria-controls="rfMenu">${ic('menu')}${R.menuBtn}</button>
 <nav aria-label="${R.menuLabel}" class="rf-navwrap"><ul class="rf-menu" id="rfMenu">${RYBEX_PAGES.map(k=>`<li><button type="button" data-rp="${k}"${k===page?' class="on" aria-current="page"':''}>${R.menu[k]}</button></li>`).join('')}</ul></nav></div>
 <div class="rf-page">${inner}</div>
 <footer class="rf-foot"><span class="rf-foot-act">${page!=='intranet'?`<button type="button" class="btn btn-sm rf-staff" id="rfStaff" data-rp="intranet">${ic('id-card')}${R.staff}</button>`:''}${back('',' rf-back-foot')}</span></footer></div>`}
function rybexHome(R){const h=R.home;return`<div class="rf-hero"><div><h2>Rybex</h2><p class="rf-lead">${h.lead}</p>${h.p.map(x=>`<p>${x}</p>`).join('')}</div><div class="rf-hero-pic">${rybexHeroImg()}</div></div>
 <div class="rf-teaser"><p><b>${h.news[0]}</b> ${h.news[1]} <button type="button" class="rf-link" data-rp="news">${h.news[2]}</button></p></div>
 <div class="rf-blk"><h2>${h.prods}</h2>${rybexProdGrid(false)}</div>`}
function rybexProdGrid(full){const R=RYBEX_SITE();return`<ul class="rf-prods">${PRODUCTS.map((p,i)=>`<li class="rf-prod">${rybexImg('p'+i,i)}<h3 class="rf-pname">${T(p[0],p[1])}</h3></li>`).join('')}</ul>`}
function rybexAbout(R){return`<div class="rf-blk rf-text"><h2>${R.about.h}</h2>${R.about.p.map(x=>`<p>${x}</p>`).join('')}</div>`}
function rybexProducts(R){return`<div class="rf-blk"><h2>${R.products.h}</h2><p class="rf-intro">${R.products.lead}</p>${rybexProdGrid(true)}</div>`}
function rybexQuality(R){const q=R.quality,li=langIx();return`<div class="rf-blk rf-text"><h2>${q.h}</h2>${q.p.map(x=>`<p>${x}</p>`).join('')}<h3>${q.docs}</h3><ul class="rf-docs">${DOCS.filter(d=>d.id.startsWith('PROCES')).map(d=>`<li><button type="button" class="rf-link" data-doc="${d.id}">${ic('file-text')}${d.id} – ${d.t[li]}</button></li>`).join('')}</ul><p><button type="button" class="btn-ghost btn-sm" data-lab="rag">${ic('message-square')}${q.rag}</button></p></div>`}
function rybexNews(R){const n=R.news,s=STORY(),nx=pathState(team()).next,row=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;return`<div class="rf-art"><div><p class="rf-crumbs"><button type="button" class="rf-link" data-rp="home">${R.menu.home}</button> / ${R.menu.news}</p><p class="rf-date">${s.date}</p><h2>${n.h}</h2><div class="rf-body">${n.p.map(x=>`<p>${x}</p>`).join('')}</div>
 <p class="row mt"><button type="button" class="btn rf-back" id="newsNext">${ic('arrow-right')}${nx&&nx.id!=='join'?`${T('Przeczytane – dalej','Read – next')}: ${esc(nx.label)}`:R.back}</button></p></div>
 <aside class="rf-facts"><h3>${n.facts}</h3><dl>${row(T('Produkt'),T(...PRODUCTS[s.product].slice(0,2)))}${row(T('Partia'),s.lot)}${row(T('Data'),s.date)}</dl></aside></div>`}
function rybexCareer(R){const c=R.career,nm2=team().name.trim()||teamLabel(S.team);return`<div class="rf-blk rf-text"><h2>${c.h}</h2><article class="rf-job"><p class="rf-tag">${c.tag}</p><h3>${c.title}</h3><p>${c.p[0]} <b data-team>${esc(nm2)}</b>.</p><p>${c.p[1]}</p></article></div>`}
// Contact form draft: transient (never team state), kept across re-renders such as a language switch; reset on a team switch.
function rcState(){if(!X.rc||X.rc.team!==S.team)X.rc={team:S.team,product:STORY().product,cat:'',text:'',sent:false};return X.rc}
function rybexContact(R){const c=R.contact,st=rcState(),li=langIx();
 const body=st.sent?`<div class="rc-done" id="rcDone" role="status"><p><b>${c.done}</b></p><p>${c.doneP}</p><p class="row"><button type="button" class="btn-ghost btn-sm" id="rcAgain">${c.again}</button></p></div>`
 :`<form id="rcForm" class="rc-form" novalidate><div class="rc-row"><div class="field"><label for="rcProduct">${c.product}</label><select id="rcProduct" class="input">${PRODUCTS.map((p,i)=>`<option value="${i}"${i===st.product?' selected':''}>${T(p[0],p[1])}</option>`).join('')}</select></div><div class="field"><label for="rcCat">${c.cat}</label><select id="rcCat" class="input"><option value="">${c.catPick}</option>${CK.map(k=>`<option value="${k}"${k===st.cat?' selected':''}>${CAT[k][li]}</option>`).join('')}</select></div></div>
 <div class="field"><label for="rcText">${c.text}</label><textarea id="rcText" class="input" rows="6" maxlength="${INBOX_TEXT}" aria-describedby="rcHint">${esc(st.text)}</textarea><p class="hint" id="rcHint">${c.hint}</p></div><p class="rc-err" id="rcErr" role="alert"></p><p><button type="submit" class="btn" id="rcSend">${ic('send')}${c.send}</button></p></form>`;
 return`<div class="rf-blk rf-text"><h2>${c.h}</h2><p>${c.lead}</p>${body}</div>`}
// The web-form inbox is display-only: it is never sent to a model.
const INBOX_MAX=20,INBOX_TEXT=2000;
function bindContact(R){const c=R.contact,st=rcState(),f=$('#rcForm');
 if(!f){$('#rcAgain').onclick=()=>{st.sent=false;render();const e=$('#rcText');if(e)e.focus()};return}
 $('#rcProduct').onchange=e=>{st.product=+e.target.value};$('#rcCat').onchange=e=>{st.cat=e.target.value};
 $('#rcText').oninput=e=>{const v=e.target.value;if(v.length>INBOX_TEXT)e.target.value=v.slice(0,INBOX_TEXT);st.text=e.target.value};
 f.onsubmit=e=>{e.preventDefault();const txt=st.text.trim(),ok=Object.hasOwn(CAT,st.cat);if(!ok||!txt){$('#rcErr').textContent=ok?c.errText:c.errCat;$(ok?'#rcText':'#rcCat').focus();return}
  const t=team(),pi=Number.isInteger(st.product)&&st.product>=0&&st.product<PRODUCTS.length?st.product:0;t.inbox.push({id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:new Date().toISOString(),product:pi,cat:st.cat,text:txt.slice(0,INBOX_TEXT)});
  if(t.inbox.length>INBOX_MAX)t.inbox.splice(0,t.inbox.length-INBOX_MAX);t.site.contactSent=true;save();Object.assign(st,{cat:'',text:'',sent:true});render();const d=$('#rcDone');if(d){d.setAttribute('tabindex','-1');d.focus()}}}
const initials=n=>n.split(' ').map(w=>w[0]).join('');
function rybexIntranet(R){const I=R.intranet,P=PERSONAS(),M=trMeta(),t=team(),li=langIx(),n=t.inbox.length;
 return`<div class="ri-top"><h2>${I.h}</h2><p>${I.hello} <b data-team>${esc(t.name.trim()||T(`nr ${S.team}`,`no. ${S.team}`))}</b>. ${I.note}</p></div>
 <div class="ri-grid"><section aria-labelledby="riQ"><h3 id="riQ">${I.queue}</h3><ul class="ri-queue">${I.cases.map(([who,k,txt])=>`<li data-case="${k}"><p class="ri-who">${P[who].name}<span> · ${P[who].role}</span></p><p>${txt}</p><button type="button" class="rf-link" data-lab="${k}">${ic(M[k].ic)}${M[k].title}</button></li>`).join('')}</ul></section>
 <div class="ri-side"><section class="ri-box" aria-labelledby="riD"><h3 id="riD">${I.docs}</h3><ul class="rf-docs">${DOCS.filter(d=>!/^(OLD|PROJ|EMPTY|BROKEN)-/.test(d.id)).map(d=>`<li><button type="button" class="rf-link" data-doc="${d.id}">${ic('file-text')}${d.id} – ${d.t[li]}</button></li>`).join('')}</ul><p><button type="button" class="btn-ghost btn-sm" data-lab="rag">${ic('message-square')}${I.rag}</button></p></section>
 <section class="ri-box" aria-labelledby="riI"><h3 id="riI">${I.inbox}</h3><p data-inbox="${n}"><b>${n}</b> ${plural(n,['zgłoszenie','zgłoszenia','zgłoszeń'],['report','reports'])}</p><p class="row"><button type="button" class="rf-link" data-rp="contact">${I.form}</button></p></section></div></div>
 <div class="rf-blk"><h2>${I.people}</h2><div class="ri-people">${Object.entries(P).map(([id,p])=>`<article class="persona-card" data-persona="${id}"><div class="pc-head"><span class="pc-av" aria-hidden="true">${initials(p.name)}</span><div><h3>${p.name}</h3><p class="pc-role">${p.role}</p></div></div><p class="pc-bio">${p.bio}</p><blockquote><p>${Object.values(p.quotes)[0]}</p></blockquote></article>`).join('')}</div></div>`}
// People of the plant (spec 4.21). Quotes are shown on screen only: never in model requests or exports.
function PERSONAS(){return{
 hanna:{name:'Hanna Marek',role:T('dyrektor zakładu'),bio:T('Pilnuje produkcji i obiecuje sieciom terminowość. W notatce mówi wprost o zwrocie partii i o tym, że potrzebuje uczciwej odpowiedzi, a nie „ładnego wyniku”.'),
  quotes:{brief:T('„Nie wdrażamy asystenta, który pewnym tonem poda pracownikowi nieaktualną procedurę. Pokażcie mi, gdzie się myli.”'),
   go_live:T('„Zanim cokolwiek stanie przy linii, chcę wiedzieć, kto ją zatrzymuje, kiedy system się pomyli, i kto za to odpowiada na nocnej zmianie.”'),
   report:T('„Na Wasz raport mam dziesięć minut. Powiedzcie mi, co działa, gdzie się myli i czy możemy to bezpiecznie sprawdzić na jednej linii.”')}},
 piotr:{name:'Piotr Zielak',role:T('kierownik ds. jakości i bezpieczeństwa żywności'),bio:T('Właściciel procedur kontroli szwu (PROCES-01) i wstrzymania partii (PROCES-06) oraz numerów partii; jego dział prowadzi też sterylizację, etykietowanie, mycie linii i przyjęcie surowca. Tłumaczy, czemu kod partii i szew puszki to sprawa identyfikowalności, a nie wyglądu etykiety.'),
  quotes:{data_limits:T('„Jeśli kamera przepuści nieczytelny kod, tracimy ślad partii. Jeśli zatrzyma każdą puszkę z odblaskiem, staniemy. Musicie pokazać oba błędy.”'),
   data_rag:T('„W archiwum leży stara wersja kontroli szwu. Jeśli asystent ją poda, zmiana będzie kontrolować szew za rzadko – i nikt nie zauważy, że to nie ta wersja.”')}},
 magda:{name:'Magda Kruk',role:T('obsługa reklamacji i klienta'),bio:T('Codziennie czyta skrzynkę reklamacji i odpisuje klientom. Wie, że jedno zgłoszenie często opisuje naraz wgniecioną puszkę, spóźnioną dostawę i dziwny zapach.'),
  quotes:{rag:T('„Klienci pytają, ile czekają na odpowiedź i do jakiej kwoty mogę sama zwrócić pieniądze. Jeśli asystent poda mi numer procedury, sprawdzę to w minutę – bez numeru mu nie uwierzę.”','“Customers ask how long they wait for an answer and up to what amount I can refund them myself. If the assistant gives me the procedure number, I check it in a minute – without the number I will not believe it.”')}},
 marek:{name:'Marek Lis',role:T('IT i ochrona danych (RODO)'),bio:T('Odpowiada za systemy zakładu i za to, dokąd trafiają dane. Zanim cokolwiek wyjdzie do zewnętrznej usługi, pyta, czy są tam imiona, adresy albo numery telefonów klientów.'),
  quotes:{privacy:T('„Reklamacja to często imię, nazwisko i adres. Zanim wyślecie ją do modelu w chmurze, pokażcie mi, co z niej wycinacie i gdzie to potem leży.”'),
   privacy_rag:T('„Procedury to nie dane klientów, ale pytania pracowników mogą zawierać nazwiska. Zanim cokolwiek wyjdzie do modelu w chmurze, pokażcie mi, co wysyłacie i gdzie to potem leży.”'),
   privacy_line:T('„Zanim cokolwiek wyjdzie poza zakład, chcę wiedzieć, jakie dane wysyłacie, kto je widzi i gdzie potem leżą.”')}},
 anna:{name:'Anna Bór',role:T('utrzymanie ruchu – zamykarka i retorta'),bio:T('Prowadzi przeglądy zamykarki i retorty i jako pierwsza słyszy, że maszyna pracuje inaczej. Każdy postój linii zapisuje w dzienniku i wie, ile kosztuje godzina przestoju.'),
  quotes:{rag:T('„Na nocnej zmianie nikt mi nie powie, od jakich drgań zatrzymać zamykarkę. Jeśli asystent poda zły próg z PROCES-05, maszyna pracuje dalej – albo staje bez powodu.”','“On the night shift nobody can tell me at what vibration to stop the seamer. If the assistant gives the wrong PROCES-05 threshold, the machine keeps running – or stops for no reason.”')}}}}
// A persona's comment for one workshop screen; nothing when the persona has no quote for that slot.
// Quotes that follow the team's task: the data page and the architecture page (persona walk, round 2).
const TRACK_QUOTES={data:{rag:['piotr','data_rag']},arch:{rag:['marek','privacy_rag']}};
const trackQuote=pg=>{const q=TRACK_QUOTES[pg].rag;return q?personaQuote(...q):''};
function personaQuote(id,slot){const P=PERSONAS(),p=Object.hasOwn(P,id)?P[id]:null;if(!p||!Object.hasOwn(p.quotes,slot))return'';return personaSay(id,p.quotes[slot],slot)}
// The same signed figure for any text a persona brings (a quote slot or a risk card's situation).
function personaSay(id,text,slot=''){const P=PERSONAS(),p=Object.hasOwn(P,id)?P[id]:null;if(!p)return'';
 return`<figure class="persona" data-persona="${id}"${slot?` data-slot="${slot}"`:''}><span class="ps-av" aria-hidden="true">${initials(p.name)}</span><div><blockquote><p>${text}</p></blockquote><figcaption><b>${p.name}</b>, ${p.role}</figcaption></div></figure>`}
function rybexBack(){const f=siteFrom;siteFrom=null;if(f&&f.v!=='rybex'&&NAV.some(n=>n[0]===f.v))return go(f.v,f.v==='demos'||f.v==='lab'?f.sub:undefined);const s=pathState(team()).next;if(s&&s.id==='data'&&team().track&&!AIS.run)FSEL=TRACK_FILE[team().track];go(...(s?s.go:['home']))}
function vRybex(){const pg=RYBEX_PAGES.includes(S.sub.rybex)?S.sub.rybex:'home',R=RYBEX_SITE();
 mainEl.innerHTML=pageHead(R.title,R.intro)+`<div class="wrap" style="margin-top:12px">${noActionNote(T('Tu tylko czytacie: na stronie firmy niczego nie wypełniacie. Przeczytajcie aktualność o zwrocie partii – krok zalicza się po jej otwarciu.','Here you only read: there is nothing to fill in on the company site. Read the news about the returned batch – the step counts once it is open.'),T('Reszta strony (produkty, jakość, intranet) jest dla ciekawych.','The rest of the site (products, quality, intranet) is for the curious.'))}</div><div class="rf-stage">${rybexChrome(pg,({home:rybexHome,about:rybexAbout,products:rybexProducts,quality:rybexQuality,news:rybexNews,contact:rybexContact,career:rybexCareer,intranet:rybexIntranet})[pg](R))}</div>`;
 if(pg==='contact')bindContact(R);
 const fr=$('.rybex-frame',mainEl);
 $$('[data-rp]',fr).forEach(b=>b.onclick=()=>{const k=b.dataset.rp;go('rybex',k);const f=$('.rybex-frame');if(!f||f.dataset.page!==k)return;const h=$('.rf-page h2',f);if(f.getBoundingClientRect().top<0)f.scrollIntoView({block:'start'});h.setAttribute('tabindex','-1');h.focus({preventScroll:true})});
 $$('[data-lab]',fr).forEach(b=>b.onclick=()=>go('lab',b.dataset.lab));
 $$('[data-doc]',fr).forEach(b=>b.onclick=()=>guardRun(()=>{FSEL=b.dataset.doc+'.md';go('data')}));
 $$('.rf-back',fr).forEach(b=>b.onclick=rybexBack);
 const tg=$('.rf-toggle',fr);tg.onclick=()=>{const o=$('#rfMenu').classList.toggle('open');tg.setAttribute('aria-expanded',String(o))}}

function vData(){const F=FILES(),t=team(),el=F.flatMap(g=>g.f).find(f=>f[0]===FSEL)||F[0].f[0];
 mainEl.innerHTML=pageHead(`${T('Folder zespołu')} – ${esc(t.name||T('Zespół')+' '+S.team)}`,T('Opis projektu, dokumenty firmy, z których powstaje baza wiedzy, i wyniki zespołu. Otwórzcie dowolną procedurę i przeczytajcie kartę danych. Plik możecie pobrać – nie jest potrzebny dalej, laboratorium ma te dokumenty.','The project description, the company documents the knowledge base is built from, and the team’s results. Open any procedure and read the data card. You can download a file – you will not need it later, the lab has these documents.'))+`<div class="wrap" style="margin-top:12px">${noActionNote(T('To audyt dokumentów: sprawdzacie, ile danych ma firma i gdzie one leżą – jakie są procedury, instrukcje i notatki, w jakich plikach i w jakim stanie (obok obowiązujących są projekty, stare wersje, puste i uszkodzone pliki). Niczego tu nie zaznaczacie ani nie zmieniacie – krok zalicza się sam po otwarciu tej strony.','This is a document audit: you check how much data the company has and where it lives – which procedures, instructions and notes there are, in which files and in what state (next to the ones in force there are drafts, old versions, empty and broken files). You do not select or change anything here – the step counts as soon as this page is open.'),T('Dokumenty do bazy wybierzecie później, w laboratorium (stacja 2 „Dane”).','You pick the documents for the base later, in the lab (station 2 “Data”).'))}</div>`
 +`<section class="sec"><h2 class="sr-only">${T('Pliki zespołu')}</h2><div class="wrap"><div class="folder"><div class="card"><div class="card-body" style="padding:12px"><div class="tree">${F.map(g=>`<div class="dir">${ic('folder')}${g.d}/</div>${g.f.map(f=>`<button type="button" class="${FSEL===f[0]?'on':''}" data-f="${esc(f[0])}" data-k="${f[1]}" ${FSEL===f[0]?'aria-current="true"':''}>${ic(f[1]==='svg'?'network':'file-text')}<span class="tree-name">${f[0]}</span>${trackFileOk(t.track,f[0])&&!String(f[1]).startsWith('doc:')?`<span class="edu-chip tone-ink task-chip">${T('wasze zadanie')}</span>`:''}</button>`).join('')}`).join('')}</div></div></div><div id="viewer" style="min-width:0;display:grid;gap:18px"></div></div></div></section>`;
 $$('.tree button').forEach(e=>e.onclick=()=>{FSEL=e.dataset.f;save();vData();icons(mainEl);const b=$(`.tree button[data-f="${CSS.escape(FSEL)}"]`);if(b)b.focus()});
 renderDataViewer(el[0],$('#viewer'));
 // The data step counts only when the team's own file is on screen (every track file is shown with its data card).
 if(!t.seen.data&&!S.example){t.seen.data=true;save();renderPathBar()}}
// One file of the team folder with its data card, downloads and inspector, drawn into root (the data view's #viewer, or a
// room's data station).
function renderDataViewer(file,root){const el=FILES().flatMap(g=>g.f).find(f=>f[0]===file)||FILES()[0].f[0];
 const k=el[1],v=root,dlBtn=(txt,id='dlb',alt)=>`<button type="button" class="${alt?'btn-ghost':'btn'}" id="${id}">${ic('download')}${txt}</button>`;
 if(k==='md'){v.innerHTML=card('file-text',el[0],`<pre class="tall">${esc(briefMD())}</pre>`,{tone:'stone',foot:dlBtn(T('Pobierz'))});$('#dlb',v).onclick=()=>dl('project_description.md',briefMD())}
 else if(k.startsWith('doc:')){const d=DOCS.find(x=>x.id===k.slice(4)),i=langIx(),txt=`# ${DOC_NAME(d.id)}\n\n`+(d.p[i].length?d.p[i].map((p,n)=>`§${n+1} ${p}`).join('\n\n'):T('(plik jest pusty)','(the file is empty)'));v.innerHTML=dataCard('doc')+trackQuote('data')+card('file-text',esc(DOC_NAME(d.id)),`<pre>${esc(txt)}</pre>`,{tone:'blue',foot:dlBtn(T('Pobierz'))});$('#dlb',v).onclick=()=>dl(DOC_NAME(d.id)+'.txt',txt)}
 else if(k==='log'){v.innerHTML=card('notebook-pen','team_log.md',`<pre class="tall">${esc(logMD())}</pre>`,{tone:'stone',foot:dlBtn(T('Pobierz'))});$('#dlb',v).onclick=()=>dl('team_log.md',logMD())}
 else{const s=archSVG();v.innerHTML=card('network','architecture.svg',s?`<div class="diagram" style="--dw:${archWidth()}px">${s}</div>`:`<p>${T('Brak schematu – zbudujcie go w zakładce Architektura.')}</p>`,{tone:'stone',foot:s?dlBtn(T('Pobierz SVG')):`<button type="button" class="btn-ghost" data-go="arch">${T('Przejdźcie do Architektury')}</button>`});if(s)$('#dlb',v).onclick=()=>dl('architecture.svg',s,'image/svg+xml');else $('[data-go]',v).onclick=()=>go('arch')}
}

function openDocModal(docId,par){const d=DOCS.find(x=>x.id===docId);if(!d)return;const li=langIx(),ps=d.p[li],hi=new Set(String(par||'').split(/[–-]/).map(n=>parseInt(n,10)).filter(n=>n>=1));
 if(hi.size===2){const[a,b]=[...hi];for(let n=a;n<=b;n++)hi.add(n)}
 const body=ps.length?ps.map((p,n)=>`<p class="doc-p${hi.has(n+1)?' hi':''}"><b>§${n+1}</b> ${esc(p)}</p>`).join(''):`<p class="hint">${T('(plik jest pusty)','(the file is empty)')}</p>`;
 inspEl.innerHTML=`<div class="card" style="box-shadow:none;border:0"><div class="card-head"><span class="tile-h">${badge('file-text',DOC_ARCHIVED(d.id)?'red':'blue')}<h3 id="inspTitle">${esc(DOC_NAME(d.id))}</h3></span><button type="button" class="btn-ghost btn-sm" id="inspClose">${ic('x')}${T('Zamknij')}</button></div><div class="card-body"><div class="doc-modal">${body}</div></div><div class="card-foot"><button type="button" class="btn-ghost btn-sm" id="inspOpenData">${ic('folder-open')}${T('Otwórz w folderze Dane','Open in Data folder')}</button></div></div>`;
 $('#inspClose').onclick=()=>inspEl.close();$('#inspOpenData').onclick=()=>{inspEl.close();FSEL=DOC_NAME(d.id);go('data')};
 icons(inspEl);if(!inspEl.open)inspEl.showModal();const hp=$('.doc-p.hi',inspEl);if(hp)hp.scrollIntoView({block:'center'});$('#inspClose').focus()}
function openDataCardModal(track){const key={rag:'doc'}[track];if(!key)return;
 inspEl.innerHTML=`<div class="card" style="box-shadow:none;border:0"><div class="card-head"><span class="tile-h">${badge('database',TONE[track]||'blue')}<h3 id="inspTitle">${T('Karta zbioru danych')} – ${esc(trMeta()[track].title)}</h3></span><button type="button" class="btn-ghost btn-sm" id="inspClose">${ic('x')}${T('Zamknij')}</button></div><div class="card-body">${dataCard(key)}</div><div class="card-foot"><button type="button" class="btn-ghost btn-sm" id="inspOpenData">${ic('folder-open')}${T('Otwórz pełne dane w folderze','Open full data in folder')}</button></div></div>`;
 $('#inspClose').onclick=()=>inspEl.close();$('#inspOpenData').onclick=()=>{inspEl.close();FSEL=TRACK_FILE[track];go('data')};
 icons(inspEl);if(!inspEl.open)inspEl.showModal();$('#inspClose').focus()}
// The photo up close with its label (hidden for the final-test photos until the evaluation) and steps to the neighbouring photos.

