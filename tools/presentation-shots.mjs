// Screenshots for the workshop presentation (assets/presentation/*.webp + manifest.json).
// Usage (from the repo root): node tools/presentation-shots.mjs [base|ai|all] [id...]   (default: base)
//   base = the shots that need no model (served against the mock Worker, they show no model output at all)
//   ai   = the shots that show real model output: needs the class code in the environment variable CC (never logged or stored);
//          opens the app against the real class Worker, makes ONE dev-set run on team slot 8 (costs a few cents)
// Runs write only the shots they take: the manifest is merged by id, so a base run keeps the ai entries.
import { chromium } from '../tests/node_modules/playwright/index.mjs';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redact, fillSecret, maskSecretField, assertMasked } from './shot-secrets.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'presentation');
const PORT = 8796, BASE = `http://127.0.0.1:${PORT}`, MOCK = `${BASE}/mock`;
const APP = `${BASE}/index.html?ai=${encodeURIComponent(MOCK)}`;
// The lab opens as a 3D room; this makes the team's saved choice the 2D view of the same five stations („Widok 2D”),
// which most lab shots use. The 3D room itself is one shot (lab-room) and needs WebGL: the machine's GPU by default,
// SHOTS_GL=swiftshader for the software renderer.
const GL_ARGS = process.env.SHOTS_GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl', '--ignore-gpu-blocklist'];
const VP = { width: 1440, height: 900 };

// In-page helpers, passed as source so that every shot seeds the app through its own globals (S, normTeam, save, render ...).
// seedTeam(over, quizzes): replaces slot 1 with a normalised team, marks the given demo quizzes as answered (with „life” also the six
// discussion answers that stage needs), persists and re-renders.
const seedTeam = (p, over, quizzes = []) => p.evaluate(([o, q]) => {
  S.lang = 'pl'; S.team = 1;
  const t = normTeam({ name: 'Zespół Szprot', onboardedAt: '2026-11-13T08:00:00.000Z', ...o });
  if (q.includes('life')) for (let i = 0; i < 6; i++) t.disc['life' + i] = `Odpowiedź zespołu na pytanie do dyskusji, etap ${i + 1}.`;
  q.forEach(k => { t.quizzes[k] = { answers: Object.fromEntries(QUIZZES(t.track)[k].map(x => [x.id, x.answer])), first: {}, doneAt: 'x' }; });
  S.teams[1] = t; save(); render();
}, [over, quizzes]);
const settle = p => p.waitForTimeout(500);
// finishedTeam(track, runs, view): the app's own finished demo team of a track (js/demo-seed.js, js/vision-pages.js, js/tasks-predict.js),
// renamed to a participant team, with its first `runs` saved experiments. With fewer than all of them the team has not gone live
// yet: no go-live, no final test, no picked version. Used only on the tracks that train their own model in the browser, where the
// app computes the results on screen; the entries of the knowledge-assistant and complaints demo teams are examples, so they are
// never shown as results.
const finishedTeam = (p, track, runs, view, name) => p.evaluate(([k, n, v, nm]) => {
  S.lang = 'pl'; S.team = 1; S.rooms = false;
  const t = k === 'vision' ? DEMO_TEAM_VIS() : PD_DEMO_TEAM(k), all = n === null;
  t.name = nm; t.seen.report = false;
  if (!all) { t.log = t.log.slice(0, n); for (const x of Object.keys(t)) if (/deploy$/i.test(x)) delete t[x]; delete t.arch; t.notes = {}; t.checks = {}; if (v[0] === 'data') { t.quizzes = { life: t.quizzes.life }; t.risks = {}; } for (const L of Object.values(t.lab)) { if (isObj(L) && 'revealed' in L) { L.revealed = false; L.testViews = 0; } } }
  S.teams[1] = normTeam(t); S.teams[1].badges = earnedBadges(S.teams[1]); save(); render(); go(...v);
}, [track, runs, view, name]);
// Scrolls an element to just under the sticky bars at the top of the page.
const under = (p, sel, gap = 12) => p.evaluate(([s, g]) => {
  const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 0, e = document.querySelector(s);
  scrollTo(0, e.getBoundingClientRect().top + scrollY - h - g);
}, [sel, gap]);
const station = async (p, id) => { await p.waitForFunction(() => X.room && ['flat', 'ready'].includes(X.room.handle.status), null, { timeout: 30000 }); await p.evaluate(s => X.room.handle.open(s), id); await settle(p); };

