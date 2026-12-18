// ============================================================
// Web push (iPhone Home Screen app): subscription + rest-timer push
// The sending happens in Supabase (Edge Function "notify" + cron), see /supabase in the repo.
// ============================================================
const PUSH_PUB = "BJ6ibxPKfPYVkol9VlEop0a5qUhHczNanLdLSJWP9tnKBIvCxOZWSGw9jK7cSwMFFohsBrwSXYUtoRKyTPBrRY4";
const PUSH = { on: false, rest: true }; // kept in sync by App on every render
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () => window.navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const b64u = s => { const p = "=".repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
let _swReg = null;
const swReady = () => {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  if (!_swReg) _swReg = navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).catch(() => null);
  return _swReg;
};
// "on" | "off" | "blocked" | "home" (open from the Home Screen icon first) | "unsupported"
async function pushStatus() {
  if (!pushSupported()) return isIOS() && !isStandalone() ? "home" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await swReady(); const sub = reg && await reg.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}
async function saveSub(sub, meta) {
  if (!window._sb || !window._SB_ROW_ID) { window._pushErr = "not signed in"; return "error"; }
  const { error } = await window._sb.from("push_subs").upsert({ endpoint: sub.endpoint, user_id: window._SB_ROW_ID, sub: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Riyadh", meta, updated_at: new Date().toISOString() });
  if (error) { console.warn("push_subs", error.message); window._pushErr = error.message; return "error"; }
  try { localStorage.setItem("recomp:pushEP", sub.endpoint); } catch (e) {}
  return "on";
}
// must start from a tap (iPhone only shows the permission prompt after a tap)
async function enablePush(meta) {
  if (!pushSupported()) return isIOS() && !isStandalone() ? "home" : "unsupported";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "blocked" : "off";
  const reg = await swReady(); if (!reg) return "unsupported";
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(PUSH_PUB) });
  return saveSub(sub, meta);
}
// Keeps this phone's subscription alive. On app open (check=true) it also renews a subscription
// that Apple expired (the server deletes those rows), or makes a new one if it vanished —
// no tap needed because notifications are already allowed.
async function refreshSub(meta, check) {
  if (!pushSupported() || Notification.permission !== "granted") return null;
  const reg = await swReady(); if (!reg) return null;
  let sub = await reg.pushManager.getSubscription();
  if (sub && check && window._sb) {
    let saved = null; try { saved = localStorage.getItem("recomp:pushEP"); } catch (e) {}
    if (saved === sub.endpoint) {
      const { data, error } = await window._sb.from("push_subs").select("endpoint,sent").eq("endpoint", sub.endpoint).maybeSingle();
      if (!error && !data) { try { await sub.unsubscribe(); } catch (e) {} sub = null; } // server dropped it → renew
      window._pushFail = data && data.sent && data.sent._err || null; // last alert Apple rejected (cleared on the next success)
    }
  }
  if (!sub) { try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(PUSH_PUB) }); } catch (e) { console.warn("resubscribe", e); return "off"; } }
  return saveSub(sub, meta);
}
async function disablePush() {
  const reg = await swReady(); const sub = reg && await reg.pushManager.getSubscription();
  if (sub) { if (window._sb) await window._sb.from("push_subs").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
  try { localStorage.removeItem("recomp:pushEP"); } catch (e) {}
  return "off";
}
// rest timer → server push when it ends (scheduled 3 s early: delivery takes ~3–8 s) (only fires if the phone is locked / app hidden)
function pushRest(r) {
  if (!PUSH.on || !PUSH.rest || !window._sb || !window._SB_ROW_ID) return;
  const q = window._sb.from("rest_timers");
  (r && r.body ? q.upsert({ user_id: window._SB_ROW_ID, due_at: new Date(r.end - 3000).toISOString(), title: "🧠 Enough Brain Rot", body: r.body }) : q.delete().eq("user_id", window._SB_ROW_ID))
    .then(({ error }) => { if (error) console.warn("rest_timers", error.message); });
}
