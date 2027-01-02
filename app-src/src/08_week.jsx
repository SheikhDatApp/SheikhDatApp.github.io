// ============================================================
// WEEK
// ============================================================
function coachVerdict(A) {
  const { D, today, S, ph, phaseWeek, dws, P } = A;
  if (phaseWeek === 0) return { c: "var(--acc)", t: "Starts " + fmtDL(P.start), b: "Weigh in every morning from day 1 — same time, after the toilet, before food or water. The trend matters, not any single day." };
  const from = addDays(today, -13);
  const pts = dws.filter(p => p.date >= from);
  const span = pts.length ? diffDays(pts[0].date, pts[pts.length - 1].date) : 0;
  if (pts.length < 4 || span < 7) return { c: "var(--mu)", t: "Collecting data", b: `I need about two weeks of near-daily weigh-ins before judging the trend (${pts.length} in the last 14 days).` };
  const rate = slopePerWeek(pts);
  const r = rate.toFixed(2);
  if (ph.id === "bridge") {
    if (rate > 0.3) return { c: "var(--lo)", t: `Rising: +${r} kg/wk`, b: "A +0.5–1 kg rebound in the first week is water and glycogen, not fat. If it's still climbing in week 2, drop 150 kcal." };
    if (rate < -0.3) return { c: "var(--lo)", t: `Still losing: ${r} kg/wk`, b: "Maintenance is set too low — add 150 kcal a day." };
    return { c: "var(--ok)", t: `Holding steady: ${r} kg/wk`, b: "This is your real maintenance. The bulk will add ~275 kcal on top of it." };
  }
  if (ph.id === "ramadan") {
    if (rate <= -0.7) return { c: "var(--lo)", t: `Losing fast: ${r} kg/wk`, b: "Too fast while fasting — add a 300 kcal suhoor snack (laban, dates, nuts). Protein stays 170 g." };
    if (rate <= -0.2) return { c: "var(--ok)", t: `On track: ${r} kg/wk`, b: "Gentle Ramadan cut (−0.25 to −0.5). Keep training 1–2 h after iftar and protein at every meal." };
    return { c: "var(--lo)", t: `Holding: ${r} kg/wk`, b: "Check iftar portions and sweets first. Fine to hold in week 1 — water shifts while you adjust to fasting." };
  }
  if (ph.id === "cut" || ph.id === "minicut") {
    if (rate <= -1.0) return { c: "var(--lo)", t: `Losing fast: ${r} kg/wk`, b: "Faster than ~1 kg/week risks muscle. Add 150 kcal a day and make sure protein is 170 g." };
    if (rate <= -0.5) return { c: "var(--ok)", t: `On track: ${r} kg/wk`, b: "Right in the zone (−0.5 to −1.0). Waist ≤ 88 cm is the goal that matters; 77 kg follows around 24 March. Change nothing." };
    if (rate <= -0.15) return { c: "var(--lo)", t: `Slightly slow: ${r} kg/wk`, b: "Fix order: (1) add 10–15 min to each park walk, (2) only then drop to 1,750 kcal on Sat–Thu." };
    return { c: "var(--bad)", t: `Stalled: ${r} kg/wk`, b: "Two weeks flat. Check the waist first — if it's also flat, go to 1,750 kcal on Sat–Thu AND add 15 min to each park walk. Re-check in 14 days." };
  }
  if (rate > 0.45) return { c: "var(--lo)", t: `Gaining fast: +${r} kg/wk`, b: "Faster than ~0.4 kg/week mostly adds fat. Drop 150–200 kcal." };
  if (rate >= 0.2) return { c: "var(--ok)", t: `On track: +${r} kg/wk`, b: "Lean-gain zone (+0.25 to +0.35). Keep pushing progressive overload." };
  return { c: "var(--lo)", t: `Not gaining: ${r} kg/wk`, b: "Add 150–200 kcal (mostly carbs around training) and re-check in 2 weeks." };
}