const GOAL = {
  complaints: 'Poprawnie rozpoznać kategorię co najmniej 8 na 10 reklamacji, w tym wszystkie sprawy o bezpieczeństwie.',
  maint: 'Alarm wykrywa każdą awarię najpóźniej 5 minut po jej początku.',
};

// Four answered risk cards (Proces counts as done with four).
const RISKS = { privacy: 1, hallucination: 2, aiact: 0, bias: 1 };

// One saved practice-set entry for the badges shot; its numbers are an example and appear in no shot (badges shows only the badge list).
const SAVED_EXPERIMENT = { id: 'shot1', ts: '2026-11-13T09:00:00.000Z', track: 'complaints', note: 'Pierwsza wersja polecenia: model myli uszkodzenia w transporcie z uszkodzeniem puszki.', testViews: 0,
  cfg: { mode: 'llm', model: 'deepseek/deepseek-v4.1-flash', ver: 'v1', shots: 0, set: 'dev' },
  res: { acc: 0.75, macro: 0.72, safety: 1, safetyFalse: 1, test: null, primary: { m: 'trafność modelu (zestaw ćwiczeniowy)', v: 0.75, hi: true, test: false } } };

// id, hash, seed, el (null = the whole 1440x900 viewport at 2x), alt (Polish, describes what the picture shows)
const SHOTS = [
  { id: 'site-home', hash: '#/rybex/home', ai: false, el: null,
    seed: p => seedTeam(p, { site: { newsRead: false } }),
    alt: 'Strona główna firmy Rybex, producenta konserw rybnych, w ramce przeglądarki.' },
  { id: 'site-news', hash: '#/rybex/news', ai: false, el: null,
    seed: p => seedTeam(p, {}),
    alt: 'Strona firmy Rybex z aktualnością o partii konserw zwróconej przez sieć handlową.' },
  // start shows what a team sees on arrival: fresh slot, no name, not onboarded, no task. Until a task is chosen the app counts
  // nine steps, afterwards ten; path-bar shows a team that has just chosen its task, so it carries the count of the whole path.
  { id: 'start', hash: '#/home', ai: false, el: null,
    seed: p => seedTeam(p, { name: '', onboardedAt: '' }),
    alt: 'Strona startowa aplikacji Rybex przed rozpoczęciem: karta „Zanim zaczniecie” z przyciskiem „Zaczynamy” i karta strony firmy.' },
  { id: 'path-bar', hash: '#/brief', ai: false, el: '#pathBar',
    seed: p => seedTeam(p, { track: 'complaints', site: { newsRead: true } }),
    alt: 'Pasek ścieżki po wyborze zadania: krok 2 z 10, podpowiedź, żeby wpisać kryterium sukcesu, i żółty przycisk.' },
  { id: 'cycle', hash: '#/demos/life', ai: false, el: null,
    seed: async p => { await seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true } }); await under(p, '#main [data-taskbox]'); },
    alt: 'Cykl projektu: sześć etapów od zadania do wdrożenia, a przy pierwszym etapie pytanie sprawdzające i pole na odpowiedź zespołu z dyskusji.' },
  { id: 'brief-memo', hash: '#/brief', ai: false, el: '#memo',
    seed: p => seedTeam(p, { track: 'complaints', site: { newsRead: true } }, ['life']),
    alt: 'Notatka służbowa o zwróconej partii konserw: nadawca, adresat, data, temat i opis sprawy.' },
  { id: 'data', hash: '#/data', ai: false, el: null,
    seed: async p => { await finishedTeam(p, 'maint', 0, ['data'], 'Zespół Śledź'); await p.evaluate(() => { FSEL = 'Z2_zamykarka_2026-10-31.csv'; render(); }); await settle(p); await under(p, '.tree', 250); },
    alt: 'Strona Dane zadania „Wykrywanie awarii maszyn”: dysk firmy z dwoma zaznaczonymi folderami, zielone wskaźniki wyboru i karta zbioru danych.' },
  { id: 'demos', hash: '#/demos/metr', ai: false, el: null,
    seed: async p => { await seedTeam(p, { track: 'maint', goal: GOAL.maint, site: { newsRead: true }, dataOk: true }, ['life', 'split']); await under(p, '#main [data-taskbox]'); },
    alt: 'Część „Próg alarmu” w Procesie: lista „Do zrobienia”, suwak progu i wykres z trzema awariami maszyn.' },
  { id: 'lab-room', hash: '#/lab/maint', ai: false, el: null,
    seed: async p => { await finishedTeam(p, 'maint', 0, ['lab', 'maint'], 'Zespół Śledź'); await p.evaluate(() => { S.rooms = true; save(); render(); });
      await p.waitForFunction(() => X.room && X.room.handle.status === 'ready' && !X.room.flat, null, { timeout: 60000 }); await p.waitForTimeout(3000); await under(p, '#roomHost', 0); },
    alt: 'Laboratorium wykrywania awarii maszyn jako pokój 3D: hala z pięcioma ponumerowanymi stanowiskami i podpowiedzią, co zrobić teraz.' },
  { id: 'lab-pick', hash: '#/lab/maint', ai: false, el: null,
    seed: async p => { await finishedTeam(p, 'maint', 3, ['lab', 'maint'], 'Zespół Śledź'); await station(p, 'results'); await p.waitForTimeout(3000); await under(p, '#mtSecPick', 60); },
    alt: 'Ostatnie stanowisko laboratorium, „Wybór wersji do wdrożenia”: zapisane eksperymenty z wynikami i wnioskami zespołu, trzeci oznaczony jako wdrażana wersja.' },
  { id: 'risk', hash: '#/demos/risk', ai: false, el: null,
    seed: async p => { await seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, dataOk: true }, ['life', 'split', 'metr', 'tok', 'rag']);
      for (const id of ['privacy', 'hallucination']) await p.click(`#riskDemo [data-r="${id}"] [data-o="0"]`);
      await p.evaluate(() => document.querySelector('#riskDemo [data-r="privacy"]').scrollIntoView({ block: 'start' })); },
    alt: 'Karty ryzyk w zadaniu „Analiza reklamacji” (dane osobowe, zmyślona obietnica) z wybraną odpowiedzią i widocznym komentarzem.' },
  { id: 'golive', hash: '#/arch', ai: false, el: '#goLive',
    seed: async p => { await seedTeam(p, { track: 'maint', goal: GOAL.maint, site: { newsRead: true } }, ['life']);
      await p.click('#goLive [data-d=stopAuthority] [data-o=operator]'); await p.click('#goLive [data-d=monitor] [data-o=falseAlarms]');
      await p.click('#goLive [data-d=runWhere] [data-o=local]'); await p.click('#goLive [data-d=reviewEvery] [data-o=quarterly]'); },
    alt: 'Cztery decyzje wdrożeniowe w zadaniu „Wykrywanie awarii maszyn”, wszystkie z odpowiedzią i widoczną konsekwencją.' },
  { id: 'arch', hash: '#/arch', ai: false, el: '#archOut',
    seed: p => seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, arch: { sel: Object.fromEntries(['mail', 'clean', 'split', 'anon', 'llm', 'hitl', 'dash', 'mon'].map(k => [k, true])), infra: 'hybrid' } }, ['life']),
    alt: 'Schemat blokowy architektury rozwiązania złożony z wybranych komponentów.' },
  { id: 'report-gaps', hash: '#/deliver', ai: false, el: '#delivGaps',
    seed: p => seedTeam(p, { name: '', track: 'complaints', goal: GOAL.complaints, site: { newsRead: true } }, ['life']),
    alt: 'Lista „W raporcie brakuje jeszcze”: między innymi nazwa zespołu, wybór danych, wynik z laboratorium, wdrożenie, test końcowy i karty ryzyk, każda pozycja z odnośnikiem.' },
  { id: 'badges', hash: '#/deliver', ai: false, el: '#badgeList',
    seed: p => seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, log: [SAVED_EXPERIMENT], risks: RISKS }, ['life', 'split', 'metr', 'tok', 'rag']),
    alt: 'Sześć odznak zadania „Analiza reklamacji”: zdobyte i brakujące, z opisem, co jeszcze trzeba zrobić.' },
  { id: 'golive-live', hash: '#/golive', ai: false, el: null,
    seed: async p => { await finishedTeam(p, 'vision', null, ['golive'], 'Zespół Kamera');
      await p.waitForFunction(() => { const b = document.querySelector('#vdStep'); return b && !b.disabled; }, null, { timeout: 180000 });
      for (let i = 0; i < 30; i++) await p.click('#vdStep');
      await under(p, '#vdLine', 150); },
    alt: 'Strona Wdrożenie zadania „Wizyjna kontrola jakości”: puszka przed kamerą z decyzją modelu, ostatnie puszki na taśmie i liczniki wykrytych wad oraz fałszywych alarmów.' },
  { id: 'final-test', hash: '#/deliver', ai: false, el: null,
    seed: async p => { await finishedTeam(p, 'vision', null, ['deliver'], 'Zespół Kamera'); await p.waitForTimeout(3000); await under(p, '#dpTest'); },
    alt: 'Test końcowy na stronie Wyniki i raport: 19 z 20 wad wykrytych, 2 fałszywe alarmy na 40 dobrych puszkach, omówienie wyniku i lista pomyłek ze zdjęciami.' },
  { id: 'ai-card', hash: '#/lab/complaints', ai: false, el: '#aiBar',
    seed: async p => { await seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, dataOk: true, risks: RISKS }, ['life', 'split', 'metr', 'tok', 'rag']); await p.evaluate(() => { S.rooms = false; save(); render(); }); await station(p, 'brief'); },
    alt: 'Karta „Model językowy przez serwer zajęć” przed połączeniem: pole na kod zajęć, wybór modelu, przycisk „Połącz” i przycisk „Przejdźcie dalej bez kodu”.' },
  // The first experiment without a class code: the app answers from its own recorded model answers (replay.json, real answers
  // recorded by tools/record-replay.mjs) and says so on the page. No model is called.
  { id: 'ai-recorded', hash: '#/lab/complaints', ai: false, el: null,
    seed: async p => { await seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, dataOk: true, risks: RISKS }, ['life', 'split', 'metr', 'tok', 'rag']);
      await p.evaluate(() => { const L = team().lab.compl; L.pool = CM_POOL.filter(x => !x.trap).map(x => x.id); L.anon = { name: true, phone: true, mail: true, addr: true }; L.k = 0; L.prev = true; S.rooms = false; aiReplayOnly(true); save(); render(); });
      await station(p, 'experiment'); await p.click('#cRun');
      await p.waitForFunction(() => { const r = document.querySelector('#cRes'); return r && r.dataset.calls && document.querySelector('#cRes').dataset.aiRun !== 'running'; }, null, { timeout: 60000 });
      await settle(p); await under(p, '#cRes', 90); },
    alt: 'Laboratorium analizy reklamacji po przebiegu na nagranych odpowiedziach modelu: 11 z 16 trafionych kategorii, 4 z 4 zgłoszeń o bezpieczeństwie żywności, koszt przebiegu.' },
  { id: 'example', hash: '#/home', ai: false, el: null,
    seed: async p => { await seedTeam(p, { name: 'Moja praca', track: 'vision', site: { newsRead: true } }); await p.click('#showExample'); await settle(p); },
    alt: 'Podgląd przykładowego, celowo niepełnego projektu kontroli wizyjnej z żółtym paskiem „To podgląd” i podsumowaniem raportu.' },
  { id: 'team-file', hash: '#/home', ai: false, el: '#teamBar',
    seed: p => seedTeam(p, { track: 'complaints', goal: GOAL.complaints, site: { newsRead: true } }, ['life']),
    alt: 'Pasek zespołu z nazwą „Zespół Szprot”, postępem i przyciskami pobierania i wczytywania pliku zespołu.' },
];

