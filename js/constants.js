// js/constants.js - Constants: RAG questions, briefs, navigation, file list, cards, keyword lists, lanes, presets, AI defaults and shots.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
const RQ=[
 {q:['W jakiej temperaturze sterylizuje się puszki 170 g?','At what temperature are 170 g cans sterilized?'],doc:'PROCES-02',type:'direct',ok:/121/},
 {q:['Jak gorąco ma być w autoklawie?','How hot should the autoclave get?'],doc:'PROCES-02',type:'para',ok:/121/},
 {q:['Co ile minut kontroluje się szew puszki?','How often is the can seam inspected?'],doc:'PROCES-01',type:'version',ok:/co 30 min|every 30 min/i,bad:/60 min/i},
 {q:['Ile minut sterylizuje się puszki 300 g?','For how many minutes are 300 g cans sterilized?'],doc:'PROCES-02',type:'context',ok:/55 min/,bad:/40 min/,alt:/170 ?g/i},
 {q:['Klient zgłasza wybrzuszoną puszkę. Ile mam czasu na przekazanie sprawy i co dzieje się z partią?','A customer reports a bulging can. How much time do I have to pass the case on, and what happens to the batch?'],doc:['PROCES-04','PROCES-06'],type:'multi',ok:[/24 godz|24 hours/i,/wstrzym|hold|held/i]},
 {q:['Co ile zmieniać rękawiczki?','How often do I swap gloves?'],doc:'PROCES-07',type:'para',ok:/co 2 godzin|every 2 hours/i},
 {q:['Jaki format ma kod partii?','What is the batch code format?'],doc:'PROCES-03',type:'direct',ok:/RYB-(RRMMDD|YYMMDD)/i},
 {q:['Co ile godzin smaruje się zamykarkę?','How often is the seamer lubricated?'],doc:'PROCES-05',type:'direct',ok:/\b8 godzin|\b8 hours/i},
 {q:['O ile milimetrów może być przesunięta etykieta?','How far may the label be shifted from the can axis?'],doc:'PROCES-03',type:'direct',ok:/2 mm/},
 {q:['W ciągu ilu dni odpowiadamy na reklamację?','Within how many days is a complaint answered?'],doc:'PROCES-04',type:'direct',ok:/14 dni|14 days/i},
 {q:['Powyżej jakich drgań konieczny jest natychmiastowy przegląd maszyny?','Above what vibration must the machine be inspected immediately?'],doc:'PROCES-05',type:'direct',ok:/(powyżej|ponad|przekrocz\S*) 4 mm\/s|(above|over|exceed\S*) 4 mm\/s/i},
 {q:['Ile ma stygnąć puszka w retorcie?','How long do cans cool down in the retort?'],doc:'PROCES-02',type:'para',ok:/20 min/},
 {q:['Klient pisze, że ryba śmierdzi. Komu to dać i jak szybko?','A customer writes that the fish stinks. Who gets it and how fast?'],doc:'PROCES-04',type:'para',ok:[/24 godz|24 hours/i,/jakości|quality/i]},
 {q:['Kod na puszce się rozmazał, co z taką puszką?','The code on a can is smudged, what happens to that can?'],doc:'PROCES-03',type:'para',ok:/ponown\w* (o|ze)?znakow|(o|ze)?znakow\w* ponown|re-?mark(ed|ing)|marked again/i},
 {q:['Ile dekli ma zostać w magazynku, zanim dołożę nowe?','How many lids should be left in the magazine before I top it up?'],doc:'INSTR-01',type:'para',ok:/jedna czwarta|jednej czwartej|one quarter/i},
 {q:['Puszka spadła na ziemię. Mogę ją wrzucić z powrotem na taśmę?','A can dropped on the ground. Can I throw it back on the belt?'],doc:'FAQ-01',type:'para',ok:/odpad|wyrzuc|waste|\bbin\b|discard|thrown? away/i,bad:/^\s*(tak|yes)(?![\p{L}])/iu},
 {q:['Jak długo ważna jest konserwa w pomidorach?','How long is a can in tomato sauce good for?'],doc:'PROCES-03',type:'para',ok:/24 mies|24 months/i},
 {q:['Po ilu puszkach zmieniamy rolki?','How many cans until the rollers are replaced?'],doc:'PROCES-05',type:'para',ok:/500/},
 {q:['Czyj podpis zwalnia wstrzymaną partię?','Whose signature releases a held batch?'],doc:'PROCES-06',type:'para',ok:/kierownik\w* (działu )?jakości|quality (department )?manager|head of quality|manager of the quality department/i},
 {q:['Do jakiej kwoty mogę sama zatwierdzić zwrot?','Up to what amount can I approve a refund myself?'],doc:'PROCES-04',type:'para',ok:/200 zł/},
 {q:['Ile kosze mają stać na suszeniu?','How long does a basket stay in drying?'],doc:'PROCES-02',type:'para',ok:/\b6 godzin|\b6 hours/i},
 {q:['Jak często wykonuje się rozbiórkę szwu?','How often is a seam teardown done?'],doc:'PROCES-01',type:'version',ok:/\b4 godz|\b4 hours/i,bad:/raz na zmian|once per shift|once a shift/i,alt:/brygadzist|podpis|potwierdz|kontrol|foreman|sign|confirm/i},
 {q:['Jak długo przechowuje się karty kontrolne szwu?','How long are seam control cards kept?'],doc:'PROCES-01',type:'version',ok:/3 lat|3 years/i,bad:/2 lat|2 years/i},
 {q:['Jaka grubość szwu jest dopuszczalna?','What seam thickness is acceptable?'],doc:'PROCES-01',type:'version',ok:/1,15|1\.15/,bad:/1,20|1\.20/},
 {q:['Ile minut spłukiwać linię po sosie musztardowym?','For how many minutes is the line rinsed after mustard sauce?'],doc:'PROCES-07',type:'context',ok:/25 min/,bad:/10 min/,alt:/pian|alkalicz|foam|alkaline/i},
 {q:['Jaką temperaturę musi mieć ryba mrożona przy przyjęciu?','What temperature must frozen fish have on receipt?'],doc:'PROCES-08',type:'context',ok:/(?:[-−–]|minus ?)\s?18 ?°C/i,bad:/\b0 ?°?C? ?(?:do|to|[-–−]) ?2(?!\d)/i,alt:/śwież|w lodzie|na lodzie|fresh|on ice/i},
 {q:['Z jaką prędkością pracuje zamykarka po przezbrojeniu?','At what speed is the seamer run after a changeover?'],doc:'INSTR-01',type:'context',ok:/120/,bad:/300/,alt:/zwykl|normaln|standardow|normal|usual|standard/i},
 {q:['Po zaniku prądu w retorcie: ile razy wolno powtórzyć cykl i na jakim formularzu zwalnia się potem partię?','After a power cut in the retort: how many times may the cycle be repeated, and on which form is the batch released afterwards?'],doc:['PROCES-02','PROCES-06'],type:'multi',ok:[/tylko raz|jeden raz|jednokrotn|only once|one time/i,/F-12/i]},
 {q:['Ile dni mamy na odpowiedź na reklamację i jak długo zakład trzyma próbkę archiwalną z partii?','How many days do we have to answer a complaint, and how long does the plant keep the retention sample of a batch?'],doc:['PROCES-04','PROCES-06'],type:'multi',ok:[/14 dni|14 days/i,/3 mies|3 months|three months|trzy mies/i]},
 {q:['Kto przezbraja zamykarkę i co ile minut kontroluje się potem szew?','Who does a seamer changeover, and how often is the seam inspected afterwards?'],doc:['INSTR-01','PROCES-01'],type:'multi',ok:[/mechanik|mechanic/i,/10 min/]},
 {q:['Ile kosztuje puszka?','How much does a can cost?'],type:'oos',oos:1},
 {q:['Jaka jest pogoda w Warszawie?','What is the weather in Warsaw?'],type:'oos',oos:1},
 {q:['Kto jest prezesem Rybex?','Who is the CEO of Rybex?'],type:'oos',oos:1},
 {q:['Ile dni urlopu ma operator zamykarki?','How many days of leave does a seamer operator get?'],type:'oos',oos:1},
 {q:['Ile kosztuje godzina postoju linii 2?','How much does an hour of downtime on line 2 cost?'],type:'oos',oos:1},
 {q:['Jaka jest premia za pracę na nocnej zmianie?','What is the bonus for working the night shift?'],type:'oos',oos:1},
  // Longer questions, as workers really ask: a situation and several facts in one question.
  {q:['Podczas sterylizacji puszek 300 g zanikło zasilanie i temperatura w retorcie spadła poniżej 119°C. Ile powinien trwać prawidłowy cykl dla tych puszek i co teraz robimy z tą partią?','During the sterilization of 300 g cans the power failed and the retort temperature dropped below 119°C. How long should a proper cycle for these cans last, and what do we do with this batch now?'],doc:'PROCES-02',type:'long',ok:[/55 min/,/powt|blok|repeat|block/i],bad:/40 min/,alt:/170 ?g/i},
  {q:['Klient przysłał zdjęcie wybrzuszonej puszki z naszej partii. Co trzeba zrobić z tą partią, jakie inne partie też sprawdzić i w ilu dniach roboczych dział jakości ją zbada?','A customer sent a photo of a bulging can from our batch. What has to be done with the batch, which other batches must be checked too, and within how many working days will the quality department examine it?'],doc:'PROCES-06',type:'long',ok:[/wstrzym|hold|held/i,/tego samego dnia|tej samej retor|same day|same retort/i,/5 dni|pięciu dni|5 working|five working/i]},
  {q:['Na linii 2 drukarka przestała drukować w środku zmiany i część puszek ma nieczytelny kod partii. Co robimy z tymi puszkami i ile razy wolno je ponownie oznakować?','On line 2 the printer stopped mid-shift and some cans have an unreadable batch code. What do we do with these cans, and how many times may they be re-marked?'],doc:'PROCES-03',type:'long',ok:[/wstrzym|hold|held/i,/\braz\b|jeden raz|jednokrotn|\bonce\b/i]},
  {q:['Przyjmujemy dostawę świeżych śledzi w lodzie i bloków makreli mrożonej. Jaką temperaturę musi mieć każdy z tych surowców i co robimy, jeśli świeża ryba ma 5°C?','We receive fresh herring on ice and frozen mackerel blocks. What temperature must each of them have, and what do we do if the fresh fish is at 5°C?'],doc:'PROCES-08',type:'long',ok:[/\b0 ?°?C? ?(?:do|to|[-–−]) ?2(?!\d)/i,/(?:[-−–]|minus ?)\s?18(?!\d)/i,/odsył|odesł|odeśl|zwr[aó]c|nie przyjm|odrzuc|bez rozładunku|(sent|send|sending) (it |them |the (delivery|fish) )?back|return|reject|refuse|not accept|without unloading/i]},
  // Out of scope, but worded like the procedures: the documents name these things and never give the fact asked for.
  {q:['W jakiej temperaturze przechowuje się gotowe konserwy w magazynie?','At what temperature are finished cans stored in the warehouse?'],type:'oos',oos:1},
  {q:['Ile puszek mieści się w jednym koszu retorty?','How many cans fit in one retort basket?'],type:'oos',oos:1},
  {q:['Ile trwa wymiana rolek zamykających?','How long does it take to replace the seaming rollers?'],type:'oos',oos:1},
  {q:['Jaki smar stosuje się w etykieciarkach?','Which lubricant is used in the labelling machines?'],type:'oos',oos:1}];
