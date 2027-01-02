// ============================================================
// DATA LAYER — schema v6
// ------------------------------------------------------------
// One JSON document per user (Supabase table `logs`, column `payload`):
// {
//   schemaVersion: 6,
//   days: {
//     "YYYY-MM-DD": {
//       _t: 1731000000000,              // last edit time (ms) — used to merge devices
//       weight: 88.2, steps: 9000, kcal: 1850, protein: 182, fiber: 32, sleep: 7.5,
//       swap: { k: "LA" },   // optional day switch (with: "YYYY-MM-DD" only across weeks)
//       lifts: { bench: [ { w: 27.5, r: 8, done: true }, ... ], ... },   // keyed by exercise id
//       walks: [ { type: "Park walk", min: 50, speed: 5.5, incline: 0, hr: 126, kcal: 202 } ]
//     }
//   },
//   measurements: { "<id>": { date, waist, chest, hips, larm, rarm, lthigh, rthigh, neck, _t, deleted? } },
//   settings: { ..., _t }
// }
// All values are numbers (or null).
// ============================================================
const SCHEMA_VERSION = 6;
const LOCAL_KEY = "recomp:data:v6";

const emptyDoc = () => ({ schemaVersion: SCHEMA_VERSION, days: {}, measurements: {}, settings: {} });
const clean = o => { const r = {}; Object.keys(o).forEach(k => { if (o[k] !== null && o[k] !== undefined) r[k] = o[k]; }); return r; };

// Tidy-up (Dec 2026), run on every load so every device converges on the same clean data:
//  · drops the old v5 backup (kept outside the app as the exported JSON)
//  · past days (2+ days old): drops empty / half-filled sets that were never ticked, empty exercises, empty days
//  · drops day swaps that point at an unknown day or back to the planned one
//  · drops the partner date from swaps inside one week (only swaps across weeks need it)
// Schema stays v6 so an older cached copy of the app can still read it.
function tidy(doc) {
  const out = { ...doc, days: { ...(doc.days || {}) } }; delete out.legacy;
  const cutoff = addDays(riyadhDateStr(), -2);
  const D = out.days;
  Object.keys(D).forEach(date => {
    let d = D[date];
    if (d.swap && (!DAYS[d.swap.k] || d.swap.k === baseSched(date))) { d = { ...d }; delete d.swap; }
    if (d.swap && d.swap.with && satOf(d.swap.with) === satOf(date)) d = { ...d, swap: { k: d.swap.k } };
    if (date < cutoff) {
      if (d.lifts) {
        const L = {};
        Object.keys(d.lifts).forEach(id => { const sets = d.lifts[id].filter(x => x && (x.w != null || x.r != null) && !(!x.done && (x.w == null || x.r == null))); if (sets.length) L[id] = sets; });
        d = { ...d }; if (Object.keys(L).length) d.lifts = L; else delete d.lifts;
      }
      if (d.walks && !d.walks.length) { d = { ...d }; delete d.walks; }
      if (d.warm) { // warm-up rows left empty
        const W = {}; Object.keys(d.warm).forEach(id => { const sets = (d.warm[id] || []).filter(x => x && (x.done || x.w != null || x.r != null)); if (sets.length) W[id] = sets; });
        d = { ...d }; if (Object.keys(W).length) d.warm = W; else delete d.warm;
      }
      if (Object.keys(d).every(k => k === "_t")) { delete D[date]; return; }
    }
    D[date] = d;
  });
  return out;
}
const upgrade = p => tidy(p && p.days ? { ...emptyDoc(), ...p } : emptyDoc());

// ---------- merge two copies (this device + cloud): newest edit wins, per day ----------
function mergeDocs(local, cloud) {
  const out = emptyDoc();
  const pick = (a, b) => (!a ? b : !b ? a : (a._t || 0) > (b._t || 0) ? a : b); // tie -> cloud
  new Set([...Object.keys(local.days || {}), ...Object.keys(cloud.days || {})]).forEach(d => { out.days[d] = pick((local.days || {})[d], (cloud.days || {})[d]); });
  new Set([...Object.keys(local.measurements || {}), ...Object.keys(cloud.measurements || {})]).forEach(id => { out.measurements[id] = pick((local.measurements || {})[id], (cloud.measurements || {})[id]); });
  out.settings = pick(local.settings, cloud.settings) || {};
  return out;
}

// ---------- local copy ----------
function loadLocal() {
  try { const v = localStorage.getItem(LOCAL_KEY); if (v) return upgrade(JSON.parse(v)); } catch (e) {}
  return emptyDoc();
}
function saveLocal(doc) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(doc)); } catch (e) {}
}

// ---------- edits (pure: return a new document) ----------
const editDay = (doc, date, fn) => {
  const prev = doc.days[date] || {};
  const next = fn({ ...prev, lifts: prev.lifts ? { ...prev.lifts } : undefined, walks: prev.walks ? [...prev.walks] : undefined });
  next._t = Date.now();
  if (next.lifts && !Object.keys(next.lifts).length) delete next.lifts;
  if (next.walks && !next.walks.length) delete next.walks;
  return { ...doc, days: { ...doc.days, [date]: clean(next) } };
};
const setDayField = (doc, date, field, val) => editDay(doc, date, d => ({ ...d, [field]: val }));
const setLiftSet = (doc, date, exId, nSets, si, patch) => editDay(doc, date, d => {
  const lifts = d.lifts || {}; const arr = [...(lifts[exId] || [])];
  while (arr.length < Math.max(nSets, si + 1)) arr.push({ w: null, r: null, done: false });
  arr[si] = { ...arr[si], ...patch };
  return { ...d, lifts: { ...lifts, [exId]: arr } };
});
const addWalk = (doc, date, w) => editDay(doc, date, d => ({ ...d, walks: [...(d.walks || []), w] }));
const delWalk = (doc, date, i) => editDay(doc, date, d => ({ ...d, walks: (d.walks || []).filter((_, k) => k !== i) }));
const setSwap = (doc, date, swap) => editDay(doc, date, d => ({ ...d, swap: swap || undefined }));
const putMeasurement = (doc, id, patch) => ({ ...doc, measurements: { ...doc.measurements, [id]: { ...(doc.measurements[id] || {}), ...patch, _t: Date.now() } } });
const putSettings = (doc, patch) => ({ ...doc, settings: { ...(doc.settings || {}), ...patch, _t: Date.now() } });

