// ============================================================
// RECOMP v5 — Cut phase (Oct 2026) → Bulk phase
// ============================================================
const { useState, useEffect, useRef, useContext, createContext } = React;
const Ctx = createContext(null);

// ---------- dates (Riyadh, GMT+3) ----------
const RIYADH_OFFSET_MIN = 180;
const nowRiyadh = () => { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + RIYADH_OFFSET_MIN) * 60000); };
const P2 = n => String(n).padStart(2, "0");
// "My day ends at" (default 6:00 am): before that time the app still counts it as the previous day,
// so a 1 am session logs to yesterday. Cached locally so the date is right before settings load.
const DAY_END_KEY = "recomp:dayEnd";
const dayEndMin = () => { try { const v = localStorage.getItem(DAY_END_KEY); if (v && /^\d\d:\d\d$/.test(v)) { const [h, m] = v.split(":").map(Number); return h * 60 + m; } } catch (e) {} return 360; };
const riyadhDateStr = () => { const d = new Date(nowRiyadh().getTime() - dayEndMin() * 60000); return `${d.getFullYear()}-${P2(d.getMonth() + 1)}-${P2(d.getDate())}`; };
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DAY_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const U = s => new Date(s + "T00:00:00Z");
const addDays = (s, n) => { const d = U(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diffDays = (a, b) => Math.round((U(b) - U(a)) / 864e5);
const dowOf = s => U(s).getUTCDay();
const fmtD = s => { const d = U(s); return d.getUTCDate() + " " + MON[d.getUTCMonth()]; };
const fmtDL = s => DAY_SHORT[dowOf(s)] + " " + fmtD(s);