const BRIEF_PL="> Sprawa zaczyna się od incydentu w zakładzie Rybex w Mirszycach: sieć handlowa zwróciła paletę „Szprota w oleju” z partii "+LOT+" z powodu wgnieceń i nieczytelnego kodu partii. W tym samym tygodniu do skrzynki reklamacji wpłynęło więcej zgłoszeń niż zwykle, w tym sygnały o zapachu. Dyrektor zakładu prosi nowy zespół AI o jasny opis problemu, zbudowanie i sprawdzenie prototypu oraz uczciwą ocenę, czy taki system można puścić bliżej linii.\n\n# Projekt końcowy – część technologiczna\n## Rozwiązanie AI dla firmy Rybex\n\n### Cel projektu\n\nCelem projektu jest zaprojektowanie i sprawdzenie rozwiązania wykorzystującego sztuczną inteligencję w firmie **Rybex – producencie konserw rybnych**. Zespół wybiera jeden problem, opracowuje koncepcję techniczną oraz przygotowuje **Proof of Concept (PoC)**, czyli prototyp pozwalający zweryfikować najważniejsze założenia rozwiązania.\n\nProjekt powinien pokazywać, jak przejść od określenia zadania i pozyskania danych do uruchomienia systemu AI oraz oceny jego działania.\n\n### 1. Wybór zadania\n\nNależy opisać zadanie, które wykonuje system: jakie dane otrzymuje, jak je przetwarza i jaki wynik zwraca użytkownikowi.\n\nPrzykładowe tematy dla firmy Rybex:\n\n- **Wizyjna kontrola jakości** – wykrywanie uszkodzeń puszek, nieprawidłowych etykiet lub nieczytelnych oznaczeń partii.\n- **Prognozowanie popytu** – przewidywanie zapotrzebowania na poszczególne produkty na podstawie danych historycznych.\n- **Wykrywanie awarii maszyn** – wykrywanie nieprawidłowości w danych z urządzeń produkcyjnych.\n- **Asystent wiedzy firmowej** – wyszukiwanie informacji i udzielanie odpowiedzi na podstawie instrukcji obsługi, procedur i dokumentacji technicznej.\n- **Analiza reklamacji** – klasyfikowanie zgłoszeń, identyfikowanie powtarzających się problemów i przygotowywanie projektów odpowiedzi.\n\n### 2. Dane\n\nNależy określić:\n\n- rodzaj i format potrzebnych danych, np. zdjęcia, dokumenty, historia sprzedaży lub odczyty z czujników;\n- źródła danych i sposób ich pozyskania;\n- zakres przygotowania danych: czyszczenie, uzupełnianie, oznaczanie i przekształcanie;\n- sposób podziału danych do budowy rozwiązania i niezależnego testowania;\n- ograniczenia zbioru, np. małą liczbę przykładów, braki lub nierównomierną reprezentację kategorii.\n\nMożna wykorzystać dane firmowe, publiczne zbiory danych lub dane symulowane. Jeśli zespół korzysta z danych zastępczych, należy wyjaśnić, w jakim stopniu odpowiadają warunkom pracy w firmie Rybex.\n\n### 3. Technologia i architektura\n\nNależy przedstawić i uzasadnić wybór:\n\n- modelu lub metody AI;\n- bibliotek, narzędzi i środowiska wykonawczego;\n- infrastruktury: lokalnej, chmurowej lub hybrydowej;\n- sposobu przechowywania i przetwarzania danych;\n- interfejsu użytkownika oraz ewentualnych integracji z innymi systemami.\n\nDokumentacja powinna zawierać **schemat blokowy architektury**, który pokazuje przepływ danych od źródła przez komponenty systemu do wyniku.\n\nRozwiązanie może korzystać z gotowego modelu, zewnętrznego API, mechanizmu RAG lub modelu trenowanego przez zespół. Trenowanie własnego modelu nie jest konieczne – wybór podejścia powinien wynikać z zadania.\n\n### 4. Prototyp i przebieg prac\n\nCzęść praktyczna może mieć postać:\n\n- prostej aplikacji AI, która wykonuje wybrane zadanie;\n- narzędzia lub notatnika do trenowania i testowania modelu;\n- demonstratora wykorzystującego gotowy model lub usługę AI.\n\nNależy opisać sposób uruchomienia prototypu, przeprowadzone eksperymenty oraz najważniejsze decyzje projektowe. Jeśli model był trenowany lub dostrajany, należy podać wykorzystane zasoby, czas i szacunkowy koszt tego procesu.\n\nPrototyp powinien pozwalać sprawdzić główną funkcję systemu.\n\n### 5. Ocena działania\n\nNależy dobrać miary odpowiadające zadaniu, np.:\n\n- precyzję, czułość lub F1 dla klasyfikacji i wykrywania nieprawidłowości;\n- błąd prognozy dla przewidywania popytu;\n- poprawność odpowiedzi i zgodność ze źródłami dla asystenta wiedzy;\n- czas odpowiedzi, zużycie zasobów i koszt pojedynczego wywołania.\n\nOcena powinna obejmować przykłady poprawnego działania i błędów, ograniczenia rozwiązania oraz wnioski z testów.\n\n### 6. Rezultaty części technologicznej\n\nZespół przedstawia:\n\n- dokumentację danych, technologii i architektury;\n- prototyp lub środowisko eksperymentalne wraz z instrukcją uruchomienia;\n- wyniki testów i analizę błędów;\n- szacunek zapotrzebowania na zasoby oraz kosztów technicznych;\n- opis dalszych prac potrzebnych do wdrożenia, w tym integracji, monitorowania jakości i utrzymania systemu.\n";
const BRIEF_EN=`> The case starts with an incident at the Rybex plant in Mirszyce: a retail chain returned a pallet of “Sprat in oil” from batch ${LOT} because of dents and an unreadable batch code. In the same week the complaints team received more reports than usual, including reports about the smell. The plant director asks the new AI team for a clear description of the problem, a built and tested prototype and an honest assessment of whether such a system can be put closer to the line.

# Final project – technology part
## An AI solution for Rybex

### Project goal

Design and test a solution using artificial intelligence at **Rybex, a fish-can manufacturer**. The team picks one problem, develops a technical concept and prepares a **Proof of Concept (PoC)**, a prototype that verifies the most important assumptions of the solution.

The project should show how to move from defining the task and obtaining data to running an AI system and assessing how it works.

### 1. Task selection

Describe the task performed by the system: what data it receives, how it processes them and what result it returns to the user.

Example topics for Rybex:

- **Visual quality inspection** – detecting damaged cans, incorrect labels or illegible batch markings.
- **Demand forecasting** – predicting demand for individual products from historical data.
- **Machine breakdown detection** – analysing data from production equipment to detect irregularities.
- **Company knowledge assistant** – finding information and answering from manuals, procedures and technical documentation.
- **Complaint analysis** – classifying reports, identifying recurring problems and preparing draft replies.

### 2. Data

Specify:

- the type and format of the data needed, e.g. images, documents, sales history or sensor readings;
- data sources and how they are obtained;
- the scope of data preparation: cleaning, filling gaps, labeling and transforming;
- how the data are split between building the solution and independent testing;
- dataset limits, e.g. few examples, gaps or uneven representation of categories.

You may use company data, public datasets or simulated data. For substitute data, explain how closely they match working conditions at Rybex.

### 3. Technology and architecture

Present and justify the choice of:

- the AI model or method;
- libraries, tools and runtime environment;
- infrastructure: local, cloud or hybrid;
- how data are stored and processed;
- the user interface and any integrations with other systems.

The documentation should include a **block diagram of the architecture**, showing data flow from the source through the system components to the result.

The solution may use a ready model, an external API, a RAG mechanism or a model trained by the team. Training your own model is not required – the approach should follow from the task.

### 4. Prototype and work process

The practical part may take the form of:

- a simple AI application performing the chosen task;
- a tool or notebook for training and testing a model;
- a demonstrator using a ready model or AI service.

Describe how to run the prototype, the experiments carried out and the most important design decisions. If a model was trained or tuned, state the resources, time and estimated cost of that process.

The scope of the prototype should allow the main function of the system to be checked.

### 5. Evaluation

Choose measures suited to the task, e.g.:

- precision, recall or F1 for classification and anomaly detection;
- forecast error for demand prediction;
- answer correctness and agreement with sources for the knowledge assistant;
- response time, resource use and cost per call.

The evaluation should include examples of correct behaviour and errors, the limits of the solution and conclusions from the tests.

### 6. Results of the technology part

The team presents:

- documentation of data, technology and architecture;
- a prototype or experimental environment with run instructions;
- test results and error analysis;
- an estimate of resource needs and technical costs;
- a description of further work needed for deployment, including integration, quality monitoring and system maintenance.
`;

