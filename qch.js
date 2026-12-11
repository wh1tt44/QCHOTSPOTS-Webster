/* QCHotspots shared runtime. Load AFTER config.js and BEFORE places.js on every public page.
   1) Logs anonymous events to Supabase (visitor id, pings, page views, card/action clicks).
   2) Merges approved Supabase listings into window.PLACES when places.js assigns it. */
(() => {
  const C = window.QCH_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) { window.QCH_TRACK = () => {}; return; }
  const H = { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY };

  /* ---------- Events ---------- */
  let vid;
  try {
    vid = localStorage.getItem("qch:vid");
    if (!vid) {
      vid = crypto.randomUUID ? crypto.randomUUID() : "v" + Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem("qch:vid", vid);
    }
  } catch { vid = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  function send(type, placeId) {
    try {
      fetch(C.SUPABASE_URL + "/rest/v1/events", {
        method: "POST", keepalive: true,
        headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" },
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
  let remote = [];
  try {
    const x = new XMLHttpRequest(); // synchronous on purpose: PLACES must be ready before the page script runs
    x.open("GET", C.SUPABASE_URL + "/rest/v1/places?select=data&status=eq.approved&order=created_at.asc", false);
    Object.entries(H).forEach(([k, v]) => x.setRequestHeader(k, v));
    x.send();
    if (x.status !== 200) throw new Error("bad status");
    remote = JSON.parse(x.responseText).map((r) => r.data).filter((p) => p && p.id);
    try { localStorage.setItem("qch:remote", JSON.stringify(remote)); } catch {}
  } catch {
    try { remote = JSON.parse(localStorage.getItem("qch:remote") || "[]"); } catch { remote = []; }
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
})();/* Anonymous visit tracking. Does nothing until config.js has your Supabase details. */
(() => {
  const C = window.QCH_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return;
  let v;
  try { v = localStorage.getItem("qch:vid"); if (!v) { v = crypto.randomUUID(); localStorage.setItem("qch:vid", v); } }
  catch { v = "anon-" + Math.random().toString(36).slice(2); }
  const send = (type, placeId) => fetch(C.SUPABASE_URL + "/rest/v1/events", {
    method: "POST", keepalive: true,
    headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ visitor: v, type, place_id: placeId || null }),
  }).catch(() => {});
  window.QCH_TRACK = send;
  send("page_" + (location.pathname.split("/").pop().replace(".html", "") || "index"));
  setInterval(() => { if (!document.hidden) send("ping"); }, 30000);
})();
