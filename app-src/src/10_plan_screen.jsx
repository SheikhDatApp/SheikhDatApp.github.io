// ============================================================
// PLAN
// ============================================================
// "06:00" + d hours → "6 am" / "midnight" / "2:30 pm"
const clockAt = (bed, d) => { const [hh, mm] = (bed || "06:00").split(":").map(Number); const m = ((hh * 60 + mm + d * 60) % 1440 + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60;
  if (!mi && h === 0) return "midnight"; if (!mi && h === 12) return "noon"; return (h % 12 || 12) + (mi ? ":" + String(mi).padStart(2, "0") : "") + (h < 12 ? " am" : " pm"); };
// wake time (setting) → bedtime, with a fixed 8 h of sleep. Older saved "bedtime" is converted.
const wakeOf = S => S.wake || (S.bedtime ? (() => { const [h, m] = S.bedtime.split(":").map(Number); return String((h + 8) % 24).padStart(2, "0") + ":" + String(m).padStart(2, "0"); })() : "14:00");
const bedOf = S => { const [h, m] = wakeOf(S).split(":").map(Number); return String((h + 16) % 24).padStart(2, "0") + ":" + String(m).padStart(2, "0"); };
// planned weight line: start → goal date → hold → +0.3 kg/week in the bulk
const roadPlan = (S, TL) => [[TL.cutStart, S.startWeight], [S.goalBy < TL.bulkStart ? S.goalBy : TL.eid, S.goalWeight], [TL.bulkStart, S.goalWeight], [TL.bulkEnd, S.goalWeight + S.bulkWeeks * 0.3]];
const planAt = (plan, d) => {
  if (d <= plan[0][0]) return plan[0][1];
  for (let i = 1; i < plan.length; i++) if (d <= plan[i][0]) { const [a, va] = plan[i - 1], [b, vb] = plan[i]; return va + (vb - va) * (diffDays(a, d) / (diffDays(a, b) || 1)); }
  return plan[plan.length - 1][1];
};
function PlanScreen() {
  const A = useContext(Ctx);
  const { D, S, ph, today, saveSettings, latestKg, P, TL } = A;
  const f = A.fatLoss; const ram = ph.id === "ramadan";
  const gate = TL.gate;
  const prot = ph.protein, k = ph.kcalBase;
  const fat = ph.fat, carb = Math.round((k - prot * 4 - fat * 9) / 4);
  const meals = ram
    ? [["🌇 Iftar", 700, "#fb923c", 55, 75, 22, "Dates + water + soup, then 150 g chicken or fish, 1 cup rice, salad"], ["🏋️ After training", 650, "#a78bfa", 60, 70, 18, "Train 1–2 h after iftar · lean meat + rice/potato, or shake + oats + banana"], ["🌙 Suhoor", 650, "#60a5fa", 55, 55, 25, "Eggs + labneh/cheese, oats or bread, laban · water through the night"]]
    : f ? [["🌅 Breakfast", 420, "#fb923c", 40, 25, 18, "3 eggs + egg whites, 1 bread, veg"], ["☀️ Lunch", 550, "#60a5fa", 50, 45, 17, "180 g chicken, 1 cup rice, salad + 1 tsp oil"], ["🌙 Dinner (before gym)", 520, "#a78bfa", 45, 50, 15, "170 g lean meat or fish, rice or potato, veg"], ["🥤 After gym", 360, "#34d399", 35, 40, 10, "Whey shake + banana or 3 dates"]]
    : [["🌅 Breakfast", 25, "#fb923c"], ["☀️ Lunch", 30, "#60a5fa"], ["🌙 Dinner", 30, "#a78bfa"], ["🍎 Snack / shake", 15, "#34d399"]];

  const [tab, setTab] = useState(2); // opens on Day
  const [sub, setSub] = useState(0);
  const [musSel, setMusSel] = useState(null);
  const [ruleSel, setRuleSel] = useState(null);
  const [mealSel, setMealSel] = useState(null);
  const pid = A.phaseId === "minicut" ? "cut" : A.phaseId;
  const at = d => clockAt(bedOf(S), d);
  const cp = A.cardioPlan;
  const cheat = ph.kcalFri !== k;
  const phases = [["Cut", "#2dd4bf", TL.cutStart, TL.cutEnd, "cut", "1,850 kcal · 10k steps"], ["Ramadan · gentle cut", "#a3e635", TL.ramStart, TL.ramEnd, "ramadan", "2,000 kcal · week 1 deload"],
    ...(TL.miniEnd ? [["Mini-cut", "#22d3ee", TL.eid, TL.miniEnd, "minicut", "until a Saturday waist ≤ " + S.waistGoal + " cm"]] : []),
    ["Maintain", "#60a5fa", TL.bridgeStart, TL.bridgeEnd, "bridge", "measured maintenance"], ["Lean bulk " + (gate.passed ? "🔓" : "🔒 waist ≤ " + S.waistGoal), "#fb923c", TL.bulkStart, TL.bulkEnd, "bulk", "+275 kcal · +0.25–0.35 kg / week"]];

  // ---------- Roadmap chart ----------
  const Roadmap = () => {
    const x0 = TL.cutStart, x1 = TL.bulkEnd, span = diffDays(x0, x1) || 1;
    const W = 340, H = 150, L = 24, R = 334, T = 10, B = 128;
    const X = d => L + (diffDays(x0, d) / span) * (R - L);
    const pts = A.dws.filter(p => p.date >= addDays(x0, -7));
    const plan = roadPlan(S, TL);
    const ys = [...pts.map(p => p.kg), ...plan.map(p => p[1])]; const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
    const Y = v => B - ((v - lo) / (hi - lo)) * (B - T);
    const ticks = [hi - 1, Math.round((hi + lo) / 2), lo + 1];
    const wk0 = addDays(TL.cutStart, -((dowOf(TL.cutStart) + 1) % 7));
    const marks = [...((S.deload && S.deload.cut) || PHASES.cut.deload).map(n => [addDays(wk0, (n - 1) * 7), "½"]), [TL.ramStart, "🌙"], [TL.eid, "🎉"], [TL.bulkStart, gate.passed ? "🔓" : "🔒"]];
    const months = []; for (let d = x0.slice(0, 8) + "01"; d <= x1; d = addDays(d, 32).slice(0, 8) + "01") if (d >= x0) months.push(d);
    const last = pts[pts.length - 1];
    const pNow = planAt(plan, today);
    return (
      <svg viewBox={`0 0 ${W} ${H + 22}`} style={{ width: "100%" }}>
        {phases.map(([n, c, a, b]) => <rect key={n} x={X(a)} y={T} width={Math.max(1, X(b) - X(a))} height={B - T} fill={c} opacity={today >= a && today <= b ? 0.12 : 0.06} />)}
        {ticks.map(t => <g key={t}><line x1={L} x2={R} y1={Y(t)} y2={Y(t)} stroke="#222837" /><text x="0" y={Y(t) + 3} fontSize="9" fill="#5a6272">{t}</text></g>)}
        <line x1={L} x2={X(TL.bulkStart)} y1={Y(S.goalWeight)} y2={Y(S.goalWeight)} stroke="#34d399" strokeDasharray="3 3" opacity=".6" />
        <text x={L + 2} y={Y(S.goalWeight) - 4} fontSize="9" fill="#34d399">goal {S.goalWeight}</text>
        <polyline points={plan.map(([d, v]) => X(d) + "," + Y(v)).join(" ")} fill="none" stroke="#8a93a6" strokeWidth="1.5" strokeDasharray="5 4" />
        <circle cx={X(today)} cy={Y(pNow)} r="3.5" fill="#0a0c10" stroke="#8a93a6" strokeWidth="1.5" />
        {pts.length > 1 && <polyline points={pts.map(p => X(p.date) + "," + Y(p.kg)).join(" ")} fill="none" stroke={ph.color} strokeWidth="2.2" strokeLinejoin="round" />}
        {last && <circle cx={X(last.date)} cy={Y(last.kg)} r="4.5" fill={ph.color} stroke="#0a0c10" strokeWidth="2" />}
        <line x1={X(today)} x2={X(today)} y1={T} y2={B} stroke="#eef0f4" opacity=".45" />
        {marks.map(([d, m], i) => <text key={i} x={X(d)} y={B + 14} fontSize="10" textAnchor="middle">{m}</text>)}
        {months.map(d => <text key={d} x={X(d)} y={H + 18} fontSize="8" fill="#5a6272" textAnchor="middle">{fmtD(d).split(" ")[1]}</text>)}
      </svg>
    );
  };

  // ---------- sets per muscle from the plan ----------
  const muscles = (() => {
    const tot = {}, by = {};
    ["UA", "LA", "UB", "LB"].forEach(dk => exFor(dk, pid).forEach(e => Object.entries(MUSCLE_MAP[e.id] || {}).forEach(([m, fct]) => {
      tot[m] = (tot[m] || 0) + e.s * fct; (by[m] = by[m] || []).push(e.n.replace(/ \(.*\)$/, "") + " " + e.s + (fct < 1 ? " (partly)" : ""));
    })));
    return MUSCLE_ORDER.filter(m => tot[m]).map(m => [m, Math.round(tot[m]), by[m]]);
  })();

  const mealRows = meals.map(([n, p, c, mp, mc, mf, ex]) => mp != null ? { n, kcal: p, P: mp, C: mc, F: mf, ex } : { n, kcal: Math.round(k * p / 100), P: Math.round(prot * p / 100), C: Math.round(carb * p / 100), F: Math.round(fat * p / 100), ex: "" });
  const carbD = mealRows.every(m => m.C != null) && meals[0][3] != null ? mealRows.reduce((t, m) => t + m.C, 0) : carb; // match the meal table when meals have grams
  const pctP = Math.round(prot * 4.1 / k * 100), pctC = Math.round(carbD * 4.1 / k * 100);
  const rules = [["↑", "Progress", "double progression", "Same weight, add reps. Top of the range on every set → up a step, back to the low reps. 2+ sets below, two sessions in a row → down. Lowered a set? It builds from its own weight. Last set 3+ reps over the top → bigger jump."],
    ["🎯", "Effort", "beat the goal", "Hit the goal reps on every set, even if it gets hard. On the last set, do as many clean reps as you can. On big lifts, stop when form breaks. Log the real number: extra reps raise your next goal."],
    ["⏱", "Rest", "2–3 min / 90 s", "Heavy lifts 3 min, other compounds 2 min, isolation 90 s, abs 60 s. After an exercise's last set, the timer counts down for the next one."],
    ["🔥", "Warm up", "first exercise / muscle", "5 min easy treadmill, then the 🔥 sets. 45 s between, 90 s before set 1."],
    ["½", "Deload", "week " + (ph.deload.length ? ph.deload.join(" + ") : "—"), "Half the sets, same weights. Take one early if lifts ↓ AND under 6 h sleep most nights."],
    ["🍕", "Higher day", cheat ? DAY_SHORT[S.refeedDow] + " · " + ph.kcalFri.toLocaleString() + " kcal" : "none this phase", "Eat what you like inside the target, mostly extra carbs. Weigh it and log it like any other day. Next day straight back to plan."]];
  const days2 = n => Math.max(0, diffDays(today, n));

  return (
    <>
      <div className="seg">{[["Day", 2], ["Roadmap", 0], ["Training", 1], ["Rules", 3]].map(([t, i]) => <button key={t} className={tab === i ? "on" : ""} onClick={() => setTab(i)}>{t}</button>)}</div>

      {tab === 0 && <>
        <div className="tile" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}><b style={{ fontSize: 15 }}>Roadmap</b><span className="dim" style={{ fontSize: 11 }}>{ph.name.toLowerCase()} · week {Math.max(1, A.phaseWeek)} of {ph.weeks}</span></div>
          <Roadmap />
          {latestKg && today >= TL.cutStart && <div className="pvn"><span><i style={{ borderColor: "#8a93a6" }} />Plan today <b>{fmtKg(Math.round(planAt(roadPlan(S, TL), today) * 10) / 10)}</b></span><span><i style={{ background: ph.color, borderColor: ph.color }} />You <b>{fmtKg(latestKg)}</b></span>{(() => { const g = Math.round((latestKg - planAt(roadPlan(S, TL), today)) * 10) / 10; return <span style={{ color: g <= 0 ? "var(--ok)" : "var(--lo)", fontWeight: 700 }}>{g <= 0 ? (g === 0 ? "on plan" : Math.abs(g).toFixed(1) + " kg ahead") : g.toFixed(1) + " kg behind"}</span>; })()}</div>}
          <div className="dim" style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 10 }}>{phases.map(([n, c, a, b, id]) => <span key={n}><span style={{ color: c }}>■</span> {({ cut: "Cut", ramadan: "Ramadan", minicut: "Mini-cut", bridge: "Maintain", bulk: "Bulk" })[id]}</span>)}<span>½ deload · 🌙 Ramadan · 🎉 Eid · {gate.passed ? "🔓" : "🔒"} bulk</span></div>
          <div className="cdn">
            <div><b>{latestKg ? Math.max(0, latestKg - S.goalWeight).toFixed(1) : "—"}</b><span>kg to go</span></div>
            <div><b>{gate.waist != null ? Math.max(0, gate.waist - S.waistGoal) : "—"}</b><span>cm waist to go</span></div>
            {today < TL.ramStart ? <div><b>{days2(TL.ramStart)}</b><span>days to Ramadan</span></div> : today < TL.eid ? <div><b>{days2(TL.eid)}</b><span>days to Eid</span></div> : <div><b>{days2(TL.bulkStart)}</b><span>days to bulk</span></div>}
          </div>
        </div>
        <div className="tile" style={{ padding: "4px 16px" }}>
          {phases.map(([n, c, a, b, id, d]) => { const cur = A.phaseId === id; return (
            <div key={n} className="phrow" style={cur ? { background: c + "12", margin: "0 -16px", padding: "12px 16px" } : null}>
              <span style={{ width: 10, height: 10, borderRadius: 5, background: c, marginTop: 4, flexShrink: 0 }} />
              <div><b style={{ fontSize: 13 }}>{n}{cur ? " · now" : ""}</b>{cur && A.phaseWeek >= 1 && <span className="chip" style={{ "--c": c, marginLeft: 6 }}>WK {A.phaseWeek}/{ph.weeks}</span>}
                <div className="mu" style={{ fontSize: 12, marginTop: 2, lineHeight: 1.5 }}>{fmtD(a)}{id === "bulk" ? "" : " → " + fmtD(b)} · {d}</div></div>
            </div>); })}
        </div>
        <BulkPlan />
      </>}

      {tab === 1 && <>
        <div className="tile" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: 15 }}>Sets per muscle · weekly</b><span className="dim" style={{ fontSize: 11 }}>green zone 8–12</span></div>
          <div className="dim" style={{ fontSize: 11, margin: "2px 0 6px" }}>Tap a muscle to see which exercises hit it.</div>
          {muscles.map(([m, v], i) => { const c = v < 8 ? "var(--lo)" : v > 12 ? "var(--up)" : "var(--ok)"; return (
            <div key={m} className={"mrow" + (musSel === i ? " on" : "")} onClick={() => setMusSel(musSel === i ? null : i)}>
              <span>{m}</span><div className="tr"><div className="zone" /><div className="fill" style={{ width: Math.min(v, 16) / 16 * 100 + "%", background: c }} /></div><b style={{ color: c }}>{v}</b>
            </div>); })}
          {musSel != null && muscles[musSel] && <div className="sub mu">{muscles[musSel][0]}: {muscles[musSel][2].join(" · ")}</div>}
        </div>
        <div className="tile" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: 15 }}>Walking</b><span className="dim" style={{ fontSize: 11 }}>~{Math.round(cp.park * 2 + cp.lift * 4)} min / week</span></div>
          <div className="cdn" style={{ gridTemplateColumns: "1fr 1fr" }}><div><b>{cp.park}</b><span>park ×2 · 5–5.5 km/h · HR ≤ 135</span></div><div><b>{cp.lift}</b><span>after lifts ×4 · 5.5 km/h · 1–2%</span></div></div>
        </div>
      </>}

      {tab === 2 && <>
        <div className="seg2">{["Schedule", "Macros", "Supplements"].map((t, i) => <button key={t} className={sub === i ? "on" : ""} onClick={() => setSub(i)}>{t}</button>)}</div>
        {sub === 0 && <div className="tile" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}><b style={{ fontSize: 15 }}>Your day</b><span className="dim" style={{ fontSize: 11 }}>{at(8)} → {at(0)}</span></div>
          {(() => { const P = o => (o / 16) * 100; // 16 waking hours
            const lanes = ram
              ? [["🍽", "Eating", "#fbbf24", [[0, 16, "iftar → suhoor", "#fbbf24"]], null, "suhoor"],
                 ["🏋️", "Gym", "#a78bfa", [[0, 14, "1–2 h after iftar", "#a78bfa"], [14, 16, "", "#a78bfa22"]], 14],
                 ["☕", "Caffeine", "#fb7185", [[0, 8, "OK", "#fb7185"], [8, 16, "stop", "#fb718522", "var(--rf)"]], 8]]
              : [["🍽", "Eating", "#fbbf24", [[0, 13, "meals", "#fbbf24"], [13, 16, "light", "#fbbf2433", "var(--lo)"]], 13],
                 ["🏋️", "Gym", "#a78bfa", [[0, 14, "any time", "#a78bfa"], [14, 16, "", "#a78bfa22"]], 14],
                 ["☕", "Caffeine", "#fb7185", [[0, 8, "OK", "#fb7185"], [8, 16, "stop", "#fb718522", "var(--rf)"]], 8]];
            return <>
              <div className="lanes">{lanes.map(([ic, n, c, segs, end, alt]) => <React.Fragment key={n}>
                <div>{ic} {n}</div>
                <div className="ltr">{segs.map(([a, b, l, bg, col]) => <i key={a} style={{ left: P(a) + "%", width: P(b) - P(a) + "%", background: bg, color: col || "#0a0c10" }}>{l}</i>)}</div>
                <div className="lend"><span>until</span><b style={{ color: c }}>{end != null ? at(8 + end) : alt}</b></div>
              </React.Fragment>)}</div>
              <div className="lax">{[0, 4, 8, 12, 16].map(o => <span key={o} style={{ left: P(o) + "%" }}>{at(8 + o)}</span>)}</div>
            </>; })()}
          <div className="lrules">
            <div>🍚 <span><b>Eat a meal</b> 1–3 h before the gym · <b>protein</b> within 2 h after</span></div>
            <div>🍽 <span><b>Last big meal</b> 3 h before sleep · after that a shake or yogurt only</span></div>
            <div>☕ <span><b>Caffeine</b> stops 8 h before sleep</span></div>
            <div>🏋️ <span><b>Finish training</b> 2 h+ before sleep</span></div>
          </div>
          <div className="mealtiles" style={{ gridTemplateColumns: `repeat(${mealRows.length},1fr)` }}>
            {mealRows.map((m, i) => <div key={m.n} className={mealSel === i ? "on" : ""} onClick={() => setMealSel(mealSel === i ? null : i)}><span>{m.n.split(" ")[0]}</span><b>{m.kcal}</b>P {m.P}</div>)}
          </div>
          {mealSel != null && mealRows[mealSel] && <div className="sub mu"><b style={{ color: "var(--tx)" }}>{mealRows[mealSel].n.replace(/^\S+\s/, "")}</b> · {mealRows[mealSel].ex || "your choice of protein + carbs"}</div>}
        </div>}
        {sub === 1 && <>
          <div className="tile" style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}><b style={{ fontSize: 15 }}>Daily macros</b><span className="dim" style={{ fontSize: 11 }}>{k.toLocaleString()} kcal</span></div>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              {(() => { const C = 2 * Math.PI * 46, tot = prot * 4 + carb * 4 + fat * 9, seg = [[prot * 4, "#fb923c"], [carbD * 4, "#60a5fa"], [fat * 9, "#34d399"]]; let off = 0;
                return <svg viewBox="0 0 120 120" style={{ width: 116, flexShrink: 0 }}><circle cx="60" cy="60" r="46" fill="none" stroke="#1a1e27" strokeWidth="16" />
                  {seg.map(([v, c]) => { const len = v / tot * C; const el = <circle key={c} cx="60" cy="60" r="46" fill="none" stroke={c} strokeWidth="16" strokeDasharray={`${len} ${C}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" />; off += len; return el; })}
                  <text x="60" y="58" textAnchor="middle" fontSize="16" fontWeight="700" fill="#eef0f4">{k.toLocaleString()}</text><text x="60" y="72" textAnchor="middle" fontSize="8" fill="#8b93a3">kcal / day</text></svg>; })()}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, fontSize: 12 }}>
                {[["Protein", prot, prot * 4, "#fb923c", "floor 160 g"], ["Carbs", carbD, carbD * 4, "#60a5fa", "most around training"], ["Fat", fat, fat * 9, "#34d399", "never below 55 g"]].map(([n, g, kc, c, tip]) =>
                  <div key={n}><div style={{ display: "flex", justifyContent: "space-between" }}><b style={{ color: c }}>{n}</b><b>{g} g</b></div><div className="dim" style={{ fontSize: 11 }}>{kc} kcal · {Math.round(kc / k * 100)}% · {tip}</div></div>)}
              </div>
            </div>
            <div className="dim" style={{ fontSize: 11, marginTop: 10 }}>Yazio: Protein {pctP}% · Carbs {pctC}% · Fat {100 - pctP - pctC}%</div>
          </div>
          <div className="tile" style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}><b style={{ fontSize: 15 }}>Per meal</b><span className="dim" style={{ fontSize: 11 }}>grams</span></div>
            <table className="mtab"><thead><tr><td></td><td>kcal</td><td style={{ color: "#fb923c" }}>P</td><td style={{ color: "#60a5fa" }}>C</td><td style={{ color: "#34d399" }}>F</td></tr></thead>
              <tbody>{mealRows.map(m => <tr key={m.n}><td>{m.n}</td><td>{m.kcal}</td><td>{m.P}</td><td>{m.C}</td><td>{m.F}</td></tr>)}
                <tr className="tot"><td>Total</td><td>{mealRows.reduce((a, m) => a + m.kcal, 0).toLocaleString()}</td><td>{mealRows.reduce((a, m) => a + m.P, 0)}</td><td>{mealRows.reduce((a, m) => a + m.C, 0)}</td><td>{mealRows.reduce((a, m) => a + m.F, 0)}</td></tr></tbody></table>
          </div>
          {cheat && <div className="tile" style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: 15 }}>🍕 Higher day · {DAY_NAMES[S.refeedDow]}</b><span className="dim" style={{ fontSize: 11 }}>{ph.kcalFri.toLocaleString()} kcal</span></div>
            <div className="mu" style={{ fontSize: 12, lineHeight: 1.6, marginTop: 6 }}>Same food you like, weighed and logged. Protein stays {prot} g; the extra goes to carbs. Next day straight back to plan.</div>
          </div>}
        </>}
        {sub === 2 && <div className="tile" style={{ padding: "4px 16px" }}>
          {[["Creatine · 3–5 g (optional)", "From 16 January, every day, any time. Adds 0.5–1 kg of water at first — not fat. Ask a doctor first if you have a kidney problem.", "#2dd4bf"],
            ["Vitamin D (only if low)", "Get a blood test before Ramadan; it sets the dose.", "#fbbf24"],
            ["Whey (optional)", "Only when food falls short of " + prot + " g protein.", "#fb923c"]].map(([n, d, c]) =>
            <div key={n} className="phrow"><span style={{ width: 10, height: 10, borderRadius: 5, background: c, marginTop: 4, flexShrink: 0 }} /><div><b style={{ fontSize: 13 }}>{n}</b><div className="mu" style={{ fontSize: 12, marginTop: 2, lineHeight: 1.5 }}>{d}</div></div></div>)}
        </div>}
      </>}

      {tab === 3 && <div className="tile" style={{ padding: 16 }}>
        <div className="rtiles">{rules.map(([i, t, s2], n) => <div key={t} className={ruleSel === n ? "on" : ""} onClick={() => setRuleSel(ruleSel === n ? null : n)}><span className="ri2">{i}</span><b>{t}</b><span>{s2}</span></div>)}</div>
        {ruleSel != null && <div className="sub mu" style={{ fontSize: 12 }}>{rules[ruleSel][3]}</div>}
      </div>}

    </>
  );
}


// ============================================================
// SETTINGS SHEET (⚙ in the header on the Plan tab)
// ============================================================
function SettingsSheet() {
  const A = useContext(Ctx);
  const { D, S, ph, today, saveSettings } = A;
  const [ed, setEd] = useState(null);
  const tog = k => setEd(ed === k ? null : k);
  const Row = ({ k, ic, label, value }) => <div className={"srow" + (ed === k ? " on" : "")} onClick={() => tog(k)}><span className="sic">{ic}</span>{label}<span className="sval">{value}</span></div>;
  const download = () => {
    const blob = new Blob([JSON.stringify(D, null, 1)], { type: "application/json" }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "recomp-backup-" + today + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <div className="sheet" onClick={e => { if (e.target === e.currentTarget) A.setPlanSheet(false); }}><div className="sheetin">
      <div className="grab" />
      <div style={{ display: "flex", alignItems: "center" }}><span className="h" style={{ fontSize: 24 }}>Settings</span><a style={{ marginLeft: "auto", color: "var(--acc)", fontWeight: 600, fontSize: 13, cursor: "pointer" }} onClick={() => A.setPlanSheet(false)}>Done</a></div>

      <div className="slbl">GOALS</div>
      <div className="sgrp">
        <Row k="gw" ic="🎯" label="Goal weight" value={fmtKg(S.goalWeight) + " kg"} />
        {ed === "gw" && <div className="sed"><Num value={S.goalWeight} onChange={v => v != null && saveSettings({ goalWeight: v })} /></div>}
        <Row k="wg" ic="📏" label="Waist goal" value={"≤ " + S.waistGoal + " cm · unlocks bulk"} />
        {ed === "wg" && <div className="sed"><Num value={S.waistGoal} onChange={v => v != null && saveSettings({ waistGoal: v })} /></div>}
      </div>

      <div className="slbl">SCHEDULE</div>
      <div className="sgrp">
        <Row k="bed" ic="⏰" label="Wake time" value={clockAt(wakeOf(S), 0)} />
        {ed === "bed" && <div className="sed"><input className="field" style={{ margin: 0 }} type="time" value={wakeOf(S)} onChange={e => e.target.value && saveSettings({ wake: e.target.value })} /><div className="snote">Sleep is 8 h before this. Sets your eating, gym and caffeine deadlines.</div></div>}
        <Row k="cm" ic="🍕" label="Higher-calorie day" value={DAY_NAMES[S.refeedDow]} />
        {ed === "cm" && <div className="sed"><select className="sel" style={{ width: "100%" }} value={S.refeedDow} onChange={e => saveSettings({ refeedDow: +e.target.value })}>{WEEK_ORDER.map(dw => <option key={dw} value={dw}>{DAY_NAMES[dw]}</option>)}</select></div>}
        <Row k="dl" ic="½" label={"Deload weeks · " + ph.name.toLowerCase()} value={ph.deload.length ? ph.deload.join(" · ") : "none"} />
        {ed === "dl" && <div className="sed">
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {Array.from({ length: ph.weeks }, (_, i) => i + 1).map(w => { const on = ph.deload.includes(w); const past = A.phaseWeek > w;
              return <button key={w} className="btn sm" disabled={past} onClick={() => saveSettings({ deload: { ...(S.deload || {}), [ph.id]: on ? ph.deload.filter(x => x !== w) : [...ph.deload, w].sort((a, b) => a - b) } })}
                style={{ minWidth: 36, padding: "6px 0", background: on ? "var(--lo)" : "var(--card)", color: on ? "#1a1300" : past ? "var(--dim)" : "var(--tx)", borderColor: w === A.phaseWeek ? "var(--acc)" : "var(--line)" }}>{w}</button>; })}
          </div>
          <div className="snote">Tap a week to add or remove a deload. Outlined = this week.</div></div>}
        <Row k="ram" ic="☪️" label="Ramadan" value={fmtD(S.ramadanStart) + " – " + fmtD(S.ramadanEnd)} />
        {ed === "ram" && <div className="sed">
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
            <input className="field" style={{ margin: 0 }} type="date" value={S.ramadanStart} onChange={e => e.target.value && saveSettings({ ramadanStart: e.target.value })} />
            <input className="field" style={{ margin: 0 }} type="date" value={S.ramadanEnd} onChange={e => e.target.value && saveSettings({ ramadanEnd: e.target.value })} />
          </div><div className="snote">Adjust after the moon sighting.</div></div>}
      </div>

      <div className="slbl">NOTIFICATIONS</div>
      <div className="sgrp">
        {(() => {
          const st = A.pushSt, N = S.notif || {};
          const msg = { on: "On", off: "Off", blocked: "Blocked", home: "Home Screen only", unsupported: "Not supported", error: "Couldn't turn on" }[st] || "Off";
          const setN = (k, v) => saveSettings({ notif: { ...N, [k]: v } });
          const T = ({ k, ic, label }) => <div className="srow" onClick={() => setN(k, N[k] === false)}><span className="sic">{ic}</span>{label}<span className={"tgl" + (N[k] !== false ? " on" : "")} /></div>;
          return <>
            <div className="srow" onClick={() => st === "on" ? null : st === "off" || st === "error" ? A.turnPushOn() : null}><span className="sic">🔔</span>This iPhone<span className="sval nochev" style={{ color: st === "on" ? "var(--ok)" : st === "off" || st === "error" ? "var(--acc)" : "var(--mu)", fontWeight: 600 }}>{st === "off" ? "Turn on" : msg}</span></div>
            {st === "on" && A.pushFail && !A.pushMsg && <div className="sed"><div className="snote" style={{ color: "var(--lo)" }}>⚠️ Last alert failed ({(() => { try { return new Date(A.pushFail.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } })()}). Tap Send a test — if that fails too, turn off and on again.</div></div>}
            {A.pushMsg && <div className="sed"><div className="snote" style={{ color: /fail|Couldn't/.test(A.pushMsg) ? "var(--lo)" : "var(--tx)" }}>{A.pushMsg}</div></div>}
            {st === "home" && <div className="sed"><div className="snote">Open Recomp from its Home Screen icon, then turn notifications on here.</div></div>}
            {st === "blocked" && <div className="sed"><div className="snote">Allow them in iPhone Settings → Notifications → Recomp.</div></div>}
            {st === "on" && <>
              <T k="weigh" ic="⚖️" label="Weigh-in" />
              <T k="waist" ic="📏" label="Waist and monthly check" />
              <T k="log" ic="📝" label="Log reminder" />
              <T k="rest" ic="🧠" label="Rest over" />
              <div className="srow" onClick={A.testPush}><span className="sic">🧪</span>Send a test<span className="sval nochev">in 15 s</span></div>
              <div className="srow" style={{ color: "var(--mu)" }} onClick={A.turnPushOff}><span className="sic">🔕</span>Turn off on this iPhone</div>
            </>}
          </>;
        })()}
      </div>

      <div className="slbl">DATA</div>
      <div className="sgrp">
        <Row k="st" ic="🏁" label="Start" value={fmtD(S.start) + " · " + fmtKg(S.startWeight) + " kg"} />
        {ed === "st" && <div className="sed">
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
            <input className="field" style={{ margin: 0 }} type="date" value={S.start} onChange={e => e.target.value && saveSettings({ start: e.target.value })} />
            <Num value={S.startWeight} onChange={v => v != null && saveSettings({ startWeight: v })} />
          </div><div className="snote">Rarely changed — moves the whole plan.</div></div>}
        <div className="srow" onClick={download}><span className="sic">⬇</span>Download my data<span className="sval nochev">JSON</span></div>
      </div>

      <div className="dim" style={{ textAlign: "center", fontSize: 11, marginTop: 14 }}>Version {APP_VERSION.n} · {APP_VERSION.date}</div>
      {A.signOut && <div className="sgrp" style={{ marginTop: 10 }}><div className="srow" style={{ justifyContent: "center", color: "var(--bad)", fontWeight: 600 }} onClick={() => { A.setPlanSheet(false); A.signOut(); }}>Sign out</div></div>}
    </div></div>
  );
}

// ============================================================
// BULK PLAN (shown in the Plan tab)
// ============================================================
function BulkPlan() {
  const A = useContext(Ctx);
  const { TL } = A;
  const m = TL.measuredTDEE;
  const maint = m || PHASES.bridge.kcalBase;
  const R = ({ a, b }) => <div className="row" style={{ alignItems: "flex-start" }}><span className="mu" style={{ minWidth: 110 }}>{a}</span><b style={{ textAlign: "right", fontWeight: 600 }}>{b}</b></div>;
  return (
    <Sec id="bulkplan" title="Bulk details" color="#fb923c" right={"starts " + fmtD(TL.bulkStart)}>
      <div className="mu" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 10 }}>After the cut and Ramadan: 4 weeks at maintenance, then a lean bulk at 0.25–0.5% of body weight a week (Iraki et al. 2019).</div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: "#60a5fa", margin: "8px 0 2px" }}>1 · MAINTAIN · {fmtD(TL.bridgeStart)} → {fmtD(TL.bridgeEnd)}</div>
      <R a="Calories" b={`${maint.toLocaleString()} every day (no refeed)`} />
      <R a="Where it comes from" b={m ? "Measured from your last 4 weeks: average intake − weight trend" : "Estimate for now — replaced by your measured maintenance once there are 2+ weeks of weigh-ins and calorie logs"} />
      <R a="Protein · fat" b="170 g · 70 g" />
      <R a="Training" b="Same split, full loads" />
      <R a="Walking" b="2 park walks × 45 min + 20 min after lifts · 8–10k steps" />
      <R a="Expect" b="+0.5–1 kg in week 1 (water + glycogen) — not fat" />
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: "#fb923c", margin: "14px 0 2px" }}>2 · LEAN BULK · {fmtD(TL.bulkStart)} → {fmtD(TL.bulkEnd)} ({A.S.bulkWeeks} weeks)</div>
      <R a="Calories" b={`${(maint + 275).toLocaleString()} (maintenance + ~275) · higher day ${(maint + 475).toLocaleString()}`} />
      <R a="Starts when" b={`Waist ≤ ${A.S.waistGoal} cm on a Saturday, then 4 weeks at maintenance`} />
      <R a="Rate" b="+0.25–0.35 kg / week → about +4–5.5 kg over 16 weeks" />
      <R a="Protein · fat" b="170 g (~2 g/kg) · 75 g" />
      <R a="Training" b="Same 4 days, chest ~11 sets/week. Later: shrugs, hammer curls, hip adduction/abduction" />
      <R a="Deloads" b="Weeks 5, 10, 15 (half sets, normal weights)" />
      <R a="Walking" b="2 × 40 min park walks · 7–8k steps (heart health, appetite control)" />
      <R a="Waist rule" b="Waist up > 2 cm while weight rises fast → drop 150 kcal" />
      <R a="Coach check" b="Gaining > 0.4 kg/wk → −150 kcal · < 0.2 kg/wk for 2 weeks → +150 kcal" />
      <R a="At the end" b="Measure + photos; then decide: keep bulking, maintain, or a short cut" />
    </Sec>
  );
}