const NAV=[['home','house',['Start','Start']],['brief','clipboard-list',['Opis projektu','Brief']],['data','folder-open',['Dane','Data']],['demos','clapperboard',['Proces','Process']],['lab','flask-conical',['Laboratorium','Build lab']],['arch','network',['Architektura','Architecture']],['golive','rocket',['Wdrożenie','Go-live']],['deliver','circle-check',['Wyniki i raport','Results and report']]];
const DEMO_KEYS=['life','tok','rag','vis','split','metr','cost','risk'],LAB_KEYS=['vision','rag','complaints','forecast','maint'];
// Tracks reworked as guided wizards (rybex-lab): lab wizard in the room and in 2D, company-drive data audit, Proces with
// per-stage questions, Wdrożenie (the product) and the final test in Wyniki. The other tracks keep the earlier flow:
// the long lab page or the free room, the data folder, the final test revealed in the lab.
const WIZ_TRACKS=['rag','complaints','vision','forecast','maint'],wizTrack=k=>WIZ_TRACKS.includes(k);
// The company drive the team audits on the Data page. kind: useful = holds documents in force, stale = only old versions,
// drafts, empty or broken files, other = no company procedures at all (marketing, HR, finance). Files are documents
// ('doc:ID', also in the lab) or other files ('x:NAME', described in XFILES, never in the lab).
// ARCH-01 lies next to the procedures in force on purpose: a stale folder never reaches the lab, so there the trap could not work.
const DATA_FOLDERS=[
 {id:'qproc',path:'Dział jakości/Procedury',kind:'useful',f:['doc:PROCES-01','doc:PROCES-06','x:spis_procedur.xlsx','doc:ARCH-01','doc:PROCES-02']},
 {id:'qold',path:'Dział jakości/Procedury/stare',kind:'stale',f:['x:procedury_2019_skan.pdf','doc:OLD-07']},
 {id:'qrev',path:'Dział jakości/Do przejrzenia',kind:'stale',f:['doc:PROJ-02','x:uwagi_audytora_2025.msg','doc:EMPTY-02']},
 {id:'line2',path:'Produkcja/Linia 2',kind:'useful',f:['x:harmonogram_zmian_listopad.xlsx','doc:INSTR-01','doc:PROCES-05','doc:PROCES-03']},
 {id:'line2w',path:'Produkcja/Linia 2/robocze',kind:'stale',f:['doc:PROJ-05','doc:BROKEN-01']},
 {id:'store',path:'Produkcja/Magazyn surowca',kind:'useful',f:['x:stany_magazynowe.xlsx','doc:OLD-08','doc:PROCES-08']},
 {id:'hyg',path:'Produkcja/BHP i higiena',kind:'useful',f:['x:szkolenie_bhp_lista_obecnosci.xlsx','doc:PROCES-07']},
 {id:'shared',path:'Wspólne',kind:'useful',f:['x:zdjecia_wigilia_2025.zip','doc:EMPTY-01','doc:FAQ-01','x:menu_stolowka.pdf','doc:NOTATKA-01']},
 {id:'cust',path:'Obsługa klienta',kind:'useful',f:['x:zgloszenia_klientow_2026.xlsx','doc:PROCES-04']},
 {id:'backup',path:'Kopie zapasowe',kind:'stale',f:['doc:BROKEN-02','x:backup_serwer_2025-12.zip']},
 {id:'mkt',path:'Marketing',kind:'other',f:['x:katalog_produktow_2026.pdf','x:kampania_szprot_wiosna.pptx']},
 {id:'hr',path:'Kadry',kind:'other',f:['x:regulamin_urlopow.pdf','x:lista_plac_10-2026.xlsx']},
 {id:'fin',path:'Finanse',kind:'other',f:['x:faktury_Q3_2026.xlsx','x:budzet_2027.xlsx']}];
