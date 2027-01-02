// exercise name without the (machine)/(rope) part, for lock-screen text
const pushName = n => n.replace(/\s*\([^)]*\)/g, "");
// ============================================================
// TODAY
// ============================================================
function TodayScreen() {
  const A = useContext(Ctx);
  const { D, today, S, ph, phaseWeek, isDeload, mult, phaseDone, cardioPlan, selDate, setSelDate, editDate, setEditDate, logDate } = A;
  const resumed = !selDate && editDate && editDate < today ? editDate : null; // still logging a past day after leaving the app
  const date = selDate || resumed || today;
  const [wOff, setWOff] = useState(() => (date < addDays(today, -((dowOf(today) + 1) % 7)) ? 1 : 0));
  const editing = date !== today && editDate === date && date < today;
  const preview = date !== today && !editing;
  const pick = d => { setSelDate(d === today ? null : d); setEditDate(null); };
  // shuffle: tap two days in the strip to swap them; undo steps back one swap
  const [shuf, setShuf] = useState(false); const [pickA, setPickA] = useState(null); const [hist, setHist] = useState([]);
  const endShuf = () => { setShuf(false); setPickA(null); setHist([]); };
  // trained days (✓) are locked: their logged workout stays on the date it was done
  const trained = d => liftedOn(D, d) || (DAYS[schedFor(d)].kind !== "lift" && walkMinIn(D, d, d) > 0);
  const tapShuf = d => { if (trained(d)) return; if (!pickA) return setPickA(d); if (pickA === d) return setPickA(null);
    setHist(h => [...h, [[pickA, dayOf(D, pickA).swap], [d, dayOf(D, d).swap]]]); A.swapDays(pickA, d); setPickA(null); };
  const undoShuf = () => { const last = hist[hist.length - 1]; if (!last) return; A.restoreSwaps(last); setHist(hist.slice(0, -1)); setPickA(null); };
  const dow = dowOf(date);
  const dayKey = schedFor(date); const day = DAYS[dayKey];
  const isLift = day.kind === "lift";
  const dayEx = isLift ? A.exListFor(dayKey, editing ? date : date) : [];

  // calendar week strip (Sat → Fri) containing today
  const sat = addDays(today, -((dowOf(today) + 1) % 7) - 7 * wOff);
  const strip = Array.from({ length: 7 }, (_, i) => addDays(sat, i));

  const ld = editing ? date : today; // the day being logged
  const dl = dayOf(D, ld);
  const mToday = measurementList(D).find(m => m.date === ld) || {};
  const waistToday = mToday.waist;
  const monthly = dowOf(ld) === 6 && phaseWeek >= 1 && (phaseWeek - 1) % 4 === 0; // every 4th Saturday
  const todayW = dl.weight;
  const targetKcal = A.kcalFor(ld);
  const walks = (dl.walks || []).map((w, i) => ({ ...w, i, date: ld }));
  const walkMin = walks.reduce((a, w) => a + (w.min || 0), 0);
  const walkTarget = dayKey === "WALK" ? cardioPlan.park : dayKey === "REFEED" ? 0 : cardioPlan.lift;
  const totalSets = isLift ? dayEx.reduce((a, e) => a + A.setsFor(e), 0) : 0;
  const gymMin = isLift ? near5(gymSeconds(dayEx, A.setsFor)) : 0;
  const doneSets = isLift ? dayEx.reduce((a, e, ei) => a + Array.from({ length: A.setsFor(e) }).filter((_, si) => (A.setsOn(ld, e.id)[si] || {}).done).length, 0) : 0;

  const todos = [
    { k: "w", label: "Morning weigh-in", done: !!num(todayW) },
    { k: "z", label: "Sleep 7 h+", done: (dl.sleep || 0) >= 7, sub: dl.sleep ? `${fmtSleep(dl.sleep)} last night` : "last night · hours + minutes" },
    ...(isLift ? [{ k: "l", label: `Lift — ${day.name}`, done: totalSets > 0 && doneSets >= totalSets - 1, sub: `${doneSets}/${totalSets} sets` }] : []),
    ...(walkTarget > 0 ? [{ k: "c", label: dayKey === "WALK" || dayKey === "REFEED" ? "Park walk" : "Post-lift treadmill walk", done: walkMin >= walkTarget * 0.9, sub: `${walkMin}/${walkTarget} min` }] : []),
    { k: "s", label: "Steps", done: (num(dl.steps) || 0) >= ph.stepsMin, sub: `${num(dl.steps) || 0} · min ${ph.stepsMin / 1000}k, target ${ph.steps / 1000}k` },
    { k: "k", label: "Calories on target", done: !!num(dl.kcal) && Math.abs(num(dl.kcal) - targetKcal) <= 150, sub: `${num(dl.kcal) || "—"}/${targetKcal}` },
    { k: "p", label: "Protein", done: (num(dl.protein) || 0) >= ph.protein - 10, sub: `${num(dl.protein) || 0}/${ph.protein} g` },
    ...(monthly ? [{ k: "mo", label: "Monthly check", done: !!(mToday.photos && mToday.rarm != null && mToday.rthigh != null) }] : []),
    ...(dowOf(ld) === 6 ? [{ k: "m", label: "Waist measurement (Saturday)", done: waistToday != null, sub: phaseWeek && (phaseWeek - 1) % 4 === 0 ? "Photo week too: front, side, back" : "Navel level, relaxed, end of exhale" }] : []),
  ];
  const doneCount = todos.filter(t => t.done).length;
  const lowIntake = (dl.kcal != null && dl.kcal < 1600) || (dl.protein != null && dl.protein < 160); // daily floors
  const highRefeed = A.isRefeed(ld) && dl.kcal != null && dl.kcal > 2500;
  // a lift day in the last 3 days with nothing logged → offer to do it today (only on a non-lift day)
  const missed = (() => {
    if (preview || editing || isLift) return null;
    // yesterday isn't "missed" until your wake time today (late-night sessions still count for it)
    const [wh, wm] = wakeOf(S).split(":").map(Number); const nr = nowRiyadh(); const beforeWake = nr.getHours() * 60 + nr.getMinutes() < wh * 60 + wm;
    for (let i = beforeWake ? 2 : 1; i <= 3; i++) { const d = addDays(today, -i); const k = schedFor(d);
      if (d >= A.P.start && DAYS[k].kind === "lift" && !liftedOn(D, d) && !dayOf(D, d).missedOk) return { d, k }; }
    return null;
  })();
  const weekHasChanges = (() => { const g = resetPlan(strip, strip.filter(trained)); return strip.some(d => (g[d] && g[d] !== schedFor(d)) || dayOf(D, d).refeed); })();

  const banner = phaseDone ? { c: "var(--lo)", t: `${ph.name} phase complete`, b: phaseWeek > ph.weeks ? "Time for the final measurements, then decide: extend or start the next phase (Plan tab)." : "" }
    : phaseWeek === 0 ? { c: "var(--acc)", t: `${ph.name} starts ${fmtDL(A.P.start)}`, b: `${DAYS[schedFor(A.P.start)].name} is day 1: 1,850 kcal and 170 g protein start that morning. Week 1 lifts at 90% of your best.` }
    : isDeload ? { c: "var(--lo)", t: "DELOAD WEEK — half the sets", b: "Recovery week. Same exercises and normal weights, but about half the sets, and stop 2–3 reps short of failure. Keeping the weights heavy holds onto muscle. Walking and calories stay." }
    : mult < 1 && ph.id === "cut" ? { c: "var(--acc)", t: `WEEK ${phaseWeek} — loads at ${Math.round(mult * 100)}%`, b: "Still rebuilding after the break. Full loads from next week." }
    : null;

  const ringPct = ((todos.filter(x => x.k !== "l" && x.done).length + (isLift && totalSets ? Math.min(1, doneSets / totalSets) : 0)) / todos.length) * 100;
  const tags = [];
  if (phaseWeek === 0) tags.push([`${ph.name} starts ${fmtD(A.P.start)}`, "var(--acc)"]);
  else if (phaseDone) tags.push(["Phase complete", "var(--lo)"]);
  if (isLift && isDeload) tags.push(["½ sets", "var(--lo)"]);
  else if (isLift && mult < 1) tags.push([`loads ${Math.round(mult * 100)}%`, "var(--acc)"]);
  tags.push([A.kcalFor(date).toLocaleString() + " kcal", A.isRefeed(date) ? "var(--rf)" : "var(--acc)"]);
  tags.push([ph.protein + " g", "var(--acc)"]);
  const t = k => todos.find(x => x.k === k) || {};
  const [showNote, setShowNote] = useState(false);
  const [dayMenu, setDayMenu] = useState(false);

  return (
    <>
      {/* week strip */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11, marginTop: 2 }}>
        <a className="mu" style={{ cursor: "pointer", padding: "2px 4px", visibility: shuf && wOff >= 1 ? "hidden" : "visible" }} onClick={() => { setWOff(wOff + 1); setPickA(null); }}>‹</a>
        {shuf ? <span className="dim"><b style={{ color: "var(--acc)" }}>{pickA ? "Now tap where it goes" : "Tap 2 days to swap"}</b>
            {hist.length > 0 && <> · <a className="lnk" style={{ textDecoration: "none" }} onClick={undoShuf}>↶ undo</a></>}
            {weekHasChanges && <> · <a className="lnk" style={{ textDecoration: "none" }} onClick={() => { A.resetWeek(strip, strip.filter(trained)); setHist([]); setPickA(null); }}>↺ reset</a></>}
            {" · "}<a className="lnk" style={{ textDecoration: "none" }} onClick={endShuf}>✓ done</a></span>
          : <span className="dim">{wOff === 0 ? "This week" : wOff === 1 ? "Last week" : wOff + " weeks ago"}
            {wOff <= 1 && <> · <a className="lnk" style={{ textDecoration: "none" }} onClick={() => setShuf(true)}>⇄ shuffle</a></>}
            {weekHasChanges && <> · <a className="lnk" style={{ textDecoration: "none" }} onClick={() => A.resetWeek(strip, strip.filter(trained))}>↺ reset</a></>}</span>}
        <a className="mu" style={{ cursor: "pointer", padding: "2px 4px", visibility: wOff > 0 ? "visible" : "hidden" }} onClick={() => { setWOff(Math.max(0, wOff - 1)); setPickA(null); }}>›</a>
      </div>
      <div className="dstrip">
        {strip.map(d => { const k = schedFor(d); const dd = DAYS[k]; const done = dd.kind === "lift" ? liftedOn(D, d) : walkMinIn(D, d, d) > 0;
          return (
            <button key={d} className={"dbt" + (shuf ? " sh" + (d === pickA ? " pk" : "") + (trained(d) ? " lk" : "") : d === date ? " on" : "") + (d === today ? " t" : "")} onClick={() => (shuf ? tapShuf(d) : pick(d))}>
              {shuf && (trained(d) ? <span className="ml">🔒</span> : OVERRIDES[d] && <span className="ml">⇄</span>)}
              {A.isRefeed(d) ? <span className="mk">🍕</span> : done && <span className="mk" style={{ color: "var(--ok)" }}>✓</span>}
              <span className="n">{DAY_SHORT[dowOf(d)]}</span><span className="x">{U(d).getUTCDate()}</span><span className="k">{DAY_EMO[k]}{dd.kind === "lift" && <b>{k[1]}</b>}</span>
            </button>
          ); })}
      </div>

      {missed && <div className="tile" style={{ borderColor: "color-mix(in srgb,var(--lo) 40%,transparent)", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, fontSize: 13 }}><b>Missed {DAYS[missed.k].name}</b><span className="dim"> · {fmtDL(missed.d)}</span></div>
        <button className="btn sm primary" onClick={() => A.swapDays(missed.d, today)}>Do today</button>
        <button className="ghost" onClick={() => A.dismissMissed(missed.d)}>Skip</button>
      </div>}

      {!preview && date === today && <DeloadCheck />}

      {/* hero */}
      <div className="hero" style={{ "--c": day.color, marginTop: 4 }}>
        {!preview ? <Ring pct={ringPct} /> : <div className="ring" style={{ display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>{day.kind === "lift" ? "🏋️" : dayKey === "WALK" ? "🚶" : "😴"}</div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: editing ? "var(--lo)" : "var(--dim)" }}>{editing ? "✎ LOGGING · " : preview ? "PREVIEW · " : ""}{DAY_NAMES[dow].toUpperCase()} {fmtD(date).toUpperCase()}</div>
          <div className="h" style={{ fontSize: 34, color: day.color, marginTop: 2 }}>{day.name}</div>
          {isLift && (date >= today || editing) && <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>⏱ <b style={{ color: "var(--tx)" }}>~{fmtDur(gymMin + walkTarget)}</b>{walkTarget > 0 && ` · lift ${gymMin} + treadmill ${walkTarget}`}</div>}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {tags.map(([x, c]) => <span key={x} className="chip" style={{ "--c": c }}>{x}</span>)}
            {A.refeedMoved(date) && <a className="chip" style={{ "--c": "var(--rf)" }} onClick={() => A.resetRefeed(date)}>🍕 moved · undo</a>}
          </div>
        </div>
        <a className="mu" style={{ alignSelf: "flex-start", cursor: "pointer", fontSize: 18, padding: "0 2px" }} onClick={() => setDayMenu(!dayMenu)}>⋯</a>
      </div>
      {(date !== today || dayMenu) && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {date !== today && <button className="btn sm" onClick={() => { setSelDate(null); setEditDate(null); setWOff(0); }}>↩ Today</button>}
          {date < today && !editing && <button className="btn sm primary" onClick={() => setEditDate(date)}>✎ Log this day</button>}
          {editing && <button className="btn sm" onClick={() => setEditDate(null)}>✓ Done</button>}
          {dayMenu && date >= addDays(today, -7) && !trained(date) && <button className="btn sm" onClick={() => { setWOff(satOf(date) === satOf(today) ? 0 : 1); setShuf(true); setPickA(date); setHist([]); setDayMenu(false); }}>⇄ Switch day</button>}
          {dayMenu && date >= addDays(today, -7) && !A.isRefeed(date) && <button className="btn sm" onClick={() => { A.setRefeed(date); setDayMenu(false); }}>🍕 Refeed here</button>}
        </div>
      )}

      {/* daily tiles */}
      {!preview && <>
        <div data-go="weight" />
        <Lbl right={`${doneCount}/${todos.length}`}>DAILY</Lbl>
        <div className="g2">
          <Tile label="Weight" ok={t("w").done}><Num bare value={todayW} onChange={v => A.setDaily("weight", v)} placeholder="— kg" /></Tile>
          <Tile label="Sleep" ok={t("z").done} sub="7 h+"><SleepInput value={dl.sleep} onChange={v => A.setDaily("sleep", v)} /></Tile>
          <Tile label="Steps" ok={t("s").done} sub={`min ${ph.stepsMin / 1000}k`}><Num bare value={dl.steps} onChange={v => A.setDaily("steps", v)} placeholder="—" dec={false} /></Tile>
          <Tile label="Calories" ok={t("k").done} sub={`/ ${targetKcal.toLocaleString()}`}><Num bare value={dl.kcal} onChange={v => A.setDaily("kcal", v)} placeholder="—" dec={false} /></Tile>
          <Tile label="Protein" ok={t("p").done} sub={`/ ${ph.protein} g`}><Num bare value={dl.protein} onChange={v => A.setDaily("protein", v)} placeholder="—" dec={false} /></Tile>
          {dowOf(ld) === 6
            ? <Tile label="Waist" ok={t("m").done} sub="Saturday"><Num bare value={waistToday} onChange={v => A.setWaistOn(ld, v)} placeholder="— cm" /></Tile>
            : <div className="tile" style={{ display: "flex", alignItems: "center", justifyContent: "center", color: dl.note ? "var(--acc)" : "var(--dim)", fontSize: 13, cursor: "pointer" }} onClick={() => setShowNote(!showNote)}>{dl.note ? "✎ comment" : "＋ comment"}</div>}
        </div>
        <WaterRow key={"w" + ld} ml={dl.water} onChange={v => A.setDaily("water", v)} />
        {monthly && <div className="tile monthly" data-go="waist">
          <div className="tt">📸 Monthly check <span className="dim">every 4 weeks</span></div>
          <label className="mchk"><input type="checkbox" checked={!!mToday.photos} onChange={e => A.setMonthly(ld, { photos: e.target.checked || undefined })} /><span>Photos · front, side, back</span></label>
          <div className="mrow2"><span>💪 Arm</span><Num value={mToday.rarm} onChange={v => A.setMonthly(ld, { rarm: v, larm: v })} placeholder="cm" small /></div>
          <div className="mrow2"><span>🦵 Thigh</span><Num value={mToday.rthigh} onChange={v => A.setMonthly(ld, { rthigh: v, lthigh: v })} placeholder="cm" small /></div>
          <div className="dim" style={{ fontSize: 11, marginTop: 6 }}>Relaxed, widest point, same side each time. Waist down + arm steady = fat lost, muscle kept.</div>
        </div>}
        {(showNote || dl.note || dowOf(ld) === 6) && <Comment value={dl.note} onChange={A.setNote} label="Comment on today" placeholder="Energy, sleep, the session…" startOpen={showNote} />}
        {lowIntake && <div className="note" style={{ color: "var(--bad)" }}>⚠ Below the daily floor (1,600 kcal · 160 g protein) — add a shake or a protein meal.</div>}
        {highRefeed && <div className="note" style={{ color: "var(--lo)" }}>⚠ {dl.kcal} kcal — over the 2,500 refeed cap.</div>}
      </>}

      {isLift && <LiftList dayKey={dayKey} day={day} readOnly={preview} viewDate={date} exList={dayEx} />}
      {!isLift && <div className="note dim" style={{ textAlign: "center" }}>{dayKey === "REFEED" ? "Rest day — no workout. Steps and sleep." : "No lifting — the park walk is the session."}</div>}
      {A.isRefeed(date) && <div className="note" style={{ color: "var(--rf)", textAlign: "center" }}>🍕 Refeed: one free meal (800–1,000 kcal){isLift ? " after training" : ""}, cap ~2,500.</div>}

      {!preview && <WalkCard key={ld} walks={walks} dayKey={dayKey} />}
      {preview && walkTarget > 0 && <><Lbl>WALK</Lbl><div className="tile wrow"><div className="wico">🚶</div><div style={{ fontSize: 13 }}><b>{isLift ? "Treadmill" : "Park walk"} · {walkTarget} min</b><div className="dim" style={{ fontSize: 12 }}>{isLift ? "5.5–6 km/h · 2–3% · HR ≤ 140" : "5–5.5 km/h · HR ≤ 135"}</div></div></div></>}
    </>
  );
}