function WeekScreen() {
  const A = useContext(Ctx);
  const { D, today, S, P, ph, phaseWeek, weekStart, weekEnd, weekCardioTarget, isDeload, cardioPlan } = A;
  const w = Math.min(Math.max(phaseWeek, 1), ph.weeks + 1);
  const from = weekStart(w), to = weekEnd(w);
  const lf = weekStart(w - 1), lt = weekEnd(w - 1);
  const hasLast = w > 1;
  const rows = [
    { label: "Sessions lifted", unit: "/ 4", now: sessionsIn(D, from, to), last: hasLast ? sessionsIn(D, lf, lt) : null, up: true, fmt: v => v },
    { label: "Training volume", unit: "kg", now: volumeIn(D, from, to), last: hasLast ? volumeIn(D, lf, lt) : null, up: true, fmt: v => Math.round(v).toLocaleString(), pct: true },
    { label: "Walking", unit: `min / ${weekCardioTarget}`, now: walkMinIn(D, from, to), last: hasLast ? walkMinIn(D, lf, lt) : null, up: true, fmt: v => Math.round(v) },
    { label: "Avg weight", unit: "kg", now: weightAvgIn(D, from, to), last: hasLast ? weightAvgIn(D, lf, lt) : null, up: ph.id === "bulk", fmt: v => v.toFixed(1), dec: 1 },
    { label: "Avg steps", unit: `/ ${ph.steps / 1000}k`, now: dailyAvg(D, "steps", from, to), last: hasLast ? dailyAvg(D, "steps", lf, lt) : null, up: true, fmt: v => Math.round(v).toLocaleString() },
    { label: "Avg calories", unit: "kcal", now: dailyAvg(D, "kcal", from, to), last: hasLast ? dailyAvg(D, "kcal", lf, lt) : null, up: null, fmt: v => Math.round(v).toLocaleString() },
    { label: "Avg sleep", unit: "h / 7+", now: dailyAvg(D, "sleep", from, to), last: hasLast ? dailyAvg(D, "sleep", lf, lt) : null, up: true, fmt: v => v.toFixed(1), dec: 1 },
    { label: "Protein days", unit: `/ 7 (≥ ${ph.protein - 10} g)`, now: daysIn(D, from, to).filter(d => (D.days[d].protein || 0) >= ph.protein - 10).length, last: hasLast ? daysIn(D, lf, lt).filter(d => (D.days[d].protein || 0) >= ph.protein - 10).length : null, up: true, fmt: v => v },
    { label: "Avg protein", unit: `g / ${ph.protein}`, now: dailyAvg(D, "protein", from, to), last: hasLast ? dailyAvg(D, "protein", lf, lt) : null, up: true, fmt: v => Math.round(v) },
    { label: "Avg water", wide: true, unit: `/ ${WATER_ML / 1000} L`, now: (v => v == null ? v : v / 1000)(dailyAvg(D, "water", from, to)), last: hasLast ? (v => v == null ? v : v / 1000)(dailyAvg(D, "water", lf, lt)) : null, up: true, fmt: v => v.toFixed(1), dec: 1 },
  ];
  const verdict = coachVerdict(A);
  const ws = from;
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(ws, i));

  return (
    <>
      <div className="hero" style={{ "--c": verdict.c, display: "block", marginTop: 6 }}>
        <div className="h" style={{ color: verdict.c, fontSize: 28 }}>{verdict.t}</div>
        <div className="mu" style={{ fontSize: 13, marginTop: 6, lineHeight: 1.6 }}>{verdict.b}</div>
        <div className="dim" style={{ fontSize: 11, marginTop: 8 }}>14-day trend · target {ph.rate.ideal} kg/wk</div>
      </div>
      <CopyWeek w={w} from={from} to={to} lf={lf} lt={lt} hasLast={hasLast} />

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <H>{fmtD(from)} – {fmtD(to)}</H>
          {isDeload && <span className="mu" style={{ fontSize: 11 }}>DELOAD</span>}
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
          {days7.map(d => {
            const k = schedFor(d); const dd = DAYS[k]; const lifted = sessionsIn(D, d, d) > 0; const walked = walkMinIn(D, d, d) > 0; const fut = d > today;
            const ok = dd.kind === "lift" ? lifted : walked;
            return (
              <div key={d} style={{ flex: 1, textAlign: "center" }}>
                <div className="dim" style={{ fontSize: 9, fontWeight: 700 }}>{DAY_SHORT[dowOf(d)].toUpperCase()}</div>
                <div style={{ margin: "5px auto", width: 30, height: 30, borderRadius: "50%", border: "2px solid " + (ok ? "var(--ok)" : d === today ? "var(--acc)" : "var(--line)"), background: ok ? "var(--ok)" : "transparent", color: "#04201c", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", opacity: fut ? .45 : 1 }}>{ok ? "✓" : ""}</div>
                <div className="dbt" style={{ padding: 0 }}><span className="k">{DAY_EMO[k]}{dd.kind === "lift" && <b>{k[1]}</b>}</span></div>
              </div>
            );
          })}
        </div>
      </Card>

      <Lbl>VS LAST WEEK</Lbl>
      <div className="g2">
        {rows.filter(r => r.label !== "Avg protein").map(r => {
          let delta = null, col = "var(--dim)";
          if (r.now != null && r.last != null) {
            delta = r.pct && r.last > 0 ? ((r.now - r.last) / r.last) * 100 : r.now - r.last;
            const flat = Math.abs(delta) < (r.pct ? 0.5 : 0.05);
            col = flat || r.up === null ? "var(--mu)" : (delta > 0) === r.up ? "var(--ok)" : "var(--bad)";
          }
          const dTxt = delta == null ? "" : (delta > 0 ? "▲ " : "▼ ") + (r.pct ? Math.abs(delta).toFixed(0) + "%" : r.dec ? Math.abs(delta).toFixed(1) : Math.abs(Math.round(delta)));
          return <Tile key={r.label} style={r.wide ? { gridColumn: "1 / -1" } : undefined} bar={r.wide ? (r.now || 0) * 1000 / WATER_ML * 100 : undefined} label={r.label} value={r.now != null ? r.fmt(r.now) : "—"} unit={r.unit.split(" ")[0] === "/" ? r.unit : r.unit.split(" ")[0]} sub={dTxt || (r.last != null ? "last " + r.fmt(r.last) : "")} subColor={dTxt ? col : undefined} />;
        })}
      </div>
      <Lbl>MORE</Lbl>

      <Sec id="roadmap" title={`${ph.weeks}-WEEK ROADMAP`} color="var(--acc)" right={ph.name}>
        <table className="t">
          <thead><tr><th>WK</th><th>DATES</th><th>LOAD</th><th>WALK/WK</th><th>NOTE</th></tr></thead>
          <tbody>
            {Array.from({ length: ph.weeks }, (_, i) => i + 1).map(n => {
              const dl = ph.deload.includes(n); const m = ph.mult(n); const c = ph.cardio(n);
              const note = n === 1 ? "Start · measurements + photos" : dl ? "Deload (½ sets)" + ((n - 1) % 4 === 0 ? " · measure + photos" : "") : n === ph.weeks ? "Final · measurements + photos" : n === 3 && ph.id === "cut" ? "Walks → 70 / 30 min" : n === 2 ? "Full loads" : "";
              return (
                <tr key={n} style={{ background: n === phaseWeek ? "color-mix(in srgb,var(--acc) 12%,transparent)" : "transparent", opacity: phaseWeek > n ? .55 : 1 }}>
                  <td style={{ fontWeight: 700 }}>{n}</td><td>{fmtD(weekStart(n))}</td><td>{dl ? "½ sets" : Math.round(m * 100) + "%"}</td><td>{c.park * 2 + c.lift * 4}m</td><td className="mu">{note}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="dim" style={{ fontSize: 11, marginTop: 10, lineHeight: 1.6 }}>Weeks run {DAY_NAMES[dowOf(P.start)]} → {DAY_NAMES[(dowOf(P.start) + 6) % 7]} from the phase start date ({fmtDL(P.start)}). Times are Riyadh (GMT+3).</div>
      </Sec>

      <Sec id="walkhist" title="WALK LOG" right={`${allWalks(D).length} sessions`} color="var(--wk)">
        {allWalks(D).length === 0 && <div className="mu" style={{ fontSize: 13 }}>Nothing logged yet. Log walks in the Today tab.</div>}
        {allWalks(D).slice(0, 40).map(c => (
          <div className="row" key={c.date + "-" + c.i}>
            <div><div style={{ fontWeight: 600 }}>{fmtDL(c.date)} · {c.type}</div><div className="dim" style={{ fontSize: 11 }}>{c.min} min{c.speed ? ` · ${c.speed} km/h` : ""}{c.incline ? ` · ${c.incline}%` : ""}{c.hr ? ` · ${c.hr} bpm` : ""}{c.kcal ? ` · ~${c.kcal} kcal` : ""}</div></div>
            <button className="ghost" onClick={() => A.removeWalk(c.date, c.i)}>✕</button>
          </div>
        ))}
      </Sec>
    </>
  );
}




// ---------- "Copy for Claude": a compact text summary of a week to paste into the chat ----------
const EFF = { e: "easy", r: "right", h: "grinder" };
function weekText(A, wk, from, to) {
  const { D, ph, S, P } = A; const days = Array.from({ length: diffDays(from, to) + 1 }, (_, i) => addDays(from, i));
  const n = v => (v == null ? "—" : Math.round(v).toLocaleString());
  const out = [];
  out.push(`RECOMP · ${ph.name} week ${wk} · ${fmtD(from)}–${fmtD(to)}${(ph.deload || []).includes(wk) ? " · DELOAD" : ""}`);
  out.push(`Targets: ${ph.kcalBase.toLocaleString()} kcal (higher day ${ph.kcalFri.toLocaleString()}) · ${ph.protein} g protein · ${ph.steps / 1000}k steps · 7 h+ sleep · goal ${S.goalWeight} kg / waist ≤ ${S.waistGoal}`);
  const wa = weightAvgIn(D, from, to), sl = dailyAvg(D, "sleep", from, to);
  out.push(`Week: avg weight ${wa ? wa.toFixed(1) : "—"} · avg kcal ${n(dailyAvg(D, "kcal", from, to))} · avg protein ${n(dailyAvg(D, "protein", from, to))} · avg steps ${n(dailyAvg(D, "steps", from, to))} · avg sleep ${sl ? sl.toFixed(1) + " h" : "—"} · lifts ${sessionsIn(D, from, to)}/4 · walking ${Math.round(walkMinIn(D, from, to))} min`);
  days.forEach(d => {
    const x = (D.days || {})[d] || {}; const dd = DAYS[schedFor(d)];
    const bits = [];
    if (x.weight != null) bits.push(x.weight + " kg"); if (x.kcal != null) bits.push(x.kcal.toLocaleString() + " kcal"); if (x.protein != null) bits.push("P " + x.protein);
    if (x.steps != null) bits.push(x.steps.toLocaleString() + " steps"); if (x.water) bits.push("water " + litres(x.water) + " L"); if (x.sleep != null) bits.push("sleep " + x.sleep.toFixed(1) + " h");
    (x.walks || []).forEach(w => bits.push(`${w.type} ${w.min} min${w.speed ? " " + w.speed + " km/h" : ""}${w.incline ? " " + w.incline + "%" : ""}${w.hr ? " HR " + w.hr : ""}`));
    out.push(`\n${DAY_SHORT[dowOf(d)]} ${fmtD(d)} · ${dd.name}${A.isRefeed(d) ? " · higher day" : ""}: ${bits.length ? bits.join(" · ") : "nothing logged"}`);
    Object.keys(x.lifts || {}).forEach(id => { const sets = x.lifts[id].filter(setFilled); if (!sets.length) return;
      out.push(`  ${exName(id)}: ${sets.map(s => (s.w != null ? s.w : "BW") + "×" + (s.r != null ? s.r : "?") + (s.done ? "" : "(not ticked)")).join(", ")}${(x.effort || {})[id] ? " · felt " + EFF[x.effort[id]] : ""}`); });
    Object.keys(x.exNotes || {}).forEach(id => out.push(`  note ${exName(id)}: ${x.exNotes[id]}`));
    if (x.note) out.push(`  day note: ${x.note}`);
  });
  const ms = measurementList(D).filter(m => m.date >= from && m.date <= to);
  ms.forEach(m => out.push(`\nMeasured ${fmtD(m.date)}: ` + Object.keys(m).filter(k => !["id", "date", "_t", "deleted"].includes(k)).map(k => k + " " + m[k]).join(" · ")));
  return out.join("\n");
}
function CopyWeek({ w, from, to, lf, lt, hasLast }) {
  const A = useContext(Ctx); const [msg, setMsg] = useState("");
  const copy = async (wk, a, b) => {
    const t = weekText(A, wk, a, b);
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
      try { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); document.body.removeChild(ta); } catch (e2) {}
    }
    setMsg(ok ? "Copied ✓ — paste it in the chat" : "Couldn't copy on this device"); setTimeout(() => setMsg(""), 3000);
  };
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button className="btn sm primary" onClick={() => copy(w, from, to)}>📋 Copy week for Claude</button>
      {hasLast && <button className="btn sm" onClick={() => copy(w - 1, lf, lt)}>Last week</button>}
      {msg && <span className="mu" style={{ fontSize: 11 }}>{msg}</span>}
    </div>
  );
}