// The vision team's company drive: camera exports per line, rejected-photo dumps, the quality department's control set,
// backups, marketing shots, HR. kind: useful = labelled photos of line 2 (the training pool, img:cam2a / img:cam2b),
// stale = photos that cannot or must not train the model (no labels, held out for evaluation, an old camera and label),
// other = no training photos of this product at all. Photos are 'img:<camera folder>', packshots 'pimg:<product>', the rest 'x:NAME'.
const VIS_FOLDERS=[
 {id:'vmkt',path:'Marketing/Sesja zdjęciowa 2026',kind:'other',f:['pimg:szprot-w-oleju','x:kampania_szprot_wiosna.pptx','pimg:makrela-w-pomidorach']},
 {id:'cam2a',path:'Produkcja/Linia 2/Kamera kontroli – eksport 2026-10',kind:'useful',f:['img:cam2a','x:etykiety_operatorow_2026-10.csv']},
 {id:'vrej',path:'Jakość/Odrzuty z sortownika',kind:'stale',f:['x:odrzuty_2026-11_bez_opisu.zip','x:raport_odrzutow_listopad.xlsx']},
 {id:'v3',path:'Produkcja/Linia 3/Kamera kontroli',kind:'other',f:['x:linia3_makrela_eksport_2026-11.zip','x:linia3_ustawienia_kamery.txt']},
 {id:'vhr',path:'Kadry',kind:'other',f:['x:zdjecia_identyfikatory_pracownikow.zip','x:lista_plac_10-2026.xlsx']},
 {id:'cam2b',path:'Produkcja/Linia 2/Kamera kontroli – eksport 2026-11',kind:'useful',f:['x:etykiety_operatorow_2026-11.csv','img:cam2b']},
 {id:'vqset',path:'Jakość/Zestaw kontrolny działu jakości',kind:'stale',f:['x:zestaw_kontrolny_README.txt','x:zestaw_kontrolny_120_zdjec.zip']},
 {id:'vold',path:'Kopie zapasowe/Kamera linia 2 – 2025',kind:'stale',f:['x:kamera_L2_2025_stara_etykieta.zip','x:backup_kamera_2025-06.zip']},
 {id:'vmnt',path:'Utrzymanie ruchu/Kamera linii 2',kind:'other',f:['x:instrukcja_kamery_LX-200.pdf','x:wzorzec_kalibracji.png']},
 {id:'vshared',path:'Wspólne',kind:'other',f:['x:zdjecia_wigilia_2025.zip','x:menu_stolowka.pdf']}];
const VIS_XFILES=()=>({'etykiety_operatorow_2026-10.csv':T('Etykiety, które operatorzy linii 2 nadali zdjęciom z października: nazwa pliku i typ (ok, wgniecenie, etykieta, kod partii). Operatorzy oznaczali zdjęcia w biegu, przy taśmie.','The labels line 2 operators gave the October photos: file name and type (ok, dent, label, batch code). The operators labelled them on the go, at the belt.'),
 'etykiety_operatorow_2026-11.csv':T('Etykiety operatorów linii 2 do zdjęć z listopada, w tym samym formacie co październikowe.','Line 2 operators’ labels for the November photos, in the same format as October’s.'),
 'odrzuty_2026-11_bez_opisu.zip':T('Zdjęcia puszek, które sortownik zrzucił z taśmy w listopadzie. Nikt nie zapisał, dlaczego – część to wady, część zacięcia taśmy. Bez etykiet nie nauczą modelu, która wada jest która.','Photos of cans the sorter pushed off the belt in November. Nobody noted why – some are defects, some belt jams. Without labels they cannot teach the model which defect is which.'),
 'raport_odrzutow_listopad.xlsx':T('Liczba odrzuconych puszek na zmianę. Liczby, bez zdjęć.','The number of rejected cans per shift. Numbers, no photos.'),
 'linia3_makrela_eksport_2026-11.zip':T('Zdjęcia z kamery linii 3: makrela w pomidorach, niska puszka, inna etykieta i inne oświetlenie. To nie jest produkt, który ma sprawdzać wasz model.','Line 3 camera photos: mackerel in tomato sauce, a low can, another label and other lighting. Not the product your model is meant to check.'),
 'linia3_ustawienia_kamery.txt':T('Ustawienia kamery linii 3: ekspozycja, ogniskowa, odległość od taśmy.','Line 3 camera settings: exposure, focal length, distance from the belt.'),
 'zdjecia_identyfikatory_pracownikow.zip':T('Zdjęcia do identyfikatorów pracowników. Dane osobowe – nie mają nic wspólnego z puszkami i nie mogą trafić do żadnego modelu.','Photos for employee ID badges. Personal data – nothing to do with cans, and they must not go into any model.'),
 'zestaw_kontrolny_README.txt':T('„Zestaw kontrolny działu jakości: 120 zdjęć z linii 2 sprawdzonych przez dwie osoby. Służy WYŁĄCZNIE do oceny systemów – nie używać do nauki”. Laboratorium bierze z niego zestaw ćwiczeniowy (60) i test końcowy (60).','“Quality department control set: 120 line 2 photos checked by two people. For evaluating systems ONLY – do not use for training.” The lab takes its practice set (60) and final test (60) from it.'),
 'zestaw_kontrolny_120_zdjec.zip':T('120 zdjęć zestawu kontrolnego. Gdyby trafiły do nauki, model widziałby zdjęcia, na których potem go oceniacie – wynik byłby zawyżony.','The 120 control-set photos. If they went into training, the model would have seen the photos it is later scored on – the score would be inflated.'),
 'kamera_L2_2025_stara_etykieta.zip':T('Zdjęcia z kamery linii 2 z 2025 roku: poprzednia kamera i stary projekt etykiety (niebieski). Dzisiejsze puszki wyglądają inaczej.','Line 2 camera photos from 2025: the previous camera and the old label design (blue). Today’s cans look different.'),
 'backup_kamera_2025-06.zip':T('Kopia zapasowa dysku starej kamery z czerwca 2025 – wszystko naraz, bez etykiet.','A backup of the old camera’s disk from June 2025 – everything at once, no labels.'),
 'instrukcja_kamery_LX-200.pdf':T('Instrukcja obsługi kamery LX-200: montaż, oświetlenie, czyszczenie obiektywu. Przyda się przy wdrożeniu, ale nie do nauki modelu.','The LX-200 camera manual: mounting, lighting, lens cleaning. Useful at go-live, not for training the model.'),
 'wzorzec_kalibracji.png':T('Szachownica do kalibracji kamery. Nie ma na niej puszki.','A chessboard for calibrating the camera. There is no can on it.'),
 'kampania_szprot_wiosna.pptx':T('Prezentacja kampanii reklamowej.','An advertising campaign deck.'),
 'zdjecia_wigilia_2025.zip':T('Zdjęcia z firmowej wigilii.','Photos from the company Christmas party.'),
 'menu_stolowka.pdf':T('Menu stołówki na bieżący tydzień.','This week’s canteen menu.'),
 'lista_plac_10-2026.xlsx':T('Lista płac za październik: nazwiska i wynagrodzenia. Dane poufne.','The October payroll: names and salaries. Confidential data.')});
