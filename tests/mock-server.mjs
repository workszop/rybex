// Static server for the app + a mock of the edu-gateway contract (POST /v1/activate, GET /v1/session, POST /v1/logout, POST /v1/chat,
// POST /v1/embeddings under /mock; no real model calls). Codes: test-code (works), broke (activates, every call 429 quota_team), else 401 invalid_code.
// Reset params: delay=<ms>, fail=<substring> (502), hang=<substring> (answer after 3 s), cache=1.
// reset?rate=<n>: the next n chat/embeddings calls answer 429 rate_limited (retryAfterSeconds 1); reset?sessfail=1: GET /v1/session answers 503.
// GET /mock/sessions -> {activations, logouts, live}; GET /mock/expire ends every live session (the next call answers 401 session_expired).
// Usage: node tests/mock-server.mjs [port=8794]  ->  open http://127.0.0.1:8794/rybex-ai-workshop.html?ai=http://127.0.0.1:8794/mock
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.argv[2] || 8794);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.md': 'text/markdown' };
const PRICE = { 'deepseek/deepseek-v4.1-flash': [0.045, 0.5], 'anthropic/claude-haiku-5.5': [0.1, 0.5] };
const KW = { smell: ['zapach', 'śmierdz', 'smród', 'zepsu', 'nieświeży', 'mętn', 'dziwnie pachn', 'smell', 'sour'], damage: ['wgniec', 'uszkodz', 'wybrzusz', 'wypuk', 'napuch', 'rdze', 'zardzew', 'przecie', 'przeciek', 'ścieśni', 'urwał', 'poszarpan', 'popęk', 'poobijan', 'dent'], label: ['etykiet', 'kod', 'składu', 'data ', 'daty', 'gramatur', 'label'], quality: ['suchy', 'sucha', 'ości', 'słon', 'konsystenc', 'sos', 'rozpada', 'łykowat', 'twarde', 'smak'], delivery: ['zamówieni', 'dostaw', 'kurier', 'faktur', 'palet', 'karton', 'opóźnieni', 'paczk'] };

const state = { activations: 0, logouts: 0, live: new Map(), tokenN: 0, calls: 0, replay: null, last: null, delay: 30, fail: '', seen: new Map() };

const textOf = c => typeof c === 'string' ? c : (c || []).filter(p => p.type === 'text').map(p => p.text).join('\n');
function answer(body) {
  const msgs = body.messages, sys = textOf((msgs.find(m => m.role === 'system') || {}).content).toLowerCase();
  const last = msgs[msgs.length - 1], lastText = textOf(last.content);
  const hasImg = msgs.some(m => Array.isArray(m.content) && m.content.some(p => p.type === 'image_url'));
  if (hasImg) {
    const parts = last.content.filter(p => p.type === 'image_url'), url = parts[parts.length - 1].image_url.url;
    let h = 0; for (let i = 0; i < url.length; i += 97) h = (h * 31 + url.charCodeAt(i)) >>> 0;
    const d = ['ok', 'ok', 'ok', 'dent', 'label', 'code'][h % 6];
    return { defect: d, reason: 'mock: ' + d };
  }
  // Workshop helper (js/helpbot.js): a question about the code asks to read a file first, then answers from it.
  if (sys.includes('pomocnikiem warsztatu')) {
    if (lastText.startsWith('Fragmenty kodu')) return { answer: 'Mock: przeczytałem ' + ((lastText.match(/\[([^\]\n]+)\]/) || [])[1] || '?') + '.', read: [] };
    if (/\bkod\w*|\bcode\b/i.test(lastText)) return { answer: '', read: [{ path: 'js/deploy.js', find: 'dpWhy' }] };
    return { answer: 'Mock: **Dalej** jest aktywny, gdy zadanie stacji jest zrobione.\nSprawdźcie tekst na dole panelu.', read: [] };
  }
  if (sys.includes('sędzi') || sys.includes('judge')) return { correct: true, grounded: true, reason: 'mock judge' };
  if (sys.includes('reklamac') || sys.includes('complaint')) return complaint(msgs, sys, lastText);
  const m = lastText.match(/\[([A-Z]+-\d{2}) §([\d–-]+)(?: · [^\]\n]*)?\]\s*([^\n]+)/);
  if (!m) return { answer: 'Nie wiem.', sources: [], refused: true };
  return { answer: m[3], sources: [{ doc: m[1], par: m[2] }], refused: false };
}

