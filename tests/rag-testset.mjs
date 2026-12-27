// Knowledge-assistant question sets: no leaks into the final test, a reachable archive trap, runs from recorded answers with some
// questions unrecorded (gateway down and the no-code mode), and the colours of the practice result tiles.
// Starts the mock server itself; no real model calls.  Usage: cd tests && node rag-testset.mjs [section...]   (port: RT_PORT, default 8846)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PORT = +process.env.RT_PORT || 8846, BASE = `http://127.0.0.1:${PORT}`, MOCK = `${BASE}/mock`;
const APP = q => `${BASE}/index.html?ai=${encodeURIComponent(MOCK)}&i18n=all${q}`;
const srv = spawn('node', [path.join(HERE, 'mock-server.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r, j) => { srv.stdout.once('data', r); srv.once('exit', c => j(new Error('mock server exited ' + c))); });
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()).catch(e => { srv.kill(); throw e; });
let pass = 0, fail = 0;
const ok = (id, cond, detail = '') => { if (cond) { pass++; console.log('  PASS', id); } else { fail++; console.log('  FAIL', id, detail); } };
const want = process.argv.slice(2);  // sections by the start of their name, e.g. scoring walk
const section = async (name, f) => { if (want.length && !want.some(w => name.startsWith(w))) return; console.log(name); try { await f(); } catch (e) { ok(name + ' ran to the end', false, String(e.message).split('\n')[0]); } };
async function open(q = '&rooms=0', hash = '#/home') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(); p.errs = [];
  p.setDefaultTimeout(8000); p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(APP(q) + hash, { timeout: 30000 }); await p.waitForFunction(() => document.documentElement.classList.contains('app-ready')); return p;
}
// A team that passed Dane, with every file read and the documents in force in the base.
const seed = p => p.evaluate(() => { const t = team(); setTrack(t, 'rag'); t.name = 'Test'; t.onboardedAt = 'x'; t.goal = '8 z 10 poprawnych'; t.seen.data = true; t.dataOk = { rag: true };
  t.dataFolders = DATA_FOLDERS.filter(g => g.kind === 'useful').map(g => g.id); t.lab.rag.read = DOCS.map(d => d.id);
  t.lab.rag.docs = DOCS.map(d => d.id).filter(id => ragDocVisible(id) && !/^(ARCH|OLD|PROJ|EMPTY|BROKEN)-/.test(id)); save(); });
const connect = async p => { await p.evaluate(async () => { S.ai.code = 'test-code'; save(); await aiCheck(); }); };

await section('question set', async () => {
  const p = await open(), r = await p.evaluate(async () => {
    const oos = s => s.filter(r => r.oos).length, src = (await Promise.all(['demos', 'deploy', 'data', 'constants', 'views-start', 'site-personas', 'challenges', 'helpbot', 'tasks'].map(f => fetch(`js/${f}.js`).then(r => r.text())))).map((t, i) => i === 3 ? t.replace(/const RQ=\[[\s\S]*?\n(?=const )/, '') : t).join('\n');
    // A question leaks when a question asked earlier shares at least half of its word stems, in Polish and in English.
    const stems = s => new Set((s.toLowerCase().match(/\p{L}{4,}/gu) || []).map(w => w.slice(0, 5))), asked = [...new Set(src.match(/[^.!?'"`\n>„”]{12,200}\?/g))].map(stems).filter(x => x.size > 2);
    const leak = r => r.q.every(q => { const a = stems(q); return asked.some(b => { const n = [...a].filter(x => b.has(x)).length; return n > 1 && n / Math.min(a.size, b.size) >= .5; }); });
    const t = team(); setTrack(t, 'rag'); t.dataFolders = DATA_FOLDERS.filter(g => g.kind === 'useful').map(g => g.id);
    return { test: [RQ_TEST.length, oos(RQ_TEST)], dev: [RQ_DEV.length, oos(RQ_DEV)], leaked: RQ_TEST.filter(leak).map(r => r.q[0]), control: RQ_DEV.filter(leak).map(r => r.q[0]),
      arch: ragDocVisible('ARCH-01'), data: dataCheck(t).ok }; });
  ok('the final test keeps at least 4 out-of-scope questions and practice at least 6', r.test[1] >= 4 && r.dev[1] >= 6 && r.test[0] - r.test[1] >= 8, JSON.stringify(r));
  ok('no final-test question is asked in a demo, a memo problem or a chat example', !r.leaked.length && ['urlop', 'śmierdzi'].every(w => r.control.some(q => q.includes(w))), JSON.stringify(r));
  ok('the archived procedure reaches the lab from a correct choice of folders', r.arch && r.data === true, JSON.stringify(r));
  ok('no page errors (question set)', !p.errs.length, p.errs.join(' | ')); await p.context().close();
});

await section('offline', async () => {
  // Recorded answers with some requests missing: up to AI_MAX_FAIL of the questions are left out, above it the run says there is no recording.
  const p = await open(), r = await p.evaluate(async () => {
    S.ai.code = 'x'; AIS.state = 'ready'; AIS.replayed = false; const set = Array.from({ length: 10 }, (_, i) => i), real = window.aiGw, go = async miss => { AIS.replayed = false;
      const keys = {}; for (const i of set) if (!miss.includes(i)) keys[hashStr(JSON.stringify({ model: aiModel().id, messages: [{ role: 'user', content: 'q' + i }], max_tokens: 5, response_format: { type: 'json_object' } }))] = { choices: [{ message: { content: '{"a":1}' } }], usage: {} };
      AIS.replay = Promise.resolve(keys); try { const res = await runBatch(set, i => callModel({ messages: [{ role: 'user', content: 'q' + i }], maxTokens: 5 }), { skipNoRec: true }); return aiCheckFailed(res); } catch (e) { return e.kind; } };
    const base = AIS.gw; aiGw = async () => { throw new GatewayError('network', 'off'); };
    const out = { none: await go([]), two: await go([4, 9]), three: await go([4, 7, 9]) }; aiGw = real; return out; });
  ok('a question without a recording is left out of an offline run', r.none === 0 && r.two === 2, JSON.stringify(r));
  // The real path with the committed replay.json: the default base and both question sets must give a scored run.
  const real = await p.evaluate(async () => { AIS.replay = undefined; AIS.replayed = false; setTrack(team(), 'rag'); aiGw = async () => { throw new GatewayError('network', 'off'); };
    const L = { docs: DOCS.map(d => d.id).filter(i => !/^(ARCH|OLD|PROJ|EMPTY|BROKEN)-/.test(i)), size: 40, overlap: 0, k: 3, min: .3, ins: null, judge: false }, t = team(); t.dataFolders = DATA_FOLDERS.map(g => g.id); t.lab.rag.read = DOCS.map(d => d.id); Object.assign(t.lab.rag, L);
    try { const ch = ragChunk(ragDocIds(t.lab.rag), 40, 0), v = await ragVecs(ch.map(c => c.text), {}); ragSetBase(ragBaseSig(t.lab.rag), ch, v.vecs, { source: 'cache', calls: 0, tok: 0, cost: 0, paid: 0, ms: 0, cached: 0, replayed: 0, local: 0 });
      const o = {}; for (const [n, s] of [['dev', RQ_DEV], ['test', RQ_TEST]]) { const e = await ragEvalLLM(L, s, {}); o[n] = [e.failed, e.res.n, e.res.nOos]; } return o; } catch (e) { return { err: e.kind || e.message }; } });
  ok('the default offline run scores practice and the final test from replay.json', !!real.dev && real.dev[1] === 26 && real.test[1] === 8 && real.test[2] >= 2, JSON.stringify(real));
  ok('an offline run mostly without recordings says so', r.three === 'network', JSON.stringify(r));
  await p.context().close();
});

await section('result tiles', async () => {
  const p = await open(); await seed(p); await fetch(MOCK + '/reset'); await connect(p);
  await p.evaluate(() => go('lab', 'rag')); await p.waitForSelector('#ragBuildBtn', { state: 'attached' });
  const click = s => p.evaluate(s => document.querySelector(s).click(), s);
  await click('#ragBuildBtn'); await p.waitForFunction(() => ragReady()); await click('#ragRun');
  await p.waitForFunction(() => !AIS.run && !!lab().rag.mrun, null, { timeout: 30000 });
  // The refusals tile follows the final test's rule: green only when every out-of-scope question was refused.
  const tones = await p.evaluate(() => { const m = lab().rag.mrun, keep = m.res.ref, out = {}; for (const [k, v] of [['some', m.res.nOos - 1], ['all', m.res.nOos]]) { m.res.ref = v; render(); const e = [...document.querySelectorAll('.stat')].find(x => x.querySelector('b').textContent === `${v}/${m.res.nOos}`); out[k] = e ? (e.className.match(/tone-(\w+)/) || [])[1] : 'no tile'; } m.res.ref = keep; render(); return out; });
  ok('the practice refusals tile is red until every out-of-scope question is refused', tones.some === 'red' && tones.all === 'green', JSON.stringify(tones));
  // The correct-answers tile uses the final test's limits: green from 75%, yellow from 50%, red below.
  const okTones = await p.evaluate(() => { const m = lab().rag.mrun, n = m.res.n, keep = m.res.ok, out = []; for (const v of [Math.ceil(n * .75), Math.ceil(n * .75) - 1, Math.ceil(n * .5), Math.ceil(n * .5) - 1]) { m.res.ok = v; render(); const e = [...document.querySelectorAll('#proto .stat')].find(x => x.querySelector('b').textContent === `${v}/${n}`); out.push(e ? (e.className.match(/tone-(\w+)/) || [])[1] : 'no tile'); } m.res.ok = keep; render(); return out; });
  ok('the practice correct-answers tile is green from 75%, yellow from 50% and red below', okTones.join() === 'green,yellow,yellow,red', JSON.stringify(okTones));
  ok('no page errors (tiles)', !p.errs.length, p.errs.join(' | ')); await p.context().close();
});

await section('no-code final test', async () => {
  // Without a class code: practice run, pick, go-live, final test and its saving, all from the real replay.json.
  const p = await open(); await seed(p); await p.evaluate(() => { S.ai.code = ''; save(); aiReplayOnly(true); go('lab', 'rag'); });
  await p.waitForSelector('#ragBuildBtn', { state: 'attached' }); const click = s => p.evaluate(s => document.querySelector(s).click(), s);
  await click('#ragBuildBtn'); await p.waitForFunction(() => ragReady(), null, { timeout: 20000 }); await click('#ragRun');
  await p.waitForFunction(() => !AIS.run && !!lab().rag.mrun, null, { timeout: 20000 });
  ok('the no-code practice run is scored and the bar shows no error', await p.evaluate(() => lab().rag.mrun.res.n === 26 && lab().rag.mrun.failed === 2 && !AIS.err), await p.evaluate(() => JSON.stringify([lab().rag.mrun.res, AIS.err])));
  await p.evaluate(() => { const n = document.querySelector('#expNote'); n.value = 'Wniosek z nagranego przebiegu'; n.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#sv').click(); });
  await p.evaluate(() => { const l = team().log.at(-1); lab().rag.pick = l.id; ragApplyPick(lab().rag, l.cfg); save(); go('golive'); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const D = team().deploy; DP_PROBLEMS().forEach(([k]) => D.checks[k] = 'yes'); save(); go('deliver'); });
  await p.waitForSelector('#dpRun:not([disabled])'); await click('#dpRun'); await p.waitForSelector('#dpSave', { state: 'attached', timeout: 20000 });
  const r = await p.evaluate(() => ({ res: team().deploy.res, left: document.querySelectorAll('.dp-row[data-why=err]').length, txt: document.querySelector('.dp-row[data-why=err]').textContent, vs: document.querySelector('#dpVsGoal').textContent }));
  ok('the no-code final test is scored without the two unrecorded questions and says why', r.res.n === 8 && r.res.nOos === 2 && r.left === 2 && /Brak nagrania/.test(r.txt) && !/serwera zajęć/.test(r.txt) && /poprawnych odmów/.test(r.vs), JSON.stringify(r));
  await p.evaluate(() => { document.querySelector('[name=dpMeets][value=no]').click(); const n = document.querySelector('#dpNote'); n.value = 'Poprawimy polecenie i próg.'; n.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#dpSave').click(); });
  ok('the no-code final test can be saved', await p.evaluate(() => team().deploy.done === true));
  ok('no page errors (no-code)', !p.errs.length, p.errs.join(' | ')); await p.context().close();
});

await browser.close(); srv.kill();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
