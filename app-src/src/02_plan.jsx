// ---------- phase config ----------
const PLAN_V = 3; // bump to reset stored phase settings to the defaults below
// Phase timeline (all by date): CUT (start, cutWeeks) → MAINTAIN (bridgeWeeks) → BULK (bulkWeeks)
const DEFAULT_SETTINGS = { planV: PLAN_V, cutWeeks: 13, goalBy: "2027-03-24", bridgeWeeks: 4, bulkWeeks: 16, start: "2026-11-03", startWeight: 88.2, goalWeight: 77, waistBase: 100, waistGoal: 88, refeedDow: 5, bedtime: "06:00", ramadanStart: "2027-02-08", ramadanEnd: "2027-03-08" };
// one-off upgrade of saved settings (Dec 2026 review): goal 77 kg / waist 88 cm, cut deloads weeks 6 + 11
const migrateSettings = s0 => {
  let s = s0;
  if ((s.rev || 0) < 4) s = { ...s, rev: 4, goalWeight: 77, waistGoal: 88, deload: { ...(s.deload || {}), cut: [6, 11] } };
  if (s.rev < 5) s = { ...s, rev: 5, goalBy: "2027-03-24", bridgeWeeks: 4 }; // Jan 2027 review: 77 kg by 24 Mar, 4 weeks at maintenance
  return s;
}; // refeedDow: default higher-calorie day (0=Sun … 6=Sat)

const PHASES = {
  cut: {
    id: "cut", name: "CUT", color: "#2dd4bf", weeks: 14, deload: [6, 11],
    kcalBase: 1850, kcalFri: 2250, protein: 170, fat: 60, fiber: 30, steps: 10000, stepsMin: 8000,
    rate: { lo: -1.0, hi: -0.5, ideal: "-0.5 to -0.8" },
    mult: w => (w === 1 ? 0.9 : 1),
    cardio: w => (w <= 2 ? { park: 50, lift: 20, tag: "Build-up" } : { park: 30, lift: 20, tag: "Full" }),
    blurb: "Main fat-loss phase until Ramadan. 1,850 kcal, 170 g protein, 10k steps, 4 lifts. Goal for the whole cut (incl. Ramadan): waist ≤ 88 cm, and 77 kg around 24 March.",
  },
  ramadan: {
    id: "ramadan", name: "RAMADAN", color: "#a3e635", weeks: 4, deload: [1],
    kcalBase: 2000, kcalFri: 2400, protein: 170, fat: 65, fiber: 30, steps: 8000, stepsMin: 7000,
    rate: { lo: -0.7, hi: -0.2, ideal: "-0.25 to -0.5" },
    mult: () => 1,
    cardio: () => ({ park: 30, lift: 15, tag: "Ramadan" }),
    blurb: "Gentle cut while fasting: ~2,000 kcal across iftar, a post-workout meal and suhoor. Train 1–2 h after iftar. Week 1 is a deload while you adjust.",
  },
  bridge: {
    id: "bridge", name: "MAINTAIN", color: "#60a5fa", weeks: 2, deload: [],
    kcalBase: 2300, kcalFri: 2300, protein: 170, fat: 70, fiber: 30, steps: 10000, stepsMin: 8000,
    rate: { lo: -0.3, hi: 0.3, ideal: "±0.3 (hold steady)" },
    mult: () => 1,
    cardio: () => ({ park: 45, lift: 20, tag: "Maintain" }),
    blurb: "4 weeks at maintenance between cut and bulk. Expect +0.5–1 kg of water/glycogen in week 1 — that's not fat. No refeed day needed.",
  },
  bulk: {
    id: "bulk", name: "BULK", color: "#fb923c", weeks: 16, deload: [5, 10, 15],
    kcalBase: 2575, kcalFri: 2775, protein: 170, fat: 75, fiber: 30, steps: 8000, stepsMin: 7000,
    rate: { lo: 0.2, hi: 0.4, ideal: "+0.25 to +0.35" },
    mult: w => (w === 1 ? 0.9 : 1),
    cardio: () => ({ park: 40, lift: 0, tag: "Health" }),
    blurb: "Lean gain at +0.25–0.35 kg/week (Iraki 2019: 0.25–0.5% of body weight). About +275 kcal over maintenance. Starts only once your waist is ≤ 88 cm.",
  },
};