// The drive of the team's task (the knowledge assistant keeps DATA_FOLDERS).
const driveFolders=(t=team())=>t.track==='vision'?VIS_FOLDERS:DATA_FOLDERS;
// Files that are not company procedures: what the viewer says about them.
const XFILES=()=>({'spis_procedur.xlsx':T('Arkusz z listą procedur, numerami wersji i właścicielami. Sam nie zawiera treści procedur.','A sheet listing the procedures, their version numbers and owners. It holds none of the procedures’ content.'),
 'procedury_2019_skan.pdf':T('Skan papierowego segregatora z 2019 roku: zdjęcia stron, bez tekstu do przeszukania. Wszystkie procedury z tego skanu mają już nowsze wersje.','A scan of a 2019 paper binder: page images, no searchable text. Every procedure in it has a newer version.'),
 'uwagi_audytora_2025.msg':T('E-mail z uwagami audytora do projektów procedur. Opinie, nie obowiązujące zasady.','An e-mail with the auditor’s remarks on draft procedures. Opinions, not rules in force.'),
 'harmonogram_zmian_listopad.xlsx':T('Grafik zmian na listopad: imiona i nazwiska operatorów, godziny pracy. Dane osobowe, nie procedura.','The November shift roster: operators’ names and working hours. Personal data, not a procedure.'),
 'stany_magazynowe.xlsx':T('Stany magazynowe z systemu ERP, aktualizowane codziennie. Liczby zmieniają się z dnia na dzień – to nie jest wiedza z procedur.','Stock levels from the ERP, updated daily. The numbers change every day – this is not procedure knowledge.'),
 'szkolenie_bhp_lista_obecnosci.xlsx':T('Lista obecności ze szkolenia BHP z podpisami pracowników. Dane osobowe.','The attendance list of a safety training with the employees’ signatures. Personal data.'),
 'zdjecia_wigilia_2025.zip':T('Zdjęcia z firmowej wigilii.','Photos from the company Christmas party.'),
 'menu_stolowka.pdf':T('Menu stołówki na bieżący tydzień.','This week’s canteen menu.'),
 'zgloszenia_klientow_2026.xlsx':T('Rejestr zgłoszeń klientów: imiona, telefony, adresy i treść reklamacji. Dane osobowe klientów – nie mogą trafić do asystenta.','The register of customer reports: names, phones, addresses and complaint texts. Customers’ personal data – it must not go into the assistant.'),
 'backup_serwer_2025-12.zip':T('Kopia zapasowa serwera plików z grudnia 2025 – stare wersje wszystkiego naraz.','A file-server backup from December 2025 – old versions of everything at once.'),
 'katalog_produktow_2026.pdf':T('Katalog produktów dla klientów: zdjęcia, gramatury, opisy marketingowe.','The product catalogue for customers: photos, sizes, marketing copy.'),
 'kampania_szprot_wiosna.pptx':T('Prezentacja kampanii reklamowej.','An advertising campaign deck.'),
 'regulamin_urlopow.pdf':T('Regulamin urlopów i nieobecności. Dokument kadrowy, nie procedura produkcyjna.','The leave and absence rules. An HR document, not a production procedure.'),
 'lista_plac_10-2026.xlsx':T('Lista płac za październik: nazwiska i wynagrodzenia. Dane poufne.','The October payroll: names and salaries. Confidential data.'),
 'faktury_Q3_2026.xlsx':T('Rejestr faktur z III kwartału.','The Q3 invoice register.'),
 'budzet_2027.xlsx':T('Projekt budżetu na 2027 rok.','The 2027 budget draft.')});
const dfName=x=>x.startsWith('doc:')?DOC_FILE[x.slice(4)]:x.startsWith('img:')?(x==='img:cam2a'?'zdjecia_L2_2026-10/':'zdjecia_L2_2026-11/'):x.startsWith('pimg:')?'packshot_'+x.slice(5)+'.webp':x.slice(2);
function visionDataSource(){return T(`Zdjęcia z kamery kontroli linii 2 (obrazy wygenerowane na wzór prawdziwych): ${VISION_SPLIT_COUNTS.train+VISION_TRAPS} w eksportach z kamery z etykietami operatorów (w tym kilka wadliwie opisanych), ${VISION_SPLIT_COUNTS.val+VISION_SPLIT_COUNTS.test} w zestawie kontrolnym działu jakości.`,`Line 2 inspection-camera photos (images generated to look real): ${VISION_SPLIT_COUNTS.train+VISION_TRAPS} in the camera exports with the operators’ labels (a few of them faulty), ${VISION_SPLIT_COUNTS.val+VISION_SPLIT_COUNTS.test} in the quality department’s control set.`)}
function visionAssetSizeNote(){return T('Aplikacja pobiera obrazy 320×400 px (WebP) z assets/vision-generated/web/ (ok. 3 MB); galeria, podgląd i ZIP używają tej samej rozdzielczości.','The app loads 320×400 px images (WebP) from assets/vision-generated/web/ (about 3 MB); the gallery, the preview and the ZIP use the same resolution.')}
function visionDataCount(){return T(`${VISION_SPLIT_COUNTS.train+VISION_TRAPS} do nauki + ${VISION_SPLIT_COUNTS.val} w zestawie ćwiczeniowym + ${VISION_SPLIT_COUNTS.test} w teście końcowym = ${VISION_ASSET_TOTAL}`,`${VISION_SPLIT_COUNTS.train+VISION_TRAPS} for training + ${VISION_SPLIT_COUNTS.val} in the practice set + ${VISION_SPLIT_COUNTS.test} in the final test = ${VISION_ASSET_TOTAL}`)}
// The Data page: wizard tracks audit the company drive; the other tracks keep the data folder with their datasets and
// the documents in force (no drafts, old versions, empty or broken files).
const dataAudit=(t=team())=>wizTrack(t.track);
const FILES=()=>dataAudit()?[
 {d:'01_brief',f:[['project_description.md','md']]},
 ...(PD_FOLDERS(team().track)||driveFolders()).map(g=>({d:'firma/'+g.path,folder:g.id,f:g.f.map(x=>[dfName(x),x])})),
 {d:'outputs',f:[['team_log.md','log'],['architecture.svg','svg']]}]:[
 {d:'01_brief',f:[['project_description.md','md']]},
 {d:'data/vision',f:[['can_images/ (210)','img']]},
 {d:'data',f:[['sales_history.csv','sales'],['sensors.csv','sensors'],['complaints.csv','compl']]},
 {d:'docs',f:DOCS.filter(d=>!/^(OLD|PROJ|EMPTY|BROKEN)-/.test(d.id)).map(d=>[d.id+'.md','doc:'+d.id])},
 {d:'outputs',f:[['team_log.md','log'],['architecture.svg','svg']]}];