// The two AI shots share one model run, so they are taken together by aiShots() rather than by the per-shot loop.
SHOTS.push(
  { id: 'ai-run', ai: true, el: null,
    alt: 'Laboratorium analizy reklamacji po jednym przebiegu modelu na zestawie deweloperskim: trafność, wykrywanie zagrożeń, koszt i czas.' },
  { id: 'ai-bar', ai: true, el: '#aiBar',
    alt: 'Karta „Model językowy przez API” ze stanem „połączono”, liczbą tokenów, kosztem i czasem odpowiedzi.' });

const args = process.argv.slice(2);
const AI_IDS = ['ai-run', 'ai-bar'];
const mode = ['base', 'ai', 'all'].includes(args[0]) ? args.shift() : 'base';
const ids = args;
const todo = SHOTS.filter(s => (mode === 'all' || (mode === 'ai') === s.ai) && (!ids.length || ids.includes(s.id)));
const unknown = ids.filter(i => !SHOTS.some(s => s.id === i));
if (unknown.length) { console.error('Unknown shot id(s): ' + unknown.join(', ')); process.exit(1); }
const aiTodo = todo.filter(s => s.ai), baseTodo = todo.filter(s => !s.ai);
const CC = process.env.CC || '';
if (aiTodo.length && !CC) { console.error('AI shots need the class code in the environment variable CC (not set).'); process.exit(1); }
if (!todo.length) { console.log(`No shots to take in mode "${mode}".`); process.exit(0); }