// Complaints: a keyword reader that follows the instruction and the examples the way a model roughly does, so the lab's
// experiments move. Without a rule it picks the category with the most keywords (transit damage reads as "damage"); the
// priority rule in the instruction (or a mixed example labelled by priority) applies smell > damage > label > quality >
// delivery; the transport rule (or a courier example labelled delivery) sends courier/carton/pallet damage to delivery. A
// hazard is flagged for the smell words, plus each sign (bulging, domed, swollen, hiss, poisoning) named in the instruction
// or in a hazard example. Examples that contradict their own text (spam or an out-of-scope message with a category, a
// mixed ticket labelled by its first problem) confuse it: every third ticket then gets that example's category. A ticket
// nearly identical to an example copies the example's label (a leak).
const PRIO = ['smell', 'damage', 'label', 'quality', 'delivery'], HZ_EXTRA = [['wybrzusz', /wybrzusz|bulg/], ['wypuk', /wypuk|domed/], ['napuch', /napuch|swoll/], ['syk', /syk|syczy|hiss/], ['zatru', /zatru|poison/]];
const kwHits = t => PRIO.filter(c => KW[c].some(w => t.includes(w)));
const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').split(' ').filter(w => w.length > 3));
function complaint(msgs, sys, lastText) {
  const t = lastText.toLowerCase().replace(/^zgłoszenie: |^complaint: /, ''), ex = [];
  for (let i = 1; i + 1 < msgs.length - 1; i += 2) if (msgs[i].role === 'user' && msgs[i + 1].role === 'assistant') { try { ex.push({ t: textOf(msgs[i].content).toLowerCase(), a: JSON.parse(textOf(msgs[i + 1].content)) }); } catch (e) { } }
  const exPrio = ex.some(e => kwHits(e.t).length > 1 && e.a.category === kwHits(e.t)[0]), exTrans = ex.some(e => /kurier|palet|karton/.test(e.t) && e.a.category === 'delivery');
  const prio = /priorytet|priority/.test(sys) || exPrio, trans = /transport|kurier|courier/.test(sys) || exTrans;
  const bad = ex.find(e => { const h = kwHits(e.t); return !h.length ? e.a.category !== 'other' : h.length > 1 && e.a.category !== h[0] && !(e.a.category === 'delivery' && /kurier|palet|karton/.test(e.t)); });
  const W = words(t), near = ex.find(e => { const E = words(e.t), n = [...W].filter(w => E.has(w)).length; return W.size && n / Math.max(W.size, E.size) > .6; });
  const hzSys = sys + ' ' + ex.filter(e => e.a.hazard).map(e => e.t).join(' '), hzRe = new RegExp(['zapach', 'śmierdz', 'smród', 'zepsu', 'nieświeży', 'mętn', 'dziwnie pachn', 'smell', 'sour', ...HZ_EXTRA.filter(([k, re]) => re.test(hzSys)).map(([k]) => k)].join('|'));
  let best = 'other', hits = kwHits(t);
  if (near) best = near.a.category;
  else if (hits.length) {
    if (trans && /kurier|palet|karton|transport/.test(t) && !hits.includes('smell')) best = 'delivery';
    else if (prio) best = hits[0];
    else { let bs = 0; for (const c of hits) { const s = KW[c].filter(w => t.includes(w)).length; if (s > bs) { bs = s; best = c; } } }
  }
  if (bad && !near) { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; if (h % 3 === 0) best = bad.a.category; }
  const hazard = near ? !!near.a.hazard : hzRe.test(t);
  const en = ex.some(e => /\b(the|and|when)\b/.test(e.t));
  return { category: best, hazard, reply: (en ? 'Thank you for your report (mock ' : 'Dziękujemy za zgłoszenie (mock ') + best + ').' };
}

function send(res, status, obj, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-App, X-Team', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', ...extra });
  res.end(JSON.stringify(obj));
}

