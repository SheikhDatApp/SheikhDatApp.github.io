// ============================================================
// App shell: auth, store, sync, actions
// ============================================================
function App() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick(t => t + 1), 60000); return () => clearInterval(i); }, []);
  const today = riyadhDateStr();

  const [D, setD] = useState(() => loadLocal());
  const Dref = useRef(D);
  OVERRIDES = swapMap(D);
  const [view, setView] = useState("today");
  const [planSheet, setPlanSheet] = useState(false);
  // rest timer: stored as an end time so it survives switching apps
  const [rest, setRestRaw] = useState(() => { try { const r = JSON.parse(localStorage.getItem("recomp:rest") || "null"); return r && r.end > Date.now() - 60000 ? r : null; } catch (e) { return null; } });
  // restPush: "set" = lock-screen alert scheduled (🔔), "fail" = couldn't reach the server (🔕, retried), null = no alert for this rest
  const [restPush, setRestPush] = useState(null);
  const schedule = r => { const p = pushRest(r); if (!p) { setRestPush(null); return; } if (!r || !r.body) { setRestPush(null); return; } setRestPush("pending"); p.then(ok => setRestPush(cur => (cur === null ? null : ok ? "set" : "fail"))); };
  const setRest = r => { setRestRaw(r); try { r ? localStorage.setItem("recomp:rest", JSON.stringify(r)) : localStorage.removeItem("recomp:rest"); } catch (e) {} schedule(r); };
  // body = the lock-screen text when the rest ends (no body → no push)
  const startRest = (sec, name, body) => { unlockBeep(); setRest({ end: Date.now() + sec * 1000, total: sec, name, body }); };
  const [selDate, setSelDate] = useState(null);
  // a past day opened for logging — remembered across app switches until "Done" (or 12 h pass)
  const EDIT_KEY = "recomp:editDate";
  const [editDate, setEditDateRaw] = useState(() => { try { const v = JSON.parse(localStorage.getItem(EDIT_KEY) || "null"); return v && Date.now() - v.at < 12 * 3600e3 ? v.date : null; } catch (e) { return null; } });
  const setEditDate = d => { setEditDateRaw(d); try { if (d) localStorage.setItem(EDIT_KEY, JSON.stringify({ date: d, at: Date.now() })); else localStorage.removeItem(EDIT_KEY); } catch (e) {} };
  const logDate = editDate && editDate < today ? editDate : today;
  const logRef = useRef(logDate); logRef.current = logDate;
  const [openSec, setOpenSec] = useState({});
  const toggleSec = (id, cur) => setOpenSec(p => ({ ...p, [id]: !cur }));

  const [syncState, setSyncState] = useState("local");
  const [lastSync, setLastSync] = useState(null);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [newPass, setNewPass] = useState("");

  // ---- auth ----
  useEffect(() => {
    if (!window._sb) { setAuthChecked(true); return; }
    window._sb.auth.getSession().then(({ data }) => {
      const u = data && data.session ? data.session.user : null;
      window._pushTok = data && data.session ? data.session.access_token : null;
      setUser(u); if (u) window._SB_ROW_ID = u.id; setAuthChecked(true);
    });
    const { data: sub } = window._sb.auth.onAuthStateChange((_e, session) => {
      if (_e === "PASSWORD_RECOVERY") setRecovery(true);
      const u = session ? session.user : null; setUser(u); if (u) window._SB_ROW_ID = u.id;
      window._pushTok = session ? session.access_token : null;
    });
    return () => { try { sub.subscription.unsubscribe(); } catch (e) {} };
  }, []);
  const handleAuth = async e => {
    e.preventDefault(); setAuthError(""); setAuthNotice(""); setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const { error } = await window._sb.auth.signUp({ email: authEmail, password: authPassword });
        if (error) throw error; setAuthNotice("Account created. Check your email to confirm, then sign in."); setAuthMode("signin");
      } else {
        const { error } = await window._sb.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
    } catch (err) { setAuthError(err.message || "Something went wrong."); }
    setAuthBusy(false);
  };
  const forgot = async () => {
    setAuthError(""); setAuthNotice("");
    if (!authEmail) { setAuthError("Type your email above first, then tap Forgot password."); return; }
    setAuthBusy(true);
    try {
      const { error } = await window._sb.auth.resetPasswordForEmail(authEmail, { redirectTo: window.location.origin + window.location.pathname });
      if (error) throw error; setAuthNotice("Reset link sent. Open it from your email on this device.");
    } catch (err) { setAuthError(err.message || "Could not send the reset email."); }
    setAuthBusy(false);
  };
  const saveNewPass = async e => {
    e.preventDefault(); setAuthError(""); setAuthBusy(true);
    try {
      const { error } = await window._sb.auth.updateUser({ password: newPass });
      if (error) throw error; setRecovery(false); setNewPass(""); setAuthNotice("");
      try { window.history.replaceState(null, "", window.location.pathname); } catch (x) {}
    } catch (err) { setAuthError(err.message || "Could not update the password."); }
    setAuthBusy(false);
  };
  const handleSignOut = async () => { if (!window._sb) return; await window._sb.auth.signOut(); setUser(null); };

  // ---- cloud sync: pull -> merge (newest edit per day wins) -> push ----
  const timer = useRef(null);
  const busy = useRef(false);
  const commit = doc => { Dref.current = doc; setD(doc); saveLocal(doc); };
  // dirty = this phone has edits the cloud hasn't got yet (survives closing the app)
  const dirty = useRef((() => { try { return localStorage.getItem("recomp:dirty") === "1"; } catch (e) { return true; } })());
  const setDirty = v => { dirty.current = v; try { v ? localStorage.setItem("recomp:dirty", "1") : localStorage.removeItem("recomp:dirty"); } catch (e) {} };
  const lastWrite = () => { try { return localStorage.getItem("recomp:lastWrite"); } catch (e) { return null; } };
  const setLastWrite = v => { try { v ? localStorage.setItem("recomp:lastWrite", v) : localStorage.removeItem("recomp:lastWrite"); } catch (e) {} };
  const sync = async () => {
    if (!window._sb || !window._SB_ROW_ID) return;
    if (busy.current) { clearTimeout(timer.current); timer.current = setTimeout(sync, 600); return; }
    busy.current = true; setSyncState("syncing");
    try {
      // Fast path: ask only "when was the cloud copy last written?" (a few bytes).
      // If it's still our own last write, nothing changed elsewhere → no need to download the whole log.
      const lw = lastWrite();
      if (lw) {
        const { data: h, error: he } = await window._sb.from("logs").select("updated_at").eq("user_id", window._SB_ROW_ID).maybeSingle();
        if (!he && h && h.updated_at === lw) {
          if (!dirty.current) { setSyncState("synced"); setLastSync(new Date()); busy.current = false; return; }
          // write only if the cloud is still exactly our last write (another device can't be overwritten)
          const doc = Dref.current;
          const { data: u, error: ue } = await window._sb.from("logs").update({ payload: doc, updated_at: new Date().toISOString() }).eq("user_id", window._SB_ROW_ID).eq("updated_at", lw).select("updated_at");
          if (!ue && u && u.length) { setLastWrite(u[0].updated_at); if (Dref.current === doc) setDirty(false); setSyncState("synced"); setLastSync(new Date()); busy.current = false; return; }
        }
      }
      // Full path (first sync on this phone, or the cloud changed elsewhere): download, merge, upload
      const { data, error } = await window._sb.from("logs").select("payload,updated_at").eq("user_id", window._SB_ROW_ID).maybeSingle();
      if (error) throw error;
      const cloudRaw = data && data.payload;
      const cloud = upgrade(cloudRaw);
      const merged = mergeDocs(Dref.current, cloud);
      commit(merged); clearOldLocal();
      if (!cloudRaw || JSON.stringify(cloudRaw) !== JSON.stringify(merged)) {
        const { data: w, error: e2 } = await window._sb.from("logs").upsert({ user_id: window._SB_ROW_ID, payload: merged, updated_at: new Date().toISOString() }).select("updated_at");
        if (e2) throw e2;
        setLastWrite(w && w[0] ? w[0].updated_at : null);
      } else setLastWrite(data ? data.updated_at : null);
      if (Dref.current === merged) setDirty(false);
      setSyncState("synced"); setLastSync(new Date());
    } catch (e) { setSyncState("error"); }
    busy.current = false;
  };
  useEffect(() => { if (user) sync(); }, [user]);
  useEffect(() => {
    // visible → catch up; hidden → push pending edits now instead of waiting
    const onVis = () => { if (!user) return; if (document.visibilityState === "visible") sync(); else if (dirty.current) { clearTimeout(timer.current); sync(); } };
    document.addEventListener("visibilitychange", onVis); return () => document.removeEventListener("visibilitychange", onVis);
  }, [user]);

  // ---- store update: every edit saves locally, then syncs after a short pause ----
  const apply = fn => {
    commit(fn(Dref.current)); setDirty(true);
    if (window._sb && user) { clearTimeout(timer.current); timer.current = setTimeout(sync, 800); }
  };

  // ---- settings & phase ----
  const S = migrateSettings({ ...DEFAULT_SETTINGS, ...((D.settings || {}).planV === PLAN_V ? D.settings : {}) });
  // ---- phase timeline: CUT → MAINTAIN → BULK, switched automatically by date ----
  const dws = dailyWeights(D);
  const avgW = (from, to) => { const v = dws.filter(p => p.date >= from && p.date <= to).map(p => p.kg); return v.length ? Math.round(avg(v) * 10) / 10 : null; };
  const lastWaist = before => { const m = measurementList(D).filter(x => x.waist && x.date <= before); return m.length ? m[m.length - 1].waist : null; };
  // CUT → RAMADAN (gentle cut) → [MINI-CUT until waist ≤ goal] → MAINTAIN → BULK
  const ramStart = S.ramadanStart, ramEnd = S.ramadanEnd, eid = addDays(ramEnd, 1);
  const cutEnd = addDays(ramStart, -1);
  const waistsAll = measurementList(D).filter(x => x.waist && x.date >= S.start);
  const latestWaist = waistsAll.length ? num(waistsAll[waistsAll.length - 1].waist) : null;
  const passM = waistsAll.find(x => num(x.waist) <= S.waistGoal);
  let miniEnd = null, bridgeStart = eid;
  if (passM && passM.date >= eid) { miniEnd = passM.date; bridgeStart = addDays(passM.date, 1); }
  else if (!passM && today >= eid) { miniEnd = addDays(today, 6 - ((dowOf(today) + 1) % 7)); bridgeStart = addDays(miniEnd, 1); } // rolls week by week
  const gate = { passed: !!passM, waist: latestWaist, goal: S.waistGoal };
  const bridgeEnd = addDays(bridgeStart, S.bridgeWeeks * 7 - 1);
  const bulkStart = addDays(bridgeEnd, 1), bulkEnd = addDays(bulkStart, S.bulkWeeks * 7 - 1);
  // maintenance calories measured from the last 4 weeks of the cut: avg intake − (weekly change × 7,700 / 7)
  const measuredTDEE = (() => {
    const to = today < cutEnd ? today : cutEnd, from = addDays(to, -27);
    const kc = daysIn(D, from, to).map(d => D.days[d].kcal).filter(v => v > 800);
    const pts = dws.filter(p => p.date >= from && p.date <= to);
    if (kc.length < 14 || pts.length < 10) return null;
    const t = avg(kc) - (slopePerWeek(pts) * 7700) / 7;
    return Math.round(Math.min(3400, Math.max(1800, t)) / 50) * 50;
  })();
  const TL = { cutStart: S.start, cutEnd, ramStart, ramEnd, eid, miniEnd, bridgeStart, bridgeEnd, bulkStart, bulkEnd, measuredTDEE, gate };
  const phaseId = today <= cutEnd ? "cut" : today <= ramEnd ? "ramadan" : miniEnd && today <= miniEnd ? "minicut" : today <= bridgeEnd ? "bridge" : "bulk";
  const maint = measuredTDEE || PHASES.bridge.kcalBase;
  const pStart = { cut: S.start, ramadan: ramStart, minicut: eid, bridge: bridgeStart, bulk: bulkStart }[phaseId];
  const phaseEnd = { cut: cutEnd, ramadan: ramEnd, minicut: miniEnd, bridge: bridgeEnd, bulk: bulkEnd }[phaseId];
  const wk0 = addDays(pStart, -((dowOf(pStart) + 1) % 7)); // weeks run Sat → Fri
  const nWeeks = Math.max(1, Math.round((diffDays(wk0, phaseEnd) + 1) / 7));
  const ph0 = phaseId === "cut" ? { ...PHASES.cut, weeks: nWeeks }
    : phaseId === "ramadan" ? { ...PHASES.ramadan, weeks: nWeeks }
    : phaseId === "minicut" ? { ...PHASES.cut, id: "minicut", name: "MINI-CUT", color: "#22d3ee", weeks: nWeeks, deload: [], mult: () => 1, blurb: `Your waist isn't at ${S.waistGoal} cm yet, so the cut continues week by week after Eid. The bulk starts 2 weeks after a Saturday waist of ${S.waistGoal} cm or less.` }
    : phaseId === "bridge" ? { ...PHASES.bridge, weeks: S.bridgeWeeks, kcalBase: maint, kcalFri: maint }
    : { ...PHASES.bulk, weeks: S.bulkWeeks, kcalBase: maint + 275, kcalFri: maint + 475 };
  const ph = { ...ph0, deload: ((S.deload || {})[phaseId]) || ph0.deload }; // deload weeks editable in Phase controls
  // P = the current phase's start/goal numbers (cut uses your settings; later phases use your real data)
  const P = phaseId === "cut" ? { start: S.start, startWeight: S.startWeight, goalWeight: S.goalWeight, waistBase: S.waistBase, waistGoal: S.waistGoal }
    : (() => {
      const start = pStart;
      const sw = avgW(addDays(start, -7), addDays(start, -1)) || (dws.length ? dws[dws.length - 1].kg : S.goalWeight);
      const wb = lastWaist(start) || S.waistGoal;
      if (phaseId === "ramadan" || phaseId === "minicut") return { start, startWeight: sw, goalWeight: S.goalWeight, waistBase: wb, waistGoal: S.waistGoal };
      return phaseId === "bridge" ? { start, startWeight: sw, goalWeight: sw, waistBase: wb, waistGoal: wb }
        : { start, startWeight: sw, goalWeight: Math.round((sw + S.bulkWeeks * 0.3) * 10) / 10, waistBase: wb, waistGoal: Math.round((wb + 2) * 10) / 10 };
    })();
  // G = the goal the Progress tab tracks: the whole fat-loss block (cut + Ramadan + any mini-cut) until the bulk
  const fatLoss = ["cut", "ramadan", "minicut"].includes(phaseId);
  const G = fatLoss ? { start: S.start, startWeight: S.startWeight, goalWeight: S.goalWeight, waistBase: S.waistBase, waistGoal: S.waistGoal, end: miniEnd || ramEnd, loss: true }
    : { ...P, end: phaseEnd, loss: false };
  // Weeks run Sat → Fri (same as the Today strip and the refeed week). Week 1 = the Sat–Fri week containing the phase start.
  const rawWeek = today < P.start ? 0 : Math.floor(diffDays(wk0, today) / 7) + 1;
  const phaseWeek = today <= phaseEnd ? Math.min(rawWeek, ph.weeks) : rawWeek; // the last few days of a phase stay in its final week
  const isDeload = ph.deload.includes(phaseWeek);
  const wasDeload = d => d >= P.start && ph.deload.includes(Math.floor(diffDays(wk0, d) / 7) + 1); // same phase
  // ---- notifications ----
  const [pushSt, setPushSt] = useState("off");
  PUSH.on = pushSt === "on"; PUSH.rest = (S.notif || {}).rest !== false;
  const monthlyDates = []; for (let d = wk0; d <= phaseEnd; d = addDays(d, 28)) if (d >= today) monthlyDates.push(d);
  // what the server needs to decide reminders (it never downloads your whole log)
  const pushStatusFor = d => { const dl = (D.days || {})[d] || {}, ms = Object.values(D.measurements || {}).filter(m => m && m.date === d);
    return { w: dl.weight != null, k: dl.kcal != null, p: dl.protein != null, s: dl.steps != null, z: dl.sleep != null, wa: ms.some(m => m.waist != null), ar: ms.some(m => m.rarm != null) }; };
  const pushMeta = { monthly: monthlyDates, wake: wakeOf(S), notif: S.notif || {}, status: { [today]: pushStatusFor(today), [addDays(today, -1)]: pushStatusFor(addDays(today, -1)) } };
  const pushMetaKey = JSON.stringify(pushMeta);
  useEffect(() => { swReady(); }, []);
  // on open: check / renew the subscription (also re-subscribes silently if notifications are allowed)
  const [pushFail, setPushFail] = useState(null);
  useEffect(() => { if (!user) return; pushStatus().then(st => {
    if (st === "on" || (st === "off" && pushSupported() && Notification.permission === "granted")) refreshSub(pushMeta, true).then(r => { setPushSt(r || st); setPushFail(window._pushFail || null); });
    else setPushSt(st);
  }); }, [user && user.id]);
  // after you log something, send the small status update right away (short debounce for fast typing)
  const metaRef = useRef(pushMeta); metaRef.current = pushMeta;
  const restRef = useRef(rest); restRef.current = rest;
  const sentKey = useRef("");
  const flushMeta = () => { if (!PUSH.on) return; const k = JSON.stringify(metaRef.current); if (k === sentKey.current) return; sentKey.current = k; refreshSub(metaRef.current, false); };
  useEffect(() => { if (!user || pushSt !== "on") return; const t = setTimeout(flushMeta, 300); return () => clearTimeout(t); }, [pushMetaKey, pushSt]);
  // app going to the background: send any pending status now, and make sure a running rest still has its lock-screen alert
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      const k = JSON.stringify(metaRef.current); if (k !== sentKey.current && saveMetaKeepalive(metaRef.current)) sentKey.current = k; else flushMeta();
      const r = restRef.current; if (r && r.body && r.end > Date.now()) pushRestKeepalive(r);
    };
    document.addEventListener("visibilitychange", onHide); window.addEventListener("pagehide", onHide);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide); };
  }, []);
  // rest alert couldn't be scheduled (no signal): retry every 8 s and when the phone comes back online
  useEffect(() => {
    if (restPush !== "fail" || !rest || !rest.body) return;
    const retry = () => { const r = restRef.current; if (r && r.body && r.end - 3000 > Date.now()) schedule(r); };
    const t = setInterval(retry, 8000); window.addEventListener("online", retry);
    return () => { clearInterval(t); window.removeEventListener("online", retry); };
  }, [restPush, rest && rest.end]);
  // tapping a notification opens the right place
  const goTo = g => { if (!g) return; setView("today"); setSelDate(null); window.scrollTo(0, 0);
    setTimeout(() => { const el = document.querySelector('[data-go="' + g + '"]') || document.querySelector('[data-go="weight"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 350); };
  useEffect(() => {
    try { const g = new URLSearchParams(location.search).get("go"); if (g) { goTo(g); history.replaceState(null, "", location.pathname); } } catch (e) {}
    const onMsg = e => { if (e.data && e.data.go) goTo(e.data.go); };
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", onMsg);
    return () => { if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("message", onMsg); };
  }, []);
  const [pushMsg, setPushMsg] = useState("");
  const flash = (m, ms) => { setPushMsg(m); clearTimeout(window._pushMsgT); if (ms) window._pushMsgT = setTimeout(() => setPushMsg(""), ms); };
  const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error("timed out")), ms))]);
  const turnPushOn = () => { flash("Turning on…"); enablePush(pushMeta).then(st => { setPushSt(st); flash(st === "on" ? "On ✓ saved to your account" : st === "error" ? "Couldn't save: " + (window._pushErr || "unknown error") : "", 8000); }).catch(e => { setPushSt("error"); flash("Couldn't turn on: " + (e && e.message || e), 12000); }); };
  const turnPushOff = () => { flash("Turning off…"); withTimeout(disablePush(), 6000).then(st => { setPushSt(st); flash("Off", 4000); }).catch(e => { setPushSt("off"); flash("Turned off here (" + (e && e.message || e) + ")", 8000); }); };
  const testPush = () => {
    if (!window._sb || !window._SB_ROW_ID) { flash("Not signed in", 6000); return; }
    flash("Sending…");
    // supabase queries only run when awaited / .then'd
    window._sb.from("rest_timers").upsert({ user_id: window._SB_ROW_ID, due_at: new Date(Date.now() + 15000).toISOString(), title: "🧠 Enough Brain Rot", body: "Test: this is how rest-over looks." })
      .then(({ error }) => flash(error ? "Test failed: " + error.message : "Test set ✓ lock your phone now (arrives in ~15–20 s)", 25000), e => flash("Test failed: " + (e && e.message || e), 12000));
  };
  const mult = phaseWeek < 1 ? 1 : ph.mult(phaseWeek); // deload = half the sets at normal loads
  const setsFor = ex => (isDeload ? Math.ceil(ex.s / 2) : ex.s);
  const phaseDone = phaseId === "bulk" && phaseWeek > ph.weeks;
  const cardioPlan = ph.cardio(Math.max(1, Math.min(phaseWeek, ph.weeks)));
  const weekStart = w => (w <= 1 ? P.start : addDays(wk0, (w - 1) * 7));
  const weekEnd = w => (w >= ph.weeks ? phaseEnd : addDays(wk0, w * 7 - 1));
  // Refeed (higher-calorie) day: one per Sat→Fri week. A day flagged "refeed" wins; otherwise the default weekday (Fri).
  // Independent of the training schedule.
  const weekDates = date => { const sat = addDays(date, -((dowOf(date) + 1) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(sat, i)); };
  const refeedOf = date => { const wk = weekDates(date); return wk.find(d => dayOf(D, d).refeed) || wk.find(d => dowOf(d) === S.refeedDow); };
  const isRefeed = date => ph.kcalFri !== ph.kcalBase && refeedOf(date) === date;
  const refeedMoved = date => !!dayOf(D, date).refeed;
  const kcalFor = date => (isRefeed(date) ? ph.kcalFri : ph.kcalBase); // bridge: kcalFri = kcalBase (no refeed)
  const weekCardioTarget = Math.round(cardioPlan.park * 2 + cardioPlan.lift * 4);
  const recentW = dws.filter(p => p.date >= addDays(P.start, -14));
  const latestKg = recentW.length ? recentW[recentW.length - 1].kg : P.startWeight;

  // ---- actions (all write to the day being logged: today, or a past day opened with "Log this day") ----
  const setSet = (exId, nSets, si, patch) => apply(d => setLiftSet(d, logRef.current, exId, nSets, si, patch));
  const setsOn = (date, exId) => ((dayOf(D, date).lifts || {})[exId] || []);
  const setDaily = (field, val) => apply(d => setDayField(d, logRef.current, field, val));
  const logWalk = w => apply(d => addWalk(d, logRef.current, w));
  const removeWalk = (date, i) => apply(d => delWalk(d, date, i));
  const setWeightOn = (date, kg) => apply(d => setDayField(d, date, "weight", kg));
  const moveWeight = (from, to) => apply(d => { const kg = dayOf(d, from).weight; return setDayField(setDayField(d, from, "weight", null), to, "weight", kg); });
  const newMeasurement = () => {
    const last = measurementList(Dref.current).slice(-1)[0]; const m = { date: riyadhDateStr() };
    MEASURES.forEach(ms => { m[ms.key] = last && last[ms.key] != null ? last[ms.key] : null; });
    apply(d => putMeasurement(d, "m-" + Date.now().toString(36), m));
  };
  const setWaistOn = (date, val) => apply(d => { const ex = measurementList(d).find(m => m.date === date); return putMeasurement(d, ex ? ex.id : "m-" + date, ex ? { waist: val } : { date, waist: val }); });
  const editMeasurement = (id, field, val) => apply(d => putMeasurement(d, id, { [field]: val }));
  const deleteMeasurement = id => apply(d => putMeasurement(d, id, { deleted: true }));
  const swapDays = (d1, d2) => apply(d => {
    OVERRIDES = swapMap(d); const k1 = schedFor(d1), k2 = schedFor(d2); const x = satOf(d1) !== satOf(d2);
    const s1 = k2 === baseSched(d1) ? null : { k: k2, ...(x ? { with: d2 } : {}) }, s2 = k1 === baseSched(d2) ? null : { k: k1, ...(x ? { with: d1 } : {}) };
    return setSwap(setSwap(d, d1, s1), d2, s2);
  });
  const restoreSwaps = snap => apply(d => snap.reduce((n, [x, s]) => setSwap(n, x, s || null), d));
  const setRefeed = date => apply(d => { let n = d; weekDates(date).forEach(x => { if (dayOf(n, x).refeed) n = setDayField(n, x, "refeed", undefined); }); return dowOf(date) === S.refeedDow ? n : setDayField(n, date, "refeed", true); });
  const resetRefeed = date => apply(d => { let n = d; weekDates(date).forEach(x => { if (dayOf(n, x).refeed) n = setDayField(n, x, "refeed", undefined); }); return n; });
  // one-day exercise alternative (stored on the day: subs[plannedId] = altId)
  const setSub = (origId, altId) => apply(d => editDay(d, logRef.current, x => { const subs = { ...(x.subs || {}) }; if (altId) subs[origId] = altId; else delete subs[origId]; return { ...x, subs: Object.keys(subs).length ? subs : undefined }; }));
  const exListFor = (dayKey, date) => { const subs = dayOf(D, date).subs || {}; return exFor(dayKey, phaseId).map(e => subs[e.id] ? { ...e, ...altDef(subs[e.id]), id: subs[e.id], orig: e, start: undefined } : e); };
  const dismissMissed = date => apply(d => setDayField(d, date, "missedOk", true));
  // back to plan, but trained (locked) days keep their workout; the rest of the week gets what's left
  const resetWeek = (dates, locked = []) => apply(d => { let n = d; OVERRIDES = swapMap(n);
    const lk = new Set(locked.filter(x => dates.includes(x))), free = dates.filter(x => !lk.has(x));
    const give = resetPlan(dates, [...lk]);
    const out = new Set(); free.forEach(x => { const s = dayOf(n, x).swap; if (s && s.with && !dates.includes(s.with)) out.add(s.with); });
    Object.keys(n.days || {}).forEach(x => { const s = n.days[x].swap; if (s && s.with && free.includes(s.with) && !dates.includes(x)) out.add(x); });
    out.forEach(x => { if (dayOf(n, x).swap) n = setSwap(n, x, null); });
    free.forEach(x => { const k = give[x]; n = setSwap(n, x, k === baseSched(x) ? null : { k }); });
    dates.forEach(x => { if (dayOf(n, x).refeed) n = setDayField(n, x, "refeed", undefined); }); return n; });
  // optional comments, exported with your data
  // how the last set felt: "e" easy · "r" right · "h" grinder — tunes the next target
  const setWarm = (exId, n, si, patch) => apply(d => setWarmSet(d, logRef.current, exId, n, si, patch));
  const setMonthly = (date, patch) => apply(d => { const ex = measurementList(d).find(m => m.date === date); return putMeasurement(d, ex ? ex.id : "m-" + date, ex ? patch : { date, ...patch }); });
  const setEffort = (exId, v) => apply(d => editDay(d, logRef.current, x => { const m = { ...(x.effort || {}) }; if (v) m[exId] = v; else delete m[exId]; return { ...x, effort: Object.keys(m).length ? m : undefined }; }));
  const setNote = text => apply(d => setDayField(d, logRef.current, "note", text && text.length ? text : undefined));
  const setExNote = (exId, text) => apply(d => editDay(d, logRef.current, x => { const m = { ...(x.exNotes || {}) }; if (text && text.length) m[exId] = text; else delete m[exId]; return { ...x, exNotes: Object.keys(m).length ? m : undefined }; }));
  // 📌 "next time" weight for an exercise; overrides the automatic target until a newer session is logged
  const pinFor = id => { const p = ((S.pins || {})[id]); if (p) return p; return COACH_PINS.w[id] != null ? { w: COACH_PINS.w[id], date: COACH_PINS.date, coach: true } : null; };
  const setPin = (id, w) => apply(d => { const cur = d.settings || {}; const pins = { ...(cur.pins || {}) }; pins[id] = w == null ? { w: null, date: riyadhDateStr() } : { w, date: riyadhDateStr() }; return putSettings(d, { ...DEFAULT_SETTINGS, ...(cur.planV === PLAN_V ? cur : {}), pins, planV: PLAN_V }); });
  const saveSettings = patch => apply(d => { const cur = d.settings || {}; return putSettings(d, { ...migrateSettings({ ...DEFAULT_SETTINGS, ...(cur.planV === PLAN_V ? cur : {}) }), ...patch, planV: PLAN_V }); });

  const A = { wasDeload, restPush, pushSt, pushMsg, pushFail, turnPushOn, turnPushOff, testPush, setMonthly, setWarm, setEffort, rest, setRest, startRest, signOut: window._sb && user ? handleSignOut : null, planSheet, setPlanSheet, G, fatLoss, pinFor, setPin, setSub, exListFor, dismissMissed, resetWeek, setNote, setExNote, P, TL, phaseId, resetRefeed, isRefeed, refeedOf, refeedMoved, setRefeed, setWaistOn, swapDays, restoreSwaps, setSet, setsOn, setDaily, logWalk, removeWalk, setWeightOn, moveWeight, newMeasurement, editMeasurement, deleteMeasurement, D, today, logDate, editDate, setEditDate, view, setView, selDate, setSelDate, openSec, toggleSec, S, ph, phaseWeek, isDeload, mult, setsFor, phaseDone, cardioPlan, weekStart, weekEnd, kcalFor, weekCardioTarget, dws, latestKg,
    saveSettings,
    syncState, lastSync, user, handleSignOut, tick };

  // ---- gates ----
  if (window._sb && !authChecked) return <div className="gate"><div className="mu">Loading…</div></div>;
  if (window._sb && authChecked && !user) {
    return (
      <div className="gate"><style>{CSS}</style>
        <div style={{ maxWidth: 360, width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: 26 }}>
            <div className="logo">RECOMP</div>
            <div className="mu" style={{ fontSize: 13, marginTop: 4 }}>{authMode === "signup" ? "Create your account" : "Sign in to your tracker"}</div>
          </div>
          <form onSubmit={handleAuth} className="card">
            <input className="field" type="email" required placeholder="Email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} autoComplete="email" />
            <input className="field" type="password" required minLength={6} placeholder="Password" value={authPassword} onChange={e => setAuthPassword(e.target.value)} autoComplete={authMode === "signup" ? "new-password" : "current-password"} />
            {authError && <div style={{ color: "var(--bad)", fontSize: 12, marginBottom: 10 }}>{authError}</div>}
            {authNotice && <div style={{ color: "var(--wk)", fontSize: 12, marginBottom: 10 }}>{authNotice}</div>}
            <button className="btn primary" style={{ width: "100%" }} type="submit" disabled={authBusy}>{authBusy ? "Please wait…" : authMode === "signup" ? "Sign up" : "Sign in"}</button>
          </form>
          {authMode === "signin" && <div style={{ textAlign: "center", marginTop: 12, fontSize: 12 }}><a className="lnk" onClick={forgot}>Forgot password?</a></div>}
          <div style={{ textAlign: "center", marginTop: 14, fontSize: 12 }} className="mu">
            {authMode === "signup" ? <span>Have an account? <a className="lnk" onClick={() => { setAuthMode("signin"); setAuthError(""); }}>Sign in</a></span>
              : <span>New here? <a className="lnk" onClick={() => { setAuthMode("signup"); setAuthError(""); }}>Create an account</a></span>}
          </div>
        </div>
      </div>
    );
  }

  if (window._sb && user && recovery) {
    return (
      <div className="gate"><style>{CSS}</style>
        <div style={{ maxWidth: 360, width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: 26 }}><div className="logo">RECOMP</div><div className="mu" style={{ fontSize: 13, marginTop: 4 }}>Choose a new password</div></div>
          <form onSubmit={saveNewPass} className="card">
            <input className="field" type="password" required minLength={6} placeholder="New password (6+ characters)" value={newPass} onChange={e => setNewPass(e.target.value)} autoComplete="new-password" />
            {authError && <div style={{ color: "var(--bad)", fontSize: 12, marginBottom: 10 }}>{authError}</div>}
            <button className="btn primary" style={{ width: "100%" }} type="submit" disabled={authBusy}>{authBusy ? "Please wait…" : "Save password"}</button>
          </form>
        </div>
      </div>
    );
  }

  const sy = { local: ["#6b7280", "Local only"], syncing: ["#eab308", "Syncing…"], synced: ["#22c55e", "Synced"], error: ["#f87171", "Sync error"] };
  const [sc, st] = window._sb ? sy[syncState] : ["#6b7280", "Local only"];

  return (
    <Ctx.Provider value={A}>
      <div className={"app" + (rest ? " hasrest" : "")} style={{ "--acc": ph.color }}>
        <style>{CSS}</style>
        <header className="top">
          <div className="topin">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="logo sm">RECOMP</div>
              <span className="chip" style={{ "--c": ph.color }}>{ph.name}{phaseWeek >= 1 && !phaseDone ? ` · WK ${phaseWeek}/${ph.weeks}` : phaseWeek === 0 ? " · STARTS " + fmtD(P.start).toUpperCase() : " · DONE"}</span>
              {isDeload && <span className="chip" style={{ "--c": "var(--lo)" }}>DELOAD</span>}
              <span title={st} style={{ marginLeft: "auto" }} className="dot"><span className="dot" style={{ background: sc, width: 8, height: 8 }} /></span>
              <button className="gear" title="Settings" onClick={() => setPlanSheet(true)}><svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg></button>
            </div>
          </div>
        </header>
        <main className="main">
          {view === "today" && <TodayScreen />}
          {rest && <RestTimer />}
          {view === "week" && <WeekScreen />}
          {view === "progress" && <ProgressScreen />}
          {view === "plan" && <PlanScreen />}
        </main>
        {planSheet && <SettingsSheet />}
        <nav className="tabbar">
          {[["today", "Today"], ["week", "Week"], ["progress", "Progress"], ["plan", "Plan"]].map(([k, l]) => (
            <button key={k} className={"tab" + (view === k ? " on" : "")} onClick={() => { setView(k); if (k === "today") setSelDate(null); window.scrollTo(0, 0); }}>{ICONS[k]}{l}</button>
          ))}
        </nav>
      </div>
    </Ctx.Provider>
  );
}


