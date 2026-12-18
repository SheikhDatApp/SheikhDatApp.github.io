// @ts-nocheck
// Supabase Edge Function "notify" — sends Recomp push notifications.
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
function plan(payload, sub, now) {
  const S = (payload && payload.settings) || {}, N = S.notif || {}, tz = sub.tz || "Asia/Riyadh";
  const [wh, wm] = wakeOf(S).split(":").map(Number), wake = wh * 60 + wm;
  // the "day" runs from wake time to wake time; `since` = minutes since you woke up
  const L = localParts(new Date(now.getTime() - wake * 60000), tz), day = L.date, since = L.min;
  const D = ((payload && payload.days) || {})[day] || {}, sent = sub.sent || {}, out = [];
  const meas = Object.values((payload && payload.measurements) || {}).filter(m => m && m.date === day);
  if (since >= 15 && since < 180) { // wake + 15 min (catch-up window up to 3 h)
    if (N.weigh !== false && D.weight == null && sent.weigh !== day)
      out.push({ key: "weigh", title: "⚖️ Weigh-in", body: "After the toilet, before food or water. Log last night's sleep too." });
    if (isSat(day) && N.waist !== false && sent.waist !== day) {
      const monthly = ((sub.meta && sub.meta.monthly) || []).includes(day);
      if (monthly) { if (!meas.some(m => m.rarm != null)) out.push({ key: "waist", title: "📸 Monthly check", body: "Waist, arms, thighs and photos. Same light, same spot. 2 minutes." }); }
      else if (!meas.some(m => m.waist != null)) out.push({ key: "waist", title: "📏 Waist day", body: "Tape at the belly button, relaxed, right after the weigh-in." });
    }
  }
  if (since >= 900 && since < 960 && N.log !== false && sent.log !== day) { // bed − 1 h (bed = wake + 16 h)
    const miss = [["kcal", "calories"], ["protein", "protein"], ["steps", "steps"], ["sleep", "sleep"]].filter(([k]) => D[k] == null).map(([, n]) => n);
    if (miss.length) out.push({ key: "log", title: "📝 Today isn't logged yet", body: `Missing: ${miss.join(", ")}. A rough guess beats a blank day.` });
  }
  return { day, out };
}

// ---- request handler (sb = service-role client, wp = web-push) ----
function makeHandler(sb, wp, cronKey) {
  const send = async (row, msg) => {
    try { await wp.sendNotification(row.sub, JSON.stringify(msg), { TTL: 600, urgency: "high" }); return true; }
    catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb.from("push_subs").delete().eq("endpoint", row.endpoint); // phone unsubscribed
      console.error("push failed", e && e.statusCode, e && e.body);
      return false;
    }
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
        for (const s of subs || []) if (await send(s, { title: t.title, body: t.body, tag: "rest" })) n++;
      }
      return Response.json({ rest: n });
    }
    if (mode === "reminders") {
      const { data: subs } = await sb.from("push_subs").select("*");
      const cache = {}; let n = 0;
      for (const s of subs || []) {
        if (!(s.user_id in cache)) {
          const { data } = await sb.from("logs").select("payload").eq("user_id", s.user_id).maybeSingle();
          let p = data && data.payload; if (typeof p === "string") { try { p = JSON.parse(p); } catch (_) { p = null; } }
          cache[s.user_id] = p || {};
        }
        const { day, out } = plan(cache[s.user_id], s, new Date());
        if (!out.length) continue;
        const sent = { ...(s.sent || {}) };
        for (const m of out) if (await send(s, { title: m.title, body: m.body, tag: m.key })) { sent[m.key] = day; n++; }
        await sb.from("push_subs").update({ sent }).eq("endpoint", s.endpoint);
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