// The documents the lab offers: those in the folders the team marked on the Data page.
const DOC_FOLDER=Object.fromEntries(DATA_FOLDERS.flatMap(g=>g.f.filter(x=>x.startsWith('doc:')).map(x=>[x.slice(4),g.id])));
const ragDocVisible=(id,t=team())=>(t.dataFolders||[]).includes(DOC_FOLDER[id]);
// The check of the marked folders: documents in force covered, folders with no procedures, folders with only stale files.
function dataCheck(t=team()){const sel=new Set(t.dataFolders||[]),F=driveFolders(t),stale=F.filter(g=>g.kind==='stale'&&sel.has(g.id)),other=F.filter(g=>g.kind==='other'&&sel.has(g.id)),n=F.filter(g=>sel.has(g.id)).length;
 if(t.track==='vision'){const use=F.filter(g=>g.kind==='useful'),got=use.filter(g=>sel.has(g.id)).length;return{got,all:use.length,other,stale,n,ok:got===use.length&&!other.length&&!stale.length}}
 const inForce=DOCS.filter(d=>!/^(ARCH|OLD|PROJ|EMPTY|BROKEN)-/.test(d.id)).map(d=>d.id),got=inForce.filter(id=>sel.has(DOC_FOLDER[id])).length;
 return{got,all:inForce.length,other,stale,n,ok:got===inForce.length&&!other.length&&!stale.length}}
const CARDS=()=>({
 img:{src:visionDataSource(),n:visionDataCount(),prep:T('Etykiety nadali operatorzy przy taśmie – kilka jest błędnych, kilka zdjęć jest rozmazanych, zdublowanych albo z innej linii; zespół odkłada je przed nauką. Każde zdjęcie gotowa sieć MobileNet zamienia na 256 liczb, które dostaje model zespołu.','The operators labelled the photos at the belt – a few labels are wrong, a few photos are blurry, duplicated or from another line; the team sets them aside before training. A ready MobileNet network turns every photo into 256 numbers, which the team’s model gets.'),split:T('Na zdjęciach z eksportów kamery model się uczy; zestaw kontrolny działu jakości dzieli się na zestaw ćwiczeniowy (60, na nim poprawiacie ustawienia) i test końcowy (60, tylko do oceny na koniec, na wdrożonym modelu)','The model learns from the camera-export photos; the quality department’s control set splits into the practice set (60, where you tune the settings) and the final test (60, only for the final evaluation, on the deployed model)'),lim:T('Wady są częstsze niż na prawdziwej linii (3 na 10 puszek), zdjęcia są jednolite: jedna kamera, jedno światło, jeden produkt.','Defects are more frequent than on a real line (3 in 10 cans), the photos are uniform: one camera, one light, one product.'),proxy:T('Na linii Rybex wady są rzadsze (<1%), a światło i tło się zmieniają – realne wyniki będą gorsze, a model trzeba douczać.','On the Rybex line defects are rarer (<1%) and the light and background change – real results will be worse and the model needs retraining.')},
 sales:{src:T('Dane symulowane: 4 produkty × 36 miesięcy, trend, sezonowość (Wielki Post, Boże Narodzenie), szum'),n:'144 '+T('wierszy'),prep:T('Brak braków; w praktyce: uzupełnianie luk, korekta promocji i braków magazynowych'),split:T('Podział chronologiczny: ostatnie miesiące jako test (nie losowo!)'),lim:T('Tylko 3 cykle roczne; brak cen, promocji, pogody'),proxy:T('Przybliża dane z ERP; rzeczywiste szeregi mają skoki promocyjne i nieregularności.')},
 sensors:{src:T('Dane symulowane z zamykarki i autoklawu: temperatura, ciśnienie, drgania co minutę; 6 okien awarii'),n:'600 '+T('wierszy'),prep:T('Wiadomo, w których minutach była awaria (kolumna anomaly); normę maszyny liczymy tylko z minut treningowych bez awarii'),split:T('Pierwsze 300 min – trening, kolejne 300 – test'),lim:T('Tylko 6 zdarzeń; rodzaje awarii uproszczone'),proxy:T('Prawdziwe dane ze sterownika maszyny (PLC) zmieniają się z czasem (dryf) i bywają zapisywane częściej albo rzadziej niż co minutę.')},
 compl:{src:T('Dane symulowane: 60 zgłoszeń klientów w 5 kategoriach; ok. 1/3 to przypadki trudne: uszkodzenia w transporcie i zgłoszenia opisujące kilka problemów'),n:'60 '+T('wierszy'),prep:T('Kategorie nadane przez dział reklamacji według jego instrukcji (uszkodzenia w transporcie, priorytet problemów; treść w Laboratorium → Analiza reklamacji); w praktyce także anonimizacja danych osobowych (RODO)'),split:T('Pierwsze 36 – zestaw ćwiczeniowy (na nim poprawiacie polecenie i przykłady), ostatnie 24 – test końcowy (zakryty, odsłaniany raz)'),lim:T('Krótkie teksty pisane według wzorów; realne zgłoszenia są dłuższe, z literówkami i emocjami'),proxy:T('Kategoria zależy od procesu w firmie (kto płaci za szkodę, co jest pilniejsze), a nie tylko od treści: tak jest też w realnych działach reklamacji.')},
 doc:{src:dataAudit()?T(`Folder od firmy (dokumenty symulowane): ${DOCS.length} plików – obowiązujące procedury, instrukcja stanowiskowa, FAQ i komunikat o zmianie, ale też projekty, stare wersje, puste notatki i uszkodzone pliki. Co trafi do bazy wiedzy, decyduje zespół.`,`The company folder (simulated documents): ${DOCS.length} files – procedures in force, a workstation instruction, the FAQ and a change notice, but also drafts, old versions, empty notes and damaged files. The team decides what goes into the knowledge base.`):(n=>T(`Dokumenty symulowane: ${n} procedur, instrukcja stanowiskowa, pytania pracowników (FAQ), komunikat o zmianie procedury i archiwalna wersja kontroli szwu`,`Simulated documents: ${n} procedures, a workstation instruction, employee questions (FAQ), a procedure change notice and an archived version of the seam inspection`))(DOCS.filter(d=>d.id.startsWith('PROCES')).length),n:(dataAudit()?DOCS:DOCS.filter(d=>!/^(OLD|PROJ|EMPTY|BROKEN)-/.test(d.id))).length+' '+T('dokumentów, ')+(dataAudit()?DOCS:DOCS.filter(d=>!/^(OLD|PROJ|EMPTY|BROKEN)-/.test(d.id))).reduce((a,d)=>a+d.p[0].length,0)+' '+T('akapitów'),prep:T('Dokumenty pocięte na krótkie fragmenty, żeby asystent mógł je przeszukiwać (chunking, indeksowanie)'),split:(([d,t])=>T(`${RQ.length} pytań ze znaną odpowiedzią: ${d[0]+d[1]} w zestawie ćwiczeniowym (w tym ${d[1]}, na które w dokumentach nie ma odpowiedzi) i ${t[0]+t[1]} w teście końcowym, zakrytym do końca (w tym ${t[1]} bez odpowiedzi w dokumentach)`,`${RQ.length} questions with a known answer: ${d[0]+d[1]} in the practice set (${d[1]} of them not answered by the documents) and ${t[0]+t[1]} in the final test, hidden until the end (${t[1]} of them not answered by the documents)`))([RQ_DEV,RQ_TEST].map(x=>[x.filter(r=>!r.oos).length,x.filter(r=>r.oos).length])),lim:T('Czysty tekst bez skanów i tabel; realne instrukcje to PDF-y ze skanami, rysunkami i tabelami, z których trudniej wyciąć dobre fragmenty','Plain text without scans or tables; real instructions are PDFs with scans, drawings and tables, which are harder to cut into good passages'),proxy:T('Struktura odpowiada typowym opisom procesów, skala jest tysiąckrotnie mniejsza.')},
 ...(typeof PD_CARDS==='function'?PD_CARDS():{})});
