// ============================================================
// UI atoms
// ============================================================
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bebas+Neue&display=swap');
:root{--bg:#0a0c10;--card:#13161d;--card2:#1a1e27;--line:#222837;--tx:#eef0f4;--mu:#8b93a3;--dim:#5a6272;--acc:#2dd4bf;--up:#a78bfa;--lo:#fbbf24;--wk:#34d399;--rf:#fb7185;--bad:#f87171;--ok:#34d399}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{background:var(--bg)}
body{font-family:Inter,system-ui,sans-serif;color:var(--tx)}
.app{min-height:100vh;background:var(--bg);padding-bottom:calc(84px + env(safe-area-inset-bottom))}.app.hasrest{padding-bottom:calc(150px + env(safe-area-inset-bottom))}
.gate{min-height:100vh;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px;color:var(--tx);font-family:Inter,system-ui,sans-serif}
.logo{font-family:'Bebas Neue',sans-serif;letter-spacing:3px;font-size:36px;color:var(--acc)}.logo.sm{font-size:22px}
.top{position:sticky;top:0;z-index:20;background:rgba(10,12,16,.92);backdrop-filter:blur(10px)}
.topin{max-width:480px;margin:0 auto;padding:14px 16px 8px}
.phasechip{background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--acc);border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);border-radius:999px;padding:2px 10px;font-size:10px;font-weight:700;letter-spacing:.8px;white-space:nowrap}
.dot{width:7px;height:7px;border-radius:50%;display:inline-block}
.ghost{background:transparent;border:1px solid var(--line);color:var(--mu);border-radius:8px;padding:3px 9px;font-size:10px;cursor:pointer;font-family:inherit}
.main{max-width:480px;margin:0 auto;padding:6px 16px 20px;display:flex;flex-direction:column;gap:8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
.card.flat{padding:0;overflow:hidden}
.h{font-family:'Bebas Neue',sans-serif;letter-spacing:1.5px;font-size:20px;line-height:1}
.mu{color:var(--mu)} .dim{color:var(--dim)}
.sechead{display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;user-select:none}
.sechead .chev{color:var(--dim);font-size:16px;transition:transform .2s}
.sectitle{font-size:14px;font-weight:600}
.secbody{padding:2px 16px 16px}
.field{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:10px;color:var(--tx);padding:12px 14px;font-size:16px;font-family:inherit;margin-bottom:12px}
.field:focus,.num-input:focus{outline:none;border-color:var(--acc)}
.num-input{background:var(--bg);border:1px solid var(--line);border-radius:10px;color:var(--tx);padding:9px 6px;font-size:16px;width:100%;text-align:center;font-family:inherit;-moz-appearance:textfield}
.num-input::-webkit-outer-spin-button,.num-input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
input[type=date].field,input[type=time].field{-webkit-appearance:none;appearance:none;min-width:0;max-width:100%;display:block;font-size:15px;padding:10px 10px;min-height:44px}
input[type=date]::-webkit-date-and-time-value{text-align:left}
.num-input::placeholder{color:#4a5160}
.num-input.sm{padding:6px 4px;font-size:15px}
.btn{border:1px solid var(--line);background:var(--card2);color:var(--tx);border-radius:10px;padding:10px 14px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
.btn.primary{background:var(--acc);color:#04201c;border-color:var(--acc)}
.btn.sm{padding:6px 10px;font-size:12px}
.btn:disabled{opacity:.5}
.lnk{color:var(--acc);text-decoration:underline;cursor:pointer}
.tabbar{position:fixed;left:0;right:0;bottom:0;z-index:30;background:rgba(14,17,24,.96);backdrop-filter:blur(12px);border-top:1px solid var(--line);display:flex;justify-content:center;padding:6px 8px calc(6px + env(safe-area-inset-bottom))}
.tabbar .tab{flex:1;max-width:140px;border:none;background:transparent;color:var(--dim);display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:600;padding:6px 0;border-radius:10px;cursor:pointer;font-family:inherit}
.tabbar .tab svg{width:22px;height:22px}
.tabbar .tab.on{color:var(--acc)}
.pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:10px;font-weight:700;letter-spacing:.6px}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:13px}
.row:last-child{border-bottom:none}
.daystrip{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.daybtn{border:1px solid var(--line);background:var(--card);border-radius:12px;padding:7px 0;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;color:var(--mu);font-family:inherit;position:relative}
.daybtn .dn{font-size:10px;font-weight:700}.daybtn .dd{font-size:15px;font-weight:700;color:var(--tx)}.daybtn .dk{font-size:8px;font-weight:700;letter-spacing:.3px}
.setgrid{display:grid;grid-template-columns:34px 1fr 1fr 44px;gap:8px;align-items:center}
.chk{width:40px;height:40px;border-radius:50%;border:2px solid var(--line);background:transparent;color:transparent;font-size:18px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:inherit}
.chk.on{background:var(--acc);border-color:var(--acc);color:#04201c}
.bar{height:6px;background:var(--line);border-radius:4px;overflow:hidden}.bar>div{height:100%;border-radius:4px;transition:width .3s}
.todo{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}.todo:last-child{border-bottom:none}
.tick{width:22px;height:22px;border-radius:50%;border:2px solid var(--line);flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:transparent}
.tick.on{background:var(--ok);border-color:var(--ok);color:#04201c}
select.field,select.sel{background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:16px;font-family:inherit}
table.t{width:100%;border-collapse:collapse;font-size:12px}table.t td,table.t th{padding:8px 6px;border-bottom:1px solid var(--line);text-align:left}table.t th{color:var(--dim);font-size:10px;letter-spacing:.6px;font-weight:700}

.chip{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;letter-spacing:.6px;padding:3px 9px;border-radius:99px;background:color-mix(in srgb,var(--c,var(--acc)) 14%,transparent);color:var(--c,var(--acc));white-space:nowrap;border:none;font-family:inherit;cursor:default}
button.chip,a.chip{cursor:pointer}
.lbl{font-size:11px;font-weight:700;letter-spacing:1.2px;color:var(--dim);margin:14px 2px 0;display:flex;justify-content:space-between;align-items:baseline}
.setgrid.hot{outline:1.5px solid var(--c);outline-offset:4px;border-radius:12px}.setgrid.hot>span:first-child{color:var(--c)}
.ptag{font-size:10px;font-weight:700;letter-spacing:1px;color:var(--c);margin-bottom:3px}.rnd{display:flex;justify-content:space-between;font-size:11px;font-weight:700;letter-spacing:.6px;color:var(--mu);margin:0 2px 8px}
.pair .setgrid+.setgrid{margin-top:12px}.ptabs{display:flex;align-items:center;gap:6px;margin:14px 0 10px}.ptabs button{all:unset;cursor:pointer;font-size:12px;font-weight:600;padding:6px 12px;border-radius:99px;border:1px solid var(--line);color:var(--mu)}.ptabs button.on{border-color:var(--c);color:var(--c)}.ptabs a{margin-left:auto;font-size:12px;color:var(--mu);cursor:pointer;padding:6px 2px}
.gap{border-color:color-mix(in srgb,var(--lo) 40%,transparent);display:flex;align-items:center;gap:8px;font-size:13px}.gap>div{flex:1;min-width:0}
.water{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px}.water .wt{flex:1;min-width:0}.water .tt{justify-content:flex-start}
.water .wv{display:flex;align-items:baseline;gap:4px}.water .wv .num-input.bare{width:52px;flex:none}.water small{font-size:12px;color:var(--dim)}
.water .wbox{position:relative;width:96px}.water .wbox .num-input{width:100%;box-sizing:border-box;padding-right:30px}.water .wbox span{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;color:var(--dim);pointer-events:none}
.wplus{all:unset;box-sizing:border-box;cursor:pointer;width:44px;height:44px;border-radius:12px;background:#38bdf8;color:#04202e;font-size:24px;font-weight:700;text-align:center;line-height:42px;flex:none}.wplus:disabled{opacity:.35}
.tile.wb{position:relative;overflow:hidden}.water>i,.wb>i{position:absolute;left:0;bottom:0;height:3px;background:#38bdf8;transition:width .3s}
.wbar{height:4px;border-radius:9px;background:var(--line);overflow:hidden;margin:-2px 2px 2px}.wbar i{display:block;height:100%;border-radius:9px;background:var(--acc);transition:width .3s}
.lbl b{color:var(--mu);font-weight:600;letter-spacing:0;font-size:11px}
.hero{display:flex;align-items:center;gap:16px;padding:18px;border-radius:20px;background:linear-gradient(140deg,color-mix(in srgb,var(--c) 14%,transparent),var(--card) 60%);border:1px solid color-mix(in srgb,var(--c) 22%,transparent)}
.ring{width:74px;height:74px;flex-shrink:0;position:relative}.ring span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tile{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;min-width:0}
.tile .tt{font-size:11px;color:var(--mu);display:flex;justify-content:space-between;gap:6px}
.tile .tv{font-size:22px;font-weight:700;margin-top:4px;line-height:1.2}.tile .tv small{font-size:11px;color:var(--dim);font-weight:500}
.tile .ts{font-size:11px;color:var(--dim);margin-top:2px}
.tile.ok{border-color:color-mix(in srgb,var(--ok) 35%,transparent)}.tile.ok .tt::after{content:"✓";color:var(--ok);font-weight:700}
.tile .num-input.bare{all:unset;font-size:22px;font-weight:700;width:100%;margin-top:4px;display:block;color:var(--tx)}
.tile .num-input.bare::placeholder{color:var(--dim)}
.dstrip{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.dbt{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0;border-radius:12px;cursor:pointer;position:relative;background:none;border:none;color:var(--tx);font-family:inherit}
.dbt .n{font-size:10px;color:var(--dim);font-weight:600}.dbt .x{font-size:15px;font-weight:700}.dbt .k{font-size:11px;line-height:12px;height:12px;display:flex;align-items:center;gap:1px}.dbt .k b{font-size:9px;font-weight:700;color:var(--dim)}
.dbt.on{background:var(--card2)}.dbt.sh{outline:1px dashed var(--line);outline-offset:-2px}.dbt.lk{opacity:.4;cursor:default}.dbt.pk{outline:2px solid var(--acc);background:var(--card2)}.dbt.t .x{color:var(--acc)}
.dbt .mk{position:absolute;top:2px;right:4px;font-size:9px}.dbt .ml{position:absolute;top:3px;left:5px;font-size:9px;color:var(--lo)}
.exc{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.exh{display:flex;align-items:center;gap:12px;padding:13px 14px;cursor:pointer}
.exn{font-weight:600;font-size:14px}.ext{font-size:12px;margin-top:3px;font-weight:600}
.dots{margin-left:auto;display:flex;gap:4px;flex-shrink:0}.dots i{width:9px;height:9px;border-radius:50%;background:var(--line)}.dots i.f{background:var(--ok)}.dots i.bad{background:var(--bad)}.tile.bad:not(:focus-within){border-color:var(--bad)}.tile.bad:not(:focus-within) .tt::after{content:"! check";color:var(--bad);font-weight:700}
.exb{padding:0 14px 14px}
.mini{display:flex;gap:14px;flex-wrap:wrap;margin-top:4px;font-size:12px}.mini a{color:var(--mu);cursor:pointer}.mini a.on{color:var(--acc)}
.sub{background:var(--card2);border-radius:10px;padding:10px 12px;margin-top:10px;font-size:12px;line-height:1.6}
.wrow{display:flex;align-items:center;gap:12px}
.wico{width:40px;height:40px;border-radius:12px;background:color-mix(in srgb,var(--wk) 14%,transparent);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0}
.btn.go{background:var(--wk);border-color:var(--wk);color:#062b1e}
.big2{font-size:44px;font-weight:700;letter-spacing:-1px;line-height:1}
.note{font-size:12px;line-height:1.6;margin-top:8px}
.seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px;margin:6px 0 4px;position:sticky;top:58px;z-index:6}
.seg button{all:unset;text-align:center;padding:9px 0;border-radius:10px;font-size:12px;font-weight:600;color:var(--mu);cursor:pointer}
.seg button.on{background:var(--card2);color:var(--tx)}
.dbt.pday{background:var(--card);border:1px solid var(--line)}.dbt.pday.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,var(--card))}
.exrow{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px}.exrow:last-child{border:none}.exrow .mu{font-size:12px;white-space:nowrap}
.ri{width:30px;height:30px;border-radius:9px;background:var(--card2);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;font-weight:700}
.mealrow{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}.mealrow:last-child{border:none}
.phrow{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}.phrow:last-child{border:none}
.sheet{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;z-index:40}
.sheetin{background:var(--card);border-top-left-radius:22px;border-top-right-radius:22px;width:100%;max-width:480px;margin:0 auto;padding:10px 18px 34px;max-height:88vh;overflow:auto}
.grab{width:40px;height:4px;border-radius:2px;background:var(--line);margin:0 auto 12px}
.rest{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom));z-index:30;display:flex;align-items:center;gap:10px;background:var(--card2);border:1px solid var(--line);border-radius:99px;padding:8px 10px 8px 16px;box-shadow:0 8px 30px rgba(0,0,0,.5);font-variant-numeric:tabular-nums}
.rest.done{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 18%,var(--card2))}
.rest b{font-size:20px;min-width:52px}.rest .rn{font-size:11px;color:var(--mu);max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rest button{all:unset;cursor:pointer;font-size:12px;font-weight:700;color:var(--mu);padding:6px 9px;border-radius:99px;background:var(--card)}
.chk.sm{width:34px;height:34px;font-size:15px;justify-self:center}.setgrid.warm .num-input{opacity:.85}
.banner{border-radius:14px;padding:12px 14px;background:color-mix(in srgb,var(--lo) 10%,var(--card));border:1px solid color-mix(in srgb,var(--lo) 40%,transparent)}
.seg2{display:flex;gap:4px;background:var(--card2);border-radius:10px;padding:3px}
.seg2 button{all:unset;flex:1;text-align:center;font-size:11px;font-weight:600;padding:7px 0;border-radius:8px;color:var(--mu);cursor:pointer}.seg2 button.on{background:var(--card);color:var(--tx)}
.cdn{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.cdn div{background:var(--card2);border-radius:12px;padding:9px 4px;text-align:center}.cdn b{display:block;font-size:19px}.cdn span{font-size:10px;color:var(--dim);line-height:1.3;display:block}
.mrow{display:grid;grid-template-columns:86px 1fr 26px;align-items:center;gap:8px;font-size:12px;padding:3px 4px;border-radius:8px;cursor:pointer}.mrow.on{background:var(--card2)}
.mrow .tr{position:relative;height:10px;background:var(--card2);border-radius:5px}
.mrow .zone{position:absolute;top:0;bottom:0;left:50%;width:25%;background:color-mix(in srgb,var(--ok) 16%,transparent);border-left:1px dashed color-mix(in srgb,var(--ok) 50%,transparent);border-right:1px dashed color-mix(in srgb,var(--ok) 50%,transparent)}
.mrow .fill{position:absolute;top:2px;bottom:2px;left:0;border-radius:4px}.mrow b{text-align:right}
.cklist{display:flex;flex-direction:column;gap:7px;font-size:11px;flex:1;min-width:0}.cklist div{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cklist i{width:10px;height:10px;border-radius:3px;flex-shrink:0}.cklist span{color:var(--mu)}
.mealtiles{display:grid;gap:5px;margin-top:12px}.mealtiles div{background:var(--card2);border-radius:10px;padding:8px 2px;text-align:center;font-size:10px;color:var(--mu);cursor:pointer;border:1px solid transparent}
.mealtiles div.on{border-color:var(--acc)}.mealtiles b{display:block;font-size:14px;color:var(--tx)}.mealtiles span{font-size:15px}.mealtiles small{display:block;font-size:9px;color:var(--dim);margin-top:2px}
.mtab{width:100%;font-size:12px;border-collapse:collapse}.mtab td{padding:7px 0;text-align:right}.mtab td:first-child{text-align:left}.mtab thead td{font-size:10px;color:var(--dim);padding:2px 0}.mtab .tot td{border-top:1px solid var(--line);font-weight:700}
.rtiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.rtiles div{background:var(--card2);border-radius:14px;padding:10px 6px;text-align:center;cursor:pointer;border:1px solid transparent}
.rtiles div.on{border-color:var(--acc)}.rtiles .ri2{font-size:20px;display:block}.rtiles b{display:block;font-size:11px;margin-top:4px}.rtiles span{font-size:10px;color:var(--dim)}
.slbl{font-size:11px;font-weight:700;letter-spacing:1.2px;color:var(--dim);margin:16px 4px 6px}
.sgrp{background:var(--card2);border-radius:14px;overflow:hidden}
.srow{display:flex;align-items:center;gap:10px;padding:13px 14px;border-bottom:1px solid var(--line);font-size:14px;cursor:pointer}.sgrp>.srow:last-child{border-bottom:none}
.sic{width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;background:var(--card);flex-shrink:0;font-weight:700}
.sval{margin-left:auto;color:var(--mu);font-size:13px;text-align:right}.sval:not(.nochev):after{content:" ›";color:var(--dim);font-size:16px}.srow.on .sval:not(.nochev):after{content:" ⌄"}
.sed{padding:2px 14px 14px;border-bottom:1px solid var(--line)}.snote{font-size:11px;color:var(--dim);margin-top:6px;line-height:1.5}
.pvn{display:flex;gap:14px;align-items:center;font-size:11px;color:var(--mu);margin:2px 0 8px;flex-wrap:wrap}.pvn b{color:var(--tx)}.pvn i{display:inline-block;width:8px;height:8px;border-radius:50%;border:1.5px solid;margin-right:5px;vertical-align:0}.tgl{margin-left:auto;width:42px;height:24px;border-radius:99px;background:var(--line);position:relative;flex-shrink:0;transition:background .15s}.tgl::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.tgl.on{background:var(--ok)}.tgl.on::after{left:21px}.lanes{display:grid;grid-template-columns:76px 1fr 48px;column-gap:8px;row-gap:9px;align-items:center;font-size:12px}
.ltr{position:relative;height:24px;background:var(--card2);border-radius:7px}
.ltr i{position:absolute;top:0;bottom:0;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;font-style:normal;white-space:nowrap;overflow:hidden}
.lend{text-align:right;line-height:1.1}.lend span{display:block;font-size:9px;color:var(--dim)}.lend b{font-size:12px}
.lax{position:relative;height:14px;margin:4px 56px 0 84px;font-size:9px;color:var(--dim)}.lax span{position:absolute;transform:translateX(-50%);white-space:nowrap}
.lrules{margin-top:12px;display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--mu);line-height:1.5}.lrules div{display:flex;gap:6px}.lrules b{color:var(--tx)}
.monthly .tt{margin-bottom:8px;display:flex;justify-content:space-between}
.mchk{display:flex;align-items:center;gap:10px;font-size:13px;padding:6px 0;cursor:pointer}.mchk input{width:20px;height:20px;accent-color:var(--ok)}
.mrow2{display:grid;grid-template-columns:1fr 90px;align-items:center;font-size:13px;padding:4px 0}
.gear{width:32px;height:32px;border-radius:10px;background:var(--card);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--mu);padding:0}
`;

const Card = ({ children, style, className }) => <div className={"card " + (className || "")} style={style}>{children}</div>;
const H = ({ children, color, size, style }) => <div className="h" style={{ color: color || "var(--tx)", fontSize: size || 20, ...style }}>{children}</div>;

function Sec({ id, title, right, color, children, defaultOpen }) {
  const { openSec, toggleSec } = useContext(Ctx);
  const open = openSec[id] === undefined ? !!defaultOpen : openSec[id];
  return (
    <div className="card flat">
      <div className="sechead" onClick={() => toggleSec(id, open)}>
        <span className="sectitle">{tc(title)}</span>
        <span className="mu" style={{ marginLeft: "auto", fontSize: 12 }}>{right}</span>
        <span className="chev" style={{ transform: open ? "rotate(90deg)" : "none" }}>›</span>
      </div>
      {open && <div className="secbody">{children}</div>}
    </div>
  );
}

// numeric text input that keeps the iOS keyboard open
// value is a number (or null). Keeps what you type (e.g. "27.") while editing, saves the number.
function Num({ value, onChange, placeholder, dec, small, style, bare }) {
  const [txt, setTxt] = useState(value == null ? "" : String(value));
  useEffect(() => { if (num(txt) !== (value == null ? null : value)) setTxt(value == null ? "" : String(value)); }, [value]);
  return <input className={"num-input" + (small ? " sm" : "") + (bare ? " bare" : "")} type="text" inputMode={dec === false ? "numeric" : "decimal"} pattern={dec === false ? "[0-9]*" : "[0-9]*[.,]?[0-9]*"} placeholder={placeholder == null ? "—" : placeholder} value={txt}
    onChange={e => { const t = e.target.value.replace(",", "."); setTxt(t); onChange(t.trim() === "" ? null : num(t)); }} style={style} />;
}

function Stat({ label, value, unit, sub, color }) {
  return (
    <div style={{ flex: 1, minWidth: 0, background: "var(--card2)", borderRadius: 12, padding: "10px 12px" }}>
      <div className="dim" style={{ fontSize: 10, fontWeight: 700, letterSpacing: .6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color || "var(--tx)", lineHeight: 1.2 }}>{value}<span className="mu" style={{ fontSize: 11, fontWeight: 500 }}> {unit}</span></div>
      {sub && <div className="mu" style={{ fontSize: 11 }}>{sub}</div>}
    </div>
  );
}

function Bar({ pct, color }) { return <div className="bar"><div style={{ width: Math.max(0, Math.min(100, pct)) + "%", background: color || "var(--acc)" }} /></div>; }

// simple SVG line chart: series=[{pts:[[x,y]],color,dash,w,dots}]
function LineChart({ series, xmin, xmax, ymin, ymax, height, xlabels, unit }) {
  const W = 520, Ht = height || 170, pl = 34, pr = 8, pt = 10, pb = 22;
  const sx = x => pl + ((x - xmin) / (xmax - xmin || 1)) * (W - pl - pr);
  const sy = y => pt + (1 - (y - ymin) / (ymax - ymin || 1)) * (Ht - pt - pb);
  const ticks = 4; const ys = Array.from({ length: ticks + 1 }, (_, i) => ymin + ((ymax - ymin) * i) / ticks);
  return (
    <svg viewBox={`0 0 ${W} ${Ht}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {ys.map((y, i) => <g key={i}><line x1={pl} x2={W - pr} y1={sy(y)} y2={sy(y)} stroke="#232938" strokeWidth="1" /><text x={pl - 6} y={sy(y) + 4} fill="#5d6575" fontSize="10" textAnchor="end">{Math.round(y * 10) / 10}</text></g>)}
      {(xlabels || []).map((l, i) => <text key={i} x={sx(l[0])} y={Ht - 6} fill="#5d6575" fontSize="10" textAnchor={i === (xlabels.length - 1) ? "end" : i === 0 ? "start" : "middle"}>{l[1]}</text>)}
      {series.map((s, i) => s.pts.length > 0 && (
        <g key={i}>
          {s.pts.length > 1 && <polyline fill="none" stroke={s.color} strokeWidth={s.w || 2} strokeDasharray={s.dash || ""} strokeLinejoin="round" strokeLinecap="round" points={s.pts.map(p => sx(p[0]) + "," + sy(p[1])).join(" ")} />}
          {s.dots && s.pts.map((p, k) => <circle key={k} cx={sx(p[0])} cy={sy(p[1])} r={s.r || 2.5} fill={s.color} />)}
        </g>
      ))}
    </svg>
  );
}



// Title case for section names written in CAPS ("WEIGHT LOG" → "Weight log")
const tc = t => (typeof t === "string" && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t);
const Lbl = ({ children, right }) => <div className="lbl"><span>{children}</span>{right != null && <b>{right}</b>}</div>;
function Tile({ label, value, unit, sub, subColor, ok, children, style, onClick, bar, bad }) {
  return (
    <div className={"tile" + (bad ? " bad" : ok ? " ok" : "") + (bar != null ? " wb" : "")} style={style} onClick={onClick}>
      <div className="tt">{label}</div>
      {children || <div className="tv">{value}{unit && <small> {unit}</small>}</div>}
      {sub && <div className="ts" style={{ color: subColor }}>{sub}</div>}
      {bar != null && <i style={{ width: Math.min(100, bar) + "%" }} />}
    </div>
  );
}
function Ring({ pct, color }) {
  const c = 201, p = Math.max(0, Math.min(100, pct || 0));
  return (
    <div className="ring"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32" fill="none" stroke="#222837" strokeWidth="7" />
      <circle cx="37" cy="37" r="32" fill="none" stroke={color || "var(--acc)"} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} transform="rotate(-90 37 37)" style={{ transition: "stroke-dashoffset .4s" }} /></svg>
      <span>{Math.round(p)}%</span></div>
  );
}
const ICONS = {
  today: <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  week: <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  progress: <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></svg>,
  plan: <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10" /></svg>,
};

// ---------- rest timer ----------
let _ac = null;
const unlockBeep = () => { try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === "suspended") _ac.resume(); } catch (e) {} };
const beep = () => {
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  try { if (!_ac) return; [0, 0.25].forEach(t => { const o = _ac.createOscillator(), g = _ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(_ac.destination); g.gain.setValueAtTime(0.25, _ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, _ac.currentTime + t + 0.2); o.start(_ac.currentTime + t); o.stop(_ac.currentTime + t + 0.22); }); } catch (e) {}
};
// "75s" → 75 · "60–90s" → 75 · "2–3 min" → 150
const restSeconds = txt => { const n = String(txt || "").match(/\d+(\.\d+)?/g); if (!n) return 90; const v = n.reduce((a, b) => a + +b, 0) / n.length; return Math.round(/min/.test(txt) ? v * 60 : v); };
// ---------- gym time estimate ----------
// 3.5 s per rep (both sides for one-side moves) + plan rests + warm-ups + 1 min set-up per exercise + 5 min treadmill warm-up.
// Counts only what is still to do, so with nothing ticked it is the whole session.
const ONE_SIDE = ["cable_woodchop", "pallof_press"];
const setSeconds = ex => { const n = (String(ex.r).match(/\d+/g) || [10]).map(Number); const v = (n[0] + (n[1] || n[0])) / 2; return (/sec/.test(ex.r) ? v : v * 3.5) * (ONE_SIDE.includes(ex.id) ? 2 : 1); };
const gymSeconds = (list, setsFor, doneOf = () => 0, warmOf = () => 0, pairI = -1) => {
  const begun = list.some(ex => doneOf(ex) > 0); const warming = list.some(ex => warmOf(ex) > 0);
  let t = begun || warming ? 0 : 300, first = !begun;
  list.forEach((ex, i) => {
    if (pairI >= 0 && i === pairI + 1) return;
    if (i === pairI) { // both exercises of a pair, set by set
      const two = [ex, list[i + 1]], dn = two.map(e => Math.min(doneOf(e), setsFor(e))), rest = restSeconds(two[1].rest); let started = dn[0] + dn[1] > 0;
      two.forEach((e, k) => { if (!dn[k]) t += 60; });
      for (let r = 0; r < Math.max(...two.map(setsFor)); r++) two.forEach((e, k) => {
        if (r >= setsFor(e) || r < dn[k]) return;
        t += setSeconds(e) + (!started ? (first ? 0 : rest) : k === 1 && r < setsFor(two[0]) ? PAIR_GAP : rest); started = true; first = false; });
      return;
    }
    const d = Math.min(doneOf(ex), setsFor(ex)), left = setsFor(ex) - d; if (!left) return;
    const rest = restSeconds(ex.rest); t += left * setSeconds(ex) + (d ? left : left - 1) * rest;
    if (!d) { const w = Math.max(0, (ex.wu || 0) - warmOf(ex)); t += 60 + (w ? w * 25 + (w - 1) * 45 + 90 : 0) + (first ? 0 : ex.wu ? 60 : rest); }
    first = false;
  });
  return t;
};
const near5 = sec => Math.round(sec / 300) * 5;
const fmtDur = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) : ""}`);
function RestTimer() {
  const A = useContext(Ctx); const r = A.rest;
  const [, force] = useState(0); const beeped = useRef(false); const unpushed = useRef(false);
  useEffect(() => { beeped.current = r.end <= Date.now(); unpushed.current = false; const i = setInterval(() => force(x => x + 1), 250); return () => clearInterval(i); }, [r.end]);
  const left = Math.ceil((r.end - Date.now()) / 1000);
  // app is on screen as the rest ends → the beep handles it, so cancel the lock-screen push
  if (left <= 6 && r.body && !unpushed.current && document.visibilityState === "visible") { unpushed.current = true; pushRest(null); }
  if (left <= 0 && !beeped.current) { beeped.current = true; beep(); }
  if (left < -60) { setTimeout(() => A.setRest(null), 0); return null; }
  const t = Math.abs(left), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, "0");
  return (
    <div className={"rest" + (left <= 0 ? " done" : "")}>
      <div><b style={{ color: left <= 0 ? "var(--ok)" : "var(--tx)" }}>{left <= 0 ? "Go" : mm + ":" + ss}</b><div className="rn">{left <= 0 ? "next set" : "rest · " + r.name}{left > 0 && A.restPush === "set" && <span title="Lock-screen alert set"> 🔔</span>}{left > 0 && A.restPush === "fail" && <span title="No signal: alert not set yet, retrying"> 🔕</span>}</div></div>
      {left > 0 && <button onClick={() => A.setRest({ ...r, end: r.end - 15000 })}>−15</button>}
      {left > 0 && <button onClick={() => A.setRest({ ...r, end: r.end + 15000 })}>+15</button>}
      <button onClick={() => A.setRest(null)}>✕</button>
    </div>
  );
}
