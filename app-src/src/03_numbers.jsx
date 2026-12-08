// ---------- numbers ----------
const num = v => { const x = parseFloat(String(v).replace(",", ".")); return isNaN(x) ? null : x; };
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const stepFor = w => (w < 15 ? 1.25 : 2.5);
const roundTo = (v, st) => Math.round(v / st) * st;
const fmtKg = v => (Math.round(v * 100) / 100).toString();
const walkKcal = (kg, speed, incl, min) => {
  const sp = Math.min(Math.max(num(speed) || 5, 2), 7.5) * 1000 / 60; // m/min
  const g = (num(incl) || 0) / 100;
  const vo2 = 0.1 * sp + 1.8 * sp * g; // net ml/kg/min above rest (ACSM walking)
  return Math.round(vo2 * kg / 1000 * 5 * (num(min) || 0));
};

