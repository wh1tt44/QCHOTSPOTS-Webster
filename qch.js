/* Anonymous visit tracking. Does nothing until config.js has your Supabase details. */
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