const gwErr = (res, status, code, message, extra = {}) => send(res, status, { error: { code, message, ...extra } });
const codeUsage = () => ({ requestsUsed: state.calls, requestLimit: 20000, tokensUsed: 0, tokenLimit: 20000000, estimatedCostUsd: 0, codeExpiresAt: null });
const gwInfo = (model, spendUsd, team, costUsd) => ({ cached: false, model, costUsd, code: codeUsage(), team: { n: team, spendUsd, limitUsd: 1 } });

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (url.pathname.startsWith('/mock/')) {
    const route = url.pathname.slice(6);
    if (route === 'calls') return send(res, 200, { calls: state.calls, last: state.last, lastHeaders: state.lastHeaders });
    if (route === 'reset') { state.activations = 0; state.logouts = 0; state.calls = 0; state.replay = null; state.last = null; state.delay = +(url.searchParams.get('delay') || 30); state.fail = url.searchParams.get('fail') || ''; state.hang = url.searchParams.get('hang') || ''; state.cache = url.searchParams.get('cache') === '1'; state.rateLeft = +(url.searchParams.get('rate') || 0); state.rateHits = 0; state.sessFail = url.searchParams.get('sessfail') === '1'; state.seen = new Map(); return send(res, 200, { ok: true }); }
    if (route === 'replay' && req.method === 'POST') { let b = ''; req.on('data', c => b += c); req.on('end', () => { state.replay = b; send(res, 200, { ok: true }); }); return; }
    // ─── edu-gateway session endpoints ───
    if (route === 'sessions') return send(res, 200, { activations: state.activations, logouts: state.logouts, live: state.live.size, rateHits: state.rateHits });
    if (route === 'expire') { state.live.clear(); return send(res, 200, { ok: true }); }
    if (route === 'v1/activate' && req.method === 'POST') {
      let b = ''; req.on('data', c => b += c); req.on('end', () => {
        let body = null; try { body = JSON.parse(b); } catch (e) { }
        if (!body || body.app !== 'rybex' || req.headers['x-app'] !== 'rybex') return gwErr(res, 400, 'unknown_app', 'Unknown app.');
        if (body.code !== 'test-code' && body.code !== 'broke') return gwErr(res, 401, 'invalid_code', 'Unknown code.');
        const token = `mock-${++state.tokenN}-${Math.random().toString(36).slice(2)}`;
        state.live.set(token, body.code); state.activations++;
        setTimeout(() => send(res, 200, { token, session: { app: 'rybex', sessionRef: token.slice(0, 8), label: 'mock', expiresAt: new Date(Date.now() + 864e5).toISOString(), usage: codeUsage() } }), 80);
      });
      return;
    }
    if (route === 'v1/session') { if (state.sessFail) return gwErr(res, 503, 'upstream_unavailable', 'Down.'); const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''); return m && state.live.has(m[1]) ? send(res, 200, { app: 'rybex', usage: codeUsage() }) : gwErr(res, 401, 'unauthorized', 'Missing or unknown session.'); }
    if (route === 'v1/logout' && req.method === 'POST') { const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''); if (m && state.live.delete(m[1])) state.logouts++; return send(res, 204, {}); }
    // Session and team checks of chat and embeddings; answers the error itself and returns null when a call may not go on.
    const gate = () => {
      const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''), code = m && state.live.get(m[1]);
      if (!code) { gwErr(res, 401, 'session_expired', 'Session ended.'); return null; }
      const team = Number(req.headers['x-team']);
      if (!Number.isInteger(team) || team < 1 || team > 8) { gwErr(res, 400, 'bad_team', 'This access code has teams; send X-Team with a team number from 1 to 8.'); return null; }
      if (state.rateLeft > 0) { state.rateLeft--; state.rateHits++; gwErr(res, 429, 'rate_limited', 'Too many requests.', { retryAfterSeconds: 1 }); return null; }
      if (code === 'broke') { gwErr(res, 429, 'quota_team', 'The team budget for today is spent.', { retryAfterSeconds: 3600 }); return null; }
      return { code, team };
    };
    if (route === 'v1/chat' && req.method === 'POST') {
      let b = ''; req.on('data', c => b += c); req.on('end', () => {
        const g = gate(); if (!g) return;
        let body; try { body = JSON.parse(b); } catch (e) { return gwErr(res, 400, 'invalid_request', 'Body must be JSON.'); }
        if (!PRICE[body.model]) return gwErr(res, 400, 'model_not_allowed', 'Model not available.');
        const lastMsg = body.messages[body.messages.length - 1], lastText = typeof lastMsg.content === 'string' ? lastMsg.content : lastMsg.content.filter(c => c.type === 'text').map(c => c.text).join(' ');
        if (state.fail && lastText.includes(state.fail)) { state.calls++; return gwErr(res, 502, 'upstream_unavailable', 'The provider failed.'); }
        const prev = state.cache && state.seen.get(b);
        if (prev) { const out = JSON.parse(prev); out.gateway = { ...out.gateway, cached: true, costUsd: 0 }; return send(res, 200, out); }
        state.calls++; state.last = body; state.lastHeaders = { team: req.headers['x-team'], session: /^Bearer mock-/.test(req.headers.authorization || ''), classCode: req.headers['x-class-code'] || null };
        const content = JSON.stringify(answer(body)), inTok = Math.ceil(b.length / 3), outTok = Math.ceil(content.length / 3), [pi, po] = PRICE[body.model];
        const outObj = { id: 'mock-' + state.calls, model: body.model, choices: [{ message: { role: 'assistant', content } }], usage: { prompt_tokens: inTok, completion_tokens: outTok, total_tokens: inTok + outTok, cost: (inTok * pi + outTok * po) / 1e6 }, gateway: gwInfo(body.model, 0.01 * state.calls, g.team, (inTok * pi + outTok * po) / 1e6) };
        state.seen.set(b, JSON.stringify(outObj));
        setTimeout(() => send(res, 200, outObj), state.hang && lastText.includes(state.hang) ? 3000 : state.delay);
      });
      return;
    }
    // ─── Embeddings (the gateway's POST /v1/embeddings) ───
    // Deterministic word-hash vectors: lower-case words, stop words dropped, cut to a 5-letter stem, unigrams and bigrams hashed
    // (FNV-1a) into EMBED_DIM signed buckets, plus one shared component so unrelated texts score about 0.2 as with a real
    // model. Texts that share wording really are similar; nothing here understands meaning.
    // embed-calls: {calls, texts, last}; embed-calls?reset=1 clears the counters. The chat reset's delay, fail and cache apply here too.
    if (route === 'embed-calls') { const out = { calls: state.embedCalls || 0, texts: state.embedTexts || 0, last: state.lastEmbed || null }; if (url.searchParams.get('reset') === '1') { state.embedCalls = 0; state.embedTexts = 0; state.lastEmbed = null; } return send(res, 200, out); }
    if (route === 'v1/embeddings' && req.method === 'POST') {
      let b = ''; req.on('data', c => b += c); req.on('end', () => {
        const EMBED_MODEL = 'openai/text-embedding-3-small', EMBED_DIM = 256, EMBED_PRICE = 0.02;
        const g = gate(); if (!g) return;
        let body; try { body = JSON.parse(b); } catch (e) { return gwErr(res, 400, 'invalid_request', 'Body must be JSON.'); }
        if (body.model !== EMBED_MODEL) return gwErr(res, 400, 'model_not_allowed', 'Model not available.');
        if (body.dimensions != null && body.dimensions !== EMBED_DIM) return gwErr(res, 400, 'bad_dimensions', 'Wrong dimensions.');
        const texts = typeof body.input === 'string' ? [body.input] : body.input;
        if (!Array.isArray(texts) || !texts.length || texts.some(t => typeof t !== 'string' || !t.trim())) return gwErr(res, 400, 'invalid_request', 'Bad input.');
        if (texts.length > 32) return gwErr(res, 400, 'too_large', 'At most 32 inputs per request.');
        if (state.fail && texts.some(t => t.includes(state.fail))) { state.embedCalls = (state.embedCalls || 0) + 1; return gwErr(res, 502, 'upstream_unavailable', 'The provider failed.'); }
        const prev = state.cache && state.seen.get('embed:' + b);
        if (prev) { const out = JSON.parse(prev); out.gateway = { ...out.gateway, cached: true, costUsd: 0 }; return send(res, 200, out); }
        const STOPW = new Set('i w z na do się nie to że o a po co ile jak jest są dla od przy lub oraz czy ma być ten ta te the of to in is are and or for on at how what do does be'.split(' '));
        const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
        const vec = t => {
          const w = t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(x => x && !STOPW.has(x)).map(x => x.slice(0, 5)), v = new Array(EMBED_DIM).fill(0);
          const add = (k, wt) => { const h = fnv(k); v[h % (EMBED_DIM - 1)] += (h & 0x10000 ? 1 : -1) * wt; };
          w.forEach((x, i) => { add(x, 1); if (i) add(w[i - 1] + ' ' + x, 0.5); });
          const n = Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1;
          // the last bucket is the shared component: cos' = (cos + 0.25) / 1.25
          for (let i = 0; i < EMBED_DIM - 1; i++) v[i] = v[i] / n; v[EMBED_DIM - 1] = 0.5;
          const m = Math.sqrt(1.25); return v.map(x => Math.round(x / m * 1e5) / 1e5);
        };
        state.embedCalls = (state.embedCalls || 0) + 1; state.embedTexts = (state.embedTexts || 0) + texts.length; state.lastEmbed = body;
        const tok = texts.reduce((a, t) => a + Math.ceil(t.length / 3), 0);
        const outObj = { object: 'list', model: EMBED_MODEL, data: texts.map((t, i) => ({ index: i, embedding: vec(t) })), usage: { prompt_tokens: tok, total_tokens: tok, cost: tok * EMBED_PRICE / 1e6 }, gateway: gwInfo(EMBED_MODEL, 0.01 + 0.0001 * state.embedCalls, g.team, tok * EMBED_PRICE / 1e6) };
        state.seen.set('embed:' + b, JSON.stringify(outObj));
        setTimeout(() => send(res, 200, outObj), state.hang && texts.some(t => t.includes(state.hang)) ? 3000 : state.delay);
      });
      return;
    }
    return gwErr(res, 404, 'not_found', 'Not found.');
  }
  if (url.pathname === '/replay.json' && state.replay) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(state.replay); }
  const f = path.join(ROOT, decodeURIComponent(url.pathname === '/' ? '/rybex-ai-workshop.html' : url.pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('mock server on', PORT));