function LiftList({ dayKey, day, readOnly, viewDate, exList }) {
  const A = useContext(Ctx);
  const { D, mult, isDeload } = A; const today = A.logDate; const showDate = readOnly ? viewDate : today;
  const [openEx, setOpenEx] = useState(null);
  const [panel, setPanel] = useState({});
  const exNotes = dayOf(D, showDate).exNotes || {};
  const togglePanel = (id, p) => setPanel(x => ({ ...x, [id]: x[id] === p ? null : p }));
  // live progress: sets ticked + time left, while logging (today or an older day)
  const setsDone = ex => { const s = A.setsOn(showDate, ex.id); return Array.from({ length: A.setsFor(ex) }).filter((_, i) => (s[i] || {}).done).length; };
  const allSets = exList.reduce((a, e) => a + A.setsFor(e), 0), did = exList.reduce((a, e) => a + setsDone(e), 0);
  const leftSec = gymSeconds(exList, A.setsFor, setsDone, ex => ((dayOf(D, showDate).warm || {})[ex.id] || []).filter(w => w && w.done).length);
  const leftMin = leftSec > 600 ? near5(leftSec) : Math.max(1, Math.round(leftSec / 60));
  const leftTxt = did >= allSets ? " · done ✓" : ` · ~${fmtDur(leftMin)} left`;
  return (
    <>
      <div data-go="workout" />
      <Lbl right={readOnly ? `${exList.length} exercises${isDeload ? " · ½ sets" : ""}` : `${did}/${allSets} sets${leftTxt}`}>WORKOUT</Lbl>
      {!readOnly && <div className="wbar"><i style={{ width: (allSets ? did / allSets : 0) * 100 + "%" }} /></div>}
      {exList.map((ex, ei) => {
        const nS = A.setsFor(ex);
        const [rmin, rmax] = parseReps(ex.r);
        const entries = exHistory(D, ex.id);
        const bw = !!ex.bw;
        const last = lastSession(entries, today);
        const ref = fullSession(entries, today, A.wasDeload); // the session today's goal builds on
        const lastEff = ref ? (dayOf(D, ref.date).effort || {})[ex.id] : null;
        let prog = bw ? null : nextTarget(ex, entries, ref, rmin, rmax, mult, today, lastEff);
        const pin = bw ? null : A.pinFor(ex.id);
        const pinActive = pin && pin.w != null && (!last || pin.date >= last.date);
        if (pinActive) prog = { w: mult < 1 ? roundTo(pin.w * mult, loadStep(ex, pin.w)) : pin.w, dir: pin.coach ? "coach" : "pin" };
        let altHint = null;
        if (ex.orig && !bw && !(last && last.date >= addDays(today, -56))) {
          const oh = exHistory(D, ex.orig.id); const ol = lastSession(oh, today); const pair = (ALTS[ex.orig.id] || []).find(p => p[0] === ex.id);
          const otop = ol ? Math.max(...ol.sets.map(s => s.w || 0)) : 0;
          if (pair && pair[1] && otop) { const w = roundTo(otop * pair[1], loadStep(ex, otop * pair[1])); prog = { w, dir: "" }; altHint = "estimate"; }
          else prog = null;
        }
        const target = prog ? prog.w : null;
        const isTime = /sec/.test(ex.r);
        const goals = repGoals(ref && ref.date >= addDays(today, -56) ? ref : null, bw ? null : target, nS, rmin, rmax, lastEff, isDeload || mult < 1 || isTime);
        const todaySets = A.setsOn(showDate, ex.id);
        const done = Array.from({ length: nS }).filter((_, si) => (todaySets[si] || {}).done).length;
        const open = openEx === ei;
        const mark = prog ? (prog.dir === "up" ? " ↑" : prog.dir === "down" ? " ↓" : prog.dir === "coach" || prog.dir === "pin" ? " 📌" : "") : "";
        const tline = bw ? (isTime ? ex.r : `${repText(goals)} reps`) : ex.start && !entries.some(e => e.date >= A.P.start) ? `start ${ex.start}${/\d$/.test(ex.start) ? " kg" : ""}` : target != null ? `${fmtKg(target)} kg${ex.bar ? " +bar" : ""} × ${repText(goals)}${mark}${altHint ? " ≈" : ""}` : `find your weight × ${ex.r}`;
        const pn = panel[ex.id];
        const prev = bw ? null : bestBefore(entries, showDate);
        const isPR = st => st && st.done && prev && e1rm(st) > prev.v + 0.01;
        const prSet = (todaySets || []).filter(isPR).sort((a, b) => e1rm(b) - e1rm(a))[0];
        // warm-ups: on the first exercise for each muscle group (count set per exercise in the plan)
        const warmPlan = !readOnly && ex.wu && target != null ? warmupsFor(ex, target, ex.wu) : null;
        const warmSets = (dayOf(D, showDate).warm || {})[ex.id] || [];
        return (
          <div className="exc" key={ex.id} style={{ borderColor: done === nS ? "color-mix(in srgb,var(--ok) 35%,transparent)" : undefined }}>
            <div className="exh" onClick={() => setOpenEx(open ? null : ei)}>
              <div style={{ minWidth: 0 }}>
                <div className="exn">{ex.n}</div>
                <div className="ext" style={{ color: day.color }}>{tline}</div>
                {ex.orig && <div style={{ fontSize: 11, color: "var(--lo)", marginTop: 2 }}>⇄ instead of {ex.orig.n}</div>}
              </div>
              <div className="dots">{Array.from({ length: nS }).map((_, i) => <i key={i} className={i < done ? "f" : ""} />)}</div>
            </div>
            {open && (
              <div className="exb">
                <div className="dim" style={{ fontSize: 11, marginBottom: 10 }}>{last ? `Last ${fmtD(last.date)}: ${sessionText(last)}` : "No history yet"} · range {ex.r} · rest {ex.rest}</div>
                {warmPlan && warmPlan.map((wp, wi) => { const ws = warmSets[wi] || {}; const won = !!ws.done;
                  return (
                    <div className="setgrid warm" key={"w" + wi} style={{ marginBottom: 8, gridTemplateColumns: "24px 1fr 1fr 42px" }}>
                      <span title="Warm-up" style={{ fontSize: 13 }}>🔥</span>
                      <Num value={ws.w} placeholder={wp.w === 0 ? "bar" : fmtKg(wp.w)} onChange={v => A.setWarm(ex.id, warmPlan.length, wi, { w: v })} small />
                      <Num value={ws.r} placeholder={String(wp.r)} dec={false} onChange={v => A.setWarm(ex.id, warmPlan.length, wi, { r: v })} small />
                      <button className={"chk sm" + (won ? " on" : "")} style={won ? { background: "var(--lo)", borderColor: "var(--lo)" } : null} onClick={() => {
                        const patch = { done: !won }; if (!won) { if (ws.w == null && wp.w > 0) patch.w = wp.w; if (ws.r == null) patch.r = wp.r; }
                        A.setWarm(ex.id, warmPlan.length, wi, patch); if (!won) A.startRest(wi === warmPlan.length - 1 ? 90 : 45, wi === warmPlan.length - 1 ? "then set 1" : "warm-up", wi === warmPlan.length - 1 ? `Rest's over. ${pushName(ex.n)}, set 1 of ${nS}.` : "Rest's over. Next warm-up.");
                      }}>✓</button>
                    </div>); })}
                {!readOnly && Array.from({ length: nS }).map((_, si) => {
                  const on = !!(todaySets[si] || {}).done;
                  const st = todaySets[si] || { w: null, r: null };
                  return (
                    <div className="setgrid" key={si} style={{ marginBottom: 8, gridTemplateColumns: "24px 1fr 1fr 42px" }}>
                      <span className="dim" style={{ fontSize: 12, fontWeight: 700 }}>{isPR(st) ? "🏆" : si + 1}</span>
                      {bw ? <span className="dim" style={{ textAlign: "center", fontSize: 12 }}>BW</span> : <Num value={st.w} placeholder={target != null ? fmtKg(target) : "kg"} onChange={v => A.setSet(ex.id, nS, si, { w: v })} />}
                      <Num value={st.r} placeholder={String(goals[si])} dec={false} onChange={v => A.setSet(ex.id, nS, si, { r: v })} />
                      <button className={"chk" + (on ? " on" : "")} style={on ? { background: "var(--ok)", borderColor: "var(--ok)" } : null} onClick={() => {
                        const patch = { done: !on };
                        if (!on) { if (!bw && st.w == null && target != null) patch.w = target; if (st.r == null) patch.r = goals[si]; }
                        A.setSet(ex.id, nS, si, patch);
                        if (!on) {
                          // last set of this exercise → rest for the NEXT exercise (shorter if it starts with warm-ups)
                          const doneN = Array.from({ length: nS }, (_, k) => k === si || !!((todaySets || [])[k] || {}).done).filter(Boolean).length;
                          const nx = doneN >= nS ? exList[ei + 1] : null;
                          if (nx) A.startRest(nx.wu ? 60 : restSeconds(nx.rest), "next · " + nx.n, `Rest's over. Next: ${pushName(nx.n)}.`);
                          else A.startRest(restSeconds(ex.rest), ex.n, doneN >= nS ? null : `Rest's over. ${pushName(ex.n)}, set ${doneN + 1} of ${nS}.`);
                        }
                      }}>✓</button>
                    </div>
                  );
                })}
                {prSet && <div style={{ fontSize: 12, color: "var(--lo)", fontWeight: 600, margin: "0 0 8px" }}>🏆 New best: {fmtKg(prSet.w)} × {prSet.r} (was {fmtKg(prev.w)} × {prev.r})</div>}
                {!readOnly && done === nS && (() => { const ef = (dayOf(D, showDate).effort || {})[ex.id];
                  return <div className="eff"><span>Last set felt</span>{[["e", "Easy", "var(--ok)", "3+ reps left"], ["r", "Right", "var(--acc)", "1–2 reps left"], ["h", "Grinder", "var(--lo)", "barely made it"]].map(([v, l, c, sub]) =>
                    <button key={v} className={ef === v ? "on" : ""} style={{ "--c": c }} onClick={() => A.setEffort(ex.id, ef === v ? null : v)}>{l}<small>{sub}</small></button>)}</div>; })()}
                <div className="mini">
                  <a className={pn === "form" ? "on" : ""} onClick={() => togglePanel(ex.id, "form")}>ⓘ Form</a>
                  {!bw && entries.length > 1 && <a className={pn === "hist" ? "on" : ""} onClick={() => togglePanel(ex.id, "hist")}>📈 History</a>}
                  {!readOnly && (ex.orig || (ALTS[ex.id] || []).length > 0) && <a className={pn === "swap" ? "on" : ""} onClick={() => togglePanel(ex.id, "swap")}>⇄ Swap</a>}
                  {!readOnly && !bw && <a className={pn === "pin" || pinActive ? "on" : ""} onClick={() => togglePanel(ex.id, "pin")}>📌 Next time</a>}
                  {!readOnly && <a className={pn === "note" || exNotes[ex.id] ? "on" : ""} onClick={() => togglePanel(ex.id, "note")}>{exNotes[ex.id] ? "✎ Note" : "＋ Note"}</a>}
                </div>
                {pn === "form" && <div className="sub mu">{ex.tip}{altHint && <div style={{ marginTop: 6, color: "var(--lo)" }}>Weight estimated from your {ex.orig.n} — adjust after set 1.</div>}<div style={{ marginTop: 8 }}><a className="lnk" href={ytUrl(ex.n)} target="_blank" rel="noopener noreferrer">▶ Watch a tutorial</a></div></div>}
                {pn === "swap" && <div className="sub">{ex.orig ? <a className="lnk" onClick={() => { A.setSub(ex.orig.id, null); togglePanel(ex.id, "swap"); }}>↺ Back to {ex.orig.n}</a>
                  : <><div className="dim" style={{ marginBottom: 8 }}>Machine busy or broken? Today only:</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{ALTS[ex.id].map(([aid]) => <button key={aid} className="btn sm" onClick={() => A.setSub(ex.id, aid)}>{altDef(aid).n}</button>)}</div></>}</div>}
                {pn === "pin" && <div className="sub" style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="mu" style={{ flex: 1 }}>Next time use</span><div style={{ width: 80 }}><Num value={pinActive ? pin.w : null} placeholder={target != null ? fmtKg(target) : "kg"} onChange={v => A.setPin(ex.id, v)} small /></div><span className="dim">kg</span></div>}
                {pn === "hist" && <ExHistory entries={entries} color={day.color} />}
                {pn === "note" && <Comment value={exNotes[ex.id]} onChange={tx => A.setExNote(ex.id, tx)} label="Note" placeholder="Form, feel, pain, setup…" startOpen />}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function WalkCard({ walks, dayKey }) {
  const A = useContext(Ctx);
  const { cardioPlan, latestKg } = A;
  const lift = DAYS[dayKey].kind === "lift";
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(lift ? "Gym treadmill" : "Park walk");
  const [min, setMin] = useState(lift ? cardioPlan.lift : cardioPlan.park);
  const [speed, setSpeed] = useState(lift ? 5.5 : 5.5);
  const [incl, setIncl] = useState(lift ? 2.5 : 0);
  const [hr, setHr] = useState(null);
  const target = dayKey === "REFEED" ? 0 : lift ? cardioPlan.lift : cardioPlan.park;
  const est = walkKcal(latestKg, speed, incl, min);
  if (target === 0 && walks.length === 0) return null;
  const doneMin = walks.reduce((a, w) => a + (w.min || 0), 0);
  return (
    <>
      <Lbl right={target ? `${doneMin}/${target} min` : null}>WALK</Lbl>
      <div className="tile" style={{ borderColor: "color-mix(in srgb,var(--wk) 22%,transparent)" }}>
        <div className="wrow">
          <div className="wico">🚶</div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 14 }}>{lift ? "Treadmill" : "Park walk"} · {target} min</div><div className="dim" style={{ fontSize: 12 }}>{lift ? "5.5–6 km/h · 2–3% · HR ≤ 140" : "5–5.5 km/h · HR ≤ 135"}</div></div>
          <button className="btn sm go" onClick={() => setOpen(!open)}>{open ? "Close" : "Log"}</button>
        </div>
        {walks.map(w => (
          <div className="row" key={w.i} style={{ fontSize: 12 }}>
            <span>✓ {w.type} · {w.min} min{w.speed ? ` · ${w.speed} km/h` : ""}{w.incline ? ` · ${w.incline}%` : ""}{w.hr ? <span style={{ color: w.hr > 140 ? "var(--lo)" : undefined }}> · {w.hr} bpm</span> : ""}</span>
            <a className="dim" style={{ cursor: "pointer" }} onClick={() => A.removeWalk(w.date, w.i)}>✕</a>
          </div>
        ))}
        {open && <div style={{ marginTop: 12 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {["Park walk", "Gym treadmill", "Other"].map(tp => <button key={tp} className="btn sm" onClick={() => { setType(tp); if (tp === "Park walk") setIncl(0); }} style={{ flex: 1, borderColor: type === tp ? "var(--wk)" : "var(--line)", color: type === tp ? "var(--wk)" : "var(--mu)" }}>{tp.replace("Gym ", "")}</button>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
            {[["MIN", min, setMin, false], ["KM/H", speed, setSpeed, true], ["INCL %", incl, setIncl, true], ["HR", hr, setHr, false]].map(([l, v, f, d]) => (
              <div key={l}><div className="dim" style={{ fontSize: 9, fontWeight: 700, textAlign: "center", marginBottom: 4 }}>{l}</div><Num value={v} onChange={f} dec={d} small /></div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <span className="mu" style={{ fontSize: 12 }}>≈ <b style={{ color: "var(--tx)" }}>{est}</b> kcal</span>
            <button className="btn sm go" disabled={!num(min)} onClick={() => { A.logWalk(clean({ type, min, speed, incline: incl, hr, kcal: est })); setOpen(false); }}>Save walk</button>
          </div>
        </div>}
      </div>
    </>
  );
}



// sleep is stored as decimal hours (7.5 = 7 h 30 min); entered as hours + minutes
const fmtSleep = v => { const h = Math.floor(v), m = Math.round((v - h) * 60); return h + " h" + (m ? " " + m + " min" : ""); };
function SleepInput({ value, onChange }) {
  const h = value == null ? null : Math.floor(value);
  const m = value == null ? null : Math.round((value - Math.floor(value)) * 60);
  const set = (hh, mm) => { if (hh == null && mm == null) return onChange(null); const t = (hh || 0) + Math.min(mm || 0, 59) / 60; onChange(Math.round(t * 100) / 100); };
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "baseline" }}>
      <Num bare value={h} onChange={v => set(v, m)} placeholder="—" dec={false} style={{ width: 34 }} /><span className="dim" style={{ fontSize: 11 }}>h</span>
      <Num bare value={m} onChange={v => set(h, v)} placeholder="—" dec={false} style={{ width: 34 }} /><span className="dim" style={{ fontSize: 11 }}>min</span>
    </div>
  );
}

// Double progression from your last full session (deload weeks are skipped), not your all-time best:
// every set at the same weight hit the top of the range → go up one step;
// more than one set below the bottom of the range → come down one step; otherwise same weight, more reps.
// No session in the last 8 weeks → 90% of your best working set.
const loadStep = (ex, w) => (ex.db ? (w >= 40 ? 4 : 2) : w < 15 ? 1.25 : w >= 70 ? 5 : 2.5); // dumbbells logged as both added: +2 = +1 kg each
const fullSession = (hist, before, skip) => lastSession((hist || []).filter(e => !skip(e.date)), before) || lastSession(hist, before);
const topAll = (en, rmax) => { const ss = en.sets.filter(setFilled), top = Math.max(...ss.map(s => s.w || 0)); return ss.length > 1 && ss.every(s => (s.w || 0) === top && (s.r || 0) >= rmax) ? top : null; };
// effort of that session's final set: "e" easy → bigger jump / move up a step even below the top of the range;
// "h" grinder → still go up if the step is small enough that fewer reps offset it; if not, repeat once, then go up
function nextTarget(ex, hist, last, rmin, rmax, mult, today, eff) {
  const recent = last && last.date >= addDays(today, -56) ? last : null;
  if (!recent) { const b = workingBest(hist, rmin); return b ? { w: roundTo(b.w * 0.9 * mult, loadStep(ex, b.w)), dir: "" } : null; }
  const sets = recent.sets.filter(setFilled);
  const top = Math.max(...sets.map(s => s.w || 0)); if (!top) return null;
  const atTop = sets.filter(s => s.w === top);
  const step = loadStep(ex, top);
  let w = top, dir = "";
  if (topAll(recent, rmax)) {
    const before = lastSession(hist, recent.date); const bar = ex.bar || 0;
    const easyStep = (top + step + bar) * (1 + rmin / 30) <= (top + bar) * (1 + rmax / 30) * 1.03;
    if (eff !== "h" || easyStep || (before && topAll(before, rmax) === top)) { w = top + step * (eff === "e" ? 2 : 1); dir = "up"; }
  }
  else if (atTop.filter(s => (s.r || 0) < rmin).length > 1) { w = Math.max(step, top - step); dir = "down"; }
  else if (eff === "e" && sets.every(s => s.w === top && (s.r || 0) >= rmin)) { w = top + step; dir = "up"; }
  return { w: mult < 1 ? roundTo(w * mult, step) : w, dir };
}
// reps to aim for on each set: new weight → bottom of the range; same weight → match last time and add a rep
// on the first 2 sets that still have room (1 if the last session was a grinder)
function repGoals(last, w, n, rmin, rmax, eff, hold) {
  let add = hold ? 0 : eff === "h" ? 1 : 2;
  return Array.from({ length: n }, (_, i) => {
    const s = !hold && last ? last.sets[i] : null;
    if (!setFilled(s) || (w != null && s.w !== w) || (s.r || 0) < rmin) return rmin;
    if (s.r >= rmax) return rmax;
    return add > 0 ? (add--, s.r + 1) : s.r;
  });
}
const repText = g => (g.every(r => r === g[0]) ? String(g[0]) : g.join(" · "));

// 💧 water: type the ml and tap + (the box remembers your last amount); tap the total to correct it. Saved in ml.
const litres = ml => Math.round((ml || 0) / 10) / 100;
function WaterRow({ ml, onChange }) {
  const [add, setAdd] = useState(() => { try { return +localStorage.getItem("recomp:waterMl") || 500; } catch (e) { return 500; } });
  const ok = add >= 1 && add <= 3000;
  const plus = () => { if (!ok) return; try { localStorage.setItem("recomp:waterMl", String(add)); } catch (e) {} onChange((ml || 0) + add); };
  return (
    <div className={"tile water" + ((ml || 0) >= WATER_ML ? " ok" : "")}>
      <div className="wt"><div className="tt">💧 Water</div>
        <div className="wv"><Num bare value={ml ? litres(ml) : null} onChange={v => onChange(v ? Math.round(v * 1000) : null)} placeholder="0" /><small>/ {WATER_ML / 1000} L</small></div></div>
      <label className="wbox"><Num value={add} onChange={setAdd} placeholder="ml" dec={false} /><span>ml</span></label>
      <button className="wplus" disabled={!ok} aria-label="Add water" onClick={plus}>+</button>
      <i style={{ width: Math.min(100, (ml || 0) / WATER_ML * 100) + "%" }} />
    </div>
  );
}

// optional comment: a small link that opens a text box; saved with your data (shows up in the CSV export)
function Comment({ value, onChange, label, placeholder, startOpen }) {
  const [open, setOpen] = useState(!!startOpen);
  if (!open && !value) return <div style={{ marginTop: 10 }}><a className="lnk" style={{ fontSize: 12 }} onClick={() => setOpen(true)}>＋ {label}</a></div>;
  return (
    <div style={{ marginTop: 10 }}>
      <div className="dim" style={{ fontSize: 10, fontWeight: 700, letterSpacing: .6, marginBottom: 4 }}>{label.toUpperCase()}</div>
      <textarea className="field" style={{ margin: 0, minHeight: 60, resize: "vertical" }} placeholder={placeholder} value={value || ""} onChange={e => onChange(e.target.value)} />
    </div>
  );
}


// warm-up ramp toward today's target (n sets). Barbell: w is plates only, 0 = empty bar.
const WU_RAMPS = { 1: [[0.6, 6]], 2: [[0.5, 8], [0.75, 3]], 3: [[0.5, 8], [0.7, 4], [0.85, 2]], 4: [[0.4, 10], [0.55, 6], [0.7, 3], [0.85, 1]] };
function warmupsFor(ex, target, n) {
  const step = loadStep(ex, target); const ramp = WU_RAMPS[Math.min(4, Math.max(1, n))];
  const list = ex.bar
    ? (n >= 4 ? [{ w: 0, r: 10 }, ...WU_RAMPS[3].map(([p, r]) => ({ w: Math.max(0, roundTo((target + ex.bar) * p - ex.bar, step)), r }))] : ramp.map(([p, r]) => ({ w: Math.max(0, roundTo((target + ex.bar) * p - ex.bar, step)), r })))
    : ramp.map(([p, r]) => ({ w: Math.max(step, roundTo(target * p, step)), r }));
  return list.filter((x, i, a) => i === 0 || x.w > a[i - 1].w);
}

// 📈 top set per session (last 10) + best ever
function ExHistory({ entries, color }) {
  const ss = entries.map(en => { const t = en.sets.filter(s => s.w > 0).reduce((a, s) => (!a || s.w > a.w || (s.w === a.w && (s.r || 0) > (a.r || 0)) ? s : a), null); return t ? { date: en.date, w: t.w, r: t.r } : null; }).filter(Boolean).slice(-10);
  if (ss.length < 2) return <div className="sub mu">Not enough history yet.</div>;
  const best = entries.reduce((b, en) => { en.sets.forEach(s => { if (e1rm(s) && (!b || e1rm(s) > e1rm(b))) b = { ...s, date: en.date }; }); return b; }, null);
  const ws = ss.map(x => x.w), lo = Math.min(...ws), hi = Math.max(...ws), rng = hi - lo || 1;
  const X = i => 10 + (i * 280) / (ss.length - 1), Y = w => 58 - ((w - lo) / rng) * 46;
  return (
    <div className="sub">
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}><span className="mu">Top set · last {ss.length} sessions</span>{best && <span className="mu">Best <b style={{ color: "var(--tx)" }}>{fmtKg(best.w)} × {best.r}</b> 🏆</span>}</div>
      <svg viewBox="0 0 300 70" style={{ width: "100%", height: 70, marginTop: 4 }}>
        <polyline points={ss.map((x, i) => X(i) + "," + Y(x.w)).join(" ")} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        {ss.map((x, i) => <circle key={i} cx={X(i)} cy={Y(x.w)} r={i === ss.length - 1 ? 4 : 3} fill={i === ss.length - 1 ? "var(--lo)" : color} />)}
      </svg>
      <div className="dim" style={{ display: "flex", justifyContent: "space-between", fontSize: 10 }}><span>{fmtD(ss[0].date)} · {fmtKg(ss[0].w)} × {ss[0].r}</span><span>{fmtD(ss[ss.length - 1].date)} · {fmtKg(ss[ss.length - 1].w)} × {ss[ss.length - 1].r}</span></div>
    </div>
  );
}


// Early-deload check: both warning signs (lifts ↓ and short sleep) in the last 7 days → suggest deloading next week
function deloadSignals(A) {
  const { D, today } = A; const from = addDays(today, -6); const signs = [];
  let down = 0;
  daysIn(D, from, today).forEach(d => Object.keys(D.days[d].lifts || {}).forEach(id => {
    const top = arr => arr.filter(s => s.w > 0 && s.done !== false).reduce((a, s) => (!a || s.w > a.w || (s.w === a.w && (s.r || 0) > (a.r || 0)) ? s : a), null);
    const t = top(D.days[d].lifts[id]); if (!t) return;
    const p = lastSession(exHistory(D, id), d); const pt = p && top(p.sets); if (!pt) return;
    if (t.w < pt.w || (t.w === pt.w && (t.r || 0) <= (pt.r || 0) - 2)) down++;
  }));
  if (down >= 2) signs.push(down + " lifts went ↓");
  const sl = daysIn(D, from, today).map(d => D.days[d].sleep).filter(v => v != null);
  const shortN = sl.filter(v => v < 6).length; if (sl.length >= 4 && shortN >= 4) signs.push("under 6 h sleep on " + shortN + " nights");
  return signs;
}
function DeloadCheck() {
  const A = useContext(Ctx); const { ph, phaseWeek, isDeload, S } = A;
  const key = "recomp:deloadDismiss"; const [hid, setHid] = useState(() => { try { return localStorage.getItem(key) === A.phaseId + ":" + phaseWeek; } catch (e) { return false; } });
  if (hid || isDeload || phaseWeek < 1 || phaseWeek >= ph.weeks || (ph.deload || []).includes(phaseWeek + 1)) return null;
  const signs = deloadSignals(A); if (signs.length < 2) return null;
  return (
    <div className="banner">
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}><div style={{ fontSize: 22 }}>⚠️</div>
        <div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>Consider a deload next week</b><div className="mu" style={{ fontSize: 11, marginTop: 2 }}>{signs.join(" · ")}</div></div></div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="btn sm" style={{ background: "var(--lo)", borderColor: "var(--lo)", color: "#1a1300" }} onClick={() => A.saveSettings({ deload: { ...(S.deload || {}), [A.phaseId]: [...(ph.deload || []), phaseWeek + 1].sort((a, b) => a - b) } })}>Deload week {phaseWeek + 1}</button>
        <button className="btn sm" onClick={() => { try { localStorage.setItem(key, A.phaseId + ":" + phaseWeek); } catch (e) {} setHid(true); }}>Not now</button>
      </div>
    </div>
  );
}