// ---------- training ----------
const DAYS = {
  UA: { name: "Upper A", short: "UP·A", kind: "lift", color: "#a78bfa", icon: "▲", focus: "Chest · back · shoulders — the heavy upper day",
    ex: [
      { id: "bench", wu: 3, n: "Barbell Bench Press", bar: 20, s: 4, r: "6–8", rest: "3 min", tip: "Log plates only (the app adds a +20 kg bar note). Full range: touch your chest every rep, 3 min rest. Retract shoulder blades, feet planted, 3-second controlled descent." },
      { id: "pulldown", wu: 1, n: "Weighted Pull-ups / Lat Pulldown", s: 4, r: "8–10", rest: "2–3 min", tip: "Use a weight that lets you get a full stretch overhead and pull to the upper chest Full stretch at the bottom, drive elbows to hips." },
      { id: "db_shoulder_press", wu: 1, db: true, n: "Seated DB Shoulder Press", s: 3, r: "8–10", rest: "2.5 min", tip: "Own 3 × 10 before going up. Do it fresh. Don't flare elbows too wide." },
      { id: "cable_row_close", n: "Cable Row (close grip, V-handle)", s: 3, r: "10–12", rest: "2 min", start: "55–60", tip: "Sit tall, chest up. Start each rep by pulling the shoulder blades back, then drive the elbows to your back pockets. Pause 1 sec, slow return to a full stretch. Don't lean back to move the weight." },
      { id: "lateral_raise", n: "Cable Lateral Raise", s: 4, r: "12–15", rest: "90s", tip: "Lead with the elbow, slight bend. Side delts drive width." },
      { id: "ez_curl", n: "Barbell or EZ Curl", s: 3, r: "10–12", rest: "90s", tip: "No splitting sets. Elbows pinned to your sides, no swinging. Lower slowly, squeeze at the top." },
      { id: "rope_pushdown", n: "Tricep Rope Pushdown", s: 3, r: "10–15", rest: "90s", start: "10–12.5", tip: "Elbows pinned to your sides, lean slightly forward. Push down and spread the rope at the bottom, slow return until the forearms pass 90°. Second triceps day; Upper B's overhead extension covers the long head." },
    ] },
  LA: { name: "Lower A", short: "LOW·A", kind: "lift", color: "#fbbf24", icon: "▼", focus: "Quads — machine squat day (back-friendly)",
    ex: [
      { id: "hack_squat", wu: 3, n: "Hack Squat (machine)", s: 4, r: "8–10", rest: "3 min", start: "light — find a weight for 10 clean reps", tip: "Back and hips flat on the pad the whole rep. Feet shoulder-width, mid-platform. Lower under control until thighs are at least parallel, drive through the whole foot." },
      { id: "leg_press", n: "Leg Press", s: 3, r: "10–12", rest: "2 min", tip: "Feet shoulder-width mid-platform, toes slightly out. Lower only until your lower back starts to lift off the pad — no deeper. Knees track over toes, never lock out. Joint ache near the hip/knee: go a little wider, toes out more, shorten the range." },
      { id: "leg_curl", wu: 1, n: "Seated Leg Curl", s: 3, r: "10–12", rest: "90s", tip: "Seated, not lying: sitting puts the hamstrings on a stretch, and seated curls grew them more in research. Lean slightly forward, control the way up." },
      { id: "calf_standing", n: "Calf Raise (standing)", s: 4, r: "15–20", rest: "90s", tip: "Pause 2 sec in the bottom stretch every rep. When full reps fail, finish with a few bottom-half reps — the stretched position is what grows calves." },
      { id: "machine_crunch", n: "Machine Crunch", s: 3, r: "10–15", rest: "60s", tip: "Curl your ribs toward your hips, don't pull with the arms. 1 sec squeeze, slow return. Fixed path = easy to feel the abs." },
      { id: "hanging_knee_raise", n: "Hanging Knee Raise", s: 3, r: "12–20", rest: "60s", bw: true, tip: "Hang still. Bring the knees up toward the chest and curl the pelvis up at the top — the curl is what works the lower abs, not just lifting the knees. Slow 2-sec lowering, no swinging. Easy at 20 → swap to the Hanging Leg Raise (straighter legs) or hold a dumbbell between the feet." },
    ] },
  UB: { name: "Upper B", short: "UP·B", kind: "lift", color: "#c084fc", icon: "▲", focus: "Incline, rows, side + rear delts, arms",
    ex: [
      { id: "incline_db_press", wu: 2, db: true, n: "Incline DB Press", s: 4, r: "8–12", rest: "2 min", tip: "30–45° incline, squeeze at the top." },
      { id: "chest_supported_row", wu: 1, n: "Chest-Supported Row", s: 3, r: "10–12", rest: "2 min", tip: "Focus on feel. Neutral (inner) handles. Chest pinned to the pad all set. Start by squeezing the shoulder blades back, then drive the elbows past your ribs; 1 sec squeeze, slow 3-sec return to a full stretch. Log plates on both sides added." },
      { id: "pec_deck", n: "Pec Deck / Machine Fly", s: 3, r: "12–15", rest: "90s", tip: "Big stretch at the open position, squeeze 1 sec at the close. Elbows slightly bent and fixed." },
      { id: "lateral_raise", n: "Cable Lateral Raise", s: 4, r: "12–15", rest: "90s", tip: "Lead with the elbow, slight bend, stop at shoulder height. Second weekly hit for side delts = shoulder width." },
      { id: "rear_delt_fly", n: "Rear Delt Machine Fly", s: 3, r: "15–20", rest: "90s", tip: "Lead with the elbows. The machine keeps your form consistent." },
      { id: "preacher_curl", n: "Machine Preacher Curl", s: 3, r: "10–12", rest: "90s", tip: "Armpits snug on the pad. Full stretch at the bottom (don't bounce), squeeze at the top. Replaces the incline curl, which hurt — easier on the front of the shoulder." },
      { id: "overhead_tricep_ext", n: "Overhead Cable Tricep Extension (rope)", s: 3, r: "10–12", rest: "90s", tip: "Face away from the cable, elbows pointing up and staying still. Big stretch behind the head, then extend fully and spread the rope. Overhead work grew triceps ~40% more than pushdowns in research." },
    ] },
  LB: { name: "Lower B", short: "LOW·B", kind: "lift", color: "#f59e0b", icon: "▼", focus: "Hamstrings, glutes + quad finisher",
    ex: [
      { id: "leg_curl", wu: 1, n: "Seated Leg Curl", s: 4, r: "10–12", rest: "2 min", tip: "Seated, not lying: in research seated curls grew the hamstrings more (+14% vs +9%). Lean slightly forward, full stretch, slow 3-sec lowering. Lying curl is the backup if the machine is busy." },
      { id: "leg_press_high", wu: 2, n: "Leg Press (feet high & wide)", s: 3, r: "12–15", rest: "2 min", tip: "Feet high and a bit wider on the platform, toes slightly out — shifts the work to glutes and hamstrings. Stop the depth before your lower back lifts off the pad." },
      { id: "calf_leg_press", n: "Calf Press on Leg Press", s: 4, r: "15–20", rest: "90s", start: "80–100", tip: "Legs straight (knees soft): straight-leg calf work grew the calves far more than seated in research. Do it right after the leg press — same machine. Balls of the feet on the bottom edge, 2-sec stretch at the bottom, full squeeze." },
      { id: "leg_extension", n: "Leg Extension", s: 3, r: "12–15", rest: "90s", start: "light — find 15 comfortable reps", tip: "Grows the rectus femoris (front-centre quad) that squats and leg presses miss. Lean back a little, knees in line with the pivot. 1-sec squeeze at the top, slow lowering. Stop if the knee hurts." },
      { id: "back_extension", n: "45° Back Extension", s: 3, r: "12–15", rest: "90s", bw: true, load: 5, tip: "Pad just below your hip bones. Hinge at the hips, chin tucked, squeeze the glutes to come up to a straight line — no arching past it. Once all 3 sets reach 15, hold a 5 kg plate at your chest and log it." },
      { id: "cable_crunch", n: "Cable Crunch", s: 3, r: "10–15", rest: "60s", tip: "Kneel facing the cable, rope by your head. Curl your ribs down toward your hips — round the spine, don't just bend at the hips. Hold 1 sec squeezed, return slowly to a full stretch. Hips stay still." },
    ] },
  WALK: { name: "Walk Day", short: "WALK", kind: "walk", color: "#34d399", icon: "◉", focus: "Park walk + recovery. No lifting.", ex: [] },
  REFEED: { name: "Rest Day", short: "REST", kind: "walk", color: "#fb7185", icon: "◉", focus: "No workout. Full rest — steps only.", ex: [] }, // key kept as REFEED for saved data
};
// Fixed weekly schedule (JS getDay(): 0=Sun … 6=Sat). Fri/Sat weekend; Friday = full rest.
// Sat Upper A · Sun walk · Mon Lower A · Tue Upper B · Wed walk · Thu Lower B · Fri rest
const SCHEDULE = { 6: "UA", 0: "WALK", 1: "LA", 2: "UB", 3: "WALK", 4: "LB", 5: "REFEED" };
// Exercises for a day in a phase (some are bulk-only)
const exFor = (dayKey, phaseId) => DAYS[dayKey].ex.filter(e => !e.only || e.only === phaseId);
let OVERRIDES = {}; // { "YYYY-MM-DD": { k: dayKey } } (with: otherDate only when swapped across weeks) — set from saved data on every render
const baseSched = date => SCHEDULE[dowOf(date)];
const schedFor = date => (OVERRIDES[date] && DAYS[OVERRIDES[date].k] ? OVERRIDES[date].k : baseSched(date));
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
// biceps + triceps done back to back (30 s between, normal rest after the round). on: paired unless split that day
const PAIRS = { UA: { ids: ["ez_curl", "rope_pushdown"], on: true }, UB: { ids: ["preacher_curl", "overhead_tricep_ext"], on: false } };
const PAIR_GAP = 30, PAIR_TAG = ["Curl", "Triceps"];
const PAIR_SHORT = { ez_curl: "EZ Curl", rope_pushdown: "Rope Pushdown", preacher_curl: "Preacher Curl", overhead_tricep_ext: "Overhead Triceps" };
// index of the pair's first exercise in the day's list (-1: none) · force: ignore whether it is switched on
const pairAt = (dayKey, list, day, force) => { const p = PAIRS[dayKey]; if (!p || !(force || (day && day.pair != null ? day.pair : p.on))) return -1;
  const id = e => (e ? (e.orig || e).id : null); const i = list.findIndex(e => id(e) === p.ids[0]); return i >= 0 && id(list[i + 1]) === p.ids[1] ? i : -1; };
