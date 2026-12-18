// @ts-nocheck
// Supabase Edge Function "notify" — sends Recomp push notifications.
// v3: one merged Saturday alert, smarter text, failures reported to the app.
// v2: reads only the small summary the app keeps on the subscription (not your whole log).
// Called by pg_cron (see setup.sql): {"mode":"rest"} every 5 s when a rest timer is due, {"mode":"reminders"} every minute.
// Secrets (Edge Functions → Secrets): VAPID_PUBLIC, VAPID_PRIVATE, CRON_KEY. Turn OFF "Verify JWT" for this function.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

// ---- reminder rules (pure: payload + subscription + now → messages) ----
const wakeOf = S => S.wake || (S.bedtime ? (() => { const [h, m] = S.bedtime.split(":").map(Number); return String((h + 8) % 24).padStart(2, "0") + ":" + String(m).padStart(2, "0"); })() : "14:00");
const localParts = (date, tz) => {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
};
const isSat = d => new Date(d + "T12:00:00Z").getUTCDay() === 6;
// The app keeps a tiny summary on the subscription (meta: wake, notif, monthly, status per day),
// so normally we never download your log. Old subscriptions without it fall back to the log.
function statusFromPayload(payload, day) {
  const dl = ((payload && payload.days) || {})[day] || {};
  const ms = Object.values((payload && payload.measurements) || {}).filter(m => m && m.date === day);
  return { w: dl.weight != null, k: dl.kcal != null, p: dl.protein != null, s: dl.steps != null, z: dl.sleep != null, wa: ms.some(m => m.waist != null), ar: ms.some(m => m.rarm != null) };
}
function plan(sub, now, payload) {
  const M = sub.meta || {}, S = (payload && payload.settings) || {};
  const N = M.notif || S.notif || {}, tz = sub.tz || "Asia/Riyadh";
  const [wh, wm] = (M.wake || wakeOf(S)).split(":").map(Number), wake = wh * 60 + wm;
  // the "day" runs from wake time to wake time; `since` = minutes since you woke up
  const L = localParts(new Date(now.getTime() - wake * 60000), tz), day = L.date, since = L.min;
  const st = (M.status && M.status[day]) || (payload ? statusFromPayload(payload, day) : {});
  const sent = sub.sent || {}, out = [];
  if (since >= 15 && since < 180) { // wake + 15 min (catch-up window up to 3 h)
    const needW = N.weigh !== false && !st.w && sent.weigh !== day;
    let tape = null; // Saturday: waist (or the full monthly check)
    if (isSat(day) && N.waist !== false && sent.waist !== day) {
      if ((M.monthly || []).includes(day)) { if (!st.ar) tape = "monthly"; }
      else if (!st.wa) tape = "waist";
    }
    const sleepTip = st.z ? "" : " Log last night's sleep too.";
    if (tape === "monthly") // one alert for everything on check day
      out.push({ keys: needW ? ["weigh", "waist"] : ["waist"], go: "waist", title: "📸 Monthly check", body: (needW ? "Weigh-in, then waist" : "Waist") + ", arms, thighs and photos. Same light, same spot." + sleepTip });
    else if (tape === "waist" && needW)
      out.push({ keys: ["weigh", "waist"], go: "weight", title: "⚖️ Weigh-in + 📏 waist", body: "After the toilet, before food or water. Then tape at the belly button, relaxed." + sleepTip });
    else if (tape === "waist")
      out.push({ keys: ["waist"], go: "weight", title: "📏 Waist day", body: "Tape at the belly button, relaxed." });
    else if (needW)
      out.push({ keys: ["weigh"], go: "weight", title: "⚖️ Weigh-in", body: "After the toilet, before food or water." + sleepTip });
  }
  if (since >= 900 && since < 960 && N.log !== false && sent.log !== day) { // bed − 1 h (bed = wake + 16 h)
    const miss = [["k", "calories"], ["p", "protein"], ["s", "steps"], ["z", "sleep"]].filter(([k]) => !st[k]).map(([, n]) => n);
    if (miss.length) out.push({ keys: ["log"], go: "weight", title: "📝 Today isn't logged yet", body: `Missing: ${miss.join(", ")}. A rough guess beats a blank day.` });
  }
  return { day, out };
}

// ---- request handler (sb = service-role client, wp = web-push) ----
function makeHandler(sb, wp, cronKey) {
  // returns true when Apple accepted it; otherwise remembers the failure on the subscription (shown in the app)
  const send = async (row, msg) => {
    try { await wp.sendNotification(row.sub, JSON.stringify(msg), { TTL: 600, urgency: "high" }); if (row.sent && row.sent._err) await setErr(row, null); return true; }
    catch (e) {
      const code = e && e.statusCode;
      if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("endpoint", row.endpoint); // phone unsubscribed → app renews on next open
      else await setErr(row, { code: code || "error", at: new Date().toISOString() });
      console.error("push failed", code, e && e.body);
      return false;
    }
  };
  const setErr = async (row, err) => {
    const sent = { ...(row.sent || {}) }; if (err) sent._err = err; else delete sent._err;
    row.sent = sent; await sb.from("push_subs").update({ sent }).eq("endpoint", row.endpoint);
  };
  return async req => {
    if (req.headers.get("x-cron-key") !== cronKey) return new Response("unauthorized", { status: 401 });
    const { mode } = await req.json().catch(() => ({}));
    if (mode === "rest") {
      // take the timers that are due (deleting them first means a timer is never sent twice)
      const { data: due } = await sb.from("rest_timers").delete().lte("due_at", new Date().toISOString()).select();
      let n = 0;
      for (const t of due || []) {
        const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", t.user_id);
        for (const s of subs || []) if (await send(s, { title: t.title, body: t.body, tag: "rest", go: "workout" })) n++;
      }
      return Response.json({ rest: n });
    }
    if (mode === "reminders") {
      const { data: subs } = await sb.from("push_subs").select("*");
      const cache = {}; let n = 0;
      for (const s of subs || []) {
        let payload = null;
        if (!(s.meta && s.meta.status)) { // old-style subscription (app not opened since the update): read the log
          if (!(s.user_id in cache)) {
            const { data } = await sb.from("logs").select("payload").eq("user_id", s.user_id).maybeSingle();
            let p = data && data.payload; if (typeof p === "string") { try { p = JSON.parse(p); } catch (_) { p = null; } }
            cache[s.user_id] = p || {};
          }
          payload = cache[s.user_id];
        }
        const { day, out } = plan(s, new Date(), payload);
        if (!out.length) continue;
        for (const m of out) if (await send(s, { title: m.title, body: m.body, tag: m.keys[0], go: m.go })) {
          s.sent = { ...(s.sent || {}) }; for (const k of m.keys) s.sent[k] = day; n++;
          await sb.from("push_subs").update({ sent: s.sent }).eq("endpoint", s.endpoint);
        }
      }
      return Response.json({ reminders: n });
    }
    return new Response("unknown mode", { status: 400 });
  };
}

// works with both the old service_role key and the new sb_secret_ keys
const adminKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default; } catch (_) { return undefined; } })();
const sb = createClient(Deno.env.get("SUPABASE_URL"), adminKey);
webpush.setVapidDetails("https://sheikhdatapp.github.io", Deno.env.get("VAPID_PUBLIC"), Deno.env.get("VAPID_PRIVATE"));
Deno.serve(makeHandler(sb, webpush, Deno.env.get("CRON_KEY")));