// ---------- reads ----------
const dayOf = (D, date) => (D.days && D.days[date]) || {};
const swapMap = D => { const m = {}; Object.keys(D.days || {}).forEach(d => { if (D.days[d].swap) m[d] = D.days[d].swap; }); return m; };
const dailyWeights = D => Object.keys(D.days || {}).filter(d => D.days[d].weight).sort().map(d => ({ date: d, kg: D.days[d].weight }));
const exHistory = (D, id) => Object.keys(D.days || {}).filter(d => D.days[d].lifts && D.days[d].lifts[id]).sort().map(d => ({ date: d, sets: D.days[d].lifts[id] }));
const setFilled = s => s && (s.w != null || s.r != null);
const workingBest = (hist, repMin) => {
  let best = null;
  (hist || []).forEach(en => en.sets.forEach(s => { if (s.w > 0 && s.r != null && s.r >= repMin && (!best || s.w > best.w)) best = { w: s.w, r: s.r, date: en.date }; }));
  return best;
};
// estimated 1-rep max (Epley); used to compare sets of different reps
const e1rm = s => (s && s.w > 0 && s.r > 0 && s.r <= 20 ? s.w * (1 + s.r / 30) : 0);
// best ticked set before a date → { w, r, v }
const bestBefore = (hist, before) => { let b = null; (hist || []).forEach(en => { if (en.date >= before) return; en.sets.forEach(s => { const v = e1rm(s); if (v && (!b || v > b.v)) b = { w: s.w, r: s.r, v, date: en.date }; }); }); return b; };
// records: sessions since `from` where a set beat every earlier set of that exercise
const recordsSince = (D, from) => {
  const out = [];
  EXERCISE_IDS_LOGGED(D).forEach(id => {
    const h = exHistory(D, id);
    h.forEach(en => { if (en.date < from) return; const prev = bestBefore(h, en.date); if (!prev) return;
      const top = en.sets.filter(s => s.done !== false).reduce((a, s) => (e1rm(s) > e1rm(a) ? s : a), null);
      if (top && e1rm(top) > prev.v + 0.01) out.push({ id, date: en.date, w: top.w, r: top.r, was: prev }); });
  });
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
};
const EXERCISE_IDS_LOGGED = D => { const ids = new Set(); Object.values(D.days || {}).forEach(d => Object.keys(d.lifts || {}).forEach(id => ids.add(id))); return [...ids]; };
// warm-up sets live apart from working sets (days[date].warm[exId]) so they never affect targets, volume or records
const setWarmSet = (doc, date, exId, n, si, patch) => editDay(doc, date, d => {
  const warm = d.warm || {}; const arr = [...(warm[exId] || [])];
  while (arr.length < Math.max(n, si + 1)) arr.push({ w: null, r: null, done: false });
  arr[si] = { ...arr[si], ...patch };
  return { ...d, warm: { ...warm, [exId]: arr } };
});
const lastSession = (hist, before) => { const h = (hist || []).filter(e => e.date < before && e.sets.some(setFilled)); return h.length ? h[h.length - 1] : null; };
const sessionText = en => en.sets.filter(setFilled).map(s => (s.w != null ? s.w : "BW") + "×" + (s.r != null ? s.r : "?")).join("  ·  ");
const daysIn = (D, from, to) => Object.keys(D.days || {}).filter(d => d >= from && d <= to);
const liftedOn = (D, d) => Object.values(dayOf(D, d).lifts || {}).some(arr => arr.some(setFilled));
const sessionsIn = (D, from, to) => daysIn(D, from, to).filter(d => liftedOn(D, d)).length;
const volumeIn = (D, from, to) => daysIn(D, from, to).reduce((t, d) => t + Object.values(D.days[d].lifts || {}).reduce((a, arr) => a + arr.reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0), 0);
const walkMinIn = (D, from, to) => daysIn(D, from, to).reduce((t, d) => t + (D.days[d].walks || []).reduce((a, w) => a + (w.min || 0), 0), 0);
const dailyAvg = (D, field, from, to) => avg(daysIn(D, from, to).map(d => D.days[d][field]).filter(v => v));
const weightAvgIn = (D, from, to) => dailyAvg(D, "weight", from, to);
const allWalks = D => Object.keys(D.days || {}).sort().reverse().flatMap(d => (D.days[d].walks || []).map((w, i) => ({ ...w, date: d, i })));
const measurementList = D => Object.keys(D.measurements || {}).map(id => ({ ...D.measurements[id], id })).filter(m => !m.deleted).sort((a, b) => (a.date < b.date ? -1 : 1));
const slopePerWeek = pts => {
  if (pts.length < 2) return null;
  const x0 = pts[0].date; const xs = pts.map(p => diffDays(x0, p.date)); const ys = pts.map(p => p.kg);
  const mx = avg(xs), my = avg(ys); let n = 0, d = 0;
  xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); d += (x - mx) * (x - mx); });
  return d === 0 ? null : (n / d) * 7;
};
