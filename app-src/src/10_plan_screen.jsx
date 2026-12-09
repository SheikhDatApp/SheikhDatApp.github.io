// ============================================================
// PLAN
// ============================================================
// "06:00" + d hours → "6 am" / "midnight" / "2:30 pm"
const clockAt = (bed, d) => { const [hh, mm] = (bed || "06:00").split(":").map(Number); const m = ((hh * 60 + mm + d * 60) % 1440 + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60;
  if (!mi && h === 0) return "midnight"; if (!mi && h === 12) return "noon"; return (h % 12 || 12) + (mi ? ":" + String(mi).padStart(2, "0") : "") + (h < 12 ? " am" : " pm"); };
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

  const [tab, setTab] = useState(0);
  const [daySel, setDaySel] = useState(dowOf(today));
  const pid = A.phaseId === "minicut" ? "cut" : A.phaseId;
  const kDay = SCHEDULE[daySel], dd = DAYS[kDay];
  const dayList = dd.kind === "lift" ? exFor(kDay, pid) : [];
  const at = d => clockAt(S.bedtime, d);
  const cp = A.cardioPlan;
  const Rule = ({ i, t, d, c }) => <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}><div className="ri" style={{ color: c }}>{i}</div><div><b style={{ fontSize: 13 }}>{t}</b><div className="mu" style={{ fontSize: 12, lineHeight: 1.5 }}>{d}</div></div></div>;
  const phases = [["Cut", "#2dd4bf", TL.cutStart, TL.cutEnd, "cut", `1,850 kcal · 10k steps`], ["Ramadan · gentle cut", "#a3e635", TL.ramStart, TL.ramEnd, "ramadan", "2,000 kcal · iftar / after training / suhoor · week 1 deload"],
    ...(TL.miniEnd ? [["Mini-cut", "#22d3ee", TL.eid, TL.miniEnd, "minicut", "until a Saturday waist ≤ " + S.waistGoal + " cm"]] : []),
    ["Maintain", "#60a5fa", TL.bridgeStart, TL.bridgeEnd, "bridge", "your measured maintenance"], ["Lean bulk", "#fb923c", TL.bulkStart, TL.bulkEnd, "bulk", "+275 kcal · +0.25–0.35 kg / week"]];
  const wGap = Math.max(0, (S.waistBase || 100) - S.waistGoal), wDone = gate.waist != null ? Math.max(0, Math.min(100, (((S.waistBase || 100) - gate.waist) / (wGap || 1)) * 100)) : 0;

  return (
    <>
      {(() => { const segs = [["Cut", TL.cutStart, TL.cutEnd, "#2dd4bf"], ["Ramadan", TL.ramStart, TL.ramEnd, "#a3e635"], ...(TL.miniEnd ? [["Mini-cut", TL.eid, TL.miniEnd, "#22d3ee"]] : []), ["Maintain", TL.bridgeStart, TL.bridgeEnd, "#60a5fa"], ["Bulk", TL.bulkStart, TL.bulkEnd, "#fb923c"]];
        const tot = diffDays(TL.cutStart, TL.bulkEnd) + 1; const pos = Math.max(0, Math.min(100, (diffDays(TL.cutStart, today) / tot) * 100));
        return <div className="tile" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span className="h" style={{ fontSize: 22, color: ph.color }}>{ph.name}</span><span className="dim" style={{ fontSize: 11 }}>{A.phaseWeek >= 1 ? `week ${A.phaseWeek} of ${ph.weeks}` : ""}</span></div>
          <div style={{ position: "relative", display: "flex", gap: 3, marginTop: 12, height: 8 }}>
            {segs.map(([n, a, b, c]) => <div key={n} style={{ flex: diffDays(a, b) + 1, background: c, opacity: today >= a && today <= b ? 1 : .35, borderRadius: 4 }} />)}
            <div style={{ position: "absolute", left: pos + "%", top: -4, width: 2, height: 16, background: "var(--tx)", borderRadius: 1 }} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 10 }}>{segs.map(([n, a, b, c]) => <span key={n} className="dim" style={{ fontSize: 11, whiteSpace: "nowrap" }}><span style={{ color: c }}>●</span> {n} {fmtD(a)}{n === "Bulk" ? "" : "–" + fmtD(b)}</span>)}</div>
          <div style={{ fontSize: 12, marginTop: 10, color: gate.passed ? "var(--ok)" : "var(--mu)" }}>{gate.passed ? `✓ Waist goal reached — bulk from ${fmtD(TL.bulkStart)}` : `Bulk from ${fmtD(TL.bulkStart)} only once waist ≤ ${gate.goal} cm (now ${gate.waist ?? "—"})`}</div>
        </div>; })()}

      <div className="seg">{["Train", "Eat", "Recover", "Phases"].map((t, i) => <button key={t} className={tab === i ? "on" : ""} onClick={() => setTab(i)}>{t}</button>)}</div>

      {tab === 0 && <>
        <div className="dstrip">
          {WEEK_ORDER.map(dw => { const d2 = DAYS[SCHEDULE[dw]]; return <button key={dw} className={"dbt pday" + (dw === daySel ? " on" : "")} style={{ "--c": d2.color }} onClick={() => setDaySel(dw)}><span className="n">{DAY_SHORT[dw]}</span><span style={{ fontSize: 10, fontWeight: 700, color: d2.color }}>{d2.short}</span></button>; })}
        </div>
        <div className="tile">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}><span className="h" style={{ fontSize: 20, color: dd.color }}>{dd.name}</span><span className="dim" style={{ fontSize: 11 }}>{dayList.length ? dayList.length + " exercises" : ""}</span></div>
          {dayList.length ? dayList.map(e => <div key={e.id} className="exrow"><span>{e.n}</span><span className="mu">{A.isDeload ? Math.ceil(e.s / 2) : e.s}×{e.r}</span></div>)
            : <div className="mu" style={{ fontSize: 13, padding: "6px 0" }}>{kDay === "REFEED" ? "Rest · steps only" : "Park walk " + cp.park + " min · 5–5.5 km/h"}</div>}
        </div>
        <Lbl>RULES</Lbl>
        <div className="tile" style={{ padding: "4px 16px" }}>
          <Rule i="↑" t="Progression" d="Top of the range on every set → up a step. 2+ sets below → down. Last set Easy → bigger jump · Grinder → hold." />
          <Rule i="🎯" t="Effort" d="Compounds 1–2 reps left · isolation 0–1 · clean reps only" />
          <Rule i="🔥" t="Warm up" d="5 min easy treadmill, then the 🔥 sets on the first exercise for each muscle · 45 s between, 90 s before set 1" />
          <Rule i="⏱" t="Rest" d="Compounds 2–3 min · isolation 60–90 s" />
          <Rule i="½" c="var(--lo)" t={"Deload · week " + (ph.deload.length ? ph.deload.join(" + ") : "—")} d="Half the sets, same weights. Early if 2 of: lifts ↓ · joints ache · under 6 h sleep" />
        </div>
        <Lbl right={"~" + Math.round(cp.park * 2 + cp.lift * 4) + " min / week"}>WALKING</Lbl>
        <div className="g2">
          <Tile label="Park ×2" value={cp.park} unit="min" sub="5–5.5 km/h · HR ≤ 135" />
          <Tile label="After lifts ×4" value={cp.lift} unit="min" sub="5.5–6 km/h · 2–3%" />
        </div>
      <Sec id="cardioplan" title="Walking details" right={f ? "main fat-loss tool" : "light"} color="var(--wk)">
        <div className="mu" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 8 }}>Walking is easy to recover from, so it adds fat loss without stealing from your lifting. ACSM: more than 250 min/week of moderate activity is what produces meaningful weight loss — this plan hits ~260 from week 3. Friday is rest (steps only). Park walks are flat, so earn the effort with pace; the treadmill after lifting gets the incline.</div>
        {f ? (
          <table className="t"><thead><tr><th>WEEKS</th><th>PARK ×2</th><th>POST-LIFT ×4</th><th>TOTAL</th></tr></thead><tbody>
            {[["1–2", 50, 20], ["3–14", 70, 30], ["Ramadan", 40, 15]].map(([w, p, l]) => <tr key={w}><td><b>{w}</b></td><td>{p} min</td><td>{l} min</td><td>{Math.round((p * 2 + l * 4) / 6) / 10} h</td></tr>)}
          </tbody></table>
        ) : <div className="mu" style={{ fontSize: 13 }}>3 × 30 min easy walks. Steps 8k.</div>}
        {[["Park walk", "Mon and Wed, 5–5.5 km/h, brisk but conversational.", "105–135 bpm"],
          ["Post-lift treadmill", "5.5–6 km/h at 2–3% incline (6 km/h at 3% gave you HR 134). Keep HR ≤ 140; only raise the incline (up to 4%) once HR stays under 140. Never before lifting. Short on time? Do it outside later the same day instead.", "105–140 bpm"],
          ["Progress it", "Add pace or incline first, then minutes. Never add all three in the same week.", ""]].map(([a, b, c]) => (
          <div className="row" key={a} style={{ alignItems: "flex-start" }}><b style={{ minWidth: 104, color: "var(--wk)" }}>{a}</b><div><div className="mu" style={{ fontSize: 12, lineHeight: 1.6 }}>{b}</div>{c && <div style={{ fontSize: 11, color: "var(--bad)", marginTop: 2 }}>❤️ {c}</div>}</div></div>
        ))}
        <div className="dim" style={{ fontSize: 11, lineHeight: 1.7, marginTop: 10 }}>Heart rate zones (age 27, max ≈ 191): easy zone 105–130, comfortable ceiling for incline walking ≈ 140. No strap? Talk test: full sentences. Estimated burn: flat 5.5 km/h ≈ 245 kcal/hour net, 5.5 km/h at 2.5% ≈ 350, at 4% ≈ 400 kcal/hour net at your weight. Your first treadmill walks hit 152–161 bpm — that's why the incline starts lower now.</div>
      </Sec>
      </>}

      {tab === 1 && <>
        <div className="g2">
          <Tile label="Calories" value={k.toLocaleString()} sub={ph.kcalFri !== k ? "cheat-meal day " + ph.kcalFri.toLocaleString() : "every day"} />
          <Tile label="Protein" value={ph.protein} unit="g" sub="floor 160 g" />
        </div>
        <div className="tile">
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><b>Macros</b><span className="mu">P {prot} · C {carb} · F {fat}</span></div>
          <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", margin: "10px 0 8px" }}><i style={{ flex: prot * 4, background: "#fb923c" }} /><i style={{ flex: carb * 4, background: "#60a5fa" }} /><i style={{ flex: fat * 9, background: "#34d399" }} /></div>
          <div className="dim" style={{ fontSize: 11 }}>Yazio: Protein {Math.round(prot * 4.1 / k * 100)}% · Carbs {Math.round(carb * 4.1 / k * 100)}% · Fat {100 - Math.round(prot * 4.1 / k * 100) - Math.round(carb * 4.1 / k * 100)}% · never below 55 g fat</div>
        </div>
        <Lbl>MEALS</Lbl>
        <div className="tile" style={{ padding: "4px 16px" }}>
          {meals.map(([n, p, c, mp, mc, mf, ex]) => { const m = n.match(/^(\S+)\s+(.*)$/) || [n, "", n]; return (
            <div key={n} className="mealrow"><div className="ri" style={{ fontSize: 18 }}>{m[1]}</div><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13 }}>{m[2]}</b>{ex && <div className="dim" style={{ fontSize: 11, marginTop: 2 }}>{ex}</div>}</div>
              <div style={{ textAlign: "right", fontSize: 13, fontWeight: 700 }}>{mp != null ? p : Math.round(k * p / 100)}<div className="mu" style={{ fontSize: 11, fontWeight: 500 }}>P {mp != null ? mp : Math.round(prot * p / 100)}</div></div></div>); })}
        </div>
        {f && <div className="dim" style={{ fontSize: 11, lineHeight: 1.6, margin: "0 2px" }}>{ram ? "55–60 g protein each meal · 3 L+ water between iftar and suhoor." : "Most carbs sit around training. Rest days: same split, shake in the afternoon."}</div>}
      <Sec id="refeed" title="🍕 Cheat meal" color="var(--rf)" right={`${ph.kcalFri.toLocaleString()} kcal`}>
        {[["✅", "Eat normally all day — 2 solid meals + 1 free meal (800–1,000 kcal, dinner). Cap the day at ~2,500 kcal."], ["✅", "Still hit ~40 g protein in the free meal and 160 g+ for the day."], ["✅", `Default: ${DAY_NAMES[S.refeedDow]}. Move it for any week from the Today tab (🍕 Make this my refeed day) — your training days don't change. No extra cardio to 'earn' it.`], ["❌", "Don't turn it into a free-for-all day — one meal, not one day."], ["↩", "Saturday: straight back to plan."]].map(([i, t]) => <div key={t} style={{ display: "flex", gap: 10, marginBottom: 8 }}><span>{i}</span><span className="mu" style={{ fontSize: 13, lineHeight: 1.6 }}>{t}</span></div>)}
      </Sec>
      <Sec id="supps" title="💊 Supplements" right="5" color="#22d3ee">
        {[["Dymatize ISO100 Hydrolyzed", "Post-workout in water; other days between meals.", "Bridges the gap to your protein target."],
          ["Thorne Creatine Powder", "3–5 g daily, any time.", "Strongest evidence of any supplement (ISSN). May add 0.5–1 kg of water early — not fat."],
          ["Thorne Vitamin D + K2", "With lunch or dinner, daily.", "Low vitamin D is common in the Gulf, more so sleeping through the mornings. Test before the bulk to set the dose."],
          ["Pure Encapsulations Magnesium Glycinate", "30–60 min before bed.", "Optional. Weak evidence; keep it if it helps you sleep."],
          ["Thorne ALCAR", "500 mg, 60–90 min before training.", "Optional. Weak evidence for fat loss — the first one to drop to save money."]].map(([n, w, d]) => (
          <div key={n} style={{ background: "var(--card2)", borderRadius: 12, padding: "12px 14px", marginBottom: 8 }}>
            <b style={{ color: "#22d3ee" }}>{n}</b><div className="mu" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.6 }}>{d}</div><div style={{ fontSize: 11, marginTop: 6, color: "var(--tx)" }}>⏰ {w}</div>
          </div>
        ))}
      </Sec>
      </>}

      {tab === 2 && <>
        <div className="g2">
          <Tile label="Bed" value={at(0)} sub={"up " + at(8) + " · 8 h"} />
          <Tile label="Train by" value={at(-3)} sub="60+ min before bed" />
          <Tile label="Last caffeine" value={at(-6)} sub="6 h before bed" />
          <Tile label="Steps" value={(ph.steps / 1000) + "k"} sub={"min " + ph.stepsMin / 1000 + "k"} />
        </div>
        <div className="tile" style={{ padding: "4px 16px" }}>
          <Rule i="🌑" t="Room" d="Dark (blackout / eye mask), cool, phone on Do Not Disturb" />
          <Rule i="💧" t="Basics" d="3 L water · 2 fists of veg · 160 g+ protein & 1,600+ kcal every day" />
          <Rule i="🩸" t="Blood test before the bulk" d="Vitamin D · ferritin · lipids · HbA1c" />
        </div>
        <div className="dim" style={{ fontSize: 11, margin: "0 2px" }}>Times follow your bedtime — change it with ⚙ (top right).</div>
      </>}

      {tab === 3 && <>
        <div className="tile" style={{ padding: "4px 16px" }}>
          {phases.map(([n, c, a, b, id, d]) => { const cur = A.phaseId === id; return (
            <div key={n} className="phrow" style={cur ? { background: c + "12", margin: "0 -16px", padding: "12px 16px" } : null}>
              <span style={{ width: 10, height: 10, borderRadius: 5, background: c, marginTop: 4, flexShrink: 0 }} />
              <div><b style={{ fontSize: 13 }}>{n}{cur ? " · now" : ""}</b>{cur && A.phaseWeek >= 1 && <span className="chip" style={{ "--c": c, marginLeft: 6 }}>WK {A.phaseWeek}/{ph.weeks}</span>}
                <div className="mu" style={{ fontSize: 12, marginTop: 2, lineHeight: 1.5 }}>{fmtD(a)}{id === "bulk" ? "" : " → " + fmtD(b)} · {d}</div></div>
            </div>); })}
        </div>
        <div className="tile" style={{ borderColor: gate.passed ? "color-mix(in srgb,var(--ok) 40%,transparent)" : "color-mix(in srgb,#fb923c 35%,transparent)" }}>
          <div className="tt">Bulk unlock</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}><span className="tv">{gate.waist ?? "—"}</span><span className="dim" style={{ fontSize: 12 }}>{gate.passed ? "cm · ✓ unlocked" : "cm now → needs ≤ " + gate.goal}</span></div>
          <div style={{ height: 6, borderRadius: 4, background: "var(--card2)", margin: "10px 0 8px", overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: (gate.passed ? 100 : wDone) + "%", background: gate.passed ? "var(--ok)" : "#fb923c" }} /></div>
          <div className="dim" style={{ fontSize: 11 }}>{gate.passed ? "Bulk starts " + fmtDL(TL.bulkStart) + " after 2 weeks at maintenance." : "If the waist isn't there by Eid, a mini-cut continues week by week."}</div>
        </div>
      <Sec id="phasecard" title={"Phase details · " + ph.name.toLowerCase()} right={ph.weeks + " wk"}>
        <div className="mu" style={{ fontSize: 13, margin: "6px 0 10px", lineHeight: 1.6 }}>{ph.blurb}</div>
        {[["Started", fmtDL(P.start)], ["Length", ph.weeks + " weeks"], ["Start weight", fmtKg(P.startWeight) + " kg"], ["Goal weight", f ? fmtKg(S.goalWeight) + " kg by Eid (" + fmtD(TL.eid) + ")" : ph.id === "bridge" ? "hold " + fmtKg(P.startWeight) + " kg (±0.5)" : "~" + fmtKg(P.goalWeight) + " kg by " + fmtDL(TL.bulkEnd)],
          ["Waist goal", f ? "≤ " + S.waistGoal + " cm — unlocks the bulk" : "rise ≤ 2 cm (" + P.waistGoal + " cm max)"],
          ["Calories", `${k.toLocaleString()} · refeed ${ph.kcalFri.toLocaleString()} (${DAY_NAMES[S.refeedDow]} by default)`], ["Weekly average", Math.round((k * 6 + ph.kcalFri) / 7).toLocaleString() + " kcal"],
          ["Protein", ph.protein + " g / day"], ["Steps", (ph.stepsMin / 1000) + "k minimum · " + (ph.steps / 1000) + "k target"], ["Walking", ram ? "40 min after iftar ×2 + 15 after lifts" : f ? "~260 min / week" : "light"], ["Water", "3–4 L"], ["Rate", ph.rate.ideal + " kg / week"]
        ].map(([l, v]) => <div className="row" key={l}><span className="mu">{l}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
      </Sec>
        <BulkPlan />
      </>}

      {A.planSheet && <div className="sheet" onClick={e => { if (e.target === e.currentTarget) A.setPlanSheet(false); }}><div className="sheetin">
        <div className="grab" />
        <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}><span className="h" style={{ fontSize: 22 }}>Settings</span><button className="ghost" style={{ marginLeft: "auto" }} onClick={() => A.setPlanSheet(false)}>Done</button></div>
        <div className="mu" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 12 }}>Everything is driven by these settings — start date, start weight and goal feed the charts, load multipliers and the roadmap.</div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
          <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>START DATE</div><input className="field" style={{ margin: 0 }} type="date" value={S.start} onChange={e => e.target.value && saveSettings({ start: e.target.value })} /></div>
          <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>START WEIGHT (kg)</div><Num value={S.startWeight} onChange={v => v != null && saveSettings({ startWeight: v })} /></div>
          <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>GOAL WEIGHT (kg)</div><Num value={S.goalWeight} onChange={v => v != null && saveSettings({ goalWeight: v })} /></div>
          <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>WAIST GOAL (cm)</div><Num value={S.waistGoal} onChange={v => v != null && saveSettings({ waistGoal: v })} /></div>
        </div>
        <div style={{ marginTop: 12 }}>
          <div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 6 }}>DELOAD WEEKS · {ph.name} (tap to change)</div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 6 }}>
            {Array.from({ length: ph.weeks }, (_, i) => i + 1).map(w => { const on = ph.deload.includes(w); const past = A.phaseWeek > w;
              return <button key={w} className="btn sm" disabled={past} onClick={() => saveSettings({ deload: { ...(S.deload || {}), [ph.id]: on ? ph.deload.filter(x => x !== w) : [...ph.deload, w].sort((a, b) => a - b) } })}
                style={{ minWidth: 38, padding: "6px 0", background: on ? "var(--lo)" : "var(--card2)", color: on ? "#1a1300" : past ? "var(--dim)" : "var(--tx)", borderColor: w === A.phaseWeek ? "var(--acc)" : "var(--line)" }}>{w}</button>; })}
          </div>
          <div className="dim" style={{ fontSize: 11, marginBottom: 12 }}>Yellow = deload (half the sets, normal weights). Outlined = this week.</div>
          <div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>USUAL BEDTIME (sets your sleep, training and caffeine times)</div>
          <input className="field" style={{ margin: "0 0 12px" }} type="time" value={S.bedtime || "06:00"} onChange={e => e.target.value && saveSettings({ bedtime: e.target.value })} />
          <div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>DEFAULT REFEED DAY</div>
          <select className="sel" style={{ width: "100%" }} value={S.refeedDow} onChange={e => saveSettings({ refeedDow: +e.target.value })}>
            {WEEK_ORDER.map(dw => <option key={dw} value={dw}>{DAY_NAMES[dw]}</option>)}
          </select>
        </div>
        <div style={{ marginTop: 14 }}>
          <div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 6 }}>PHASE TIMELINE (switches automatically)</div>
          {[["CUT", "#2dd4bf", TL.cutStart, TL.cutEnd, A.phaseId === "cut"], ["RAMADAN", "#a3e635", TL.ramStart, TL.ramEnd, A.phaseId === "ramadan"], ...(TL.miniEnd ? [["MINI-CUT", "#22d3ee", TL.eid, TL.miniEnd, A.phaseId === "minicut"]] : []), ["MAINTAIN", "#60a5fa", TL.bridgeStart, TL.bridgeEnd, A.phaseId === "bridge"], ["BULK", "#fb923c", TL.bulkStart, TL.bulkEnd, A.phaseId === "bulk"]].map(([n, c, a, b, on]) => (
            <div className="row" key={n} style={{ background: on ? c + "18" : "transparent", borderRadius: 8, padding: "10px 8px" }}>
              <b style={{ color: c, width: 86 }}>{n}{on ? " ●" : ""}</b><span style={{ flex: 1, textAlign: "right" }}>{fmtDL(a)} → {fmtDL(b)}</span>
            </div>
          ))}
          <div style={{ background: "#fb923c18", border: "1px solid #fb923c55", borderRadius: 12, padding: "12px 14px", marginTop: 10, textAlign: "center" }}>
            <div className="dim" style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>BULK STARTS</div>
            <div className="h" style={{ fontSize: 26, color: "#fb923c", marginTop: 4 }}>{DAY_NAMES[dowOf(TL.bulkStart)]} {fmtD(TL.bulkStart)} {U(TL.bulkStart).getUTCFullYear()}</div>
            <div className="mu" style={{ fontSize: 11, marginTop: 4 }}>{diffDays(today, TL.bulkStart) > 0 ? diffDays(today, TL.bulkStart) + " days from today" : "started"}{!gate.passed && ` · needs waist ≤ ${gate.goal} cm`}</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10, marginTop: 12 }}>
            <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>RAMADAN STARTS</div><input className="field" style={{ margin: 0 }} type="date" value={S.ramadanStart} onChange={e => e.target.value && saveSettings({ ramadanStart: e.target.value })} /></div>
            <div><div className="dim" style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>LAST DAY OF RAMADAN</div><input className="field" style={{ margin: 0 }} type="date" value={S.ramadanEnd} onChange={e => e.target.value && saveSettings({ ramadanEnd: e.target.value })} /></div>
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 6, lineHeight: 1.6 }}>Adjust after the moon sighting. The cut ends the day before; the waist goal decides when the bulk starts.</div>
        </div>
        <button className="btn" style={{ width: "100%", marginTop: 18 }} onClick={() => {
          const blob = new Blob([JSON.stringify(D, null, 1)], { type: "application/json" }); const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "recomp-backup-" + today + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        }}>⬇ Download my data</button>
        <div className="dim" style={{ fontSize: 11, marginTop: 6 }}>A full backup of everything you've logged, as a JSON file. Keep it somewhere safe.</div>
        {A.signOut && <button className="btn" style={{ width: "100%", marginTop: 18, color: "var(--bad)" }} onClick={() => { A.setPlanSheet(false); A.signOut(); }}>Sign out</button>}
      </div></div>}
    </>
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
    <Sec id="bulkplan" title="BULK PLAN" color="#fb923c" right={"starts " + fmtD(TL.bulkStart)}>
      <div className="mu" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 10 }}>After the cut and Ramadan: 2 weeks at maintenance, then a lean bulk at 0.25–0.5% of body weight a week (Iraki et al. 2019).</div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: "#60a5fa", margin: "8px 0 2px" }}>1 · MAINTAIN · {fmtD(TL.bridgeStart)} → {fmtD(TL.bridgeEnd)}</div>
      <R a="Calories" b={`${maint.toLocaleString()} every day (no refeed)`} />
      <R a="Where it comes from" b={m ? "Measured from your last 4 weeks: average intake − weight trend" : "Estimate for now — replaced by your measured maintenance once there are 2+ weeks of weigh-ins and calorie logs"} />
      <R a="Protein · fat" b="170 g · 70 g" />
      <R a="Training" b="Same split, full loads" />
      <R a="Walking" b="2 park walks × 45 min + 20 min after lifts · 8–10k steps" />
      <R a="Expect" b="+0.5–1 kg in week 1 (water + glycogen) — not fat" />
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: "#fb923c", margin: "14px 0 2px" }}>2 · LEAN BULK · {fmtD(TL.bulkStart)} → {fmtD(TL.bulkEnd)} ({A.S.bulkWeeks} weeks)</div>
      <R a="Calories" b={`${(maint + 275).toLocaleString()} (maintenance + ~275) · cheat-meal day ${(maint + 475).toLocaleString()}`} />
      <R a="Starts when" b={`Waist ≤ ${A.S.waistGoal} cm on a Saturday, then 2 weeks at maintenance`} />
      <R a="Rate" b="+0.25–0.35 kg / week → about +4–5.5 kg over 16 weeks" />
      <R a="Protein · fat" b="170 g (~2 g/kg) · 75 g" />
      <R a="Training" b="Same 4 days + Pec Deck (Upper A) → chest ~11 sets/week. Later: shrugs, hammer curls, hip adduction/abduction" />
      <R a="Deloads" b="Weeks 5, 10, 15 (half sets, normal weights)" />
      <R a="Walking" b="2 × 40 min park walks · 7–8k steps (heart health, appetite control)" />
      <R a="Waist rule" b="Waist up > 2 cm while weight rises fast → drop 150 kcal" />
      <R a="Coach check" b="Gaining > 0.4 kg/wk → −150 kcal · < 0.2 kg/wk for 2 weeks → +150 kcal" />
      <R a="At the end" b="Measure + photos; then decide: keep bulking, maintain, or a short cut" />
    </Sec>
  );
}