const WATER_ML = 3000; // daily water goal
const DAY_EMO = { UA: "🔺", UB: "🔺", LA: "🔻", LB: "🔻", WALK: "🚶‍♂️", REFEED: "😴" };
// what "reset" gives each untrained day: its planned workout if still free, else what's left of the week
const resetPlan = (dates, locked) => { const lk = new Set(locked), free = dates.filter(x => !lk.has(x));
  const pool = dates.map(baseSched); lk.forEach(x => { const i = pool.indexOf(schedFor(x)); if (i >= 0) pool.splice(i, 1); });
  const give = {}; free.forEach(x => { const i = pool.indexOf(baseSched(x)); if (i >= 0) { give[x] = pool[i]; pool.splice(i, 1); } });
  free.forEach(x => { if (!give[x]) give[x] = pool.shift() || baseSched(x); }); return give; };
const satOf = d => addDays(d, -((dowOf(d) + 1) % 7)); // Sat that starts the week

const parseReps = r => { const m = String(r).match(/(\d+)\D+(\d+)/); if (m) return [parseInt(m[1]), parseInt(m[2])]; const k = parseInt(r) || 8; return [k, k]; };
const ytUrl = n => "https://www.youtube.com/results?search_query=" + encodeURIComponent("jeff nippard " + n.replace(/\(.*?\)/g, "").replace(/ or .*/, "").replace("/", " ") + " tutorial");
const ALL_EX = (() => { const seen = {}; const out = []; ["UA","LA","UB","LB"].forEach(k => DAYS[k].ex.forEach(e => { if (!seen[e.n]) { seen[e.n] = 1; out.push({ ...e, day: k }); } })); return out; })();

