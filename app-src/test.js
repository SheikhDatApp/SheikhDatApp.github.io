const fs=require('fs');const {JSDOM}=require('jsdom');
const html=fs.readFileSync('out.html','utf8');
const app=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).pop();
const P=JSON.parse(require('child_process').execSync(`python3 -I -c "import csv;csv.field_size_limit(10**9);print(list(csv.DictReader(open('/mnt/user-data/uploads/4479a05c-logs_rows1.csv')))[0]['payload'])"`,{maxBuffer:1e8}).toString());
let CLOUD=JSON.parse(JSON.stringify(P));
async function boot(iso){
  const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://x.github.io/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;const F=new Date(iso).getTime();
  w.eval(`(function(){const R=Date;let F=${F};function D(...a){if(!(this instanceof D))return new R(F).toString();return a.length?new R(...a):new R(F);}D.prototype=R.prototype;D.now=()=>F++;D.UTC=R.UTC;D.parse=R.parse;Date=D;})()`);
  w.eval(fs.readFileSync('node_modules/react/umd/react.production.min.js','utf8'));
  w.eval(fs.readFileSync('node_modules/react-dom/umd/react-dom.production.min.js','utf8'));
  w.scrollTo=()=>{};const errs=[];w.addEventListener('error',e=>errs.push(e.message));w.console.error=(...a)=>errs.push(a.join(' ').slice(0,300));
  w._sb={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})},
    from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{payload:JSON.parse(JSON.stringify(CLOUD)),updated_at:'x'},error:null})})}),upsert:async row=>{CLOUD=JSON.parse(JSON.stringify(row.payload));return {error:null}}})};
  try{w.eval(app);}catch(e){errs.push('EVAL '+e.message)}
  await new Promise(r=>setTimeout(r,400));
  const root=w.document.getElementById('root');
  return {w,errs,root,txt:()=>root.textContent,click:el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})),
    by:(sel,t)=>[...root.querySelectorAll(sel)].find(e=>e.textContent.includes(t)),
    type:(el,v)=>{Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}))},
    sleep:ms=>new Promise(r=>setTimeout(r,ms)),hero:()=>root.querySelector('.hero .h').textContent};
}
const tg=c=>[...c.root.querySelectorAll('.exh')].map(h=>h.querySelector('.exn').textContent+' → '+h.querySelector('.ext').textContent);
(async()=>{
 let c=await boot('2026-12-12T08:00:00Z'); console.log('Sat 12 Dec',c.hero()); tg(c).forEach(x=>console.log('  ',x));
 console.log('tiles:',[...c.root.querySelectorAll('.tile .tt')].map(x=>x.textContent).join(','));
 const h=[...c.root.querySelectorAll('.exh')].find(e=>e.textContent.startsWith('Barbell Bench')); c.click(h); await c.sleep(30);
 c.click([...c.root.querySelectorAll('.mini a')].find(a=>a.textContent.includes('Next time'))); await c.sleep(30);
 const pinIn=c.root.querySelector('.sub input.num-input'); c.type(pinIn,'32.5'); await c.sleep(1300);
 console.log('bench after pin:',tg(c)[0],'| saved',JSON.stringify(CLOUD.settings.pins));
 // tick set 1
 c.click(c.root.querySelector('.chk')); await c.sleep(50); console.log('dots filled:',c.root.querySelectorAll('.dots i.f').length,'ring:',c.root.querySelector('.ring span').textContent);
 c.click([...c.root.querySelectorAll('.mini a')].find(a=>a.textContent.includes('Swap'))); await c.sleep(30); console.log('swap opts:',c.root.querySelector('.sub').textContent.slice(0,80));
 c.click([...c.root.querySelectorAll('.mini a')].find(a=>a.textContent.includes('Note'))); await c.sleep(30); console.log('note box:',!!c.root.querySelector('.exb textarea'));
 c.click(c.root.querySelectorAll('.dbt')[1]); await c.sleep(30); console.log('picked Sun:',c.hero(), '| log btn:',c.txt().includes('Log this day'));
 for(const v of ['week','progress','plan']){ c.click([...c.root.querySelectorAll('.tab')].find(b=>b.textContent.toLowerCase()===v)); await c.sleep(50); console.log(v,'ok len',c.txt().length);}
 console.log('ERR',c.errs.length?c.errs:'none'); c.w.close();
 c=await boot('2026-12-08T14:00:00Z'); console.log('Tue 8 Dec',c.hero()); tg(c).forEach(x=>console.log('  ',x)); console.log('ERR',c.errs.length?c.errs:'none'); c.w.close();
 c=await boot('2026-12-11T14:00:00Z'); const tile=[...c.root.querySelectorAll('.tile')].find(t=>t.textContent.startsWith('Calories')); c.type(tile.querySelector('input'),'2900'); await c.sleep(50); console.log('Fri refeed warning:',c.txt().includes('refeed cap')); console.log('ERR',c.errs.length?c.errs:'none');
 process.exit(0);
})();
