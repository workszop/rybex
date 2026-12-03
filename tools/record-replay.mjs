// Records replay.json: real Polish answers from both models for the default runs, used when the Worker is unreachable.
// Rerun whenever prompts, photos or default settings change (replay matches exact request bodies).
// Usage (from the repo root, costs about $0.04 of team 8's daily budget; repeated requests come free from the Worker cache):
//   CC='class-code' node tools/record-replay.mjs
// Options (environment):
//   AI=<url>   Worker URL passed to the app as ?ai= (the app accepts only localhost or the staging gateway); default: the app's real Worker.
//              The tool checks after loading that the app really uses this URL and stops before any call if not.
//   PORT=<n>   port of the local app server the tool starts (tests/mock-server.mjs); default 8800.
//   OUT=<path> where to write the recording; default: replay.json in the repo root.
//              Required when AI is set, and it may not be the repo's replay.json: a recording from another Worker
//              (the mock) must never replace the real answers the app falls back to.
// Dry run against the mock Worker (no real calls, nothing spent, the repo's replay.json untouched):
//   CC=test-code AI=http://127.0.0.1:8800/mock OUT=/tmp/replay-mock.json node tools/record-replay.mjs
import { chromium } from '../tests/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.env.CC) { console.error('Set the class code: CC=... node tools/record-replay.mjs'); process.exit(1); }
const PORT = +process.env.PORT || 8800;
const AI = process.env.AI || '', REPLAY = path.join(ROOT, 'replay.json');
// rooms=0: the plain lab page, so the controls are there without the 3D room.
const Q = '?rooms=0' + (AI ? '&ai=' + encodeURIComponent(AI) : '');
const OUT = path.resolve(process.env.OUT || REPLAY);
// Same file even through symlinks or relative paths (OUT may not exist yet: compare its resolved directory).
const real = f => { try { return fs.realpathSync(f); } catch { try { return path.join(fs.realpathSync(path.dirname(f)), path.basename(f)); } catch { return path.resolve(f); } } };
if (AI && !process.env.OUT) { console.error('AI is set: also set OUT to a file outside the repo, e.g. OUT=/tmp/replay-mock.json (replay.json keeps the real answers).'); process.exit(1); }
if (AI && real(OUT) === real(REPLAY)) { console.error(`AI is set: OUT may not be the repo's replay.json (${REPLAY}); write the dry run elsewhere.`); process.exit(1); }
const srv = spawn('node', [path.join(ROOT, 'tests', 'mock-server.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => srv.stdout.once('data', r));
const b = await chromium.launch().catch(e => { srv.kill(); throw e; }); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); const toasts = [];
try {
  await p.goto(`http://127.0.0.1:${PORT}/rybex-ai-workshop.html${Q}#/lab/rag`);
  await p.waitForFunction(() => document.documentElement.classList.contains('app-ready'));
  if (AI) { const used = await p.evaluate(() => AI_URL), want = AI.replace(/\/+$/, '');
    if (used !== want) throw Object.assign(new Error(`The app ignored AI=${AI} and would call ${used} (it accepts only a localhost or staging-gateway URL). Nothing was run.`), { code: 'AI_IGNORED' }); }
  await p.evaluate(() => { S.team = 8; S.lang = 'pl'; save(); render(); });
  // Every language-model lab shows the AI bar; the knowledge assistant is open already.
  await p.waitForSelector('#aiBar');
  await p.fill('#aiCode', process.env.CC); await p.click('#aiConnect');
  await p.waitForFunction(() => document.querySelector('#aiBar').dataset.aiState === 'ready', null, { timeout: 20000 });
  const run = async (sel, what) => {
    await p.click(sel); await p.waitForTimeout(300); await p.waitForFunction(() => !AIS.run, null, { timeout: 600000 });
    const t = await p.$eval('#toast', e => e.hidden ? '' : e.textContent); if (t && !/Zapisano|Saved/.test(t)) toasts.push(what + ': ' + t);
    console.log('done', what, 'recorded', await p.evaluate(() => AIS.rec.size), 'calls', await p.evaluate(() => AIS.calls));
  };
  const lab = async k => { await p.evaluate(k => go('lab', k), k); await p.waitForTimeout(300); };
  // The vision lab trains its own model in the browser and makes no model calls, so nothing of it is recorded.
  for (const model of ['deepseek', 'haiku']) {
    await lab('rag'); await p.selectOption('#aiModel', model);
    // The knowledge base on the default settings first (documents, fragment size, overlap): the embedding requests are recorded
    // on the first model's pass; the second pass finds the vectors in the browser and asks for nothing.
    // The reworked lab offers only documents from the folders marked on the Dane page: the useful folders are marked (a passed
    // data audit) and every document in force there is read and in the base.
    await p.evaluate(() => { const t = team(); setTrack(t, 'rag'); t.dataFolders = DATA_FOLDERS.filter(g => g.kind === 'useful').map(g => g.id); t.dataOk = true; t.lab.rag.read = DOCS.map(d => d.id); save(); });
    await p.evaluate(() => { const L = lab().rag, d = defaultLab().rag; Object.assign(L, { docs: DOCS.map(x => x.id).filter(id => ragDocVisible(id) && !/^(ARCH|OLD|PROJ|EMPTY|BROKEN)-/.test(id)), size: d.size, overlap: d.overlap, k: d.k, min: d.min, ins: null, judge: true, revealed: false }); save(); render(); });
    await run('#ragBuildBtn', model + ' rag build');
    await p.waitForFunction(() => document.querySelector('#ragBase').dataset.built === 'true', null, { timeout: 60000 });
    await run('#ragRun', model + ' rag dev');
    await p.evaluate(() => { lab().rag.revealed = true; save(); render(); }); await run('#ragRun', model + ' rag test');
    await p.evaluate(() => { lab().rag.revealed = false; save(); });
    await lab('complaints');
    // The complaints wizard: the good tickets of both exports in the example pool, anonymisation done, the default instruction;
    // the practice set with 0 and 5 examples, then the go-live inbox and the final test as a picked version runs them (k=0 and k=5).
    await p.evaluate(() => { const t = team(), L = lab().compl; setTrack(t, 'complaints'); t.cmFolders = ['cs09', 'cs10', 'qual']; L.pool = CM_POOL.filter(x => !x.trap).map(x => x.id); L.read = L.pool.slice(); L.anon = { name: 1, phone: 1, mail: 1, addr: 1 }; L.k = 0; L.revealed = false; L.draft = null; save(); render(); });
    await run('#cRun', model + ' compl dev k=0');
    await p.evaluate(() => { lab().compl.k = 5; save(); render(); }); await run('#cRun', model + ' compl dev k=5');
    // A team without the code can pick only a recorded version (k=0 or k=5): its go-live inbox sort and its final test, for both.
    for (const k of [5, 0]) {
      await p.evaluate(k => { lab().compl.k = k; save(); }, k);
      const bad = await p.evaluate(() => runBatch(CM_NEW(), ([, x]) => cmClassify(x)).then(r => r.filter(x => !x || !x.ok).length, () => -1));
      await p.evaluate(() => cmRunLLM({ rows: CM_TEST(), setName: 'test', L: lab().compl }).then(() => 0, () => 0));
      console.log('done', model + ` compl go-live inbox + test k=${k}`, bad ? `(${bad} inbox calls failed)` : '');
    }
  }
  const json = await p.evaluate(() => aiRecordedJSON());
  fs.writeFileSync(OUT, json);
  console.log(JSON.stringify({ entries: Object.keys(JSON.parse(json)).length, bytes: json.length, cost: await p.evaluate(() => AIS.cost), teamSpend: await p.evaluate(() => AIS.teamSpend), toasts, errs }));
} catch (e) { if (e.code !== 'AI_IGNORED') throw e; console.error(e.message); process.exitCode = 1; } finally { await b.close(); srv.kill(); }