const MEASURES = [
  { key: "waist", name: "Waist", primary: true, base: 100, guide: "At navel level, standing relaxed. Don't suck in. Take it at the end of a normal exhale. Your #1 fat-loss indicator." },
  { key: "chest", name: "Chest", base: 104, guide: "Fullest part of the chest, tape under the armpits across the nipples. Arms relaxed, end of exhale." },
  { key: "hips", name: "Hips", base: 109, guide: "Widest part of the glutes/hips, feet together, tape level all the way around." },
  { key: "larm", name: "L Arm", base: 37, guide: "Largest part of the relaxed left upper arm, hanging at your side. Relaxed, not flexed." },
  { key: "rarm", name: "R Arm", base: 37, guide: "Largest part of the relaxed right upper arm, hanging at your side. Same spot every time." },
  { key: "lthigh", name: "L Thigh", base: 70, guide: "Largest part of the left thigh, midway hip to knee. Weight even on both legs." },
  { key: "rthigh", name: "R Thigh", base: 70, guide: "Largest part of the right thigh, midway hip to knee. Same spot every time." },
  { key: "neck", name: "Neck", base: 38, guide: "Middle of the neck, just below the Adam's apple. Snug, not tight, look straight ahead." },
];


// ---------- exercise registry ----------
// Every exercise ever logged has a fixed id. Logs are stored by id, so names can change freely.
// "aliases" = old names that map to the same id (used once, when migrating old data).
// Exercise order of each day in the v5 app — only used to convert old v5 set ticks ("UB-2-1").
const V5_DAY_EX = { UA: ["bench", "pulldown", "db_shoulder_press", "cable_row_wide", "lateral_raise", "ez_curl"], LA: ["squat", "leg_press", "leg_curl", "calf_standing", "ab_wheel"],
  UB: ["incline_db_press", "chest_supported_row", "lateral_raise", "rear_delt_fly", "incline_curl", "overhead_tricep_ext"], LB: ["rdl", "hip_thrust", "hack_goblet_squat", "calf_seated", "plank"] };
