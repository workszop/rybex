// js/data.js - Workshop data: sections and story, products, company site pages, complaint categories (contact form) and the knowledge-assistant corpus.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
function gauss(r){return Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r())}
// Seeded random numbers for the generators below (mulberry32).
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// ─── Constants ───
const APP_ID='rybex-ai-workshop',STORE_KEY='rybexws',FILE_VERSION=3,TEAM_COUNT=8,MIN_EXPERIMENTS=3,PREVIEW_ROWS=40,TOAST_MS=8000,TOAST_ACTION_MS=20000,WEAK_SIM=.35,FONT_WAIT_MS=1500;
const TONE={rag:'blue'};
const INK='#1C1917',INK3='#625B53',LINE='#E0DBD3',PAPER='#FFFFFF',BLUE='#177AA8',GRAPE='#7A5AC2',GREEN='#078342',RED='#C92823',BERRY='#C6478B',YELLOW='#FFD500';

/* ================= content: brief sections ================= */
const SEC=()=>[
{id:1,t:T('Jak system wykonuje zadanie'),items:[
 T('Wejście: jakie dane system otrzymuje'),
 T('Przetwarzanie: jak dane są przetwarzane'),
 T('Wyjście: jaki wynik trafia do użytkownika')]},
{id:2,t:T('Dane'),items:[
 T('Rodzaj i format danych (zdjęcia, dokumenty, sprzedaż, czujniki)'),
 T('Źródła danych i sposób ich pozyskania'),
 T('Przygotowanie: czyszczenie, uzupełnianie, oznaczanie, przekształcanie'),
 T('Podział na dane do budowy i niezależnego testowania'),
 T('Ograniczenia zbioru (mało przykładów, braki, nierówna reprezentacja) i zgodność danych zastępczych z warunkami Rybex')]},
{id:3,t:T('Technologia i architektura'),items:[
 T('Model lub metoda AI wraz z uzasadnieniem'),
 T('Biblioteki, narzędzia, środowisko wykonawcze'),
 T('Infrastruktura: lokalna / chmurowa / hybrydowa'),
 T('Przechowywanie i przetwarzanie danych'),
 T('Interfejs użytkownika i integracje'),
 T('Schemat blokowy architektury (źródło → komponenty → wynik)')]},
{id:4,t:T('Prototyp i przebieg prac'),items:[
 T('Działający prototyp, który wykonuje główną funkcję'),
 T('Instrukcja uruchomienia'),
 T('Przeprowadzone eksperymenty i decyzje projektowe'),
 T('Zasoby, czas i koszt (jeśli model trenowano lub dostrajano)')]},
{id:5,t:T('Ocena działania'),items:[
 T('Miary dobrane do zadania (P/R/F1, błąd prognozy, poprawność odpowiedzi, czas, koszt)'),
 T('Przykłady poprawnego działania i błędów'),
 T('Ograniczenia rozwiązania i wnioski')]},
{id:6,t:T('Rezultaty części technologicznej'),items:[
 T('Dokumentacja danych, technologii i architektury'),
 T('Prototyp wraz z instrukcją uruchomienia'),
 T('Wyniki testów i analiza błędów'),
 T('Szacunek zasobów i kosztów technicznych'),
 T('Dalsze prace: integracje, monitorowanie jakości, utrzymanie')]}];

const SEC_ICONS=['target','database','network','flask-conical','gauge','package-check'],SEC_TONES=['grape','blue','yellow','green','ink','stone'];
const checkProgress=t=>{let done=0,tot=0;SEC().forEach(s=>s.items.forEach((_,n)=>{tot++;if(t.checks[s.id+'.'+n])done++}));return{done,tot}};

const LOT='RYB-261031-L2';
// The incident behind the whole workshop: one source for the batch, the product and the memo's date and addressee.
const STORY=()=>({lot:LOT,product:0,date:T('3 listopada 2026'),to:T('nowy zespół ds. rozwiązań AI')});
const PRODUCTS=[['Szprot w oleju','Sprat in oil',120],['Makrela w pomidorach','Mackerel in tomato',90],['Śledź po kaszubsku','Herring Kashubian style',70],['Tuńczyk w sosie własnym','Tuna in own sauce',60]];
// Company site pages (route #/rybex/<page>); keys stay English, the address bar shows the Polish slugs.
const RYBEX_PAGES=['home','about','products','quality','news','contact','career','intranet'];
const CAT={damage:['Uszkodzenie puszki','Damaged can'],label:['Etykieta i oznaczenia','Label and markings'],quality:['Jakość produktu','Product quality'],delivery:['Dostawa / faktura','Delivery / invoice'],smell:['Zapach / świeżość','Smell / freshness']};
const CK=Object.keys(CAT);

// Knowledge-assistant corpus: current procedures, a workstation instruction, a quality FAQ, a change memo and one archived procedure version (ARCH-01)
// Kept in folder (alphabetical) order: the TF-IDF search gives ties to the earlier document, so reordering changes the results
