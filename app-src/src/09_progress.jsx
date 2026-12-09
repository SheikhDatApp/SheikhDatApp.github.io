// ============================================================
// PROGRESS
// ============================================================
function ProgressScreen() {
  const A = useContext(Ctx);
  const { D, today, ph, phaseWeek, dws, latestKg, weekStart } = A; const S = A.G; // the goal being tracked (whole fat-loss block, or the current phase after it)
  const lost = S.startWeight - latestKg; const toGo = latestKg - S.goalWeight;
  const totalTarget = Math.abs(S.startWeight - S.goalWeight) || 1;
  const pct = S.loss ? (lost / totalTarget) * 100 : ((latestKg - S.startWeight) / totalTarget) * 100;
  const meas = measurementList(D);
  const waists = meas.filter(m => m.waist && m.date >= addDays(S.start, -14));
  const waistNow = waists.length ? num(waists[waists.length - 1].waist) : S.waistBase;
  const endDate = S.end;

  // weight chart: from phase start - 7 to max(today, phase end)
  const x0 = diffDays(S.start, addDays(S.start, -7)) ; // -7
  const xEnd = diffDays(S.start, endDate);
  const pts = dws.filter(p => p.date >= addDays(S.start, -7)).map(p => [diffDays(S.start, p.date), p.kg]);
  const sma = dws.filter(p => p.date >= addDays(S.start, -7)).map(p => { const win = dws.filter(q => q.date <= p.date && q.date > addDays(p.date, -7)).map(q => q.kg); return [diffDays(S.start, p.date), avg(win)]; });
  const path = [[0, S.startWeight], [xEnd, S.goalWeight]];
  const allY = [...pts.map(p => p[1]), S.startWeight, S.goalWeight];
  const ymin = Math.floor(Math.min(...allY) - 1), ymax = Math.ceil(Math.max(...allY) + 1);
  const xl = [[0, fmtD(S.start)], [Math.round(xEnd / 2), fmtD(addDays(S.start, Math.round(xEnd / 2)))], [xEnd, fmtD(endDate)]];

  const wpts = [[0, S.waistBase], ...waists.filter(m => m.date >= S.start).map(m => [diffDays(S.start, m.date), num(m.waist)])];
  const wTarget = [[0, S.waistBase], [xEnd, S.waistGoal]];
  const wy = [...wpts.map(p => p[1]), S.waistGoal]; const wymin = Math.floor(Math.min(...wy) - 1), wymax = Math.ceil(Math.max(...wy) + 1);

  const checks = S.loss ? [["2026-12-12", 96], ["2027-01-16", 93], ["2027-02-06", 91], [A.TL.eid, S.waistGoal]] : [];

  return (
    <>
      <div className="tile" style={{ padding: 18, marginTop: 6 }}>
        <div className="tt">Weight now</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 6 }}>
          <span className="big2">{latestKg.toFixed(1)}</span><span className="mu">kg</span>
          <span style={{ marginLeft: "auto", color: "var(--ok)", fontWeight: 700, fontSize: 14 }}>{S.loss ? "−" + Math.max(0, lost).toFixed(1) : "+" + Math.max(0, -lost).toFixed(1)} kg</span>
        </div>
        <div style={{ marginTop: 14 }}><Bar pct={pct} /></div>
        <div className="dim" style={{ fontSize: 11, marginTop: 6, display: "flex", justifyContent: "space-between" }}><span>{fmtKg(S.startWeight)}</span><span>{Math.abs(toGo).toFixed(1)} kg to go · {Math.max(0, diffDays(today, endDate))} days</span><span>{fmtKg(S.goalWeight)}</span></div>
      </div>

      <div className="tile">
        <div className="tt"><span>Weight trend</span><span className="dim">— plan · ● daily · ━ 7-day</span></div>
        <div style={{ height: 8 }} />
        <LineChart xmin={x0} xmax={xEnd} ymin={ymin} ymax={ymax} xlabels={xl}
          series={[{ pts: path, color: "#5d6575", dash: "5 4", w: 1.5 }, { pts, color: "#8e96a6", dots: true, r: 2.2, w: 0 }, { pts: sma, color: "var(--acc)", w: 2.5 }]} />
      </div>

      <div className="tile">
        <div className="tt"><span>Waist</span><span><b style={{ color: "var(--tx)", fontSize: 15 }}>{waistNow}</b> cm · goal ≤ {S.waistGoal}</span></div>
        <div style={{ height: 8 }} />
        <LineChart xmin={x0} xmax={xEnd} ymin={wymin} ymax={wymax} height={140} xlabels={xl}
          series={[{ pts: wTarget, color: "#5d6575", dash: "5 4", w: 1.5 }, { pts: wpts, color: "#fbbf24", dots: true, w: 2.5, r: 3 }]} />
        {checks.length > 0 && <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
          {checks.map(([wk, cm]) => <span key={wk} className="pill" style={{ background: waistNow <= cm ? "#34d39922" : "var(--card2)", color: waistNow <= cm ? "var(--ok)" : "var(--mu)", border: "1px solid var(--line)" }}>{fmtD(wk)}: ≤ {cm} cm</span>)}
        </div>}
      </div>

      {(() => { const rec = recordsSince(D, A.G.start || A.TL.cutStart); const seen = new Set(); const list = rec.filter(r => !seen.has(r.id) && seen.add(r.id)).slice(0, 6);
        return list.length ? <>
          <Lbl right={rec.length + " this cut"}>RECORDS</Lbl>
          <div className="tile" style={{ padding: "4px 14px" }}>
            {list.map(r => <div key={r.id + r.date} className="exrow"><span>🏆 <b>{exName(r.id)}</b> {fmtKg(r.w)} × {r.r}</span><span className="dim" style={{ fontSize: 11 }}>{r.date === A.today ? "today" : fmtD(r.date)}</span></div>)}
          </div></> : null; })()}

      <Lbl>LOGS</Lbl>
      <Sec id="weightlog" title="WEIGHT LOG" right={`${dws.length} days`} color="var(--acc)">
        <WeightAdd />
        <div style={{ marginTop: 8 }}>
          {dws.slice().reverse().slice(0, 60).map(b => (
            <div className="row" key={b.date}>
              <input className="field" style={{ margin: 0, width: 150, padding: "8px 10px" }} type="date" value={b.date} onChange={e => e.target.value && e.target.value !== b.date && A.moveWeight(b.date, e.target.value)} />
              <div style={{ width: 90 }}><Num value={b.kg} onChange={v => A.setWeightOn(b.date, v)} placeholder="kg" small /></div>
              <button className="ghost" onClick={() => A.setWeightOn(b.date, null)}>✕</button>
            </div>
          ))}
        </div>
      </Sec>

      <Sec id="measlog" title="MEASUREMENT LOG" right={`${meas.length} entries`} color="var(--lo)">
        <div className="mu" style={{ fontSize: 12, marginBottom: 10, lineHeight: 1.6 }}>Full set at weeks 1, 5, 9, 13. Waist every Saturday morning. Photos (front, side, back) at weeks 1, 5, 9, 13.</div>
        <button className="btn sm primary" onClick={A.newMeasurement}>+ New entry</button>
        {meas.slice().reverse().map(m => {
          const id = "m-" + m.id; const open = !!A.openSec[id];
          return (
            <div key={m.id} style={{ borderBottom: "1px solid var(--line)" }}>
              <div className="row" style={{ borderBottom: "none", cursor: "pointer" }} onClick={() => A.toggleSec(id, open)}>
                <span style={{ fontWeight: 600 }}>{open ? "▾" : "▸"} {fmtDL(m.date)}</span><span className="mu">waist {m.waist != null ? m.waist : "—"} cm</span>
              </div>
              {open && <div style={{ paddingBottom: 12 }}>
                <input className="field" style={{ width: 170, padding: "8px 10px" }} type="date" value={m.date} onChange={e => e.target.value && A.editMeasurement(m.id, "date", e.target.value)} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                  {MEASURES.map(ms => <div key={ms.key}><div className="dim" style={{ fontSize: 9, fontWeight: 700, textAlign: "center", marginBottom: 3 }}>{ms.name.toUpperCase()}</div><Num value={m[ms.key]} onChange={v => A.editMeasurement(m.id, ms.key, v)} small /></div>)}
                </div>
                <button className="ghost" style={{ marginTop: 10 }} onClick={() => A.deleteMeasurement(m.id)}>Delete entry</button>
              </div>}
            </div>
          );
        })}
      </Sec>

      <Sec id="howmeasure" title="HOW TO MEASURE" color="var(--lo)">
        <div className="mu" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 10 }}>Morning, before eating, same tape, same spot, relaxed. Take it twice, log the average. Weigh daily right after the toilet, before food or water.</div>
        {MEASURES.map(ms => <div className="row" key={ms.key} style={{ alignItems: "flex-start" }}><b style={{ minWidth: 62, color: ms.primary ? "var(--lo)" : "var(--tx)" }}>{ms.name}</b><span className="mu" style={{ fontSize: 12, lineHeight: 1.6 }}>{ms.guide}</span></div>)}
      </Sec>

      <Sec id="strength" title="STRENGTH BOARD" right="best working set" color="var(--up)">
        <div className="dim" style={{ fontSize: 11, marginBottom: 6 }}>Best weight you've done for at least the bottom of the rep range, and your last session.</div>
        {["UA", "LA", "UB", "LB"].map(k => (
          <div key={k}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: DAYS[k].color, margin: "12px 0 2px" }}>{DAYS[k].name.toUpperCase()}</div>
            {exFor(k, A.phaseId).filter(e => !e.bw).map(e => {
              const en = exHistory(D, e.id); const b = workingBest(en, parseReps(e.r)[0]); const l = lastSession(en, "9999-12-31");
              return <div className="row" key={e.id}><span style={{ flex: 1 }}>{e.n}</span><span className="mu" style={{ fontSize: 12, textAlign: "right" }}>{b ? <b style={{ color: "var(--tx)" }}>{b.w} × {b.r}</b> : "—"}{l ? <span className="dim"> · last {fmtD(l.date)}</span> : ""}</span></div>;
            })}
          </div>
        ))}
      </Sec>
    </>
  );
}


function WeightAdd() {
  const A = useContext(Ctx);
  const [date, setDate] = useState(A.today); const [kg, setKg] = useState(null);
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input className="field" style={{ margin: 0, width: 150, padding: "8px 10px" }} type="date" value={date} max={A.today} onChange={e => setDate(e.target.value)} />
      <div style={{ width: 90 }}><Num value={kg} onChange={setKg} placeholder="kg" small /></div>
      <button className="btn sm primary" disabled={!kg || !date} onClick={() => { A.setWeightOn(date, kg); setKg(null); }}>+ Add</button>
    </div>
  );
}