const RETIRED_EX = [
  { id: "cable_woodchop", n: "Cable Woodchop (high to low)" },
  { id: "lying_leg_curl", n: "Lying Leg Curl" }, { id: "calf_seated", n: "Seated Calf Raise" },
  { id: "face_pull", n: "Face Pulls" }, { id: "hammer_curl", n: "Hammer Curl" }, { id: "arnold_press", n: "Arnold Press" },
  { id: "db_flat_press", n: "DB Flat Press" }, { id: "leg_extension", n: "Leg Extension" }, { id: "walking_lunge", n: "Walking Lunges" },
  { id: "rope_pushdown", n: "Tricep Rope Pushdown" }, { id: "bb_row", n: "Barbell Bent-Over Row" }, { id: "bulgarian_split_squat", n: "Bulgarian Split Squat" },
  { id: "deadlift", n: "Deadlift (conventional)" }, { id: "plank", n: "Plank" },
  { id: "squat", n: "Barbell Back Squat" }, { id: "rdl", n: "Romanian Deadlift" }, { id: "hip_thrust", n: "Hip Thrust" }, { id: "hack_goblet_squat", n: "Hack Squat or Goblet Squat" },
  { id: "ab_wheel", n: "Ab Wheel / Hanging Knee Raise" }, { id: "cable_row_wide", n: "Seated Cable Row (wide grip)" }, { id: "incline_curl", n: "DB Incline Curl" },
];
const EX_ALIASES = { leg_curl: ["Leg Curl (seated or lying)"], cable_row_close: ["Cable Row (close grip)"], chest_supported_row: ["Chest-Supported DB Row"], overhead_tricep_ext: ["Overhead DB Tricep Extension"] };
// ---------- one-day alternatives (machine broken / busy) ----------
// [altId, ratio]: ratio × your last weight on the planned exercise = suggested start on the alternative (rough).
const ALT_EX = [
  { id: "chest_press_machine", n: "Chest Press Machine", tip: "Handles at mid-chest, shoulder blades back. Full stretch, press without locking out hard." },
  { id: "smith_squat", n: "Smith Machine Squat", tip: "Feet slightly in front of the bar, back flat. Go to parallel if comfortable." },
  { id: "db_lateral_raise", n: "DB Lateral Raise", db: true, tip: "Slight lean forward, lead with the elbows, stop at shoulder height. Log both dumbbells added." },
  { id: "machine_lateral_raise", n: "Lateral Raise Machine", tip: "Pads on the outside of the elbows, lift to shoulder height, slow lowering." },
  { id: "db_curl", n: "DB Curl", db: true, tip: "Elbows pinned, rotate palms up as you curl. Log both dumbbells added." },
  { id: "cable_curl", n: "Cable Curl (bar)", tip: "Elbows pinned to your sides, full stretch at the bottom, squeeze at the top." },
  { id: "incline_machine_press", n: "Incline Chest Press Machine", tip: "Seat so handles start at upper chest. Full stretch, controlled press." },
  { id: "db_row", n: "One-Arm DB Row", tip: "Knee and hand on a bench, flat back. Pull the elbow to your hip, slow lowering. Log one dumbbell's weight." },
  { id: "reverse_cable_fly", n: "Reverse Cable Fly", tip: "Cables crossed at shoulder height, arms nearly straight, sweep out and back. Light weight." },
  { id: "standing_leg_curl", n: "Standing Leg Curl (one leg)", tip: "Hips against the pad, curl one leg at a time, slow lowering. Log one leg's weight." },
  { id: "cable_pull_through", n: "Cable Pull-Through", tip: "Face away from a low cable, rope between the legs. Hips back, then squeeze the glutes to stand tall. Back stays flat." },
  { id: "shoulder_press_machine", n: "Shoulder Press Machine", tip: "Handles at shoulder height, press up without shrugging, controlled lowering." },
  { id: "pulldown_other", n: "Lat Pulldown (other machine)", tip: "Full stretch at the top, pull elbows down to your ribs." },
  { id: "lying_leg_curl", n: "Lying Leg Curl", tip: "Hips pressed into the pad. Curl all the way up, slow 3-sec lowering to a full stretch." },
  { id: "calf_seated", n: "Seated Calf Raise", tip: "Mostly trains the soleus. Pause 2 sec in the bottom stretch every rep." },
  { id: "smith_bench", n: "Smith Machine Bench Press", tip: "Bar over mid-chest, shoulder blades back. Touch the chest, press. Log plates + bar as the machine shows." },
  { id: "assisted_pullup", n: "Assisted Pull-up Machine", tip: "Log the counterweight. Here LESS weight = harder, so ignore the ↑ target and aim to lower the assistance over time. Full hang, chest to the bar." },
  { id: "single_arm_pulldown", n: "Single-Arm Cable Pulldown", tip: "Kneel or sit at a high cable, pull the elbow down to your side. Log one arm's weight." },
  { id: "smith_shoulder_press", n: "Smith Seated Shoulder Press", tip: "Bench upright under the bar, bar to chin level, press without arching." },
  { id: "seated_row_machine", n: "Seated Row Machine", tip: "Chest on the pad, pull elbows back, squeeze the shoulder blades, slow return." },
  { id: "bar_pushdown", n: "Tricep Pushdown (straight or V-bar)", tip: "Elbows pinned, push to full lockout, slow return." },
  { id: "machine_tricep_ext", n: "Triceps Extension Machine", tip: "Elbows on the pad, full extension, slow return to a deep bend." },
  { id: "pendulum_squat", n: "Pendulum Squat", tip: "Back flat on the pad, feet mid-platform. Deep, controlled, drive through the whole foot." },
  { id: "smith_calf_raise", n: "Smith Calf Raise (standing)", tip: "Balls of the feet on a plate, knees soft. 2-sec stretch at the bottom, full squeeze." },
  { id: "captains_chair_raise", n: "Captain's Chair Leg Raise", bw: true, tip: "Back on the pad, forearms on the rests. Raise the legs and curl the pelvis up, slow lowering." },
  { id: "reverse_crunch", n: "Reverse Crunch (bench)", bw: true, tip: "Lie on a bench holding behind the head. Roll the hips up off the bench toward the chest, slow lowering." },
  { id: "rotary_torso", n: "Rotary Torso Machine", tip: "Sit tall, rotate through the torso under control, slow return. Both sides per set." },
  { id: "pallof_press", n: "Pallof Press (cable)", tip: "Stand side-on to a chest-high cable, press the handle straight out and hold 2–3 sec without letting it twist you. Both sides per set." },
  { id: "hanging_leg_raise", n: "Hanging Leg Raise", bw: true, tip: "Harder version: legs straight or slightly bent, raise to hip height or higher while curling the pelvis up. Slow lowering, no swinging." },
  { id: "smith_incline_press", n: "Smith Incline Press", tip: "30–45° bench, bar to upper chest, press. Log plates + bar as the machine shows." },
  { id: "db_overhead_ext", n: "DB Overhead Extension (two hands)", tip: "One dumbbell held with both hands behind the head, elbows in, deep stretch, extend. Log the dumbbell's weight." },
  { id: "skull_crusher", n: "EZ Skull Crusher", tip: "Lower the bar behind the head for a deep stretch, elbows in, extend." },
  { id: "leg_extension_other", n: "Leg Extension (other machine)", tip: "Same as the leg extension: knees at the pivot, squeeze at the top, slow lowering." },
  { id: "reverse_nordic", n: "Reverse Nordic (bodyweight)", bw: true, tip: "Kneel on a pad, body straight from knees to head, lean back slowly as far as you control, return. Hold a support at first." },
  { id: "back_ext_machine", n: "Back Extension Machine (seated)", tip: "Pad on the upper back, hinge back slowly, don't hyperextend." },
  { id: "db_fly", n: "DB Fly", db: true, tip: "Slight elbow bend, big stretch, bring the dumbbells together over the chest. Log both dumbbells added." },
  { id: "squat", n: "Barbell Back Squat", bar: 20, tip: "Log plates only (+20 kg bar). Brace, sit down between the hips, depth you control." },
  { id: "rdl", n: "Romanian Deadlift", bar: 20, tip: "Log plates only (+20 kg bar). Soft knees, push the hips back, bar close to the legs, flat back. Stop at mid-shin." },
  { id: "hip_thrust", n: "Barbell Hip Thrust", bar: 20, tip: "Log plates only (+20 kg bar). Upper back on a bench, chin tucked, drive through the heels, squeeze at the top." },
  { id: "bulgarian_split_squat", n: "Bulgarian Split Squat", db: true, tip: "Rear foot on a bench. Upright torso for quads, lean forward for glutes. Log both dumbbells added; do both legs per set." },
  { id: "bb_row", n: "Barbell Row", bar: 20, tip: "Log plates only (+20 kg bar). Hinge to ~45°, flat back, pull to the lower ribs." },
  { id: "ohp", n: "Standing Barbell Overhead Press", bar: 20, tip: "Log plates only (+20 kg bar). Squeeze glutes, press straight up, head through at the top." },
  { id: "db_flat_press", n: "DB Flat Press", db: true, tip: "Shoulder blades back, deep stretch, press. Log both dumbbells added." },
  { id: "face_pull", n: "Face Pull", tip: "Rope at face height, pull to the forehead with elbows high, rotate the hands back." },
  { id: "cable_fly", n: "Cable Fly", tip: "Slight bend in the elbows, big stretch, hug the cables together at chest height." },
];
const ALTS = {
  bench: [["db_flat_press", 1.2], ["chest_press_machine", 1.3], ["smith_bench", 1]],
  pulldown: [["pulldown_other", 1], ["assisted_pullup", null], ["single_arm_pulldown", 0.45]],
  db_shoulder_press: [["shoulder_press_machine", 1.5], ["smith_shoulder_press", 0.8], ["ohp", 0.6]],
  cable_row_close: [["chest_supported_row", 1], ["seated_row_machine", 1], ["db_row", 0.35], ["bb_row", 0.6]],
  lateral_raise: [["db_lateral_raise", 1.6], ["machine_lateral_raise", 2]],
  ez_curl: [["db_curl", 0.8], ["cable_curl", 1]],
  rope_pushdown: [["bar_pushdown", 1.1], ["machine_tricep_ext", 1.5], ["overhead_tricep_ext", 0.8]],
  pec_deck: [["cable_fly", 0.5], ["db_fly", 0.4]],
  hack_squat: [["smith_squat", 1], ["leg_press", 2], ["pendulum_squat", 1], ["squat", 0.8]],
  leg_press: [["hack_squat", 0.5], ["smith_squat", 0.5], ["squat", 0.4]],
  leg_curl: [["lying_leg_curl", 0.7], ["standing_leg_curl", 0.35], ["rdl", null]],
  calf_standing: [["calf_leg_press", 1], ["smith_calf_raise", 0.5]],
  machine_crunch: [["cable_crunch", 0.6], ["hanging_knee_raise", null]],
  incline_db_press: [["incline_machine_press", 1.3], ["smith_incline_press", 0.9], ["db_flat_press", 1]],
  chest_supported_row: [["cable_row_close", 1], ["seated_row_machine", 1], ["db_row", 0.35], ["bb_row", 0.6]],
  rear_delt_fly: [["reverse_cable_fly", 0.4], ["face_pull", 1.1]],
  preacher_curl: [["cable_curl", 1], ["db_curl", 1.6]],
  overhead_tricep_ext: [["rope_pushdown", 1.2], ["db_overhead_ext", 1.2], ["skull_crusher", 1.5]],
  leg_press_high: [["leg_press", 1], ["smith_squat", 0.5], ["hip_thrust", 0.6], ["bulgarian_split_squat", null]],
  leg_extension: [["leg_extension_other", 1], ["reverse_nordic", null], ["bulgarian_split_squat", null]],
  back_extension: [["cable_pull_through", null], ["back_ext_machine", null], ["rdl", null]],
  calf_leg_press: [["calf_standing", 1], ["smith_calf_raise", 0.5]],
  cable_crunch: [["machine_crunch", 1.6], ["hanging_knee_raise", null]],
  hanging_knee_raise: [["captains_chair_raise", null], ["reverse_crunch", null], ["hanging_leg_raise", null]],
};
// the exercise definition used for an alternative (planned sets/reps/rest are kept)
const altDef = id => {
  for (const k of ["UA", "LA", "UB", "LB"]) { const e = DAYS[k].ex.find(x => x.id === id); if (e) return { n: e.n, tip: e.tip, db: e.db, bw: e.bw, bar: e.bar }; }
  const a = ALT_EX.find(x => x.id === id); if (a) return a;
  const r = RETIRED_EX.find(x => x.id === id); return { n: r ? r.n : id, tip: "Same sets and reps as planned. Controlled reps, full range." };
};
// Coach-set next weights (from the 7 Dec review). Used until you log a newer session of that exercise.
const COACH_PINS = { date: "2026-12-07", w: { pulldown: 45, cable_row_close: 55, preacher_curl: 12.5, hack_squat: 40, chest_supported_row: 60, overhead_tricep_ext: 10, rear_delt_fly: 15 } };
const EXERCISES = (() => {
  const m = {};
  ["UA", "LA", "UB", "LB"].forEach(k => DAYS[k].ex.forEach(e => { m[e.id] = { id: e.id, n: e.n, active: true, only: e.only }; }));
  [...RETIRED_EX, ...ALT_EX].forEach(e => { if (!m[e.id]) m[e.id] = { id: e.id, n: e.n, active: false }; });
  return m;
})();
const exName = id => (EXERCISES[id] ? EXERCISES[id].n : String(id).replace(/^x:/, ""));
const exIdForName = name => {
  for (const id in EXERCISES) if (EXERCISES[id].n === name) return id;
  for (const id in EX_ALIASES) if (EX_ALIASES[id].includes(name)) return id;
  return "x:" + name; // unknown old name: keep it, nothing is dropped
};