// One real model run against the class Worker (no ?ai: the app uses its default server). Nothing is written unless everything worked.
async function aiShots(wanted) {
  const REAL = `${BASE}/index.html?rooms=0`;
  const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: 2 });
  try {
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(REAL + '#/lab/complaints');
    await p.waitForFunction(() => document.documentElement.classList.contains('app-ready'), null, { timeout: 10000 });
    await p.waitForLoadState('networkidle');
    await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' });
    // Team slot 8, complaints track (the lab shows the AI card), default model (left as the app has it).
    await p.evaluate(([o]) => {
      S.lang = 'pl'; S.team = 8;
      const t = normTeam({ name: 'Zespół Szprot', onboardedAt: '2026-11-13T08:00:00.000Z', ...o });
      S.teams[8] = t; S.ai.code = ''; save(); render(); go('lab', 'complaints');
    }, [{ track: 'complaints', goal: GOAL.complaints, site: { newsRead: true }, seen: { data: true } }]);
    await p.waitForSelector('#aiBar', { timeout: 10000 });
    await fillSecret(p, '#aiCode', CC);
    await maskSecretField(p);   // style-based mask: survives a re-render of the AI card that recreates the field as type="text"
    await p.click('#aiConnect');
    const state = await p.waitForFunction(() => { const s = document.querySelector('#aiBar').dataset.aiState; return s === 'ready' || s === 'error' || s === 'offline' ? s : false; }, null, { timeout: 30000 }).then(h => h.jsonValue());
    const err = await p.$eval('#aiBar', e => e.dataset.aiError);
    if (state !== 'ready') throw new Error(err === 'bad_code' ? 'class server refused the code' : `AI card is "${state}" (${err || 'no detail'})`);
    const guard = async () => {
      const txt = await p.$eval('#aiBar', e => e.innerText + ' ' + e.dataset.aiError);
      if (/nagrane odpowiedzi|recorded answer|nagrana odpowied/i.test(await p.evaluate(() => document.body.innerText))) throw new Error('recorded answers are shown, not real model output');
      if (/budżet|budget/i.test(txt) && !/Gotowe/.test(txt)) throw new Error('budget message on the AI card');
    };
    await guard();
    // The class server caches identical requests (a cached run shows no time). A fixed extra sentence gives this run its own cache key.
    await p.fill('#cPrompt', (await p.inputValue('#cPrompt')).trimEnd() + '\nOdpowiadaj wyłącznie poprawnym JSON-em, bez komentarza.');
    await p.click('#cRun');
    await p.waitForSelector('#cRes[data-ai-run=running]', { timeout: 15000 }).catch(() => {});
    await p.waitForFunction(() => { const r = document.querySelector('#cRes'); return r && r.dataset.aiRun === 'done' && r.dataset.calls || document.querySelector('#aiBar').dataset.aiState === 'error'; }, null, { timeout: 240000 });
    await settle(p);
    if ((await p.$eval('#aiBar', e => e.dataset.aiState)) !== 'ready') throw new Error('AI card left the ready state: ' + await p.$eval('#aiBar', e => e.dataset.aiError));
    await guard();
    if (/z pamięci podręcznej|from cache/.test(await p.$eval('#cRes', e => e.closest('.card').innerText + ' ' + (document.querySelector('.ai-cost.mt') || e).innerText))) throw new Error('the run came from the server cache (no real time shown): change the prompt sentence in aiShots');
    const res = await p.$eval('#cRes', e => ({ calls: +e.dataset.calls, failed: +e.dataset.failed, cost: +e.dataset.cost, model: e.dataset.model }));
    if (!(res.calls > 0) || res.failed) throw new Error(`run incomplete: ${JSON.stringify(res)}`);
    // The class code must never reach a committed image: the field is masked by the injected style (maskSecretField)
    // and assertMasked runs right before every screenshot below; nothing is written to disk until all shots passed it.
    await p.evaluate(() => { const t = document.querySelector('#toast'); if (t) { t.hidden = true; t.textContent = ''; } });
    await settle(p);
    if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
    const spend = await p.$eval('#aiSpend', e => e.textContent);
    console.log(`run: ${res.calls} calls, ${res.model}; panel: ${spend}`);
    const out = [];
    for (const s of wanted) {
      // ai-run: the result card with accuracy, cost and time; ai-bar: the page top, away from the sticky bars.
      if (s.id === 'ai-run') await p.evaluate(() => { document.querySelector('#cRes').closest('.card').scrollIntoView({ block: 'start' }); scrollBy(0, -330); });
      else await p.evaluate(() => scrollTo(0, 0));
      await settle(p);
      if (s.el) await p.addStyleTag({ content: '.edu-header,.pathbar,.casebar,.teambar,.subnav,.tabs,[class*=sticky]{position:static!important}' });
      await assertMasked(p, CC);
      const png = s.el ? await p.locator(s.el).screenshot() : await p.screenshot();
      out.push({ s, ...(await toWebp(png)) });
    }
    // Blank the field in the DOM before the context closes (the screenshots are already taken).
    await p.evaluate(() => { const f = document.querySelector('#aiCode'); if (f) f.value = ''; }).catch(() => {});
    return out.map(({ s, b64, w, h }) => {
      const file = s.id + '.webp'; fs.writeFileSync(path.join(OUT, file), Buffer.from(b64, 'base64'));
      console.log(`ok ${s.id} ${w}x${h}`);
      return { id: s.id, file, w, h, ai: true, full: s.el === null, alt: s.alt };
    });
  } finally { await ctx.close(); }
}

