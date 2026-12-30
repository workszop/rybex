// The vision track's photos and its real model: the generated photo set with its faulty photos, the file:// bundle, the
// error instead of drawn cans, TF.js loaded only for the vision lab, the MobileNet descriptions, the trained layer
// (ranges, not exact numbers: the trade-offs the lab teaches), repeatability, the occlusion map and the training pool.
// Usage: cd tests && node vision.mjs   (V_PORT=<port> when 8833 is taken)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..'), DIR = path.join(ROOT, 'assets', 'vision-generated', 'web');
const PORT = +process.env.V_PORT || 8833, BASE = `http://127.0.0.1:${PORT}`;
const APP = (hash = '#/home', q = '') => `${BASE}/index.html?rooms=0${q}${hash}`;
let pass = 0, fail = 0;
const ok = (id, cond, detail = '') => { if (cond) { pass++; console.log('  PASS', id); } else { fail++; console.log('  FAIL', id, detail); } };

// ─── Static: the manifest, the faulty photos and the file:// bundle ───
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const by = s => man.images.filter(e => e.split === s), traps = by('train').filter(e => e.trap);
ok('manifest: 98 training photos (90 clean + 8 faulty), 60 practice, 60 test', by('train').length === 98 && traps.length === 8 && by('val').length === 60 && by('test').length === 60, [by('train').length, traps.length].join());
ok('faulty photos: 2 blurry, 2 copies of practice-set photos, 2 mislabelled, 2 from line 3', ['blur', 'dup', 'mislabel', 'line'].every(k => traps.filter(e => e.trap === k).length === 2), JSON.stringify(traps.map(e => e.trap)));
ok('every copy points at a practice-set photo and every mislabelled one names its true type', traps.filter(e => e.trap === 'dup').every(e => by('val').some(v => v.id === e.dupOf)) && traps.filter(e => e.trap === 'mislabel').every(e => e.truth && e.truth !== e.type));
ok('the faulty photos sit among the clean ones, not at the end', by('train').findIndex(e => e.trap) < 20 && by('train').slice(-1)[0].trap === undefined);
ok('every file in the manifest exists', man.images.every(e => fs.existsSync(path.join(DIR, e.file))));
{ const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(DIR, 'photos.js'), 'utf8'), sb); const B = sb.window.RYBEX_VISION_BUNDLE;
  ok('photos.js (file://) holds the same manifest and the same bytes as the WebP files', JSON.stringify(B.manifest) === JSON.stringify(man) && man.images.every(e => B.images[e.file] === 'data:image/webp;base64,' + fs.readFileSync(path.join(DIR, e.file)).toString('base64')), 'rebuild: node tools/vision-bundle.mjs'); }
ok('the five dented photos once labelled good are dents: 20 defects and 40 good cans in practice and in the test', ['test_016', 'test_040', 'train_007', 'val_011', 'val_045'].every(id => man.images.find(e => e.id === id).type === 'dent') && ['val', 'test'].every(s => by(s).filter(e => e.type !== 'ok').length === 20));
ok('the earlier photo set is gone', !fs.existsSync(path.join(ROOT, 'assets', 'vision-realistic')));

const srv = spawn('node', [path.join(HERE, 'mock-server.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => srv.stdout.once('data', r));
const browser = await chromium.launch().catch(e => { srv.kill(); throw e; });
async function page(url, before) { const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|openrouter/.test(m.text())) p.errs.push(m.text()); });
  if (before) await before(p); await p.goto(url); await p.waitForFunction(() => document.documentElement.classList.contains('app-ready'), null, { timeout: 15000 }); return p; }