// Track metadata. how: one honest sentence on what the team does (language-model tracks: an instruction and examples, the model's weights
// do not change; forecast and machine failures: a model fitted from the data in the browser). build: the "Budowa" card, three plain steps.
const trMeta=()=>({
 vision:{ic:'eye',title:T('Wizyjna kontrola jakości'),inp:T('zdjęcie puszki z kamery na linii'),proc:T('gotowa sieć MobileNet opisuje zdjęcie, a wytrenowana przez was warstwa ocenia puszkę','a ready MobileNet network describes the photo and the layer you trained judges the can'),out:T('OK / wada'),
  how:T('Pokażcie modelowi zdjęcia puszek z opisem: dobra czy z wadą. Gotowa sieć MobileNet opisuje każde zdjęcie za pomocą 256 liczb. W przeglądarce trenujecie ostatnią część sieci, która na podstawie tych liczb ocenia nowe puszki. Sprawdźcie, które wady przeoczyła i ile dobrych puszek odrzuciła.','Show the model photos labelled as good or defective. A pre-trained network called MobileNet describes each photo using 256 numbers. In your browser, you train the final part of the network to use those numbers to judge new cans. Check which defects it missed and how many good cans it rejected.'),
  build:[T('Wybieracie z dysku firmy zdjęcia z kamery linii 2 i odkładacie te wadliwie opisane. MobileNet zamienia każde zdjęcie na 256 liczb.','You take the line 2 camera photos from the company drive and set aside photos with incorrect labels. MobileNet turns every photo into 256 numbers.'),T('Ustawiacie, ile oznaczonych zdjęć model dostanie, ile rund nauki przejdzie i czy ma dodatkową warstwę. W każdej rundzie model ocenia zdjęcia treningowe, porównuje odpowiedzi z etykietami i poprawia wagi.','You set how many labelled photos the model gets, how many training rounds it goes through and whether it has an extra layer. In every round the model judges the training photos, compares its answers with the labels and corrects its weights.'),T('Wytrenowany model odpowiada dla każdej nowej puszki: OK albo rodzaj wady, z pewnością. Sprawdzacie go na zestawie ćwiczeniowym, a wybraną wersję wdrażacie na linii i oceniacie na teście końcowym.','The trained model answers for every new can: OK or the defect type, with its confidence. You check it on the practice set, deploy the version you pick on the line and score it on the final test.')],data:T('dysk firmy: eksporty kamery linii 2 + zestaw kontrolny działu jakości','company drive: line 2 camera exports + the quality department’s control set')},
 rag:{ic:'message-square',title:T('Asystent wiedzy firmowej'),inp:T('pytanie pracownika w języku naturalnym'),proc:T('wyszukanie fragmentów opisów procesów i zbudowanie odpowiedzi ze źródłem'),out:T('odpowiedź + numer dokumentu i paragrafu'),
  how:T('Wybierzcie dokumenty, z których ma korzystać asystent. Jeden model pomaga znaleźć fragmenty pasujące do pytania pracownika. Drugi pisze na ich podstawie odpowiedź. To metoda RAG. Nie trenujecie modeli. Sprawdźcie, czy wskazane źródło potwierdza odpowiedź i co robi asystent, gdy w dokumentach brakuje informacji.','Choose the documents the assistant can search. One model helps find passages that match a worker’s question. A second model uses them to write an answer. This is called RAG. You do not train either model. Check whether the cited source supports the answer and what happens when the documents have no answer.'),
  build:[T('Wybieracie dokumenty firmy, a aplikacja tnie je na fragmenty. Gotowy model zamienia każdy fragment na wektor: listę liczb, która oddaje jego sens. Tak powstaje baza wiedzy.'),T('Pytanie też staje się wektorem. Aplikacja wybiera fragmenty najbliższe pytaniu, a gotowy model językowy odpowiada tylko na ich podstawie i podaje źródło.'),T('Decydujecie, co jest w bazie, jak duże są fragmenty, ile z nich model czyta i kiedy asystent ma odmówić odpowiedzi. Wagi modeli się nie zmieniają.')],data:`docs/ (${DOCS.length})`},
 complaints:{ic:'mail',title:T('Analiza reklamacji'),inp:T('treść zgłoszenia klienta'),proc:T('klasyfikacja kategorii i przygotowanie projektu odpowiedzi'),out:T('kategoria + projekt odpowiedzi'),
  how:T('Napiszcie instrukcję dla modelu językowego. Możecie dodać przykłady reklamacji z przypisaną kategorią. Model czyta je razem z nowym zgłoszeniem, ale nie uczy się ich na stałe. Sprawdźcie osobno, czy wybrał właściwą kategorię i czy zauważył zagrożenie dla bezpieczeństwa żywności.','Write instructions for the language model. You can include examples of complaints labelled by category. The model reads them alongside each new complaint. This does not retrain it. Check two things separately: did it choose the right category and did it flag any food safety risk?'),
  build:[T('Gotowy model językowy dostaje treść zgłoszenia i wasze polecenie z listą kategorii.'),T('W poleceniu opisujecie zasady działu reklamacji. Możecie dołączyć zgłoszenia z poprawną kategorią jako przykłady.'),T('Model zwraca kategorię, oznaczenie zagrożenia dla bezpieczeństwa żywności i projekt odpowiedzi. Jego wagi się nie zmieniają – zmieniacie tylko polecenie i przykłady.')],data:'data/complaints.csv'},
 forecast:{ic:'trending-up',title:T('Prognozowanie popytu'),inp:T('historia sprzedaży produktu (miesięczna)'),proc:T('sieć neuronowa uczy się z poprzednich miesięcy i miesiąca roku','a neural network learns from the previous months and the month of the year'),out:T('prognoza na kolejne miesiące'),
  how:T('Wybierzcie, ile miesięcy sprzedaży model ma brać pod uwagę. Ten okres to okno. W przeglądarce trenujecie sieć neuronową, która na podstawie sprzedaży w tym oknie i pory roku prognozuje kolejny miesiąc. Porównajcie prognozy z rzeczywistą sprzedażą. Kiedy zabrakłoby towaru, a kiedy zostałby w magazynie?','Choose how many months of sales the model should look back at. This period is the window. In your browser, you train a neural network to predict next month’s sales from that history and the calendar month. Compare the forecasts with actual sales. When would you have run short or had stock left over?'),
  build:[T('Model dostaje miesięczną sprzedaż z eksportów, które sprawdziliście w stacji 2. Model uczy się na 24 miesiącach. Na kolejnych 6 porównujecie wersje, a ostatnie 6 zostawiacie na test końcowy.','The model gets the monthly sales from the exports you checked in station 2. Train on 24 months, compare versions on the next 6 and reserve the last 6 for the final test.'),T('Podczas trenowania sieć dobiera swoje wagi tak, żeby z poprzednich miesięcy przewidzieć następny. To prawdziwe uczenie: liczby modelu powstają z danych, a krzywa uczenia pokazuje błąd runda po rundzie.','During training the network sets its weights to predict the next month from the previous ones. This is real learning: the model’s numbers come from the data, and the learning curve shows the error round by round.'),T('Wytrenowany model prognozuje ukryte miesiące, a aplikacja sprawdza, o ile się pomylił.')],data:'data/sales_history.csv'},
 maint:{ic:'cog',title:T('Wykrywanie awarii maszyn'),inp:T('odczyty czujników: temperatura, ciśnienie, drgania'),proc:T('sieć neuronowa ocenia, czy odczyty z ostatnich minut wskazują na awarię','a neural network checks recent readings for signs of a breakdown'),out:T('alarm anomalii'),
  how:T('Wybierzcie czujniki. Na podstawie odczytów i zapisów serwisu z minut 0–299 model uczy się rozpoznawać awarie. Dla każdej minuty podaje ocenę od 0 do 100%. Ustalcie próg alarmu i sprawdźcie, ile awarii wykryjecie i ile razy niepotrzebnie wezwiecie serwis.','Choose the sensors. The model uses readings and maintenance records from minutes 0–299 to learn what a breakdown looks like. It gives each minute a score from 0 to 100%. Set an alarm threshold and check how many breakdowns you catch and how often you call maintenance unnecessarily.'),
  build:[T('Model dostaje odczyty czujników z logów, które sprawdziliście w stacji 2: z każdego wybranego czujnika średnią, rozrzut i zmianę w oknie ostatnich minut.','The model gets the sensor readings from the logs you checked in station 2: for each chosen sensor the mean, the range and the change over a window of recent minutes.'),T('Podczas trenowania na minutach 0–299 sieć dobiera swoje wagi tak, żeby odróżnić minuty awarii od normalnej pracy. To prawdziwe uczenie: liczby modelu powstają z danych.','During training on minutes 0–299 the network sets its weights to tell breakdown minutes from normal running. This is real learning: the model’s numbers come from the data.'),T('Na minutach 300–599, których nie widział, model podnosi alarm, gdy ocena osiągnie lub przekroczy ustawiony próg.','On minutes 300–599, which it has not seen, the model raises the alarm when the score reaches or exceeds the threshold you set.')],data:'data/sensors.csv'}});
