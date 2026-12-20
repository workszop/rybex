/* edu-gateway browser client. Dependency-free, classic script (no export): inline it in a <script>.
   Sets globalThis.EduGateway and globalThis.GatewayError. No UI strings: map `kind` to your own text.
   chat()/embeddings() are non-streaming (stream:false is forced): the server reports stream failures
   as HTTP 200 + SSE `event: error`, which this client deliberately does not handle.
   Errors: chat()/embeddings() throw GatewayError (`kind`, `status` HTTP, 0 = no response, `body` error JSON|null);
   an aborted call (opts.signal) rethrows the raw AbortError. activate() does not throw: it returns
   {ok, kind, status, body, session}; restore() returns a boolean. Server code `too_many_sessions` maps to kind 'bad_code'.
   A 2xx answer that is not JSON throws kind 'upstream'. Token storage: opts.storage, else localStorage, else memory (page only). */
(function (g) {
  'use strict'
  // Server ApiErrorCode -> GatewayError kind. Unlisted: 'bad_request' (4xx) or 'upstream' (5xx).
  var KINDS = {
    unauthorized: 'nocode', session_expired: 'nocode',
    invalid_code: 'bad_code', too_many_sessions: 'bad_code',
    expired_code: 'expired', revoked_code: 'expired', rate_limited: 'rate_limited',
    app_not_allowed: 'app_not_allowed', app_mismatch: 'app_not_allowed', origin_not_allowed: 'app_not_allowed',
    quota_code: 'quota_code', quota_team: 'quota_team', quota_app: 'quota_app', quota_global: 'quota_global',
    provider_not_configured: 'upstream', upstream_unavailable: 'upstream', upstream_timeout: 'upstream',
    upstream_bad_response: 'upstream', internal: 'upstream',
  }

  class GatewayError extends Error {
    constructor(kind, message, retryAfter, status, body) {
      super(message || kind)
      this.name = 'GatewayError'
      this.kind = kind
      this.status = status || 0; this.body = body || null // real HTTP status (0: no response), parsed error JSON
      if (retryAfter !== undefined) this.retryAfter = retryAfter
    }
  }

  function kindOf(status, code) {
    return (Object.prototype.hasOwnProperty.call(KINDS, code) && KINDS[code]) || (status >= 500 ? 'upstream' : 'bad_request')
  }

  function memStorage() {
    var m = Object.create(null)
    return {
      getItem: function (k) { return k in m ? m[k] : null }, setItem: function (k, v) { m[k] = String(v) },
      removeItem: function (k) { delete m[k] } }
  }

  function create(opts) {
    var base = String(opts.base).replace(/\/+$/, '')
    var app = opts.app
    var key = 'eduGateway.' + app + '.token'
    var storage = opts.storage
    // Reading localStorage itself throws where storage is blocked; fall back to memory.
    if (!storage) { try { storage = g.localStorage; storage.getItem(key) } catch (e) { storage = null } }
    storage = storage || memStorage()
    var store = {
      get: function () { try { return storage.getItem(key) } catch (e) { return null } },
      set: function (v) { try { storage.setItem(key, v) } catch (e) {} },
      clear: function () { try { storage.removeItem(key) } catch (e) {} },
    }

    // Returns { res, data }; throws GatewayError 'network' (fetch failed) or 'upstream' (2xx, not 204, not JSON).
    async function call(path, init) {
      var res
      try { res = await g.fetch(base + path, init) } catch (e) {
        if (e && e.name === 'AbortError') throw e
        throw new GatewayError('network', 'Network error')
      }
      var data = null
      try { data = await res.json() } catch (e) {
        if (res.ok && res.status !== 204) throw new GatewayError('upstream', 'Invalid response from the gateway', undefined, res.status)
      }
      return { res: res, data: data }
    }

    function errorFrom(r) {
      var e = (r.data && r.data.error) || {}
      return new GatewayError(kindOf(r.res.status, e.code), e.message, e.retryAfterSeconds, r.res.status, r.data)
    }

    function headers(extra) {
      var h = { 'Content-Type': 'application/json', 'X-App': app }
      var t = store.get()
      if (t) h.Authorization = 'Bearer ' + t
      for (var k in extra) h[k] = extra[k]
      return h
    }

    // Authenticated call: 401 clears the token and becomes kind 'nocode'.
    async function authed(path, init, o) {
      o = o || {}
      var extra = o.team != null ? { 'X-Team': String(o.team) } : {}
      init.headers = headers(extra)
      if (o.signal) init.signal = o.signal
      if (!store.get()) throw new GatewayError('nocode', 'No session')
      var r = await call(path, init)
      if (r.res.status === 401) {
        store.clear()
        throw new GatewayError('nocode', (r.data && r.data.error && r.data.error.message) || 'Session ended', undefined, 401, r.data)
      }
      if (!r.res.ok) throw errorFrom(r)
      return r.data
    }

    function post(path, body, o) {
      return authed(path, { method: 'POST', body: JSON.stringify(Object.assign({}, body, { stream: false })) }, o)
    }

    return {
      activate: async function (code) {
        try {
          var r = await call('/v1/activate', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App': app },
            body: JSON.stringify({ code: code, app: app }),
          })
          if (!r.res.ok) return { ok: false, kind: errorFrom(r).kind, status: r.res.status, body: r.data }
          // A 2xx without a token is a broken reply, not a session: never store the string "undefined".
          if (!r.data || typeof r.data.token !== 'string' || !r.data.token) return { ok: false, kind: 'upstream', status: r.res.status, body: r.data }
          store.set(r.data.token)
          return { ok: true, session: r.data.session }
        } catch (e) {
          return { ok: false, kind: e && e.kind ? e.kind : 'network', status: (e && e.status) || 0, body: null }
        }
      },
      restore: async function () {
        if (!store.get()) return false
        try { await authed('/v1/session', { method: 'GET' }); return true } catch (e) { return false }
      },
      chat: function (body, o) { return post('/v1/chat', body, o) },
      embeddings: function (body, o) {
        var b = Object.assign({}, body); delete b.stream
        return authed('/v1/embeddings', { method: 'POST', body: JSON.stringify(b) }, o)
      },
      logout: async function () {
        if (store.get()) { try { await call('/v1/logout', { method: 'POST', headers: headers({}) }) } catch (e) {} }
        store.clear()
      },
      codeFromUrl: function () {
        try {
          var loc = g.location, p = new URLSearchParams(loc.search)
          var code = p.get('code')
          if (code === null) return null
          p.delete('code')
          var qs = p.toString()
          if (g.history && g.history.replaceState) {
            g.history.replaceState(g.history.state, '', loc.pathname + (qs ? '?' + qs : '') + (loc.hash || ''))
          }
          return code
        } catch (e) { return null }
      },
    }
  }

  g.GatewayError = GatewayError
  g.EduGateway = { create: create }
})(globalThis)