const seedPool = (p, folders = ['cam2a', 'cam2b']) => p.evaluate(f => { const t = team(); t.name = 'Wizja'; t.onboardedAt = 'x'; t.track = 'vision'; t.dataFolders = f; t.dataOk = f.length === 2; save(); render(); }, folders);
const ready = p => p.waitForFunction(() => document.body.dataset.visionEmbed === 'ready' || document.body.dataset.visionStatus === 'error', null, { timeout: 120000 });
const trained = p => p.waitForFunction(() => { const r = document.querySelector('#visRes'); return r && r.dataset.trained === 'true' && !X.visBusy; }, null, { timeout: 90000 });
try {
  // ─── The home page stays light ───
  { const p = await page(APP('#/home'));
    await p.waitForTimeout(800);
    ok('home page: no TensorFlow.js, no MobileNet, no photos loaded', await p.evaluate(() => typeof tf === 'undefined' && !window.RYBEX_MOBILENET && !VIS.initialized && !document.querySelector('script[data-tf-src]')));
    ok('no page errors (home)', !p.errs.length, p.errs.join(' | ')); await p.context().close(); }
  // ─── The vision lab over HTTP: photos, engine, model ───
  const p = await page(APP('#/lab/vision')); await seedPool(p); await ready(p);
  const st = await p.evaluate(() => ({ status: VIS.status, n: VIS.photoCount, items: VIS.train.length + VIS.val.length + VIS.test.length, emb: [...VIS.train, ...VIS.val, ...VIS.test].every(i => i.emb && i.emb.length === 256), tf: document.documentElement.dataset.tf, src: VIS.train.every(i => i.source === 'photo'), key: VIS.datasetKey, ms: VIS.embed.ms }));
  ok('the vision lab loads TF.js and MobileNet and describes all 218 photos with 256 numbers each', st.status === 'ready' && st.n === 218 && st.items === 218 && st.emb && st.tf === 'ready' && st.src, JSON.stringify(st));
  ok('the training pool follows the marked folders: both camera exports = 98 photos, the faulty ones included', await p.evaluate(() => visPool().length === 98 && visPool().filter(i => i.trap).length === 8));
  const M = await p.evaluate(() => { const L = lab().vision, run = (o, thrs = [.3, .5, .7]) => { Object.assign(L, { n: 30, rounds: 100, hidden: 0, excl: [] }, o); const m = visNewTrainer(L); m.step(L.rounds); const r = thrs.map(t => { const R = visEval(m, VIS.val, t); return { tp: R.m.tp, fp: R.m.fp }; }), curve = m.curve.slice(), p0 = Array.from(m.probAll(VIS.val.slice(0, 5).map(i => i.emb)).flat()); m.dispose(); return { r, curve, p0 }; };
    const clean = VIS.train.filter(i => i.trap).map(i => i.id), t0 = tf.memory().numTensors;
    const out = { def: run({}), again: run({}), cleanDef: run({ excl: clean }), n10: run({ n: 10, rounds: 300, excl: clean }), n90: run({ n: 90, rounds: 300, excl: clean }), n90r1000: run({ n: 90, rounds: 1000, excl: clean }), n90r10: run({ n: 90, rounds: 10, excl: clean }), h32: run({ n: 90, rounds: 300, hidden: 32, excl: clean }) };
    Object.assign(L, { n: 30, rounds: 100, hidden: 0, excl: [] }); save(); out.leak = tf.memory().numTensors - t0; return out; });
  const at = (k, i = 1) => M[k].r[i];
  ok('default settings (30 photos, 100 rounds): 10–20 of 20 defects, at most 15 false alarms', at('def').tp >= 10 && at('def').fp <= 15, JSON.stringify(M.def.r));
  ok('repeatable: the same settings give the same model, number for number', JSON.stringify(M.def.p0) === JSON.stringify(M.again.p0) && JSON.stringify(M.def.r) === JSON.stringify(M.again.r));
  ok('faulty photos hurt: without them the model catches at least 2 more defects at the same settings', at('cleanDef').tp >= at('def').tp + 2, JSON.stringify([M.def.r, M.cleanDef.r]));
  ok('more photos = fewer false alarms (90 vs 10 photos, at least 4 fewer)', at('n90').fp + 4 <= at('n10').fp && at('n90').tp >= 15, JSON.stringify([M.n10.r, M.n90.r]));
  ok('rounds level off: 1000 rounds are within 2 false alarms and 1 defect of 300; 10 rounds are clearly worse on the practice set', Math.abs(at('n90r1000').fp - at('n90').fp) <= 2 && Math.abs(at('n90r1000').tp - at('n90').tp) <= 1 && M.n90r10.curve.at(-1)[1] > M.n90.curve.at(-1)[1] + .1, JSON.stringify([M.n90r10.curve.at(-1), M.n90.curve.at(-1), M.n90r1000.r]));
  ok('the extra layer: no more false alarms, but no more defects caught either at threshold .5', at('h32').fp <= at('n90').fp && at('h32').tp <= at('n90').tp, JSON.stringify([M.n90.r, M.h32.r]));
  ok('a lower threshold never catches fewer defects nor raises fewer alarms', ['def', 'n90', 'h32'].every(k => M[k].r[0].tp >= M[k].r[1].tp && M[k].r[1].tp >= M[k].r[2].tp && M[k].r[0].fp >= M[k].r[1].fp && M[k].r[1].fp >= M[k].r[2].fp));
  ok('the learning curve: training error falls to near zero while the practice error stays above it', M.n90.curve.at(-1)[0] <= .05 && M.n90.curve.at(-1)[1] >= M.n90.curve.at(-1)[0] && M.n90.curve.length <= 50);
  ok('90 photos stay available after all eight faulty ones are set aside', await p.evaluate(() => { const pool = VIS.train.filter(i => !i.trap), got = visPick(pool, 90); return visNOk(90, pool) && got.length === 90 && new Set(got.map(i => i.id)).size === 90; }));
  ok('no tensors leak from training and disposing models', M.leak === 0, String(M.leak));
  // The UI: train with the button, reload, the model comes back without a click.
  await p.click('#visTrain'); await trained(p);
  const d1 = await p.$eval('#visRes', e => ({ ...e.dataset }));
  const occ = await p.evaluate(async () => { const o = await visOcclusion(visModel(), VIS.val.find(i => i.type === 'dent')); return { n: o.drop.length, ms: o.ms }; });
  ok('the occlusion map: 20 cells in under 2 s', occ.n === 20 && occ.ms < 2000, JSON.stringify(occ));
  await p.reload(); await p.waitForFunction(() => document.documentElement.classList.contains('app-ready')); await trained(p);
  const d2 = await p.$eval('#visRes', e => ({ ...e.dataset }));
  ok('after a reload the model trains again silently to the same numbers', d2.found === d1.found && d2.fp === d1.fp && d2.typeok === d1.typeok, JSON.stringify([d1, d2]));
  ok('only settings are stored, never weights', await p.evaluate(() => JSON.stringify(Object.keys(lab().vision).sort())) === JSON.stringify(['excl', 'fit', 'hidden', 'n', 'opened', 'pick', 'poolOk', 'revealed', 'rounds', 'testViews', 'thr']));
  // Opening a photo first, then setting it aside; the check reports counts only.
  await p.click('#visPool [data-id="train_092"]');
  ok('a photo opens in a dialog with "set aside" and counts as opened', await p.evaluate(() => inspEl.open && !!$('#visExcl') && lab().vision.opened.includes('train_092')));
  await p.click('#visExcl'); await p.click('#visPoolClose'); await p.click('#visPoolCheck');
  ok('the set check says how many faulty photos are left, not which', await p.evaluate(() => lab().vision.excl.join() === 'train_092' && lab().vision.poolOk && /7/.test($('#visPoolFb').textContent) && !/train_09/.test($('#visPoolFb').textContent)));
  ok('setting a photo aside changes the training photos, so the model is to be trained again', await p.evaluate(() => !visTrained() && $('#visRes').dataset.trained === 'false'));
  await seedPool(p, ['cam2a']); await p.evaluate(() => { const L = lab().vision; L.n = 90; save(); X.labRedraw(); });
  ok('one camera export only: fewer photos, the counts it cannot fill are greyed and training is off', await p.evaluate(() => visPool().length < 60 && $('#visN button[data-n="90"]').disabled && $('#visTrain').disabled));
  ok('no page errors (vision lab)', !p.errs.length, p.errs.join(' | '));
  const httpKey = st.key; await p.context().close();
  // ─── Photos that cannot load: a clear error, no drawn cans ───
  { const q = await page(APP('#/lab/vision'), async x => { await x.route(/assets\/vision-generated\/web\/.*\.webp/, r => r.abort()); }); await seedPool(q);
    await q.waitForFunction(() => document.body.dataset.visionStatus === 'error', null, { timeout: 30000 });
    const e = await q.evaluate(() => ({ red: $('#visionAssetStatus').classList.contains('tone-red'), txt: $('#visionAssetStatus').textContent, train: $('#visTrain').disabled, canvas: [...VIS.train, ...VIS.val, ...VIS.test].some(i => /^data:image\/png/.test(i.url)) }));
    ok('photos that cannot load: a red error box, training off, no drawn stand-in cans', e.red && /Nie udało się wczytać zdjęć/.test(e.txt) && e.train && !e.canvas, JSON.stringify(e));
    ok('no page errors (photo error)', !q.errs.length, q.errs.join(' | ')); await q.context().close(); }
  // ─── file:// ───
  { const q = await page(pathToFileURL(path.join(ROOT, 'index.html')).href + '?rooms=0#/lab/vision');
    const slot = await q.evaluate(() => { for (let k = 1; k <= TEAM_COUNT; k++) if (!S.teams[k] || !S.teams[k].name) return k; }); await q.evaluate(k => { S.team = k; save(); }, slot); await seedPool(q); await ready(q);
    const f = await q.evaluate(() => ({ n: VIS.photoCount, key: VIS.datasetKey, data: [...VIS.train, ...VIS.val, ...VIS.test].every(i => /^data:image\/webp/.test(i.url)), emb: VIS.embed.state }));
    ok('file:// loads all 218 photos from photos.js and runs the engine', f.n === 218 && f.data && f.emb === 'ready' && f.key === httpKey, JSON.stringify(f));
    await q.click('#visTrain'); await trained(q); const d = await q.$eval('#visRes', e => ({ ...e.dataset }));
    ok('file:// trains the model to the HTTP numbers (within 1)', Math.abs(+d.found - +d1.found) <= 1 && Math.abs(+d.fp - +d1.fp) <= 1, JSON.stringify([d, d1]));
    ok('file:// the vision demo team is there and complete up to the report export', await q.evaluate(() => { const t = Object.values(S.teams).find(x => x.name === DEMO_NAME_VIS); return !!t && t.track === 'vision' && t.vdeploy.done && pathState(t).doneCount === 9; }));
    ok('no page errors (file://)', !q.errs.length, q.errs.join(' | ')); await q.context().close(); }
  { const lone = fs.mkdtempSync(path.join(os.tmpdir(), 'rybex-file-'));
    fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(lone, 'index.html'));
    for (const d of ['css', 'js']) fs.cpSync(path.join(ROOT, d), path.join(lone, d), { recursive: true });
    fs.mkdirSync(path.join(lone, 'vendor')); fs.copyFileSync(path.join(ROOT, 'vendor', 'icons.js'), path.join(lone, 'vendor', 'icons.js'));
    const q = await page(pathToFileURL(path.join(lone, 'index.html')).href + '?rooms=0#/lab/vision'); await seedPool(q);
    await q.waitForFunction(() => document.body.dataset.visionStatus === 'error', null, { timeout: 30000 });
    ok('file:// without photos.js: the error names the bundle command, nothing trains', await q.evaluate(() => VIS.fallbackReason === 'file' && /vision-bundle/.test($('#visionAssetStatus').textContent) && $('#visTrain').disabled));
    ok('no page errors (file:// without the bundle)', !q.errs.length, q.errs.join(' | ')); await q.context().close(); fs.rmSync(lone, { recursive: true, force: true }); }
} catch (e) { fail++; console.log('ERROR', e.stack); }
await browser.close(); srv.kill();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
