// replay coverage: every default run that "Przejdźcie dalej bez kodu" promises must be in replay.json.
// The recorded answer is looked up by a hash of the whole request body, so any change to a default prompt, the practice tickets,
// the anonymisation or the models makes the no-code lab stop at experiment 1 ("dla tego przebiegu nagrania nie ma").
// This walks the same default runs as tools/record-replay.mjs, in the no-code mode, with no network: a miss fails the suite.
// Exception: the questions in UNRECORDED (out of scope, added after the last recording) are left out of a no-code run. After a
// re-recording empty the list.
// When it fails: CC=<class code> node tools/record-replay.mjs  (see the tool's header), then run this again.
// Usage: cd tests && node replay.mjs   (port: RP_PORT, default 8841)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = +process.env.RP_PORT || 8841;
const UNRECORDED = ['W jakiej temperaturze przechowuje się gotowe konserwy w magazynie?', 'Ile puszek mieści się w jednym koszu retorty?', 'Ile trwa wymiana rolek zamykających?', 'Jaki smar stosuje się w etykieciarkach?'];
let pass = 0, fail = 0;
const ok = (id, cond, detail = '') => { if (cond) { pass++; console.log('  PASS', id); } else { fail++; console.log('  FAIL', id, detail); } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
});
await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()).catch(e => { srv.close(); throw e; });
try {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 } }), p = await ctx.newPage(), errs = [], outside = [];
  p.on('pageerror', e => errs.push(e.message));
  // No call may leave the machine: the no-code mode answers from replay.json only.
  await ctx.route(u => !/^http:\/\/127\.0\.0\.1|fonts\.(googleapis|gstatic)\.com/.test(u.toString()), r => { outside.push(r.request().url()); r.abort(); });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?rooms=0#/lab/rag`);
  await p.waitForFunction(() => document.documentElement.classList.contains('app-ready'));
  await p.evaluate(() => { S.team = 8; S.lang = 'pl'; S.ai.code = ''; save(); render(); aiReplayOnly(true); });
  // Wrap the replay lookup to count hits and misses by request.
  await p.evaluate(() => { window.__rp = { hit: 0, miss: 0 }; const f = window.aiReplay; window.aiReplay = async k => { const r = await f(k); window.__rp[r ? 'hit' : 'miss']++; return r; }; });
  const run = async (sel, what, set = '') => {
    await p.evaluate(() => { window.__rp = { hit: 0, miss: 0 }; AIS.err = ''; });
    // A step that cannot start (an earlier miss left the base unbuilt) is a failure of its own, not a crash.
    if (!(await p.$eval(sel, b => !b.disabled).catch(() => false))) { ok(`${what}: can start`, false, sel + ' disabled or missing'); return; }
    await p.click(sel); await p.waitForTimeout(300); await p.waitForFunction(() => !AIS.run, null, { timeout: 120000 });
    const r = await p.evaluate(() => ({ ...window.__rp, err: AIS.err }));
    // A question set may miss only the questions known to have no recording, and the run must still give a score.
    const q = set ? await p.evaluate(([set, un]) => { const m = lab().rag.mrun, Q = set === 'test' ? RQ_TEST : RQ_DEV; return { set: m && m.set, left: m ? m.rows.filter(x => x.err).map(x => x.q) : null, want: Q.map(x => x.q[0]).filter(x => un.includes(x)), n: m && m.res.n, inScope: Q.filter(x => !x.oos).length }; }, [set, UNRECORDED]) : null;
    if (q) ok(`${what}: scored from replay.json, only the unrecorded questions left out`, q.set === set && q.left.join() === q.want.join() && q.n === q.inScope && r.miss === q.want.length && r.hit > 0 && !r.err, JSON.stringify({ ...r, ...q }));
    else ok(`${what}: every call answered from replay.json`, r.miss === 0 && r.hit > 0 && r.err !== 'replay_miss', JSON.stringify(r));
  };
  const lab = async k => { await p.evaluate(k => go('lab', k), k); await p.waitForTimeout(300); };
  for (const model of ['deepseek', 'haiku']) {
    await lab('rag'); await p.selectOption('#aiModel', model);
    await p.evaluate(() => { const t = team(); setTrack(t, 'rag'); t.dataFolders = DATA_FOLDERS.filter(g => g.kind === 'useful').map(g => g.id); t.dataOk = true; t.lab.rag.read = DOCS.map(d => d.id); save(); });
    await p.evaluate(() => { const L = lab().rag, d = defaultLab().rag; Object.assign(L, { docs: DOCS.map(x => x.id).filter(id => ragDocVisible(id) && !/^(ARCH|OLD|PROJ|EMPTY|BROKEN)-/.test(id)), size: d.size, overlap: d.overlap, k: d.k, min: d.min, ins: null, judge: true, revealed: false }); save(); render(); });
    if (model === 'deepseek') await run('#ragBuildBtn', 'rag base build');
    await p.waitForFunction(() => document.querySelector('#ragBase').dataset.built === 'true', null, { timeout: 60000 }).catch(() => {});
    await run('#ragRun', model + ' rag practice run', 'dev');
    // The recorded test runs too: the test set after the reveal, then the complaints go-live inbox and final test at k=5 and k=0.
    await p.evaluate(() => { lab().rag.revealed = true; save(); render(); }); await run('#ragRun', model + ' rag test run', 'test');
    await p.evaluate(() => { lab().rag.revealed = false; save(); });
    await lab('complaints');
    await p.evaluate(() => { const t = team(), L = lab().compl; setTrack(t, 'complaints'); t.cmFolders = ['cs09', 'cs10', 'qual']; L.pool = CM_POOL.filter(x => !x.trap).map(x => x.id); L.read = L.pool.slice(); L.anon = { name: 1, phone: 1, mail: 1, addr: 1 }; L.k = 0; L.revealed = false; L.draft = null; save(); render(); });
    await run('#cRun', model + ' complaints practice run, k=0 (experiment 1)');
    await p.evaluate(() => { lab().compl.k = 5; save(); render(); }); await run('#cRun', model + ' complaints practice run, k=5');
    // Without the code a team can pick only a recorded version, k=0 or k=5: its go-live inbox sort and final test must replay.
    for (const k of [5, 0]) {
      await p.evaluate(k => { lab().compl.k = k; save(); window.__rp = { hit: 0, miss: 0 }; AIS.err = ''; }, k);
      const ib = await p.evaluate(() => runBatch(CM_NEW(), ([, x]) => cmClassify(x)).then(r => ({ ...window.__rp, failed: r.filter(x => !x || !x.ok).length }), e => ({ ...window.__rp, failed: String((e && e.kind) || e) })));
      ok(`${model} go-live inbox sort, k=${k}: every call answered from replay.json`, ib.miss === 0 && ib.hit > 0 && !ib.failed, JSON.stringify(ib));
      await p.evaluate(() => { window.__rp = { hit: 0, miss: 0 }; AIS.err = ''; });
      const tr = await p.evaluate(() => cmRunLLM({ rows: CM_TEST(), setName: 'test', L: lab().compl }).then(() => '', e => String((e && e.code) || e)).then(e => ({ ...window.__rp, err: AIS.err || e })));
      ok(`${model} complaints final test, k=${k}: every call answered from replay.json`, tr.miss === 0 && tr.hit > 0 && !tr.err, JSON.stringify(tr));
    }
  }
  ok('no request left the machine', !outside.length, outside.slice(0, 3).join(' | '));
  ok('no page errors', !errs.length, errs.join(' | '));
} finally { await browser.close(); srv.close(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