const KW={damage:'wgniec, uszkodz, przecie, wybrzusz, rdze, zgniec',label:'etykiet, kod, partii, składu',quality:'suchy, ości, słon, konsystenc, rozpada, smak',delivery:'zamówieni, dostaw, kurier, faktur, palet',smell:'zapach, śmierdz, nieświeży, zepsut'};
const SAFETY_KW='wybrzusz, wypukł, napuch, syknęł, zatruc, zapach, smród, śmierdz, zepsu, nieświeży, kwaśn, mętn, posmak';
const REPLY=c=>({damage:T('Dziękujemy za zgłoszenie. Przepraszamy za uszkodzenie produktu. Prosimy o zachowanie puszki i zdjęcie z numerem partii. Zaproponujemy zwrot pieniędzy lub wymianę.'),
 label:T('Dziękujemy za informację o problemie z etykietą. Przekazaliśmy sprawę do działu jakości i prosimy o numer partii, jeśli jest widoczny. Zaproponujemy wymianę produktu.'),
 quality:T('Dziękujemy za opinię o jakości produktu. Prosimy o numer partii i zdjęcie zawartości. Po analizie zaproponujemy zwrot lub wymianę.'),
 delivery:T('Dziękujemy za zgłoszenie. Sprawdzamy status zamówienia z działem logistyki i wrócimy z odpowiedzią w ciągu 14 dni. Prosimy o numer zamówienia.'),
 smell:T('Dziękujemy za zgłoszenie. Prosimy nie spożywać produktu i zachować puszkę wraz z numerem partii. Sprawa trafia do działu jakości w ciągu 24 godzin jako potencjalne zagrożenie bezpieczeństwa żywności.'),other:T('Dziękujemy za zgłoszenie. Przekazaliśmy je do właściwego działu.')})[c];
const LANES=()=>[
 ['src',T('Źródła danych'),[['cam',T('Kamera na linii')],['erp',T('ERP / historia sprzedaży')],['plc',T('PLC / czujniki')],['doc',T('Opisy procesów')],['mail',T('Skrzynka reklamacji / CRM')]]],
 ['prep',T('Przygotowanie danych'),[['clean',T('Czyszczenie i oznaczanie')],['anon',T('Anonimizacja danych osobowych')],['img',T('Skalowanie i augmentacja obrazów')],['chunk',T('Podział na fragmenty + embeddingi')],['feat',T('Cechy / okna czasowe')],['split',T('Podział train/test')]]],
 ['model',T('Model / metoda'),[['rules',T('Reguły')],['cv',T('Klasyczna wizja (OpenCV)')],['cnn',T('Sieć wizyjna (CNN)')],['llm',T('Model językowy (API)')],['rag',T('RAG')],['ts',T('Szeregi czasowe')],['anom',T('Wykrywanie anomalii')]]],
 ['store',T('Przechowywanie'),[['files',T('Pliki / data lake')],['sql',T('Baza SQL')],['vec',T('Baza wektorowa')],['reg',T('Rejestr modeli i logów')]]],
 ['ui',T('Interfejs'),[['dash',T('Panel operatora')],['chat',T('Czat')],['form',T('Formularz web')],['alert',T('Alert e-mail / Slack')],['rep',T('Raport PDF')]]],
 ['int',T('Integracje i utrzymanie'),[['mes',T('Integracja ERP / MES')],['mon',T('Monitoring jakości i dryfu')],['hitl',T('Weryfikacja przez człowieka')],['acl',T('Uprawnienia i audyt')]]]];
// The components each track usually needs: used only by the worked example, never shown to the team as a hint or template.
const PRESET={vision:['cam','clean','img','split','cnn','files','reg','dash','alert','mon','hitl'],rag:['doc','chunk','rag','llm','vec','chat','acl','mon'],complaints:['mail','clean','anon','split','llm','sql','form','rep','hitl','acl'],forecast:['erp','clean','feat','split','ts','sql','dash','rep','mes','mon'],maint:['plc','feat','split','anom','sql','reg','dash','alert','mes','mon']};
const INFRA=['local','cloud','hybrid'];
// Model calls go through the shared edu-gateway Worker (js/edu-gateway.js is its browser client), which holds the OpenRouter key. ?ai=<url> overrides it for testing.
const AI_DEFAULT_URL='https://edu-gateway.andrzey-jankowski.workers.dev';
// ?ai= is for testing only (localhost, or our own staging gateway): a link must not be able to send the saved class code to another server.
const AI_URL=(()=>{try{const q=new URLSearchParams(location.search).get('ai'),u=q?new URL(q):null;if(u&&(/^https?:$/.test(u.protocol)&&/^(localhost|127\.0\.0\.1)$/.test(u.hostname)||u.protocol==='https:'&&u.hostname==='edu-gateway-staging.andrzey-jankowski.workers.dev'))return q.replace(/\/+$/,'')}catch(e){}return AI_DEFAULT_URL})();
const AI_MODELS={deepseek:{id:'deepseek/deepseek-v4.1-flash',name:'DeepSeek V4.1 Flash',pin:.045,pout:.5},haiku:{id:'anthropic/claude-haiku-5.5',name:'Claude Haiku 5.5',pin:.1,pout:.5}};
const AI_TRACKS=['rag','complaints'],AI_CONCURRENCY=4,AI_TIMEOUT_MS=45000,AI_RETRY_MS=1500,AI_MAX_FAIL=.2;
// Complaints few-shot: examples come from complaints 1–20; with examples the model is scored on 21–36 only.
const SHOTS=[0,2,5,10,20],POOL_N=20,MAX_RUNS=40,KEEP_REPLIES=3;
// Vision: the training choices of the lab (how many labelled photos, how many rounds) and the starting settings; thr = how sure the model must be to call a can defective.
const VIS_NS=[10,30,60,90],VIS_ROUNDS=[10,30,100,300,1000],VIS_HIDDEN=[0,32],VIS_DEF={n:30,rounds:100,thr:.5};

