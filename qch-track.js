/* QCHotspots shared runtime. Load AFTER config.js and BEFORE places.js on every public page.
   1) Visitor accounts (Supabase Auth over plain fetch, shared by all public pages via localStorage).
   2) Logs anonymous or signed-in events to Supabase (visitor id, pings, page views, clicks).
   3) Merges approved Supabase listings into window.PLACES when places.js assigns it. */
(() => {
  const C = window.QCH_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) { window.QCH_TRACK = () => {}; return; }
  const H = { apikey: C.SUPABASE_ANON_KEY };
  if (/^eyJ/.test(C.SUPABASE_ANON_KEY)) H.Authorization = "Bearer " + C.SUPABASE_ANON_KEY; // legacy anon keys are JWTs; publishable keys are not

  /* ---------- Visitor accounts ---------- */
  const SKEY = "qch:session";
  const getS = () => { try { return JSON.parse(localStorage.getItem(SKEY)); } catch { return null; } };
  const setS = (s) => { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch {} };
  const pack = (d) => d && d.access_token
    ? { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000 }
    : null;

  async function authCall(path, body) {
    const r = await fetch(C.SUPABASE_URL + "/auth/v1/" + path, {
      method: "POST",
      headers: { apikey: C.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.msg || d.error_description || d.message || "auth-failed"); e.status = r.status; throw e; }
    return d;
  }

  // Returns a valid access token (refreshing if needed) or null.
  async function token() {
    const s = getS();
    if (!s) return null;
    if (s.expires_at - Date.now() > 60000) return s.access_token;
    try {
      const n = pack(await authCall("token?grant_type=refresh_token", { refresh_token: s.refresh_token }));
      setS(n);
      return n ? n.access_token : null;
    } catch (e) {
      if (e.status >= 400 && e.status < 500) { // session is dead: sign the visitor out locally
        setS(null);
        try { localStorage.setItem("qch:user", "null"); } catch {}
        return null;
      }
      return s.access_token; // network problem: keep the old token for now
    }
  }

  window.QCH_AUTH = {
    async signUp({ name, email, password }) {
      let d;
      const back = encodeURIComponent(new URL("directory.html", location.href).href);
      try { d = await authCall("signup?redirect_to=" + back, { email, password, data: { name } }); }
      catch (e) { if (e.status === 422 || /already/i.test(e.message)) throw new Error("exists"); throw e; }
      // With email confirmation on, an existing email comes back as a user with no identities.
      const u = d.user || d;
      if (Array.isArray(u.identities) && u.identities.length === 0) throw new Error("exists");
      const s = pack(d);
      if (!s) throw new Error("confirm"); // email confirmation is on
      setS(s);
      return { name };
    },
    async signIn({ email, password }) {
      let d;
      try { d = await authCall("token?grant_type=password", { email, password }); }
      catch (e) { if (/not confirmed/i.test(e.message)) throw new Error("unconfirmed"); throw e; }
      setS(pack(d));
      const m = (d.user && d.user.user_metadata) || {};
      return { name: m.name || email.split("@")[0] };
    },
    // Sends the reset email. Always succeeds from the visitor's view (doesn't reveal if the email exists).
    async reset(email) {
      const back = encodeURIComponent(new URL("directory.html", location.href).href);
      await authCall("recover?redirect_to=" + back, { email });
    },
    // Called with the tokens from the reset link (#access_token=...&type=recovery).
    async resetPassword(tokens, password) {
      const r = await fetch(C.SUPABASE_URL + "/auth/v1/user", {
        method: "PUT",
        headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + tokens.access_token, "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(d.msg || d.message || "reset-failed"); e.status = r.status; throw e; }
      setS(pack({ access_token: tokens.access_token, refresh_token: tokens.refresh_token, expires_in: +tokens.expires_in || 3600 }));
      const m = d.user_metadata || {};
      return { name: m.name || (d.email || "").split("@")[0] };
    },
    // Called with the tokens from the email-verification link (#access_token=...&type=signup).
    async adopt(tokens) {
      const r = await fetch(C.SUPABASE_URL + "/auth/v1/user", { headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + tokens.access_token } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error("adopt-failed");
      setS(pack({ access_token: tokens.access_token, refresh_token: tokens.refresh_token, expires_in: +tokens.expires_in || 3600 }));
      const m = d.user_metadata || {};
      return { name: m.name || (d.email || "").split("@")[0] };
    },
    async signOut() {
      const s = getS();
      setS(null);
      if (s) fetch(C.SUPABASE_URL + "/auth/v1/logout", { method: "POST", headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + s.access_token } }).catch(() => {});
    },
  };

  /* ---------- Events ---------- */
  let vid;
  try {
    vid = localStorage.getItem("qch:vid");
    if (!vid) {
      vid = crypto.randomUUID ? crypto.randomUUID() : "v" + Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem("qch:vid", vid);
    }
  } catch { vid = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  async function send(type, placeId) {
    try {
      const t = await token();
      const headers = { ...H, "Content-Type": "application/json", Prefer: "return=minimal" };
      if (t) headers.Authorization = "Bearer " + t; // server fills user_id from this token
      fetch(C.SUPABASE_URL + "/rest/v1/events", {
        method: "POST", keepalive: true, headers,
        body: JSON.stringify({ visitor: vid, type: String(type).slice(0, 40), place_id: placeId ? String(placeId).slice(0, 120) : null }),
      }).catch(() => {});
    } catch {}
  }
  window.QCH_TRACK = send;

  const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
  send("page_" + page);
  setInterval(() => { if (document.visibilityState === "visible") send("ping"); }, 45000); // "Active now" = last 2 min
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") send("ping"); });

  /* ---------- Live listings ---------- */
  let remote = [], dbg = "";
  try {
    const x = new XMLHttpRequest(); // synchronous on purpose: PLACES must be ready before the page script runs
    x.open("GET", C.SUPABASE_URL + "/rest/v1/places?select=data&status=eq.approved&order=created_at.asc", false);
    Object.entries(H).forEach(([k, v]) => x.setRequestHeader(k, v));
    x.send();
    if (x.status !== 200) throw new Error("status " + x.status + " " + x.responseText);
    remote = JSON.parse(x.responseText).map((r) => r.data).filter((p) => p && p.id);
    console.log("[QCH] live places loaded:", remote.length);
    dbg = "OK: " + remote.length + " live places loaded";
    try { localStorage.setItem("qch:remote", JSON.stringify(remote)); } catch {}
  } catch (err) {
    console.warn("[QCH] couldn't load live places, using last saved copy:", err && err.message);
    dbg = "FAILED: " + String((err && err.message) || err).slice(0, 160);
    try { remote = JSON.parse(localStorage.getItem("qch:remote") || "[]"); } catch { remote = []; }
  }

  if (/[?&]debug=1/.test(location.search)) {
    document.addEventListener("DOMContentLoaded", () => {
      const b = document.createElement("div");
      b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;background:#111;color:#fbbf24;font:12px/1.4 monospace;padding:8px 10px;border-radius:8px;max-width:90vw";
      b.textContent = "QCH track.js: " + dbg + " | PLACES on page: " + ((window.PLACES || []).length);
      document.body.appendChild(b);
    });
  }

  let store;
  Object.defineProperty(window, "PLACES", {
    configurable: true,
    get() { return store; },
    set(list) {
      store = list;
      remote.forEach((p) => {
        const i = list.findIndex((x) => x.id === p.id);
        if (i === -1) list.push(p); else list[i] = p; // Supabase version wins (e.g. Featured on/off)
      });
    },
  });
})();