// which muscles each exercise trains: 1 = direct, 0.5 = partly (used for the weekly sets-per-muscle bars)
const MUSCLE_ORDER = ["Chest", "Back", "Side delts", "Rear delts", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Abs"];
const MUSCLE_MAP = {
  bench: { Chest: 1, Triceps: 0.5 }, incline_db_press: { Chest: 1, Triceps: 0.5 }, pec_deck: { Chest: 1 },
  db_shoulder_press: { Triceps: 0.5, "Side delts": 0.5 },
  pulldown: { Back: 1, Biceps: 0.5 }, cable_row_close: { Back: 1, Biceps: 0.5, "Rear delts": 0.5 }, chest_supported_row: { Back: 1, Biceps: 0.5, "Rear delts": 0.5 },
  lateral_raise: { "Side delts": 1 }, rear_delt_fly: { "Rear delts": 1 },
  ez_curl: { Biceps: 1 }, preacher_curl: { Biceps: 1 }, rope_pushdown: { Triceps: 1 }, overhead_tricep_ext: { Triceps: 1 },
  hack_squat: { Quads: 1, Glutes: 0.5 }, leg_press: { Quads: 1, Glutes: 0.5 }, leg_press_high: { Quads: 1, Glutes: 1, Hamstrings: 0.5 }, leg_extension: { Quads: 1 },
  leg_curl: { Hamstrings: 1 }, back_extension: { Hamstrings: 1, Glutes: 1 },
  calf_standing: { Calves: 1 }, calf_leg_press: { Calves: 1 }, machine_crunch: { Abs: 1 }, cable_crunch: { Abs: 1 }, hanging_knee_raise: { Abs: 1 }, cable_woodchop: { Abs: 1 },
};