fs.mkdirSync(OUT, { recursive: true });
const srv = spawn('node', [path.join(ROOT, 'tests', 'mock-server.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
let browser, toWebp;
const manifestPath = path.join(OUT, 'manifest.json');
const taken = [];
try {
  await new Promise((res, rej) => { srv.once('error', rej); srv.once('exit', c => rej(new Error('mock server exited ' + c))); srv.stdout.once('data', res); });
  browser = await chromium.launch({ args: GL_ARGS });
  // PNG -> WebP inside the browser (no image converter is installed).
  const conv = await (await browser.newContext()).newPage();
  toWebp = async png => conv.evaluate(async b64 => {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0);
    const url = cv.toDataURL('image/webp', .85);
    if (!url.startsWith('data:image/webp')) throw new Error('WebP encoding is not available in this browser');
    return { b64: url.split(',')[1], w: bmp.width, h: bmp.height };
  }, png.toString('base64'));

  for (const s of baseTodo) {
    const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: 2 });
    try {
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', e => errs.push(e.message));
      p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await p.goto(APP + s.hash);
      await p.waitForFunction(() => document.documentElement.classList.contains('app-ready'), null, { timeout: 10000 });
      await p.waitForLoadState('networkidle');
      await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' });
      await s.seed(p);
      await settle(p);
      await p.evaluate(() => { const t = document.querySelector('#toast'); if (t) { t.hidden = true; t.textContent = ''; } });
      const t = await p.$eval('#toast', e => e.hidden ? '' : e.textContent);
      if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
      if (t) throw new Error('toast still visible: ' + t);
      if (s.el) await p.addStyleTag({ content: '.edu-header,.pathbar,.casebar,.teambar,.subnav,.tabs,.room-toolbar,.room-panel-foot,[class*=sticky]{position:static!important}.help-bot{display:none!important}' });
      const png = s.el ? await p.locator(s.el).screenshot() : await p.screenshot();
      const { b64, w, h } = await toWebp(png);
      const file = s.id + '.webp';
      fs.writeFileSync(path.join(OUT, file), Buffer.from(b64, 'base64'));
      taken.push({ id: s.id, file, w, h, ai: s.ai, full: s.el === null, alt: s.alt });
      console.log(`ok ${s.id} ${w}x${h} ${(fs.statSync(path.join(OUT, file)).size / 1024).toFixed(0)} kB`);
    } finally { await ctx.close(); }
  }

  if (aiTodo.length) taken.push(...await aiShots(aiTodo));

  // Merge by id into the manifest, keeping entries (such as the ai shots) this run did not take.
  let old = { shots: [] };
  try { old = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch {}
  const byId = new Map((old.shots || []).filter(x => SHOTS.some(s => s.id === x.id)).map(x => [x.id, x]));
  taken.forEach(x => byId.set(x.id, x));
  const order = SHOTS.map(x => x.id);
  const shots = [...byId.values()].sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999));
  const commit = execFileSync('git', ['log', '-1', '--format=%h', '--', 'index.html'], { cwd: ROOT, encoding: 'utf8' }).trim();
  fs.writeFileSync(manifestPath, JSON.stringify({ commit, shots }, null, 1) + '\n');
  console.log(`manifest: ${shots.length} shots, app commit ${commit}`);
} catch (e) {
  // Any error (including Playwright call logs) is printed with the class code removed, never as an uncaught stack.
  console.error('Error: ' + redact(e && e.message || e, CC));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  srv.kill();
}
