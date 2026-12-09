
(function(){
'use strict';
const D = JSON.parse(document.getElementById('__data').textContent);
(function(){ const T = JSON.parse(document.getElementById('__team').textContent); const n = D.rows.length/11; if (T.team.length !== n*2) return; const out = new Array(n*13); for (let i=0;i<n;i++){ for (let j=0;j<11;j++) out[i*13+j] = D.rows[i*11+j]; out[i*13+11] = T.team[i*2]; out[i*13+12] = T.team[i*2+1]; } D.rows = out; D.dims.tm = T.dims.tm; D.dims.aam = T.dims.aam; })();
const MONTHS = ['APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC','JAN','FEB','MAR'];
const ML = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];
const QTR = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
const F = 13, TM=11, AAM=12, ST=0,RT=1,DI=2,FY=3,MO=4,CO=5,Q=6,DL=7,SH=8,ZH=9,ZN=10;
const R = D.rows, N = R.length / F;
const dims = D.dims; const FYS = D.fys;
const COS = dims.company;
const BULL = COS.indexOf('BULL');
const OPEN = dims.dealer.indexOf('OPEN');
const fyLabel = i => 'FY ' + FYS[i];
const coTot = new Array(COS.length).fill(0);
for (let i=0;i<N;i++) coTot[R[i*F+CO]] += R[i*F+Q];
const CO_ORDER = COS.map((c,i)=>i).sort((a,b)=> (a===BULL?-1:b===BULL?1:coTot[b]-coTot[a]));
const coColorSlot = {}; CO_ORDER.forEach((c,k)=> coColorSlot[c] = 'var(--s'+(k+1)+')');
const fyMonths = FYS.map(()=>new Array(12).fill(0));
for (let i=0;i<N;i++) fyMonths[R[i*F+FY]][R[i*F+MO]] += R[i*F+Q];
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v.replace(/^var\((.*)\)$/,'$1')).trim();
const fmt = n => n==null||isNaN(n) ? '—' : Math.round(n).toLocaleString('en-IN');
const pct = (n,d=1) => n==null||!isFinite(n) ? '—' : (n*100).toFixed(d)+'%';
const pp = n => n==null||!isFinite(n) ? '—' : ((n>=0?'+':'')+(n*100).toFixed(1)+' pp');
const gr = (c,l) => l>0 ? c/l-1 : null;
const sgn = n => n==null||!isFinite(n) ? 'flat' : n>0.0005 ? 'up' : n< -0.0005 ? 'down' : 'flat';
const arrow = n => n==null||!isFinite(n) ? '' : n>0.0005 ? '▲ ' : n< -0.0005 ? '▼ ' : '';
const growth = n => n==null||!isFinite(n) ? '<span class="flat">—</span>' : '<span class="'+sgn(n)+'">'+arrow(n)+(n>=0?'+':'')+(n*100).toFixed(1)+'%</span>';
const ppSpan = n => n==null||!isFinite(n) ? '<span class="flat">—</span>' : '<span class="'+sgn(n)+'">'+arrow(n)+pp(n)+'</span>';
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $ = id => document.getElementById(id);
const FILTERS = [
{k:'zone', idx:ZN, label:'Zone'},
{k:'zh', idx:ZH, label:'GM (zonal head)'},
{k:'sh', idx:SH, label:'AM (state head)'},
{k:'aam', idx:AAM, label:'AAM'},
{k:'tm', idx:TM, label:'TM'},
{k:'state', idx:ST, label:'State'},
{k:'dealer', idx:DL, label:'Dealer'},
{k:'district', idx:DI, label:'District'},
{k:'rto', idx:RT, label:'RTO'}
];
const S = { fy: FYS.length-1, months: null, geo: {}, tab:'ov', hm:'b', mx:'q', rto:'all', dq:'', rq:'' };
FILTERS.forEach(f=> S.geo[f.k] = -1);
const availMonths = fy => fyMonths[fy].map((v,i)=>v>0?i:-1).filter(i=>i>=0);
S.months = new Set(availMonths(S.fy));
function passGeo(i, skip){
  if (S.dse && skip!=='dse' && !hfDsePass(i)) return false;
for (const f of FILTERS){ if (f.k===skip) continue; const v=S.geo[f.k]; if (v>=0 && R[i*F+f.idx]!==v) return false; }
return true;
}
function buildFilters(){
const fr = $('frow');
let h = '<div class="f fy"><label>Financial year</label><select id="f_fy">'+FYS.map((y,i)=>'<option value="'+i+'"'+(i===S.fy?' selected':'')+'>'+fyLabel(i)+'</option>').join('')+'</select></div>';
FILTERS.forEach(f=>{ h += '<div class="f"><label>'+f.label+'</label><select id="f_'+f.k+'"></select></div>'; });
h += '<span class="ctx" id="ctx"></span>';
fr.innerHTML = h;
$('f_fy').onchange = e => { S.fy = +e.target.value; S.months = new Set(availMonths(S.fy)); render(); };
FILTERS.forEach(f=> $('f_'+f.k).onchange = e => { S.geo[f.k] = +e.target.value; render(); });
}
function refreshFilterOptions(){
FILTERS.forEach(f=>{
const seen = new Map();
for (let i=0;i<N;i++){ if (!passGeo(i,f.k)) continue; const v=R[i*F+f.idx]; seen.set(v,(seen.get(v)||0)+R[i*F+Q]); }
const opts = [...seen.keys()].sort((a,b)=> dims[f.k][a].localeCompare(dims[f.k][b]));
if (S.geo[f.k]>=0 && !seen.has(S.geo[f.k])) S.geo[f.k] = -1;
$('f_'+f.k).innerHTML = '<option value="-1">All ('+opts.length+')</option>' + opts.map(v=>'<option value="'+v+'"'+(v===S.geo[f.k]?' selected':'')+'>'+esc(dims[f.k][v])+'</option>').join('');
$('f_'+f.k).style.borderColor = S.geo[f.k]>=0 ? 'var(--accent)' : '';
});
const av = availMonths(S.fy);
let m = '<span class="f" style="min-width:0"><label>Months</label></span> ';
m += '<button class="chip q" data-m="ytd">'+(av.length<12?'YTD':'Full year')+'</button>';
QTR.forEach((q,k)=>{ const dis = !q.some(x=>av.includes(x)); m += '<button class="chip q" data-q="'+k+'"'+(dis?' disabled':'')+'>Q'+(k+1)+'</button>'; });
m += '<span class="sep"></span>';
ML.forEach((l,i)=>{ const dis = !av.includes(i); m += '<button class="chip'+(S.months.has(i)?' on':'')+'" data-i="'+i+'"'+(dis?' disabled':'')+'>'+l+'</button>'; });
$('months').innerHTML = m;
$('months').querySelectorAll('button').forEach(b=> b.onclick = () => {
if (b.dataset.m) S.months = new Set(av);
else if (b.dataset.q) S.months = new Set(QTR[+b.dataset.q].filter(x=>av.includes(x)));
else { const i=+b.dataset.i; if (S.months.has(i) && S.months.size>1) S.months.delete(i); else S.months.add(i); }
render();
});
}
function periodLabel(){
const av = availMonths(S.fy); const ms=[...S.months].sort((a,b)=>a-b);
let p;
if (ms.length===av.length) p = av.length<12 ? 'YTD '+ML[av[0]]+'–'+ML[av[av.length-1]] : 'Full year';
else if (ms.length===1) p = ML[ms[0]];
else { const contiguous = ms.every((m,k)=>k===0||m===ms[k-1]+1); p = contiguous ? ML[ms[0]]+'–'+ML[ms[ms.length-1]] : ms.map(m=>ML[m]).join(', '); }
return fyLabel(S.fy)+' · '+p;
}
function newAgg(){ return {ci:0,cb:0,li:0,lb:0,co:new Float64Array(COS.length),lco:new Float64Array(COS.length),mi:new Float64Array(12),mb:new Float64Array(12),lmi:new Float64Array(12),lmb:new Float64Array(12),rto:new Set(),rtoB:new Set(),st:new Set(),sh:new Set(),dls:new Set(),zhs:new Set(),aams:new Set(),tms:new Set(),zn:-1,zh:-1}; }
function compute(){
const fy=S.fy, lfy=fy-1, ms=S.months;
const A = { tot:newAgg(), dealer:new Map(), state:new Map(), rto:new Map(), zone:new Map(), sh:new Map(), zh:new Map(), dist:new Map(), zsh:new Map(), aam:new Map(), tm:new Map(),
tl:FYS.map(()=>COS.map(()=>new Float64Array(12))) };
const get = (m,k) => { let a=m.get(k); if(!a){a=newAgg(); m.set(k,a);} return a; };
for (let i=0;i<N;i++){
if (!passGeo(i)) continue;
const o=i*F, f=R[o+FY], mo=R[o+MO], c=R[o+CO], q=R[o+Q], isB = c===BULL;
A.tl[f][c][mo] += q;
if (f!==fy && f!==lfy) continue;
const targets = [A.tot, get(A.dealer,R[o+DL]), get(A.state,R[o+ST]), get(A.rto,R[o+RT]), get(A.zone,R[o+ZN]), get(A.sh,R[o+SH]), get(A.zh,R[o+ZH]), get(A.zsh,R[o+ZN]*100000+R[o+SH]), get(A.aam,R[o+AAM]), get(A.tm,R[o+TM]), get(A.dist,R[o+DI])];
const inSel = ms.has(mo);
for (const a of targets){
if (f===fy){ a.mi[mo]+=q; if(isB) a.mb[mo]+=q; }
else { a.lmi[mo]+=q; if(isB) a.lmb[mo]+=q; }
if (!inSel) continue;
if (f===fy){ a.ci+=q; a.co[c]+=q; if(isB) a.cb+=q; a.rto.add(R[o+RT]); if(isB) a.rtoB.add(R[o+RT]); a.st.add(R[o+ST]); a.sh.add(R[o+SH]); a.dls.add(R[o+DL]); a.zhs.add(R[o+ZH]); a.aams.add(R[o+AAM]); a.tms.add(R[o+TM]); a.zn=R[o+ZN]; a.zh=R[o+ZH]; a.di=R[o+DI]; a.dl=R[o+DL]; }
else { a.li+=q; a.lco[c]+=q; if(isB) a.lb+=q; if (a.zn<0){a.zn=R[o+ZN];a.zh=R[o+ZH];a.di=R[o+DI];a.dl=R[o+DL];} a.st.add(R[o+ST]); }
}
}
return A;
}
const ms_ = a => a.ci>0 ? a.cb/a.ci : null;
const lms_ = a => a.li>0 ? a.lb/a.li : null;
const dms_ = a => (ms_(a)!=null && lms_(a)!=null) ? ms_(a)-lms_(a) : null;
const topComp = a => { let best=-1,bv=0; a.co.forEach((v,c)=>{ if(c!==BULL && v>bv){bv=v;best=c;} }); return best>=0? COS[best] : '—'; };
const leader = a => { let best=-1,bv=0; a.co.forEach((v,c)=>{ if(v>bv){bv=v;best=c;} }); return best; };
const CH = {};
function chart(id, cfg){
if (CH[id]) CH[id].destroy();
const el = $(id); if (!el) return;
const tx = css('--text2'), gd = css('--grid');
Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.font.size = 12; Chart.defaults.color = tx;
cfg.options = Object.assign({responsive:true, maintainAspectRatio:false, interaction:{mode:'index',intersect:false},
plugins:{legend:{position:'top',align:'start',labels:{boxWidth:10,boxHeight:10,useBorderRadius:true,borderRadius:2,usePointStyle:cfg.type==='line',pointStyle:'circle'}}, tooltip:{padding:10,boxPadding:4}}}, cfg.options||{});
const sc = cfg.options.scales || {};
Object.values(sc).forEach(s=>{ s.grid = Object.assign({color:gd, drawTicks:false}, s.grid||{}); s.border = {display:false}; s.ticks = Object.assign({padding:6}, s.ticks||{}); });
CH[id] = new Chart(el, cfg);
}
const col = v => css(v);
const barDs = (label, data, color, extra) => Object.assign({label, data, backgroundColor:color, borderRadius:4, borderSkipped:'start', maxBarThickness:28, borderWidth:0}, extra||{});
const lineDs = (label, data, color, extra) => Object.assign({label, data, pointStyle:'circle', borderColor:color, backgroundColor:color, borderWidth:2, pointRadius:3, pointHoverRadius:5, tension:.25, spanGaps:false}, extra||{});
function table(el, cols, rows, opt){
opt = opt||{};
if(typeof scxPre==='function'){const _x=scxPre(el,cols,rows,opt);cols=_x[0];rows=_x[1];opt=_x[2];}
const st = el._sort || {k:opt.sort||null, d:opt.dir||-1};
el._sort = st;
let rs = rows.slice();
if (st.k){ const c = cols.find(c=>c.k===st.k); const v = c.sv || (r=>r[c.k]); rs.sort((a,b)=>{ const x=v(a),y=v(b); if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return (typeof x==='string'? x.localeCompare(y) : x-y)*st.d; }); }
const lim = opt.limit && rs.length>opt.limit ? opt.limit : rs.length;
let h = '<div class="tw"'+(opt.maxh?' style="max-height:'+opt.maxh+'px"':'')+'><table'+(opt.cls?' class="'+opt.cls+'"':'')+'><thead><tr>';
cols.forEach(c=> h += '<th class="'+(c.l?'l':'')+'" data-k="'+c.k+'">'+c.h+(st.k===c.k?' <span class="ar">'+(st.d<0?'▼':'▲')+'</span>':'')+'</th>');
h += '</tr></thead><tbody>';
if (!rs.length) h += '<tr><td colspan="'+cols.length+'" class="empty">No data for the current filters</td></tr>';
for (let i=0;i<lim;i++){ const r=rs[i]; h += '<tr'+(opt.click?' class="click" data-i="'+rows.indexOf(r)+'"':'')+'>'; cols.forEach(c=>{ const v = c.f ? c.f(r,i) : esc(r[c.k]??''); h += '<td class="'+(c.l?'l':'')+(c.cls?' '+c.cls:'')+'"'+(c.l&&typeof r[c.k]==='string'?' title="'+esc(r[c.k])+'"':'')+(c.st?' style="'+c.st(r)+'"':'')+'>'+v+'</td>'; }); h += '</tr>'; }
h += '</tbody>';
if (opt.foot) { h += '<tfoot><tr>'; cols.forEach(c=> h += '<td class="'+(c.l?'l':'')+'">'+(opt.foot[c.k]??'')+'</td>'); h += '</tr></tfoot>'; }
h += '</table></div>';
if (lim<rs.length) h += '<div class="note">Showing top '+lim+' of '+rs.length+' rows · use search or CSV for the rest</div>';
el.innerHTML = h;
el.querySelectorAll('th').forEach(th=> th.onclick = () => { const k=th.dataset.k; if (st.k===k) st.d*=-1; else { st.k=k; st.d = cols.find(c=>c.k===k).l ? 1 : -1; } table(el, cols, rows, opt); });
if (opt.click) el.querySelectorAll('tr.click').forEach(tr=> tr.onclick = () => opt.click(rows[+tr.dataset.i]));
el._csv = () => csvOut(cols, rs);
}
function csvOut(cols, rs){
const strip = s => String(s).replace(/<[^>]*>/g,'').replace(/[▲▼]\s?/g,'').trim();
const lines = [cols.filter(c=>!c.nocsv).map(c=>'"'+strip(c.h)+'"').join(',')];
rs.forEach((r,i)=> lines.push(cols.filter(c=>!c.nocsv).map(c=>{ const v = c.csv ? c.csv(r) : (c.f ? strip(c.f(r,i)) : r[c.k]); return '"'+String(v??'').replace(/"/g,'""')+'"'; }).join(',')));
return lines.join('\n');
}
function download(name, text){ return; const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv'})); a.download=name; a.click(); }
function spark(vals, w=90, h=22){
const pts = vals.map((v,i)=>[i,v]).filter(p=>p[1]!=null);
if (pts.length<2) return '<span class="flat">—</span>';
const mx = Math.max(...pts.map(p=>p[1]),0.0001);
const n = vals.length-1||1;
const d = pts.map((p,k)=>(k?'L':'M')+(2+p[0]*(w-4)/n).toFixed(1)+' '+(h-2-(p[1]/mx)*(h-4)).toFixed(1)).join(' ');
const last = pts[pts.length-1];
return '<svg class="spark" width="'+w+'" height="'+h+'"><path d="'+d+'" fill="none" stroke="var(--s1)" stroke-width="1.6"/><circle cx="'+(2+last[0]*(w-4)/n).toFixed(1)+'" cy="'+(h-2-(last[1]/mx)*(h-4)).toFixed(1)+'" r="2.5" fill="var(--s1)"/></svg>';
}
function heat(v, max){ if (!v || !max) return ''; const t = Math.min(1, v/max); const k = Math.min(7, Math.max(1, Math.ceil(t*7))); return 'background:var(--h'+k+');color:'+(k>=5?'#fff':'var(--text)'); }
let A;
function render(){
refreshFilterOptions();
A = compute();
const t = A.tot, hasLY = S.fy>0;
const active = FILTERS.filter(f=>S.geo[f.k]>=0).map(f=>f.label+': '+dims[f.k][S.geo[f.k]]);
$('ctx').innerHTML = '<b>'+periodLabel()+'</b>'+(hasLY?' vs same months '+fyLabel(S.fy-1):'')+(active.length?' · '+esc(active.join(' · ')):'');
renderOverview(t, hasLY);
renderTrends();
renderDealers(hasLY);
renderTeam(hasLY);
renderGeo(hasLY);
renderCompetition(hasLY);
renderTrad();
}
function renderOverview(t, hasLY){
const ms = ms_(t), lms = lms_(t);
const rank = CO_ORDER.slice().sort((a,b)=>t.co[b]-t.co[a]).indexOf(BULL)+1;
const dealers = [...A.dealer.entries()].filter(([k])=>k!==OPEN);
const dActive = dealers.filter(([,a])=>a.cb>0).length, dTot = dealers.filter(([,a])=>a.ci>0).length;
const openInd = A.dealer.get(OPEN) ? A.dealer.get(OPEN).ci : 0;
const k = [
{l:'BULL market share', v:pct(ms), d: hasLY? ppSpan(dms_(t))+' vs LY ('+pct(lms)+')':'', hero:1},
{l:'BULL registrations', v:fmt(t.cb), d: hasLY? growth(gr(t.cb,t.lb))+' YoY · LY '+fmt(t.lb):''},
{l:'Industry (TIV)', v:fmt(t.ci), d: hasLY? growth(gr(t.ci,t.li))+' YoY · LY '+fmt(t.li):''},
{l:'BULL rank among OEMs', v: t.cb>0? '#'+rank : '—', d:'of '+CO_ORDER.filter(c=>t.co[c]>0).length+' OEMs · leader '+(leader(t)>=0?COS[leader(t)]:'—')},
{l:'RTO coverage', v: t.rto.size? pct(t.rtoB.size/t.rto.size,0):'—', d: fmt(t.rtoB.size)+' of '+fmt(t.rto.size)+' active RTOs have a BULL sale'},
{l:'Dealers selling', v: fmt(dActive)+' / '+fmt(dTot), d:'dealers with ≥1 BULL registration'},
{l:'Open-territory TIV', v: fmt(openInd), d: t.ci? pct(openInd/t.ci)+' of industry has no dealer assigned':''}
];
$('kpis').innerHTML = k.map(x=>'<div class="kpi'+(x.hero?' hero':'')+'"><div class="l">'+x.l+'</div><div class="v">'+x.v+'</div><div class="d">'+x.d+'</div></div>').join('');
const ins = [];
const bestM = [...S.months].filter(m=>t.mi[m]>0).sort((a,b)=>(t.mb[b]/t.mi[b])-(t.mb[a]/t.mi[a]))[0];
if (bestM!=null) ins.push('Best share month: <b>'+ML[bestM]+'</b> at <b>'+pct(t.mb[bestM]/t.mi[bestM])+'</b> ('+fmt(t.mb[bestM])+' of '+fmt(t.mi[bestM])+').');
const sts = [...A.state.entries()].filter(([,a])=>a.ci>=50);
const topSt = sts.slice().sort((a,b)=>(ms_(b[1])||0)-(ms_(a[1])||0))[0];
if (topSt) ins.push('Strongest state: <b>'+esc(dims.state[topSt[0]])+'</b> with <b>'+pct(ms_(topSt[1]))+'</b> share on '+fmt(topSt[1].ci)+' industry.');
const ws = [...A.rto.entries()].filter(([,a])=>a.cb===0 && a.ci>0).sort((a,b)=>b[1].ci-a[1].ci);
const wsT = ws.reduce((s,[,a])=>s+a.ci,0);
if (ws.length) ins.push('<b>'+fmt(ws.length)+'</b> RTOs with <b>'+fmt(wsT)+'</b> registrations had no BULL sale · biggest: <b>'+esc(dims.rto[ws[0][0]])+'</b> ('+fmt(ws[0][1].ci)+').');
if (hasLY){ const mv = dealers.filter(([,a])=>a.ci>=20 && a.li>=20).map(([k,a])=>[k,dms_(a)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
if (mv.length) ins.push('Top share gainer: <b>'+esc(dims.dealer[mv[0][0]])+'</b> '+ppSpan(mv[0][1])+' · largest drop: <b>'+esc(dims.dealer[mv[mv.length-1][0]])+'</b> '+ppSpan(mv[mv.length-1][1])+'.'); }
$('insights').innerHTML = ins.map(s=>'<div class="insight">'+s+'</div>').join('');
const L = ML;
$('ov1s').textContent = 'Full '+fyLabel(S.fy)+(hasLY?' vs '+fyLabel(S.fy-1):'')+' · geography filters apply';
$('ov2s').textContent = $('ov1s').textContent;
const avail = availMonths(S.fy);
const cy = [...Array(12).keys()].map(m=> avail.includes(m) ? t.mb[m] : null);
const ds = [barDs(fyLabel(S.fy), cy, col('--s1'))];
if (hasLY) ds.unshift(barDs(fyLabel(S.fy-1), [...t.lmb], col('--ly')));
chart('c_ov_vol',{type:'bar',data:{labels:L,datasets:ds},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}});
const cms = [...Array(12).keys()].map(m=> avail.includes(m) && t.mi[m]>0 ? +(t.mb[m]/t.mi[m]*100).toFixed(2) : null);
const ds2 = [lineDs(fyLabel(S.fy), cms, col('--s1'))];
if (hasLY) ds2.unshift(lineDs(fyLabel(S.fy-1), [...Array(12).keys()].map(m=> t.lmi[m]>0? +(t.lmb[m]/t.lmi[m]*100).toFixed(2):null), col('--ly'), {borderDash:[5,4]}));
chart('c_ov_ms',{type:'line',data:{labels:L,datasets:ds2},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:v=>v+'%'}}},plugins:{tooltip:{callbacks:{label:c=>c.dataset.label+': '+(c.parsed.y==null?'—':c.parsed.y.toFixed(1)+'%')}}}}});
const oems = CO_ORDER.filter(c=>t.co[c]>0||t.lco[c]>0);
const ods = [barDs(periodLabel(), oems.map(c=> t.ci? +(t.co[c]/t.ci*100).toFixed(2):0), oems.map(c=>col(coColorSlot[c])))];
if (hasLY) ods.push(barDs('Same period LY', oems.map(c=> t.li? +(t.lco[c]/t.li*100).toFixed(2):0), col('--ly')));
chart('c_ov_oem',{type:'bar',data:{labels:oems.map(c=>COS[c]),datasets:ods},options:{indexAxis:'y',scales:{x:{beginAtZero:true,ticks:{callback:v=>v+'%'}},y:{grid:{display:false}}},plugins:{legend:{display:hasLY},tooltip:{callbacks:{label:c=>c.dataset.label+': '+c.parsed.x.toFixed(1)+'%'}}}}});
const zr = [];
[...A.zone.entries()].forEach(([z,a])=>{ if(!a.ci&&!a.li) return; zr.push({n:dims.zone[z], lvl:0, a});
[...A.zsh.entries()].filter(([key,b])=>Math.floor(key/100000)===z && (b.ci||b.li)).sort((x,y)=>y[1].ci-x[1].ci).forEach(([key,b])=> zr.push({n:'　'+dims.sh[key%100000], lvl:1, a:b})); });
table($('tb_zone'), [
{k:'n',h:'Zone / AM (state head)',l:1,f:r=> r.lvl? esc(r.n) : '<b>'+esc(r.n)+'</b>'},
{k:'ci',h:'Industry',f:r=>fmt(r.a.ci)},
{k:'cb',h:'BULL',f:r=>fmt(r.a.cb)},
{k:'ms',h:'Share',f:r=>'<b>'+pct(ms_(r.a))+'</b>'},
{k:'d',h:'Δ share',f:r=>ppSpan(dms_(r.a))},
{k:'g',h:'BULL YoY',f:r=>growth(gr(r.a.cb,r.a.lb))}
], zr, {maxh:330, foot:{n:'Total',ci:fmt(t.ci),cb:fmt(t.cb),ms:pct(ms),d:ppSpan(dms_(t)),g:growth(gr(t.cb,t.lb))}});
const td = dealers.filter(([,a])=>a.cb>0).sort((a,b)=>b[1].cb-a[1].cb).slice(0,10);
const tdds = [barDs(periodLabel(), td.map(([,a])=>a.cb), col('--s1'))];
if (hasLY) tdds.push(barDs('Same period LY', td.map(([,a])=>a.lb), col('--ly')));
chart('c_ov_topd',{type:'bar',data:{labels:td.map(([k])=>dims.dealer[k]),datasets:tdds},options:{indexAxis:'y',scales:{x:{beginAtZero:true},y:{grid:{display:false},ticks:{autoSkip:false}}},onClick:(e,els)=>{ if(els.length) openDealer(td[els[0].index][0]); }}});
let mv = hasLY ? dealers.filter(([,a])=>a.ci>=20 && a.li>=20).map(([k,a])=>[k,dms_(a)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]) : [];
if (mv.length>12) mv = mv.slice(0,6).concat(mv.slice(-6));
chart('c_ov_move',{type:'bar',data:{labels:mv.map(([k])=>dims.dealer[k]),datasets:[barDs('Δ share (pp)', mv.map(x=>+(x[1]*100).toFixed(1)), mv.map(x=>x[1]>=0?col('--s3'):col('--s8')), {borderSkipped:false})]},options:{indexAxis:'y',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>(c.parsed.x>=0?'+':'')+c.parsed.x+' pp'}}},scales:{x:{ticks:{callback:v=>v+' pp'}},y:{grid:{display:false},ticks:{autoSkip:false}}},onClick:(e,els)=>{ if(els.length) openDealer(mv[els[0].index][0]); }}});
}
function timeline(){
const pts=[]; FYS.forEach((y,f)=> availMonths(f).forEach(m=> pts.push([f,m]))); return pts; }
function renderTrends(){
const pts = timeline(); const labels = pts.map(([f,m])=>ML[m]+' '+FYS[f].split('-')[m<9?0:1].trim());
const ind = pts.map(([f,m])=> COS.reduce((s,c,ci)=>s+A.tl[f][ci][m],0));
const oems = CO_ORDER.filter(c=> pts.some(([f,m])=>A.tl[f][c][m]>0));
chart('c_tr_stack',{type:'bar',data:{labels,datasets:oems.map(c=>barDs(COS[c], pts.map(([f,m],i)=>S.trp==='p'?(ind[i]?+(A.tl[f][c][m]/ind[i]*100).toFixed(2):0):A.tl[f][c][m]), col(coColorSlot[c]), {stack:'s',borderRadius:0,borderWidth:{top:2},borderColor:col('--surface'),maxBarThickness:40}))},options:{scales:{x:{stacked:true,grid:{display:false}},y:Object.assign({stacked:true,beginAtZero:true,ticks:{callback:v=>S.trp==='p'?v+'%':v}},S.trp==='p'?{max:100}:{})},plugins:{tooltip:{callbacks:{label:c=>{const p=pts[c.dataIndex],o=oems[c.datasetIndex];const v=A.tl[p[0]][o][p[1]];return c.dataset.label+': '+(S.trp==='p'?c.parsed.y.toFixed(1)+'% ('+fmt(v)+')':fmt(v));},footer:items=>'Industry: '+fmt(ind[items[0].dataIndex])}}}}});
chart('c_tr_share',{type:'line',data:{labels,datasets:oems.map(c=>lineDs(COS[c], pts.map(([f,m],i)=> ind[i]? +(A.tl[f][c][m]/ind[i]*100).toFixed(2):null), col(coColorSlot[c]), {pointRadius: c===BULL?3:0, borderWidth: c===BULL?3:1.5, hidden: COS[c]==='JCB'}))},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:v=>v+'%'}}},plugins:{tooltip:{itemSort:(a,b)=>b.parsed.y-a.parsed.y,callbacks:{label:c=>c.dataset.label+': '+(c.parsed.y==null?'—':c.parsed.y.toFixed(1)+'%')}}}}});
const b0 = pts.findIndex(([f,m])=>A.tl[f][BULL][m]>0);
const bi = pts.map(([f,m])=>A.tl[f][BULL][m]);
const idx = (arr) => { const base = arr[b0]; return arr.map(v=> base? +(v/base*100).toFixed(1) : null); };
chart('c_tr_idx',{type:'line',data:{labels,datasets:[lineDs('BULL', idx(bi), col('--s1'),{borderWidth:3}), lineDs('Industry', idx(ind), col('--s2'))]},options:{scales:{x:{grid:{display:false}},y:{ticks:{callback:v=>v}}},plugins:{tooltip:{callbacks:{label:c=>c.dataset.label+': '+c.parsed.y+' (vol '+fmt([bi,ind][c.datasetIndex][c.dataIndex])+')'}}}}});
const fy=S.fy, av=availMonths(fy);
$('mxs').textContent = fyLabel(fy)+' · rows = OEM, columns = month'+(S.mx==='s'?' · share of industry':' · registrations')+' · shading compares months within each OEM';
const indM = av.map(m=> COS.reduce((s,c,ci)=>s+A.tl[fy][ci][m],0)); const indT = indM.reduce((a,b)=>a+b,0);
const rows = oems.map(c=>({c, n:COS[c], v:av.map(m=>A.tl[fy][c][m]), t:av.reduce((s,m)=>s+A.tl[fy][c][m],0)}));
rows.forEach(r=>{ r.mx = Math.max(0.0001, ...r.v.map((v,i)=> S.mx==='s' ? (indM[i]?v/indM[i]:0) : v)); });
const cols = [{k:'n',h:'OEM',l:1,f:r=>'<span class="sw" style="background:'+coColorSlot[r.c]+'"></span><b>'+esc(r.n)+'</b>'}]
.concat(av.map((m,i)=>({k:'m'+i,h:ML[m],cls:'c',sv:r=>r.v[i],f:r=> S.mx==='s'? pct(indM[i]?r.v[i]/indM[i]:null): fmt(r.v[i]), st:r=> r.c===BULL? 'font-weight:700;'+heat(S.mx==='s'?(indM[i]?r.v[i]/indM[i]:0):r.v[i], r.mx) : heat(S.mx==='s'?(indM[i]?r.v[i]/indM[i]:0):r.v[i], r.mx)})))
.concat([{k:'t',h:S.fy===FYS.length-1&&av.length<12?'YTD':'Total',f:r=> S.mx==='s'? '<b>'+pct(indT?r.t/indT:null)+'</b>' : '<b>'+fmt(r.t)+'</b>'}]);
const foot = {n:'Industry', t:fmt(indT)}; av.forEach((m,i)=> foot['m'+i]=fmt(indM[i]));
table($('tb_mx'), cols, rows, {sort:'t', cls:'hm', foot});
}
function dealerRows(){
const fy=S.fy, av=availMonths(fy);
return [...A.dealer.entries()].filter(([,a])=>a.ci>0||a.li>0).map(([k,a])=>({
k, n:dims.dealer[k], zone:a.zn>=0?dims.zone[a.zn]:'', sh:[...a.sh].map(s=>dims.sh[s]).join(', '), aam:[...a.aams].map(s=>dims.aam[s]).join(', '), tm:[...a.tms].map(s=>dims.tm[s]).join(', '), st:[...a.st].map(s=>dims.state[s]).join(', '),
ci:a.ci, cb:a.cb, ms:ms_(a), li:a.li, lb:a.lb, dms:dms_(a), g:gr(a.cb,a.lb), rto:a.rto.size, rtoB:a.rtoB.size, comp:topComp(a),
tr: av.map(m=> a.mi[m]>0 ? a.mb[m]/a.mi[m] : null), a
}));
}
function statusPill(r){
if (r.k===OPEN) return '<span class="pill n">No dealer</span>';
if (r.cb===0) return '<span class="pill r">No BULL sale</span>';
if (r.dms==null) return '<span class="pill n">New</span>';
if (r.dms>=0.01) return '<span class="pill g">Gaining</span>';
if (r.dms<=-0.01) return '<span class="pill r">Losing</span>';
return '<span class="pill y">Stable</span>';
}
function renderDealers(hasLY){
const rows = dealerRows();
const real = rows.filter(r=>r.k!==OPEN);
const gain = real.filter(r=>r.dms!=null && r.dms>=0.01).length, lose = real.filter(r=>r.dms!=null && r.dms<=-0.01).length, zero = real.filter(r=>r.ci>0&&r.cb===0).length;
const top = real.slice().sort((a,b)=>b.cb-a.cb)[0];
$('dkpis').innerHTML = [
{l:'Active dealers', v:fmt(real.filter(r=>r.ci>0).length), d:'with industry registrations in their territory'},
{l:'Gaining share', v:fmt(gain), d:'≥ +1 pp vs LY'},
{l:'Losing share', v:fmt(lose), d:'≤ −1 pp vs LY'},
{l:'Zero BULL sale', v:fmt(zero), d:'dealers with industry but no BULL registration'},
{l:'Top dealer', v: top? fmt(top.cb):'—', d: top? esc(top.n)+' · '+pct(top.ms)+' share':''}
].map(x=>'<div class="kpi"><div class="l">'+x.l+'</div><div class="v">'+x.v+'</div><div class="d">'+x.d+'</div></div>').join('');
const q = S.dq.toLowerCase();
const fr = q ? rows.filter(r=>(r.n+' '+r.st+' '+r.sh+' '+r.aam+' '+r.tm+' '+r.zone).toLowerCase().includes(q)) : rows;
const t = A.tot;
table($('tb_dl'), [
{k:'n',h:'Dealer',l:1,f:r=>'<b>'+esc(r.n)+'</b>'},
{k:'zone',h:'Zone',l:1},
{k:'sh',h:'AM (state head)',l:1},
{k:'aam',h:'AAM',l:1},
{k:'tm',h:'TM',l:1},
{k:'st',h:'State(s)',l:1},
{k:'rto',h:'RTOs (BULL / all)',sv:r=>r.rtoB/(r.rto||1),f:r=>fmt(r.rtoB)+' / '+fmt(r.rto)},
{k:'ci',h:'Industry',f:r=>fmt(r.ci)},
{k:'cb',h:'BULL',f:r=>'<b>'+fmt(r.cb)+'</b>'},
{k:'ms',h:'Share',f:r=>'<b>'+pct(r.ms)+'</b>'},
{k:'lb',h:'BULL LY',f:r=>hasLY?fmt(r.lb):'—'},
{k:'g',h:'BULL YoY',f:r=>growth(r.g)},
{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},
{k:'tr',h:'Share trend',sv:r=>null,f:r=>spark(r.tr),csv:r=>r.tr.map(v=>v==null?'':(v*100).toFixed(1)).join(' | ')},
{k:'stt',h:'Status',l:1,sv:r=>r.dms,f:statusPill}
], fr, {sort:'cb', click:r=>openDealer(r.k), foot:{n:'Total ('+fr.length+')',ci:fmt(t.ci),cb:fmt(t.cb),ms:pct(ms_(t)),lb:fmt(t.lb),g:growth(gr(t.cb,t.lb)),dms:ppSpan(dms_(t))}});
const fy=S.fy, av=availMonths(fy);
$('hms').textContent = fyLabel(fy)+' · each row a dealer, each column a month · sorted by BULL volume';
const hr = real.filter(r=>r.a.mi.some(v=>v>0)).sort((a,b)=>b.a.mb.reduce((s,v)=>s+v,0)-a.a.mb.reduce((s,v)=>s+v,0) || b.ci-a.ci);
const val = (r,m) => S.hm==='b' ? r.a.mb[m] : S.hm==='i' ? r.a.mi[m] : (r.a.mi[m]>0 ? r.a.mb[m]/r.a.mi[m] : null);
let mx = 0; hr.forEach(r=>av.forEach(m=>{ const v=val(r,m); if(v!=null && v>mx) mx=v; }));
if (S.hm==='s') mx = Math.min(mx, 0.3);
table($('tb_hm'), [{k:'n',h:'Dealer',l:1,f:r=>esc(r.n)}].concat(av.map(m=>({k:'m'+m,h:ML[m],cls:'c',sv:r=>val(r,m),f:r=>{ const v=val(r,m); return v==null?'·':(S.hm==='s'?pct(v,0):(v?fmt(v):'·')); },st:r=>hmHeat(val(r,m),mx)}))).concat([{k:'tot',h:'Total',sv:r=>S.hm==='s'?r.ms:(S.hm==='b'?r.a.mb.reduce((s,v)=>s+v,0):r.a.mi.reduce((s,v)=>s+v,0)),f:r=> S.hm==='s'? '<b>'+pct(r.a.mi.reduce((s,v)=>s+v,0)? r.a.mb.reduce((s,v)=>s+v,0)/r.a.mi.reduce((s,v)=>s+v,0):null)+'</b>' : '<b>'+fmt(S.hm==='b'?r.a.mb.reduce((s,v)=>s+v,0):r.a.mi.reduce((s,v)=>s+v,0))+'</b>'}]), hr, {cls:'hm', maxh:620, click:r=>openDealer(r.k)});
}
function renderGeo(hasLY){
const t=A.tot;
const sr = [...A.state.entries()].filter(([,a])=>a.ci>0||a.li>0).map(([k,a])=>({k,n:dims.state[k],zone:a.zn>=0?dims.zone[a.zn]:'',ci:a.ci,cb:a.cb,ms:ms_(a),dms:dms_(a),g:gr(a.cb,a.lb),gi:gr(a.ci,a.li),rto:a.rto.size,rtoB:a.rtoB.size,lead:leader(a),comp:topComp(a),jcb:a.ci? a.co[COS.indexOf('JCB')]/a.ci : null}));
const gs = sr.filter(r=>r.ci>=25).sort((a,b)=>(b.ms||0)-(a.ms||0));
$('c_geo_st').parentNode.style.height = Math.max(300, gs.length*22+60)+'px';
chart('c_geo_st',{type:'bar',data:{labels:gs.map(r=>r.n),datasets:[barDs('BULL share', gs.map(r=>+((r.ms||0)*100).toFixed(2)), col('--s1'))]},options:{indexAxis:'y',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>{const r=gs[c.dataIndex]; return 'Share '+c.parsed.x.toFixed(1)+'% · BULL '+fmt(r.cb)+' of '+fmt(r.ci);}}}},scales:{x:{beginAtZero:true,ticks:{callback:v=>v+'%'}},y:{grid:{display:false},ticks:{autoSkip:false,font:{size:11}}}},onClick:(e,els)=>{ if(els.length){ S.geo.state = gs[els[0].index].k; render(); } }}});
table($('tb_st'), [
{k:'n',h:'State',l:1,f:r=>'<b>'+esc(r.n)+'</b>'},{k:'zone',h:'Zone',l:1},
{k:'ci',h:'Industry',f:r=>fmt(r.ci)},{k:'gi',h:'Industry YoY',f:r=>growth(r.gi)},
{k:'cb',h:'BULL',f:r=>'<b>'+fmt(r.cb)+'</b>'},{k:'g',h:'BULL YoY',f:r=>growth(r.g)},
{k:'ms',h:'Share',f:r=>'<b>'+pct(r.ms)+'</b>'},{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},
{k:'rto',h:'RTO coverage',sv:r=>r.rto?r.rtoB/r.rto:0,f:r=>fmt(r.rtoB)+' / '+fmt(r.rto)+' <span class="flat">('+pct(r.rto?r.rtoB/r.rto:null,0)+')</span>'},
{k:'lead',h:'Market leader',l:1,sv:r=>r.lead>=0?COS[r.lead]:'',f:r=>r.lead>=0?COS[r.lead]:'—'},
{k:'jcb',h:'JCB share',f:r=>pct(r.jcb)}
], sr, {sort:'ci', click:r=>{ S.geo.state=r.k; render(); }, foot:{n:'Total',ci:fmt(t.ci),gi:growth(gr(t.ci,t.li)),cb:fmt(t.cb),g:growth(gr(t.cb,t.lb)),ms:pct(ms_(t)),dms:ppSpan(dms_(t))}});
$('stcsv').onclick = () => download('state_scorecard.csv', $('tb_st')._csv());
const rr = [...A.rto.entries()].filter(([,a])=>a.ci>0||a.li>0).map(([k,a])=>({k,n:dims.rto[k],di:dims.district[a.di],st:[...a.st].map(s=>dims.state[s]).join(', '),dl:dims.dealer[a.dl],ci:a.ci,cb:a.cb,ms:ms_(a),li:a.li,lb:a.lb,dms:dms_(a),comp:topComp(a),lead:leader(a),a}));
const ws = rr.filter(r=>r.ci>0 && r.cb===0).sort((a,b)=>b.ci-a.ci);
table($('tb_ws'), [{k:'n',h:'RTO',l:1,f:r=>'<b>'+esc(r.n)+'</b><br><span class="flat">'+esc(r.di)+', '+esc(r.st)+'</span>'},{k:'dl',h:'Dealer',l:1},{k:'ci',h:'Industry',f:r=>fmt(r.ci)},{k:'comp',h:'Top OEM',l:1},{k:'lb',h:'BULL LY',f:r=>fmt(r.lb)}], ws, {sort:'ci', limit:12, maxh:340});
let fr = S.rto==='ws' ? ws : S.rto==='win' ? rr.filter(r=>r.lead===BULL) : rr;
const q=S.rq.toLowerCase(); if (q) fr = fr.filter(r=>(r.n+' '+r.di+' '+r.st+' '+r.dl).toLowerCase().includes(q));
table($('tb_rto'), [
{k:'n',h:'RTO',l:1,f:r=>'<b>'+esc(r.n)+'</b>'},{k:'di',h:'District',l:1},{k:'st',h:'State',l:1},{k:'dl',h:'Dealer',l:1},
{k:'ci',h:'Industry',f:r=>fmt(r.ci)},{k:'cb',h:'BULL',f:r=>'<b>'+fmt(r.cb)+'</b>'},{k:'ms',h:'Share',f:r=>pct(r.ms)},
{k:'lb',h:'BULL LY',f:r=>hasLY?fmt(r.lb):'—'},{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},{k:'tag',h:'Flag',l:1,sv:r=>r.cb===0?0:r.lead===BULL?2:1,f:r=> r.ci>0&&r.cb===0? '<span class="pill r">White space</span>' : r.lead===BULL? '<span class="pill g">BULL leads</span>' : ''}
], fr, {sort:'ci', limit:400});
}
function renderCompetition(hasLY){
const t=A.tot;
const rows = CO_ORDER.filter(c=>t.co[c]>0||t.lco[c]>0).map(c=>({c,n:COS[c],v:t.co[c],lv:t.lco[c],s:t.ci?t.co[c]/t.ci:null,ls:t.li?t.lco[c]/t.li:null}));
rows.forEach(r=>{ r.g=gr(r.v,r.lv); r.ds = r.s!=null&&r.ls!=null? r.s-r.ls : null; });
table($('tb_oem'), [
{k:'n',h:'OEM',l:1,f:r=>'<span class="sw" style="background:'+coColorSlot[r.c]+'"></span>'+(r.c===BULL?'<b>'+r.n+'</b>':r.n)},
{k:'v',h:'Volume',f:r=>fmt(r.v)},{k:'lv',h:'LY',f:r=>hasLY?fmt(r.lv):'—'},{k:'g',h:'YoY',f:r=>growth(r.g)},
{k:'s',h:'Share',f:r=>'<b>'+pct(r.s)+'</b>'},{k:'ls',h:'Share LY',f:r=>pct(r.ls)},{k:'ds',h:'Δ share',f:r=>ppSpan(r.ds)}
], rows, {sort:'v', foot:{n:'Industry',v:fmt(t.ci),lv:fmt(t.li),g:growth(gr(t.ci,t.li)),s:'100%',ls:hasLY?'100%':''}});
const ds = [barDs(periodLabel(), rows.map(r=>r.v), rows.map(r=>col(coColorSlot[r.c])))];
if (hasLY) ds.unshift(barDs('Same period LY', rows.map(r=>r.lv), col('--ly')));
chart('c_cmp_yoy',{type:'bar',data:{labels:rows.map(r=>r.n),datasets:ds},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}},plugins:{legend:{display:hasLY}}}});
const oc = rows.map(r=>r.c);
const sr = [...A.state.entries()].filter(([,a])=>a.ci>0).map(([k,a])=>({k,n:dims.state[k],ci:a.ci,a}));
table($('tb_sm'), [{k:'n',h:'State',l:1,f:r=>'<b>'+esc(r.n)+'</b>'},{k:'ci',h:'Industry',f:r=>fmt(r.ci)}].concat(oc.map(c=>({k:'c'+c,h:COS[c],cls:'c',sv:r=>r.a.co[c]/r.ci,f:r=>r.a.co[c]?pct(r.a.co[c]/r.ci):'·',st:r=>(c===BULL?'font-weight:700;':'')+heat(r.a.co[c]/r.ci,0.9),csv:r=>(r.a.co[c]/r.ci*100).toFixed(1)}))), sr, {sort:'ci', cls:'hm', click:r=>{S.geo.state=r.k; render();}});
$('smcsv').onclick = () => download('oem_share_by_state.csv', $('tb_sm')._csv());
}
function openDealer(k){
const a = A.dealer.get(k); if (!a) return;
const hasLY = S.fy>0, name = dims.dealer[k], fy=S.fy, av=availMonths(fy);
const rtos = [...A.rto.entries()].filter(([,r])=>r.dl===k && (r.ci||r.li)).map(([rk,r])=>({n:dims.rto[rk],di:dims.district[r.di],ci:r.ci,cb:r.cb,ms:ms_(r),lb:r.lb,dms:dms_(r),comp:topComp(r),lead:leader(r)}));
$('mbox').innerHTML = '<div class="mhead"><div><h2>'+esc(name)+'</h2><div class="cs" style="margin:2px 0 0">'+esc([...a.st].map(s=>dims.state[s]).join(', '))+' · AM '+esc([...a.sh].map(s=>dims.sh[s]).join(', '))+' · AAM '+esc([...a.aams].map(s=>dims.aam[s]).join(', '))+' · TM '+esc([...a.tms].map(s=>dims.tm[s]).join(', '))+' · '+periodLabel()+'</div></div><button class="btn" id="mfilter">Filter dashboard to this dealer</button><button class="btn x" id="mclose">✕ Close</button></div>'
+ '<div class="kpis">'+[
{l:'BULL share',v:pct(ms_(a)),d:hasLY?ppSpan(dms_(a))+' vs LY':''},
{l:'BULL registrations',v:fmt(a.cb),d:hasLY?growth(gr(a.cb,a.lb))+' · LY '+fmt(a.lb):''},
{l:'Territory industry',v:fmt(a.ci),d:hasLY?growth(gr(a.ci,a.li))+' · LY '+fmt(a.li):''},
{l:'RTO coverage',v:fmt(a.rtoB.size)+' / '+fmt(a.rto.size),d:'RTOs with a BULL sale'},
{l:'Main competitor',v:esc(topComp(a)),d:''}
].map(x=>'<div class="kpi"><div class="l">'+x.l+'</div><div class="v">'+x.v+'</div><div class="d">'+x.d+'</div></div>').join('')+'</div>'
+ '<div class="grid g2"><div class="card"><h3>BULL registrations by month</h3><div class="cs">'+fyLabel(fy)+(hasLY?' vs '+fyLabel(fy-1):'')+'</div><div class="cv"><canvas id="m_vol"></canvas></div></div>'
+ '<div class="card"><h3>BULL share by month</h3><div class="cs">Share of territory industry</div><div class="cv"><canvas id="m_ms"></canvas></div></div></div>'
+ '<div class="grid g2"><div class="card"><h3>OEM mix in territory</h3><div class="cs">Selected period</div><div class="cv"><canvas id="m_oem"></canvas></div></div>'
+ '<div class="card"><div class="chead"><div><h3>RTO breakdown</h3><div class="cs">Red = white space (industry but no BULL)</div></div><div class="tools"><button class="btn" id="mcsv">CSV</button></div></div><div id="m_rto"></div></div></div>';
$('modal').classList.add('on');
$('mclose').onclick = closeModal;
$('mfilter').onclick = () => { S.geo.dealer = k; closeModal(); render(); };
const ds=[barDs(fyLabel(fy), [...Array(12).keys()].map(m=>av.includes(m)?a.mb[m]:null), col('--s1'))];
if (hasLY) ds.unshift(barDs(fyLabel(fy-1), [...a.lmb], col('--ly')));
chart('m_vol',{type:'bar',data:{labels:ML,datasets:ds},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}});
const ds2=[lineDs(fyLabel(fy), [...Array(12).keys()].map(m=>av.includes(m)&&a.mi[m]>0? +(a.mb[m]/a.mi[m]*100).toFixed(1):null), col('--s1'))];
if (hasLY) ds2.unshift(lineDs(fyLabel(fy-1), [...Array(12).keys()].map(m=>a.lmi[m]>0? +(a.lmb[m]/a.lmi[m]*100).toFixed(1):null), col('--ly'),{borderDash:[5,4]}));
chart('m_ms',{type:'line',data:{labels:ML,datasets:ds2},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:v=>v+'%'}}}}});
const oc = CO_ORDER.filter(c=>a.co[c]>0);
chart('m_oem',{type:'bar',data:{labels:oc.map(c=>COS[c]),datasets:[barDs('Registrations', oc.map(c=>a.co[c]), oc.map(c=>col(coColorSlot[c])))]},options:{indexAxis:'y',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(c.parsed.x)+' · '+pct(a.ci?c.parsed.x/a.ci:null)}}},scales:{x:{beginAtZero:true},y:{grid:{display:false}}}}});
table($('m_rto'), [
{k:'n',h:'RTO',l:1,f:r=>'<b>'+esc(r.n)+'</b><br><span class="flat">'+esc(r.di)+'</span>'},{k:'ci',h:'Industry',f:r=>fmt(r.ci)},{k:'cb',h:'BULL',f:r=>fmt(r.cb)},
{k:'ms',h:'Share',f:r=>pct(r.ms)},{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},{k:'tag',h:'',l:1,sv:r=>r.cb,f:r=>r.ci>0&&r.cb===0?'<span class="pill r">White space</span>':r.lead===BULL?'<span class="pill g">Leads</span>':''}
], rtos, {sort:'ci', maxh:300});
$('mcsv').onclick = () => download(name.replace(/\W+/g,'_')+'_rtos.csv', $('m_rto')._csv());
}
function closeModal(){ $('modal').classList.remove('on'); ['m_vol','m_ms','m_oem'].forEach(id=>{ if(CH[id]){CH[id].destroy(); delete CH[id];} }); }
$('modal').onclick = e => { if (e.target.id==='modal') closeModal(); };
document.addEventListener('keydown', e=>{ if (e.key==='Escape') closeModal(); });
$('tabs').querySelectorAll('button').forEach(b=> b.onclick = () => {
$('tabs').querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===b));
document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('on', s.id==='t-'+b.dataset.t));
S.tab=b.dataset.t; Object.values(CH).forEach(c=>c.resize());
});
const seg = (id, key, fn) => $(id).querySelectorAll('button').forEach(b=> b.onclick = () => { $(id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); S[key]=b.dataset.v; fn(); });
seg('hmmode','hm', ()=>renderDealers(S.fy>0));
seg('mxmode','mx', renderTrends);
seg('rtomode','rto', ()=>renderGeo(S.fy>0));
let dt; $('dsearch').oninput = e => { clearTimeout(dt); dt=setTimeout(()=>{ S.dq=e.target.value; renderDealers(S.fy>0); },200); };
let rt; $('rsearch').oninput = e => { clearTimeout(rt); rt=setTimeout(()=>{ S.rq=e.target.value; renderGeo(S.fy>0); },200); };
$('dcsv').onclick = () => download('dealer_scorecard.csv', $('tb_dl')._csv());
$('rcsv').onclick = () => download('rto_scorecard.csv', $('tb_rto')._csv());
$('mxcsv').onclick = () => download('monthwise_matrix.csv', $('tb_mx')._csv());
$('reset').onclick = () => { FILTERS.forEach(f=>S.geo[f.k]=-1); S.fy=FYS.length-1; S.months=new Set(availMonths(S.fy)); $('f_fy').value=S.fy; render(); };
try { const th = localStorage.getItem('rto-theme'); if (th) document.documentElement.dataset.theme = th; } catch(e){}
$('theme').onclick = () => { const n = document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=n; try{localStorage.setItem('rto-theme',n);}catch(e){} render(); };

const LVL = {zh:{dim:'zh',label:'GM',full:'GM (zonal head)'}, sh:{dim:'sh',label:'AM',full:'AM (state head)'}, aam:{dim:'aam',label:'AAM',full:'AAM'}, tm:{dim:'tm',label:'TM',full:'TM'}};
S.lvl = 'tm'; S.tq = '';
function renderTeam(hasLY){
const L = LVL[S.lvl], map = A[S.lvl], dim = dims[L.dim], av = availMonths(S.fy);
const isOpen = k => dim[k]==='OPEN';
const names = (set, d) => [...set].map(i=>dims[d][i]).filter(x=>x!=='OPEN').join(', ') || 'OPEN';
const rows = [...map.entries()].filter(([,a])=>a.ci>0||a.li>0).map(([k,a])=>({k, n: isOpen(k)?'OPEN (not assigned)':dim[k], open:isOpen(k),
 gm:names(a.zhs,'zh'), am:names(a.sh,'sh'), aam:names(a.aams,'aam'), dl:[...a.dls].filter(d=>d!==OPEN).length, rto:a.rto.size, rtoB:a.rtoB.size,
 ci:a.ci, cb:a.cb, ms:ms_(a), lb:a.lb, g:gr(a.cb,a.lb), dms:dms_(a), comp:topComp(a), tr:av.map(m=>a.mi[m]>0?a.mb[m]/a.mi[m]:null), a}));
const real = rows.filter(r=>!r.open), op = rows.find(r=>r.open), t = A.tot;
const best = real.filter(r=>r.ci>=20).sort((a,b)=>(b.ms||0)-(a.ms||0))[0];
const gain = real.filter(r=>r.dms!=null && r.dms>=0.01).length, lose = real.filter(r=>r.dms!=null && r.dms<=-0.01).length;
$('tkpis').innerHTML = [
 {l:L.full+'s with territory', v:fmt(real.filter(r=>r.ci>0).length), d:'people with industry registrations in the period'},
 {l:'Best share ('+L.label+')', v: best? pct(best.ms):'—', d: best? esc(best.n)+' · '+fmt(best.cb)+' of '+fmt(best.ci):''},
 {l:'Gaining / losing share', v: hasLY? fmt(gain)+' / '+fmt(lose):'—', d:'±1 pp or more vs same period LY'},
 {l:'Industry with no '+L.label, v: fmt(op? op.ci:0), d: t.ci&&op? pct(op.ci/t.ci)+' of industry · BULL share there '+pct(op.ms):'every territory has a '+L.label}
].map(x=>'<div class="kpi"><div class="l">'+x.l+'</div><div class="v">'+x.v+'</div><div class="d">'+x.d+'</div></div>').join('');
$('tch').textContent = 'BULL share by '+L.full;
$('tth').textContent = L.full+' scorecard';
const cr = real.filter(r=>r.ci>=20).sort((a,b)=>(b.ms||0)-(a.ms||0)).slice(0,30);
$('c_team').parentNode.style.height = Math.max(300, cr.length*24+70)+'px';
const ds = [barDs(periodLabel(), cr.map(r=>+((r.ms||0)*100).toFixed(2)), col('--s1'))];
if (hasLY) ds.push(barDs('Same period LY', cr.map(r=> r.a.li? +(r.a.lb/r.a.li*100).toFixed(2):0), col('--ly')));
chart('c_team',{type:'bar',data:{labels:cr.map(r=>r.n),datasets:ds},options:{indexAxis:'y',scales:{x:{beginAtZero:true,ticks:{callback:v=>v+'%'}},y:{grid:{display:false},ticks:{autoSkip:false,font:{size:11}}}},plugins:{legend:{display:hasLY},tooltip:{callbacks:{label:c=>{ const r=cr[c.dataIndex]; return c.datasetIndex===0 ? 'Share '+c.parsed.x.toFixed(1)+'% · BULL '+fmt(r.cb)+' of '+fmt(r.ci) : 'LY '+c.parsed.x.toFixed(1)+'% · BULL '+fmt(r.a.lb)+' of '+fmt(r.a.li); }}}},onClick:(e,els)=>{ if(els.length){ S.geo[S.lvl] = cr[els[0].index].k; render(); } }}});
const q = S.tq.toLowerCase();
const fr = q ? rows.filter(r=>(r.n+' '+r.gm+' '+r.am+' '+r.aam).toLowerCase().includes(q)) : rows;
const cols = [{k:'n',h:L.full,l:1,f:r=> r.open? '<span class="pill n">OPEN</span> not assigned' : '<b>'+esc(r.n)+'</b>'}];
if (S.lvl!=='zh') cols.push({k:'gm',h:'GM',l:1});
if (S.lvl==='aam'||S.lvl==='tm') cols.push({k:'am',h:'AM (state head)',l:1});
if (S.lvl==='tm') cols.push({k:'aam',h:'AAM',l:1});
cols.push(
 {k:'dl',h:'Dealers',f:r=>fmt(r.dl)},
 {k:'rto',h:'RTOs (BULL / all)',sv:r=>r.rtoB/(r.rto||1),f:r=>fmt(r.rtoB)+' / '+fmt(r.rto)},
 {k:'ci',h:'Industry',f:r=>fmt(r.ci)},
 {k:'cb',h:'BULL',f:r=>'<b>'+fmt(r.cb)+'</b>'},
 {k:'ms',h:'Share',f:r=>'<b>'+pct(r.ms)+'</b>'},
 {k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},
 {k:'lb',h:'BULL LY',f:r=>hasLY?fmt(r.lb):'—'},
 {k:'g',h:'BULL YoY',f:r=>growth(r.g)},
 {k:'cpm',h:'Cost / machine',sv:r=>cpRowV(r),f:r=>cpRowF(r),csv:r=>{const v=cpRowV(r);return v==null?'':Math.round(v);}},
 {k:'tr',h:'Share trend',sv:r=>null,f:r=>spark(r.tr),csv:r=>r.tr.map(v=>v==null?'':(v*100).toFixed(1)).join(' | ')},
 {k:'stt',h:'Status',l:1,sv:r=>r.dms,f:r=> r.open? '<span class="pill n">Vacant</span>' : r.cb===0? '<span class="pill r">No BULL sale</span>' : r.dms==null? '<span class="pill n">New</span>' : r.dms>=0.01? '<span class="pill g">Gaining</span>' : r.dms<=-0.01? '<span class="pill r">Losing</span>' : '<span class="pill y">Stable</span>'}
);
const el = $('tb_team'); if (el._lvl !== S.lvl){ el._sort = null; el._lvl = S.lvl; }
table(el, cols, fr, {sort:'cb', click:r=>{ S.geo[S.lvl] = r.k; render(); }, foot:{n:'Total ('+fr.length+')',ci:fmt(t.ci),cb:fmt(t.cb),ms:pct(ms_(t)),dms:ppSpan(dms_(t)),lb:fmt(t.lb),g:growth(gr(t.cb,t.lb))}});
}
seg('lvlmode','lvl', ()=>renderTeam(S.fy>0));
let tt; $('tsearch').oninput = e => { clearTimeout(tt); tt=setTimeout(()=>{ S.tq=e.target.value; renderTeam(S.fy>0); },200); };
$('tcsv').onclick = () => download('sales_team_'+S.lvl+'.csv', $('tb_team')._csv());


const DSE = JSON.parse(document.getElementById('__dse').textContent);
S.lkp = 'mp';
const lkN = n => n==null||!isFinite(n) ? '-' : Math.round(n).toLocaleString('en-IN');
const lkR = n => n==null||!isFinite(n) ? '-' : String(Math.round(n));
const lkP = (n,d) => n==null||!isFinite(n) ? '-' : (n*100).toFixed(d)+'%';
const lkGR = (v,base) => v==null||base==null ? '' : (v>=base ? 'g' : 'r');
const lkScale = (v,min,max,rev) => { if (v==null||!isFinite(v)||max<=min) return ''; let t=(v-min)/(max-min); if(rev) t=1-t; const stops=[[230,124,115],[255,214,102],[87,187,138]]; const s=t<.5?0:1, u=t<.5?t*2:(t-.5)*2; const a=stops[s],b=stops[s+1]; return 'background:rgb('+a.map((x,i)=>Math.round(x+(b[i]-x)*u)).join(',')+')'; };
const lkSalmon = (v,max) => { if(!v||!max) return ''; const t=Math.min(1,v/max); return 'background:rgba(230,124,115,'+(0.15+0.85*t).toFixed(2)+')'; };
const lkLabel = {zone:'Zone',zh:'Zonal Head',sh:'State Head',state:'State',dealer:'Dealer',district:'District',aam:'AAM',tm:'TM',rto:'RTO'};
function lkPeriod(av,ms){if(!ms.length)ms=av;const f=ms[0],t=ms[ms.length-1],all=ms.length===av.length;const o=(p,sel)=>av.map(m=>'<option value="'+m+'"'+(m===sel?' selected':'')+'>'+p+MONTHS[m]+'</option>').join('');return '<select data-k="mfrom" title="Period: from month"'+(all?'':' class="sel"')+'>'+o('From ',f)+'</select><select data-k="mto" title="Period: to month"'+(all?'':' class="sel"')+'>'+o('To ',t)+'</select>';}
function lkFilters(keys){
  const av = availMonths(S.fy), ms=[...S.months].sort((a,b)=>a-b), all = ms.length===av.length;
  return keys.map(k=>{
    if (k==='fy') return '<select data-k="fy" class="sel" title="Year">'+FYS.map((y,i)=>'<option value="'+i+'"'+(i===S.fy?' selected':'')+'>'+y.replace('-',' - ')+'</option>').join('')+'</select>';
    if (k==='month') return lkPeriod(av,ms);
    if (k==='month_old') return '<select data-k="month" title="Month"'+(!all&&ms.length===1?' class="sel"':'')+'><option value="-1">Month</option>'+av.map(m=>'<option value="'+m+'"'+(!all&&ms.length===1&&ms[0]===m?' selected':'')+'>'+MONTHS[m]+'</option>').join('')+'</select>';
    if (k==='qtr') { const qi = all||ms.length<2 ? -1 : QTR.findIndex(q=>{ const x=q.filter(m=>av.includes(m)); return x.length===ms.length && x.every(m=>S.months.has(m)); });
      return '<select data-k="qtr" title="Qtr"'+(qi>=0?' class="sel"':'')+'><option value="-1">Qtr</option>'+QTR.map((q,i)=> q.some(m=>av.includes(m)) ? '<option value="'+i+'"'+(i===qi?' selected':'')+'>Q'+(i+1)+'</option>' : '').join('')+'</select>'; }
    const g = $('f_'+k); if (!g) return '';
    return '<select data-k="'+k+'" title="'+lkLabel[k]+'"'+(S.geo[k]>=0?' class="sel"':'')+'><option value="-1">'+lkLabel[k]+'</option>'+[...g.options].slice(1).map(o=>'<option value="'+o.value+'"'+(+o.value===S.geo[k]?' selected':'')+'>'+esc(o.text)+'</option>').join('')+'</select>';
  }).join('');
}
function lkMS(t){
  let ly=0,lyb=0,cy=0,cyb=0; for(let m=0;m<12;m++){ ly+=t.lmi[m]; lyb+=t.lmb[m]; cy+=t.mi[m]; cyb+=t.mb[m]; }
  const a = ly? lyb/ly : null, b = cy? cyb/cy : null;
  const lo = (x,y) => x==null||y==null ? '' : (x<y?'lo':'hi');
  return '<table class="lk-ms"><tr><td>'+(S.fy>0?FYS[S.fy-1].replace('-',' - '):'—')+'</td><td>'+FYS[S.fy].replace('-',' - ')+'</td></tr><tr><td class="v '+lo(a,b)+'">'+lkP(a,2)+'</td><td class="v '+lo(b,a)+'">'+lkP(b,2)+'</td></tr></table>';
}
const conf = '<div class="lk-conf"><b>Confidential Notice:</b> This document / data is the property of Bull Machines Private Limited and is intended solely for internal circulation among Bull’s current employees and active partners. It is strictly prohibited to forward or circulate or recreate in any means in this document without prior written approval from an authorized signatory of Bull Machines. Any unauthorized distribution via Email, WhatsApp, Social Media, Printout or any other medium is considered an offense.</div>';
const logo = '<img class="lk-logo-img" src="'+document.getElementById('__logo').getAttribute('src')+'" alt="BULL">';
const lyLbl = () => S.fy>0 ? FYS[S.fy-1].replace('-',' - ') : '—';
const cyLbl = () => FYS[S.fy].replace('-',' - ');
function lkMonthTable(labelCls, rows){
  let h = '<table><tr><td class="h '+labelCls+'">Month</td>'+MONTHS.map((m,i)=>'<td class="mh'+lkMonCls(i)+'" data-f="month" data-v="'+i+'" title="Click to show only '+m+'">'+m+'</td>').join('')+'</tr>';
  rows.forEach(r=>{ h += '<tr><td class="h '+labelCls+'">'+r.l+'</td>'+r.v.map((v,i)=>'<td class="'+(r.c?r.c(i):'')+lkMonCls(i)+'" data-f="month" data-v="'+i+'">'+v+'</td>').join('')+'</tr>'; });
  return h+'</table>';
}
function lkYearPanel(title, cls, cols, rows, tot){
  let h = '<div class="lk-panel '+cls+'"><div class="ph">'+title+'</div><div class="pb"><table>';
  h += '<tr><td style="background:transparent;border:0" colspan="'+cols.length+'"></td><td class="yh" colspan="3">'+lyLbl()+'</td><td class="yh" colspan="3">'+cyLbl()+'</td></tr>';
  h += '<tr>'+lkHdr(title==='DEALER WISE'?'dealer':title==='DISTRICT WISE'?'district':null, cols)+'</tr>';
  h += rows.join('');
  h += '<tr><td class="gt t" colspan="'+cols.length+'">Grand total</td><td class="gt">'+lkN(tot.li)+'</td><td class="gt">'+lkN(tot.lb)+'</td><td class="gt">'+lkP(tot.li?tot.lb/tot.li:null,1)+'</td><td class="gt">'+lkN(tot.ci)+'</td><td class="gt">'+lkN(tot.cb)+'</td><td class="gt">'+lkP(tot.ci?tot.cb/tot.ci:null,1)+'</td></tr>';
  return h+'</table></div></div>';
}
const yrCells = a => { const l = a.li? a.lb/a.li : null, c = a.ci? a.cb/a.ci : null;
  return '<td>'+lkN(a.li)+'</td><td>'+lkN(a.lb)+'</td><td>'+lkP(l,1)+'</td><td>'+lkN(a.ci)+'</td><td>'+lkN(a.cb)+'</td><td class="'+(c==null?'':(l==null||c>=l?'g':'r'))+'">'+lkP(c,1)+'</td>'; };
function lkMarketProgress(){
  const t=A.tot, av=availMonths(S.fy), has=m=>av.includes(m);
  let lc=0,cc=0,lbc=0,cbc=0; const I={ly:[],lyc:[],ca:[],cy:[],mom:[],ytd:[]}, B={ly:[],lyc:[],ca:[],cy:[],diff:[],mom:[],ytd:[]}, MS={ly:[],cy:[]}, YS={ly:[],cy:[]};
  for (let m=0;m<12;m++){
    lc+=t.lmi[m]; lbc+=t.lmb[m]; if (has(m)){ cc+=t.mi[m]; cbc+=t.mb[m]; }
    I.ly[m]=t.lmi[m]; I.lyc[m]=lc; I.ca[m]=has(m)?t.mi[m]:null; I.cy[m]=cc; I.mom[m]=has(m)&&t.lmi[m]?t.mi[m]/t.lmi[m]-1:null; I.ytd[m]=lc?cc/lc-1:null;
    B.ly[m]=t.lmb[m]; B.lyc[m]=lbc; B.ca[m]=has(m)?t.mb[m]:null; B.cy[m]=cbc; B.diff[m]=(has(m)?t.mb[m]:0)-t.lmb[m]; B.mom[m]=has(m)&&t.lmb[m]?t.mb[m]/t.lmb[m]-1:null; B.ytd[m]=lbc?cbc/lbc-1:null;
    MS.ly[m]=t.lmi[m]?t.lmb[m]/t.lmi[m]:null; MS.cy[m]=has(m)&&t.mi[m]?t.mb[m]/t.mi[m]:null;
    YS.ly[m]=lc?lbc/lc:null; YS.cy[m]=cc?cbc/cc:null;
  }
  const sg = v => v==null?'':(v>=0?'g':'r');
  const ind = lkMonthTable('hc',[
    {l:'Ly Ind', v:I.ly.map(lkR), c:()=> 'ly'},
    {l:'Ly Cum', v:I.lyc.map(lkR), c:()=> 'ly'},
    {l:'Curr Year-Actuals', v:I.ca.map(lkR), c:i=> has(i)? lkGR(I.ca[i],I.ly[i]) : ''},
    {l:'Curr Year-YTD', v:I.cy.map(lkR), c:i=> has(i)? lkGR(I.cy[i],I.lyc[i]) : ''},
    {l:'M on M Ind Growth (%)', v:I.mom.map(v=>lkP(v,1)), c:i=> sg(I.mom[i])},
    {l:'YTD Ind Growth %', v:I.ytd.map(v=>lkP(v,0)), c:i=> sg(I.ytd[i])}]);
  const bul = lkMonthTable('hg',[
    {l:'Ly Bull Sales', v:B.ly.map(lkN), c:()=> 'ly'},
    {l:'Ly Cum', v:B.lyc.map(lkN), c:()=> 'ly'},
    {l:'Bull Actual', v:B.ca.map(lkN), c:i=> has(i)? lkGR(B.ca[i],B.ly[i]) : ''},
    {l:'YTD - Curr Year', v:B.cy.map(lkN), c:i=> has(i)? lkGR(B.cy[i],B.lyc[i]) : ''},
    {l:'M on M Volume-Diff', v:B.diff.map(lkN), c:i=> has(i)? sg(B.diff[i]) : ''},
    {l:'Bull M on M Growth-(%)', v:B.mom.map(v=>lkP(v,0)), c:i=> sg(B.mom[i])},
    {l:'YTD Bull Growth %', v:B.ytd.map(v=>lkP(v,0)), c:i=> sg(B.ytd[i])}]);
  const mms = lkMonthTable('hg',[
    {l:'Ly Market Share', v:MS.ly.map(v=>lkP(v,2))},
    {l:'Curr Market Share', v:MS.cy.map(v=>lkP(v,2)), c:i=> lkGR(MS.cy[i],MS.ly[i])}]);
  const yms = lkMonthTable('hg',[
    {l:'LY YTD Market Share %', v:YS.ly.map(v=>lkP(v,2))},
    {l:'YTD Market Share %', v:YS.cy.map(v=>lkP(v,2)), c:i=> lkGR(YS.cy[i],YS.ly[i])}]);
  const dl = [...lkW('dealer').dealer.entries()].filter(([,a])=>a.ci||a.li).sort(lkSorter('dealer','ci')).map(([k,a])=>'<tr'+lkRow('dealer',k)+'><td class="nm">'+esc(dims.dealer[k])+'</td>'+yrCells(a)+'</tr>');
  const di = [...lkW('district').dist.entries()].filter(([,a])=>a.ci||a.li).sort(lkSorter('district','li')).map(([k,a])=>'<tr'+lkRow('district',k)+'><td class="nm">'+esc(dims.district[k])+'</td>'+yrCells(a)+'</tr>');
  const tree = new Map();
  [...lkW('rto').rto.entries()].filter(([,a])=>a.ci||a.li).forEach(([k,a])=>{ const st=[...a.st][0], d=a.di; if(!tree.has(st)) tree.set(st,{li:0,ci:0,d:new Map()}); const s=tree.get(st); s.li+=a.li; s.ci+=a.ci; if(!s.d.has(d)) s.d.set(d,{li:0,ci:0,r:[]}); const dd=s.d.get(d); dd.li+=a.li; dd.ci+=a.ci; dd.r.push([k,a]); });
  const rt = [];
  [...tree.entries()].sort((x,y)=>y[1].li-x[1].li||y[1].ci-x[1].ci).forEach(([st,s])=>{ let first=true; const n=[...s.d.values()].reduce((c,d)=>c+d.r.length,0);
    [...s.d.entries()].sort((x,y)=>y[1].li-x[1].li||y[1].ci-x[1].ci).forEach(([d,dd])=>{ let fd=true; dd.r.sort((x,y)=>y[1].li-x[1].li||y[1].ci-x[1].ci).forEach(([k,a])=>{
      rt.push('<tr'+lkRow('rto',k)+'>'+(first?'<td class="nm'+lkOn('state',st)+'" data-f="state" data-v="'+st+'" title="Click to filter by this state" rowspan="'+n+'" style="vertical-align:top">'+esc(dims.state[st])+'</td>':'')+(fd?'<td class="nm'+lkOn('district',d)+'" data-f="district" data-v="'+d+'" title="Click to filter by this district" rowspan="'+dd.r.length+'" style="vertical-align:top">'+esc(dims.district[d])+'</td>':'')+'<td class="nm">'+esc(dims.rto[k])+'</td>'+yrCells(a)+'</tr>'); first=false; fd=false; }); }); });
  return conf
   + '<div class="lk-row" style="justify-content:space-between"><div class="lk-fs" style="width:820px">'+lkFilters(['zone','zh','state','sh','fy','month','dealer','qtr','district'])+'</div>'
   + '<div style="width:250px"><div class="lk-sub" style="margin-top:0">Market Share</div>'+lkMS(A.tot)+'</div>'
   + '<div class="lk-banner w" style="flex:1;max-width:700px">'+logo+'<span>DASHBOARD - MARKET-SHARE PROGRESS</span></div></div>'
   + '<div class="lk-row" style="margin-top:10px"><div style="width:560px;flex:none">'
   + '<div class="lk-title">INDUSTRY SALES</div>'+ind
   + '<div class="lk-title" style="margin-top:22px">BULL SALES</div>'+bul
   + '<div class="lk-sub" style="margin-top:22px">M on M - BULL MARKET SHARE %</div>'+mms
   + '<div class="lk-sub" style="margin-top:22px">YTD - BULL MARKET SHARE %</div>'+yms
   + '</div>'
   + '<div style="width:400px;flex:none">'+lkYearPanel('DEALER WISE','',['Dealer'],dl,lkW('dealer').tot)+'</div>'
   + '<div style="width:400px;flex:none">'+lkYearPanel('DISTRICT WISE','lime',['District'],di,lkW('district').tot)+'</div>'
   + '<div style="flex:1;min-width:0">'+lkYearPanel('RTO WISE','',['State','District','RTO'],rt,lkW('rto').tot)+'</div>'
   + '</div>';
}
function dseFor(stIdx, dIdx){ return DSE[(dims.state[stIdx]||'').toLowerCase()+'|'+(dims.district[dIdx]||'').toLowerCase()] || []; }
function lkTopFocus(){
  const t=A.tot;
  const allD=[...lkW('district').dist.entries()], ds=allD.filter(([,a])=>a.ci||a.li);
  const dseSet=new Set(); allD.forEach(([k,a])=>dseFor([...a.st][0],k).forEach(n=>dseSet.add(n)));
  const kp=[['IND VOLUME YTD',lkN(t.ci)],['BULL SALES YTD',lkN(t.cb)],['DISTRICT COUNT',lkN(allD.length)],['DSE COUNT',lkN(dseSet.size)],['ASP COUNT','—']];
  const ly = ds.filter(([,a])=>a.li>0).sort((x,y)=>y[1].li-x[1].li);
  const lyMax = ly.length? ly[0][1].li:0, lyMin = ly.length? ly[ly.length-1][1].li:0;
  let lyT = '<table><tr><td class="ch">District</td><td class="ch">Ind Sales</td><td class="ch">Bull Sales</td></tr>'+ly.map(([k,a])=>'<tr'+lkRow('district',k)+'><td class="t" style="background:#ffecb3">'+esc(dims.district[k])+'</td><td style="'+lkScale(a.li,lyMin,lyMax)+'">'+lkN(a.li)+'</td><td style="background:#ffecb3">'+lkN(a.lb)+'</td></tr>').join('')+'</table>';
  const cy = ds.filter(([,a])=>a.ci>0).sort((x,y)=>y[1].ci-x[1].ci);
  const bMax = Math.max(0,...cy.map(([,a])=>a.cb));
  let cyT = '<table><tr><td class="ch">District</td><td class="ch">Ind Sales</td><td class="ch">Bull Sales</td><td class="ch">Activity Done</td></tr>'+cy.map(([k,a])=>'<tr'+lkRow('district',k)+'><td class="t" style="background:#ffecb3">'+esc(dims.district[k])+'</td><td style="background:#ffecb3">'+lkN(a.ci)+'</td><td style="'+lkScale(a.cb,0,bMax)+'">'+lkN(a.cb)+'</td><td style="background:#eee;color:#9aa0a6" title="Activity data is not in the sheet yet">—</td></tr>').join('')+'</table>';
  const co = CO_ORDER.filter(c=>t.co[c]>0).sort((a,b)=>t.co[b]-t.co[a]); const cMax = co.length? t.co[co[0]]:0;
  let coT = '<table><tr><td class="ch">Company</td><td class="ch">Qty</td><td class="ch">Mkt Share %</td></tr>'+co.map(c=>'<tr><td class="t">'+COS[c]+'</td><td style="'+lkSalmon(t.co[c],cMax)+'">'+lkN(t.co[c])+'</td><td style="'+lkSalmon(t.co[c],cMax)+'">'+(t.ci?(t.co[c]/t.ci*100).toFixed(2).replace(/\.?0+$/,'')+'%':'-')+'</td></tr>').join('')+'</table>';
  const rr = [...lkW('rto').rto.entries()].filter(([,a])=>a.ci>0).sort((x,y)=>y[1].ci-x[1].ci).slice(0,300);
  let rtT = '<table><tr><td class="ch">RTO</td><td class="ch">District</td><td class="ch">State</td><td class="ch">Dealer</td><td class="ch">Qty</td><td class="ch">Bull Sales</td><td class="ch">DSE Avl in the District</td><td class="ch">ASP</td></tr>'+rr.map(([k,a])=>{ const n=dseFor([...a.st][0],a.di).length; return '<tr'+lkRow('rto',k)+'><td class="t" style="background:#ffecb3">'+esc(dims.rto[k])+'</td><td class="t" style="background:#ffecb3">'+esc(dims.district[a.di])+'</td><td class="t" style="background:#ffecb3">'+esc([...a.st].map(s=>dims.state[s]).join(', '))+'</td><td class="t" style="background:#ffecb3">'+esc(dims.dealer[a.dl])+'</td><td style="background:#ffecb3">'+lkN(a.ci)+'</td><td style="background:#ffecb3">'+lkN(a.cb)+'</td><td style="'+(n===0?'background:#e67c73':'background:#ffecb3')+'">'+n+'</td><td class="t" style="background:#ffecb3">'+aspCell(stKey(dims.state[[...a.st][0]])+'|'+dKey(dims.district[a.di]))+'</td></tr>'; }).join('')+'</table>';
  return conf
   + '<div class="lk-row" style="align-items:center"><div class="lk-banner" style="width:480px">'+logo+'<span>TOP FOCUS REGIONS</span></div><div class="lk-fs" style="width:360px;margin-left:30px">'+lkFilters(['state','month','district','dealer'])+'</div>'
   + '<div style="margin-left:auto;width:300px"><div class="lk-sub" style="margin:0 0 2px">RTO- Data - Current Year</div><div style="max-height:190px;overflow:auto">'+coT+'</div></div></div>'
   + '<div class="lk-row" style="margin-top:6px;align-items:flex-end"><div class="lk-kpis">'+kp.map(([l,v])=>'<div class="lk-kpi"><b>'+l+'</b><span>'+v+'</span></div>').join('')+'</div>'
   + '<div style="margin-left:300px;width:240px"><div class="lk-sub" style="font-size:13px;text-decoration:none;margin:0 0 2px">BULL MARKET SHARE-YTD</div>'+lkMS(t)+'</div></div>'
   + '<div class="lk-row" style="margin-top:10px">'
   + '<div style="width:300px;flex:none"><div class="lk-title">Last Year Sales</div><div style="max-height:1100px;overflow:auto">'+lyT+'</div></div>'
   + '<div style="width:380px;flex:none"><div class="lk-title">Top Focus Districts</div><div style="max-height:1100px;overflow:auto">'+cyT+'</div></div>'
   + '<div style="flex:1;min-width:0"><div class="lk-title">Top Focus RTOs</div><div style="max-height:1100px;overflow:auto">'+rtT+'</div><div class="lk-note">Activity Done and ASP come from data that is not in the CE MARKETING ANALYSIS sheet yet. DSE availability is counted from CRM MASTER.</div></div>'
   + '</div>';
}
function lkStatewise(){
  const rows=[...lkW('state').state.entries()].filter(([,a])=>a.ci||a.li).sort(lkSorter('state','li')), t=lkW('state').tot;
  let h='<table><tr><td style="background:#f0f4c3;border:0;text-align:center" colspan="7"><div class="lk-sub" style="font-size:18px">STATE WISE</div></td></tr><tr><td style="background:#f0f4c3;border:0"></td><td class="yh" colspan="3">'+lyLbl()+'</td><td class="yh" colspan="3">'+cyLbl()+'</td></tr>';
  h+='<tr>'+lkHdr('state',['State'])+'</tr>';
  rows.forEach(([k,a])=>{ const l=a.li?a.lb/a.li:null, c=a.ci?a.cb/a.ci:null; h+='<tr'+lkRow('state',k)+'><td class="nm">'+esc(dims.state[k])+'</td><td>'+lkN(a.li)+'</td><td>'+lkN(a.lb)+'</td><td>'+(l==null?'-':l.toFixed(2))+'</td><td>'+lkN(a.ci)+'</td><td>'+lkN(a.cb)+'</td><td class="'+(c==null?'':(l==null||c>=l?'g':'r'))+'">'+lkP(c,1)+'</td></tr>'; });
  h+='<tr><td class="gt t">Grand total</td><td class="gt">'+lkN(t.li)+'</td><td class="gt">'+lkN(t.lb)+'</td><td class="gt">'+(t.li?(t.lb/t.li).toFixed(2):'-')+'</td><td class="gt">'+lkN(t.ci)+'</td><td class="gt">'+lkN(t.cb)+'</td><td class="gt">'+lkP(t.ci?t.cb/t.ci:null,1)+'</td></tr></table>';
  return conf
   + '<div class="lk-row" style="align-items:center"><div class="lk-banner" style="width:480px">'+logo+'<span>STATE WISE FOCUS</span></div><div class="lk-fs" style="margin-left:30px">'+lkFilters(['state','month','dealer','district'])+'</div></div>'
   + '<div class="lk-row" style="margin-top:14px;align-items:flex-start;gap:16px"><div style="width:560px;flex:none;border:1px solid #9e9e9e;background:#f0f4c3">'+h+'</div>'+lkMapPanel()+'</div>';
}
function renderTrad(){
  const el = $('lk'); if (!el) return; LKW = {};
  const body = S.lkp==='tf' ? lkTopFocus() : S.lkp==='sw' ? lkStatewise() : lkMarketProgress();
  el.innerHTML = lkSelBar() + body + '<div class="lk-foot">Data Last Updated: '+esc(D.updated)+' · same months compared across both years · Privacy Policy</div>';
  if (S.lkp==='sw') lkDrawMap();
  el.querySelectorAll('select[data-k]').forEach(s=> s.onchange = () => {
    const k=s.dataset.k, v=+s.value, av=availMonths(S.fy);
    if (k==='fy'){ S.fy=v; S.months=new Set(availMonths(v)); $('f_fy').value=v; }
    else if (k==='mfrom'||k==='mto'){ const cur=[...S.months].sort((a,b)=>a-b); let f=k==='mfrom'?v:(cur.length?cur[0]:av[0]), t=k==='mto'?v:(cur.length?cur[cur.length-1]:av[av.length-1]); if(f>t){ if(k==='mfrom') t=f; else f=t; } S.months=new Set(av.filter(m=>m>=f&&m<=t)); if(!S.months.size) S.months=new Set(av); }
    else if (k==='month'){ S.months = v<0 ? new Set(av) : new Set([v]); }
    else if (k==='qtr'){ S.months = v<0 ? new Set(av) : new Set(QTR[v].filter(m=>av.includes(m))); if(!S.months.size) S.months=new Set(av); }
    else S.geo[k]=v;
    render();
  });
}
$('lknav').querySelectorAll('button').forEach(b=> b.onclick = () => { $('lknav').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); S.lkp=b.dataset.p; renderTrad(); });
$('tabs').querySelectorAll('button').forEach(b=> b.addEventListener('click', () => document.body.classList.toggle('trad', b.dataset.t==='trad')));

S.mapm = 'ms';
let GEOP = null;
const MAP_SRC = '/n8n/india.json';
const ST_ALIAS = {'andaman & nicobar island':'andaman and nicobar islands','andaman and nicobar':'andaman and nicobar islands','ut of dnh and dd':'dadra and nagar haveli and daman and diu','dnh and dd':'dadra and nagar haveli and daman and diu','orissa':'odisha','pondicherry':'puducherry','nct of delhi':'delhi'};
const stKey = s => { const k=String(s||'').trim().toLowerCase(); return ST_ALIAS[k]||k; };
const dKey = s => String(s||'').trim().toLowerCase().replace(/[^a-z]/g,'');
function lkLoad(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>rej(new Error('load '+src)); document.head.appendChild(s); }); }
function lkGeo(){
  if (GEOP) return GEOP;
  GEOP = (async () => {
    if (!window.d3) await lkLoad('/n8n/lib/d3.min.js');
    if (!window.topojson) await lkLoad('/n8n/lib/topojson-client.min.js');
    const t = await fetch(MAP_SRC).then(r=>{ if(!r.ok) throw new Error('map '+r.status); return r.json(); });
    return { states: topojson.feature(t, t.objects.states), districts: topojson.feature(t, t.objects.districts) };
  })();
  GEOP.catch(()=>{ GEOP = null; });
  return GEOP;
}
const MAPM = { ms:{l:'BULL share '+'(CY)', f:'pct'}, dms:{l:'Share change vs LY', f:'pp'}, cb:{l:'BULL volume', f:'n'}, ci:{l:'Industry volume', f:'n'} };
function lkMapPanel(){
  const st = S.geo.state>=0 ? dims.state[S.geo.state] : null;
  return '<div class="lk-map"><div class="mh"><b>'+(st? esc(st).toUpperCase()+' – DISTRICT MAP' : 'INDIA MAP')+'</b><span class="sp"></span>'
   + '<div class="mseg" id="mapmode">'+Object.entries(MAPM).map(([k,v])=>'<button data-m="'+k+'"'+(k===S.mapm?' class="on"':'')+'>'+v.l+'</button>').join('')+'</div>'
   + (st? '<button class="mback" id="mapback">← All India</button>' : '')
   + '</div><div class="mbody" id="mapbody"><div class="mmsg">Loading map…</div></div><div class="mleg" id="mapleg"></div></div>';
}
const TGT=window.__BMI.TGT;let _TGK=null;const DP=window.__BMI.DP;const CPM=window.__BMI.CPM;const TGM={tg:1,dv:1,cv:1,co:1,dp:1,cpm:1};
// ---- Cost per machine layer (03-Dec-2026): 'Cost per machine SH wise' sheet, state head rows by month; lower is better ----
function cpFyKey(off){try{var f=FYS[S.fy+(off||0)];return f==null?null:String(f).replace(/\s+/g,'');}catch(e){return null;}}
function cpMonths(){return [...S.months].filter(function(m){return m>=0&&m<12;}).sort(function(a,b){return a-b;});}
function cpAvg(arr){if(!arr)return null;var s=0,n=0;cpMonths().forEach(function(m){var v=arr[m];if(v!=null&&v>0){s+=v;n++;}});return n?s/n:null;}
function cpEVal(i,off){var e=CPM.e[i];if(!e)return null;var k=cpFyKey(off);return k?cpAvg(e[4][k]):null;}
function cpZVal(i,off){var z=CPM.z[i];if(!z)return null;var k=cpFyKey(off);return k?cpAvg(z[2][k]):null;}
function cpFmt(v){return v==null?'–':'₹'+Math.round(v).toLocaleString('en-IN');}
var _CPR=null,_CPRK='';
function cpRange(){var k=S.fy+'|'+cpMonths().join(',');if(_CPR&&_CPRK===k)return _CPR;var v=[];CPM.e.forEach(function(e,i){var x=cpEVal(i,0);if(x!=null)v.push(x);});v.sort(function(a,b){return a-b;});var lo=v.length?v[0]:0,hi=v.length?v[v.length-1]:1;if(hi<=lo)hi=lo+1;_CPRK=k;_CPR=[lo,hi];return _CPR;}
function cpCol(v){if(v==null)return '#9aa0a6';var r=cpRange();var t=(v-r[0])/(r[1]-r[0]);return mgCol(1-Math.max(0,Math.min(1,t)));}
var _CPI=null;
function cpIdx(){if(_CPI)return _CPI;_CPI={d:new Map(),s:new Map()};(CPM.d||[]).forEach(function(r){var sk=stKey(r[0]);_CPI.d.set(sk+'|'+dKey(r[1]),r[2]);var x=_CPI.s.get(sk);if(!x){x=new Map();_CPI.s.set(sk,x);}x.set(r[2],(x.get(r[2])||0)+1);});return _CPI;}
function cpKey(key,off){if(!key||!CPM||!CPM.ok)return null;var I=cpIdx();if(String(key).indexOf('|')>=0){var e=I.d.get(key);if(e==null)return null;var v=cpEVal(e,off);return {v:v,P:[[e,v,1]]};}var m=I.s.get(key);if(!m)return null;var s=0,w=0,P=[];m.forEach(function(c,e){var v=cpEVal(e,off);P.push([e,v,c]);if(v!=null){s+=v*c;w+=c;}});return {v:w?s/w:null,P:P};}
function cpVal(a){var g=cpKey(a&&a._k,0);return g?g.v:null;}
function cpRows(key){var g=cpKey(key,0);if(!g)return '';var ly=cpKey(key,-1);var R=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};var ch=(ly&&ly.v&&g.v!=null)?(g.v/ly.v-1):null;
return R('<b>Cost / machine</b> ('+periodLabel()+')','<b style=color:'+cpCol(g.v)+'>'+cpFmt(g.v)+'</b>')+(ly&&ly.v!=null?R('Same months LY',cpFmt(ly.v)+(ch!=null?' <span style=color:'+(ch<=0?'#1e8e3e':'#c62828')+'>'+(ch>=0?'+':'')+Math.round(ch*100)+'%</span>':'')):'')+g.P.slice(0,4).map(function(p){var e=CPM.e[p[0]];return R('· SH '+esc(e[0])+(g.P.length>1?' ('+p[2]+' dist.)':''),cpFmt(p[1]));}).join('');}
function cpTip(key){var h=cpRows(key);return h?'<table style=margin-top:4px>'+h+'</table>':'';}
// Sales team: person value from the districts of their territory (TM / AAM / AM), zone rows for GM
function cpNm(s){return String(s||'').toLowerCase().replace(/\bmr\b\.?/g,' ').replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(function(w){return w.length>1;});}
function cpPerson(a,lvl,name){if(!CPM||!CPM.ok||!a)return null;
if(lvl==='zh'){var nn=cpNm(name);for(var i=0;i<CPM.z.length;i++){var zn=cpNm(CPM.z[i][0]);if(nn.length&&zn.length&&(nn[0]===zn[0]||nn.some(function(w){return w===zn[0];})))return {v:cpZVal(i,0),ly:cpZVal(i,-1),src:'zone row: '+CPM.z[i][0]};}}
var I=cpIdx(),acc=new Map();try{a.rto.forEach(function(rk){var r=A.rto.get(rk);if(!r)return;var s0=[...r.st][0];if(s0==null)return;var e=I.d.get(stKey(dims.state[s0])+'|'+dKey(dims.district[r.di]));if(e==null)return;acc.set(e,(acc.get(e)||0)+Math.max(1,r.ci||0));});}catch(err){}
if(!acc.size)return null;var s=0,w=0,sl=0,wl=0,names=[];acc.forEach(function(c,e){var v=cpEVal(e,0),l=cpEVal(e,-1);if(names.indexOf(CPM.e[e][0])<0)names.push(CPM.e[e][0]);if(v!=null){s+=v*c;w+=c;}if(l!=null){sl+=l*c;wl+=c;}});
return {v:w?s/w:null,ly:wl?sl/wl:null,src:(acc.size>1?'mix of ':'SH ')+names.slice(0,3).join(', ')+(names.length>3?'…':'')};}
function cpRowV(r){if(r._cp===undefined)r._cp=cpPerson(r.a,S.lvl,r.n);return r._cp?r._cp.v:null;}
function cpRowF(r){cpRowV(r);var c=r._cp;if(!c)return '<span class=flat>no data</span>';var ch=(c.ly&&c.v!=null)?c.v/c.ly-1:null;
return '<b style=color:'+cpCol(c.v)+'>'+cpFmt(c.v)+'</b>'+(ch!=null?' <span class=flat style=color:'+(ch<=0?'#1e8e3e':'#c62828')+'>'+(ch>=0?'+':'')+Math.round(ch*100)+'%</span>':'')+(S.lvl!=='zh'&&S.lvl!=='sh'?'<div class=flat style=font-size:11px>'+esc(c.src)+'</div>':(c.src.indexOf('mix')===0?'<div class=flat style=font-size:11px>'+esc(c.src)+'</div>':''));}
// Sales team: state-head tracker card
function cpTeamCard(){var el=$('tb_cpm');if(!el)return;if(!CPM||!CPM.ok){el.innerHTML='<div class=flat style=padding:12px>'+esc((CPM&&CPM.err)||'Cost per machine sheet not available')+'</div>';return;}
var fk=cpFyKey(0),ML2=['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];var sel=new Set(cpMonths());
var rows=CPM.z.map(function(z,i){return {n:z[0],reg:z[1],zone:z[1],isZ:1,arr:z[2][fk]||[],v:cpZVal(i,0),ly:cpZVal(i,-1)};}).concat(CPM.e.map(function(e,i){return {n:e[0],reg:e[1],zone:e[2],isZ:0,arr:e[4][fk]||[],v:cpEVal(i,0),ly:cpEVal(i,-1),st:e[3].join(', ')};}));
rows.forEach(function(r){r.ch=(r.ly&&r.v!=null)?r.v/r.ly-1:null;});
var q=(S.cpq||'').toLowerCase();var fr=q?rows.filter(function(r){return (r.n+' '+r.reg+' '+(r.st||'')).toLowerCase().indexOf(q)>=0;}):rows;
var cell=function(v,on){return '<span style="display:inline-block;min-width:54px;padding:1px 4px;border-radius:6px;'+(v!=null?'background:color-mix(in srgb,'+cpCol(v)+' 22%,transparent);':'')+(on?'font-weight:700':'opacity:.55')+'">'+(v!=null?Math.round(v/1000*10)/10+'k':'–')+'</span>';};
var cols=[{k:'n',h:'State head',l:1,f:function(r){return (r.isZ?'<span class="pill n">Zone</span> ':'')+'<b>'+esc(r.n)+'</b>';}},{k:'reg',h:'States (as in sheet)',l:1,f:function(r){return esc(r.reg)+(r.st&&r.st!==r.reg?'<div class=flat style=font-size:11px>'+esc(r.st)+'</div>':'');}},
{k:'v',h:'Cost / machine · '+periodLabel(),f:function(r){return '<b style=color:'+cpCol(r.v)+'>'+cpFmt(r.v)+'</b>';},csv:function(r){return r.v==null?'':Math.round(r.v);}},
{k:'ly',h:'Same months LY',f:function(r){return cpFmt(r.ly);},csv:function(r){return r.ly==null?'':Math.round(r.ly);}},
{k:'ch',h:'Change',f:function(r){return r.ch==null?'<span class=flat>–</span>':'<b style=color:'+(r.ch<=0?'#1e8e3e':'#c62828')+'>'+(r.ch>=0?'+':'')+Math.round(r.ch*100)+'%</b>';},csv:function(r){return r.ch==null?'':Math.round(r.ch*100);}}]
.concat(ML2.map(function(m,i){return {k:'m'+i,h:m,sv:function(r){return r.arr[i];},f:function(r){return cell(r.arr[i],sel.has(i));},csv:function(r){return r.arr[i]==null?'':Math.round(r.arr[i]);}};}))
.concat([{k:'tr',h:'Trend',sv:function(){return null;},f:function(r){return spark(r.arr.map(function(v){return v==null?null:v;}));},csv:function(){return '';}}]);
table(el,cols,fr,{sort:'v',dir:1});
var hd=$('cpm_h');if(hd)hd.textContent='Cost per machine by state head · FY '+(FYS[S.fy]||'');}

// ---- DPMS layer (03-Dec-2026): dealer DPMS score from CRM - CSD MASTER (cDelrName, OTSC); target 90 for every dealer ----
var DPT=(DP&&DP.target)||90;
function dpSq(s){return String(s||'').toLowerCase().replace(/&/g,' and ').replace(/\bm\s*\/\s*s\.?/g,' ').replace(/[^a-z0-9]+/g,' ').replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull)\b/g,' ').replace(/\s+/g,'');}
var _DPN=null;
function dpOf(k){if(!DP||!DP.d)return null;var n=dims.dealer[k];if(n==null)return null;if(DP.d[n])return DP.d[n];if(!_DPN){_DPN={};Object.keys(DP.d).forEach(function(x){_DPN[dpSq(x)]=DP.d[x];});}return _DPN[dpSq(n)]||null;}
function dpBand(s){return s==null?'#9aa0a6':s>=DPT?'#1e8e3e':s>=DPT-15?'#ef6c00':'#c62828';}
function dpFmt(s){return s==null?'–':(+s).toFixed(1)+'%';}
function dpDate(d){if(!d)return '';var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];var p=String(d).split('-');return (+p[2])+'-'+M[+p[1]-1]+'-'+p[0];}
function dpMon(ym){var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];var p=String(ym).split('-');return M[+p[1]-1]+" '"+String(p[0]).slice(2);}
var _DPI=null,_DPA=null;
function dpIdx(){if(_DPI&&_DPA===A)return _DPI;_DPA=A;_DPI={d:new Map(),s:new Map()};try{A.rto.forEach(function(r){if(r==null||r.dl==null||r.dl<0)return;var s0=[...r.st][0];if(s0==null)return;var sk=stKey(dims.state[s0]);var dk=sk+'|'+dKey(dims.district[r.di]);[[_DPI.d,dk],[_DPI.s,sk]].forEach(function(p){var x=p[0].get(p[1]);if(!x){x=new Set();p[0].set(p[1],x);}x.add(r.dl);});});}catch(e){}return _DPI;}
function dpKey(key){if(!key||!DP||!DP.d)return null;var I=dpIdx();var set=(String(key).indexOf('|')>=0?I.d:I.s).get(key);if(!set)return null;var b=0,c=0,L=[];set.forEach(function(k){var o=dpOf(k);if(!o||!o.last||o.last[3]==null)return;L.push({n:dims.dealer[k],s:o.last[3],b:o.last[1],c:o.last[2]});if(o.last[1]>0){b+=o.last[1];c+=o.last[2];}});if(!L.length)return null;var s=b>0?Math.round(c/b*10000)/100:(L.length===1?L[0].s:null);if(s==null)return null;L.sort(function(x,y){return x.s-y.s;});return {s:s,b:b,c:c,L:L};}
function dpVal(a){var g=dpKey(a&&a._k);return g?g.s:null;}
function dpTip(key){var g=dpKey(key);if(!g)return '';var R=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};return '<table style=margin-top:4px>'+R('<b>DPMS</b> (as on '+dpDate(DP.asOf)+', target '+DPT+'%)','<b style=color:'+dpBand(g.s)+'>'+dpFmt(g.s)+'</b>')+(g.b>0?R('Calls closed / booked',g.c+' / '+g.b):'')+(g.L.length>1?g.L.slice(0,5).map(function(x){return R('· '+esc(x.n),'<span style=color:'+dpBand(x.s)+'>'+dpFmt(x.s)+'</span>');}).join(''):'')+'</table>';}
// ---- dealer popup card: latest score, last 6 months bars, this month daily line, target line ----
function dpBars(o,W0,H0){var W=W0||330,H=H0||150,l=30,r=8,t=16,b=24,iw=W-l-r,ih=H-t-b;var ms=DP.months||[];var n=ms.length||1;var y=function(v){return t+ih-(Math.max(0,Math.min(100,v))/100)*ih;};var bw=Math.min(34,iw/n*0.62);var h='';
[0,50,100].forEach(function(g){h+='<line x1='+l+' x2='+(W-r)+' y1='+y(g)+' y2='+y(g)+' class=dp-grid /><text x='+(l-5)+' y='+(y(g)+3)+' text-anchor=end class=dp-ax>'+g+'</text>';});
ms.forEach(function(m,i){var cx=l+iw*(i+0.5)/n;var v=o.m[i]?o.m[i][2]:null;if(v!=null){h+='<rect x='+(cx-bw/2)+' y='+y(v)+' width='+bw+' height='+Math.max(1,t+ih-y(v))+' rx=3 fill='+dpBand(v)+'><title>'+dpMon(m)+': DPMS '+dpFmt(v)+' · closed '+o.m[i][1]+' / booked '+o.m[i][0]+'</title></rect><text x='+cx+' y='+(y(v)-4)+' text-anchor=middle class=dp-vl>'+Math.round(v)+'</text>';}else{h+='<text x='+cx+' y='+(t+ih-4)+' text-anchor=middle class=dp-ax>no calls</text>';}
h+='<text x='+cx+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+dpMon(m)+'</text>';});
h+='<line x1='+l+' x2='+(W-r)+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg /><text x='+(W-r)+' y='+(y(DPT)-4)+' text-anchor=end class=dp-tgl>Target '+DPT+'</text>';
return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DPMS last 6 months">'+h+'</svg>';}
function dpLine(o,W0,H0){var W=W0||330,H=H0||150,l=30,r=8,t=16,b=24,iw=W-l-r,ih=H-t-b;var cur=DP.cur||'';var p=cur.split('-');var nd=p.length===2?new Date(+p[0],+p[1],0).getDate():31;var D=(o.days||[]).filter(function(d){return d[3]!=null;});
var vals=D.map(function(d){return d[3];}).concat([DPT]);var lo=Math.max(0,Math.floor((Math.min.apply(null,vals)-5)/10)*10),hi=100;var y=function(v){return t+ih-((v-lo)/(hi-lo))*ih;};var x=function(day){return l+iw*(day-1)/Math.max(1,nd-1);};var h='';
[lo,Math.round((lo+hi)/2),hi].forEach(function(g){h+='<line x1='+l+' x2='+(W-r)+' y1='+y(g)+' y2='+y(g)+' class=dp-grid /><text x='+(l-5)+' y='+(y(g)+3)+' text-anchor=end class=dp-ax>'+g+'</text>';});
[1,8,15,22,nd].forEach(function(dd){h+='<text x='+x(dd)+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+dd+'</text>';});
h+='<line x1='+l+' x2='+(W-r)+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg /><text x='+(W-r)+' y='+(y(DPT)-4)+' text-anchor=end class=dp-tgl>Target '+DPT+'</text>';
if(D.length){var pts=D.map(function(d){return [x(+String(d[0]).slice(8,10)),y(d[3])];});if(pts.length>1)h+='<polyline points="'+pts.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1);}).join(' ')+'" class=dp-ln />';
D.forEach(function(d,i){h+='<circle cx='+pts[i][0].toFixed(1)+' cy='+pts[i][1].toFixed(1)+' r=3.5 fill='+dpBand(d[3])+' stroke="var(--surface)" stroke-width=1.5><title>'+dpDate(d[0])+': DPMS '+dpFmt(d[3])+' · closed '+d[2]+' / booked '+d[1]+'</title></circle>';});
var lp=pts[pts.length-1];h+='<text x='+Math.min(W-r-2,lp[0]+6)+' y='+(lp[1]-6)+' text-anchor='+(lp[0]>W-60?'end':'start')+' class=dp-vl>'+dpFmt(D[D.length-1][3])+'</text>';}
else h+='<text x='+(l+iw/2)+' y='+(t+ih/2)+' text-anchor=middle class=dp-ax>no daily scores yet this month</text>';
return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DPMS this month by day">'+h+'</svg>';}
function dpCombo(o,W,H){W=W||560;H=H||230;var T=34,B=34,ih=H-T-B,L0=28,gap=14;var ms=DP.months||[];var nM=ms.length+1;
var cur=DP.cur||'';var p=cur.split('-');var nd=p.length===2?new Date(+p[0],+p[1],0).getDate():31;
var D=(o.days||[]).filter(function(d){return d[3]!=null;});var last=D.length?D[D.length-1]:null;
var pw=Math.round((W-L0-gap-40)*0.52),X0=L0+6,X1=X0+pw,Q0=X1+gap+6,Q1=W-40;
var y=function(v){return T+ih-(Math.max(0,Math.min(100,v))/100)*ih;};var h='';
// y axis + grid (shared scale, drawn in both panels)
[0,25,50,75,100].forEach(function(g){h+='<text x='+(L0-4)+' y='+(y(g)+3)+' text-anchor=end class=dp-ax>'+g+'</text>';});
// ---- left panel: month-end bars + this month so far ----
h+='<rect x='+(X0-6)+' y='+(T-24)+' width='+(pw+12)+' height='+(ih+24+30)+' rx=8 fill="var(--border)" opacity=.35 />';
h+='<text x='+(X0+pw/2)+' y='+(T-10)+' text-anchor=middle style="font-size:10.5px;font-weight:800;fill:var(--muted)">DPMS by month (month-end)</text>';
[25,50,75,100].forEach(function(g){h+='<line x1='+X0+' x2='+X1+' y1='+y(g)+' y2='+y(g)+' class=dp-grid />';});
h+='<line x1='+X0+' x2='+X1+' y1='+y(0)+' y2='+y(0)+' stroke="var(--muted)" stroke-width=1 opacity=.5 />';
var slot=pw/nM,bw=Math.min(34,slot*0.62);
var bars=ms.map(function(m,i){return {m:m,v:o.m[i]?o.m[i][2]:null,b:o.m[i]?o.m[i][0]:null,c:o.m[i]?o.m[i][1]:null,cur:false};});
bars.push({m:cur,v:last?last[3]:null,b:last?last[1]:null,c:last?last[2]:null,cur:true,d:last?last[0]:null});
bars.forEach(function(x,i){var cx=X0+slot*(i+0.5),x0=cx-bw/2;
if(x.v!=null){var yy=y(x.v),hh=Math.max(2,y(0)-yy);h+='<rect x='+x0+' y='+yy+' width='+bw+' height='+hh+' rx=3 fill='+dpBand(x.v)+(x.cur?' opacity=.75':'')+'><title>'+dpMon(x.m)+(x.cur?' so far (as on '+dpDate(x.d)+')':' month-end')+': DPMS '+dpFmt(x.v)+(x.b!=null?' · closed '+(x.c||0)+' / booked '+x.b:'')+'</title></rect>';
if(x.cur)h+='<rect x='+(x0-4)+' y='+(yy-4)+' width='+(bw+8)+' height='+(hh+4)+' fill=none stroke="var(--text)" stroke-width=1.2 stroke-dasharray="3 3" rx=4 />';
h+='<text x='+cx+' y='+(yy-(x.cur?9:5))+' text-anchor=middle class=dp-vl style="font-size:11.5px">'+Math.round(x.v)+'</text>';}
else h+='<text x='+cx+' y='+(y(0)-5)+' text-anchor=middle class=dp-ax style="font-size:9px">no calls</text>';
h+='<text x='+cx+' y='+(y(0)+14)+' text-anchor=middle class=dp-ax style="font-weight:700">'+dpMon(x.m).split(' ')[0]+'</text>';
if(x.cur)h+='<text x='+cx+' y='+(y(0)+25)+' text-anchor=middle class=dp-ax style="font-size:9px">so far</text>';});
h+='<line x1='+X0+' x2='+X1+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg />';
// ---- right panel: this month day-wise ----
h+='<rect x='+(Q0-6)+' y='+(T-24)+' width='+(Q1-Q0+12)+' height='+(ih+24+30)+' rx=8 fill="var(--border)" opacity=.2 />';
h+='<text x='+((Q0+Q1)/2)+' y='+(T-10)+' text-anchor=middle style="font-size:10.5px;font-weight:800;fill:var(--muted)">'+dpMon(cur)+' day-wise</text>';
[25,50,75,100].forEach(function(g){h+='<line x1='+Q0+' x2='+Q1+' y1='+y(g)+' y2='+y(g)+' class=dp-grid />';});
h+='<line x1='+Q0+' x2='+Q1+' y1='+y(0)+' y2='+y(0)+' stroke="var(--muted)" stroke-width=1 opacity=.5 />';
var xd=function(day){return Q0+6+(Q1-Q0-12)*(day-1)/Math.max(1,nd-1);};
[1,8,15,22,nd].forEach(function(dd){h+='<text x='+xd(dd)+' y='+(y(0)+14)+' text-anchor=middle class=dp-ax>'+dd+'</text>';});
h+='<line x1='+Q0+' x2='+Q1+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg /><text x='+(Q1+3)+' y='+(y(DPT)+3)+' class=dp-tgl>Target '+DPT+'</text>';
if(D.length){var pts=D.map(function(d){return [xd(+String(d[0]).slice(8,10)),y(d[3]),d];});
if(pts.length>1)h+='<polyline points="'+pts.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1);}).join(' ')+'" class=dp-ln />';
pts.forEach(function(q){var d=q[2];h+='<circle cx='+q[0].toFixed(1)+' cy='+q[1].toFixed(1)+' r=3.5 fill='+dpBand(d[3])+' stroke="var(--surface)" stroke-width=1.5><title>'+dpDate(d[0])+': DPMS '+dpFmt(d[3])+' · closed '+d[2]+' / booked '+d[1]+'</title></circle>';});
var lq=pts[pts.length-1];h+='<circle cx='+lq[0].toFixed(1)+' cy='+lq[1].toFixed(1)+' r=6.5 fill=none stroke='+dpBand(lq[2][3])+' stroke-width=2 /><text x='+(lq[0]+10).toFixed(1)+' y='+(lq[1]-8).toFixed(1)+' class=dp-vl style="font-size:12px;fill:'+dpBand(lq[2][3])+'">'+dpFmt(lq[2][3])+'</text>';}
else h+='<text x='+((Q0+Q1)/2)+' y='+(T+ih/2)+' text-anchor=middle class=dp-ax>no daily score yet this month</text>';
return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DPMS by month and this month day-wise">'+h+'</svg>';}
function dpComboV1(o,W,H){W=W||560;H=H||210;var l=30,r=46,t=18,b=34,iw=W-l-r,ih=H-t-b;var ms=DP.months||[];var nM=ms.length;
var cur=DP.cur||'';var p=cur.split('-');var nd=p.length===2?new Date(+p[0],+p[1],0).getDate():31;
var D=(o.days||[]).filter(function(d){return d[3]!=null;});
var slot=iw/(nM+2.6);var dx0=l+slot*nM+slot*0.25,dx1=l+iw;var y=function(v){return t+ih-(Math.max(0,Math.min(100,v))/100)*ih;};
var xd=function(day){return dx0+(dx1-dx0)*(day-1)/Math.max(1,nd-1);};var bw=Math.min(30,slot*0.6);var h='';
[0,25,50,75,100].forEach(function(g){h+='<line x1='+l+' x2='+(W-r)+' y1='+y(g)+' y2='+y(g)+' class=dp-grid /><text x='+(l-5)+' y='+(y(g)+3)+' text-anchor=end class=dp-ax>'+g+'</text>';});
h+='<rect x='+(dx0-slot*0.12)+' y='+t+' width='+(dx1-dx0+slot*0.12)+' height='+ih+' fill="var(--k,#888)" opacity=.07 rx=4 />';
var pts=[];
ms.forEach(function(m,i){var cx=l+slot*(i+0.5);var v=o.m[i]?o.m[i][2]:null;if(v!=null){h+='<rect x='+(cx-bw/2)+' y='+y(v)+' width='+bw+' height='+Math.max(1.5,t+ih-y(v))+' rx=3 fill='+dpBand(v)+' opacity=.85><title>'+dpMon(m)+' month-end: DPMS '+dpFmt(v)+' · closed '+o.m[i][1]+' / booked '+o.m[i][0]+'</title></rect><text x='+cx+' y='+(y(v)-4)+' text-anchor=middle class=dp-vl>'+Math.round(v)+'</text>';pts.push([cx,y(v)]);}
else h+='<text x='+cx+' y='+(t+ih-4)+' text-anchor=middle class=dp-ax>no calls</text>';
h+='<text x='+cx+' y='+(H-b+14)+' text-anchor=middle class=dp-ax>'+dpMon(m).split(' ')[0]+'</text>';});
h+='<text x='+(l+slot*nM/2)+' y='+(H-4)+' text-anchor=middle class=dp-ax style="font-weight:700">month-end</text>';
[1,8,15,22,nd].forEach(function(dd){h+='<text x='+xd(dd)+' y='+(H-b+14)+' text-anchor=middle class=dp-ax>'+dd+'</text>';});
h+='<text x='+((dx0+dx1)/2)+' y='+(H-4)+' text-anchor=middle class=dp-ax style="font-weight:700">'+dpMon(cur)+' daily</text>';
var dp=D.map(function(d){return [xd(+String(d[0]).slice(8,10)),y(d[3]),d];});
var all=pts.concat(dp.map(function(q){return [q[0],q[1]];}));
if(all.length>1)h+='<polyline points="'+all.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1);}).join(' ')+'" class=dp-ln />';
dp.forEach(function(q){var d=q[2];h+='<circle cx='+q[0].toFixed(1)+' cy='+q[1].toFixed(1)+' r=3.5 fill='+dpBand(d[3])+' stroke="var(--surface)" stroke-width=1.5><title>'+dpDate(d[0])+': DPMS '+dpFmt(d[3])+' · closed '+d[2]+' / booked '+d[1]+'</title></circle>';});
if(dp.length){var lq=dp[dp.length-1];h+='<circle cx='+lq[0].toFixed(1)+' cy='+lq[1].toFixed(1)+' r=6 fill=none stroke='+dpBand(lq[2][3])+' stroke-width=2 /><text x='+(lq[0]+9).toFixed(1)+' y='+(lq[1]+4).toFixed(1)+' class=dp-vl style="font-size:12px;fill:'+dpBand(lq[2][3])+'">'+dpFmt(lq[2][3])+'</text>';}
else h+='<text x='+((dx0+dx1)/2)+' y='+(t+ih/2)+' text-anchor=middle class=dp-ax>no daily score yet</text>';
h+='<line x1='+l+' x2='+(W-r)+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg /><text x='+(W-r+3)+' y='+(y(DPT)+3)+' class=dp-tgl>Target '+DPT+'</text>';
return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DPMS month-end and this month daily">'+h+'</svg>';}
function dpPopCard(k){var mb=$('mbox');if(!mb)return;var o=dpOf(k);var nm=dims.dealer[k]||'';
var s=o&&o.last?o.last[3]:null;var gap=s!=null?s-DPT:null;
var kd=!DP||!DP.ok?esc((DP&&DP.err)||'DPMS sheet not available'):!o?'not found in CRM · target '+DPT+'%':'as on '+dpDate(o.last[0])+' · target '+DPT+'%'+(gap==null?' · no calls':' · <b style=color:'+(gap>=0?'#1e8e3e':'#c62828')+'>'+(gap>=0?'+':'')+gap.toFixed(1)+' pp</b>');
var kh='<div class="kpi dp-kpi" style="--k:'+dpBand(s)+'" title="DPMS score = calls closed ÷ calls booked (CRM - CSD MASTER, latest date). Target '+DPT+'%."><div class=l>DPMS score</div><div class=v>'+dpFmt(s)+'</div><div class=d>'+kd+'</div></div>';
var kp=mb.querySelector('.kpis');
if(kp&&!kp.querySelector('.dp-kpi')){var comp=[].slice.call(kp.querySelectorAll('.kpi')).filter(function(e){var l=e.querySelector('.l');return l&&/main competitor/i.test(l.textContent);})[0];if(comp)comp.outerHTML=kh;else kp.insertAdjacentHTML('beforeend',kh);}
if(mb.querySelector('.dp-chart-card'))return;
var body;if(!o){body='<div class=gm-msg style="padding:24px 0;color:var(--muted)">'+(!DP||!DP.ok?esc((DP&&DP.err)||'DPMS sheet not available'):'This dealer is not in CRM - CSD MASTER (cDelrName), so there is no DPMS history.')+'</div>';}
else{body='<div class=dp-ct>Month-end DPMS (last 6 months + this month so far) \u00b7 '+dpMon(DP.cur)+' day-wise \u00b7 circled = latest day</div>'+dpCombo(o,560,230);}
var card='<div class="card dp-chart-card"><h3>DPMS score · '+esc(nm)+'</h3><div class=cs>Calls closed ÷ booked (CRM)'+(o?' · CRM name '+esc(o.crm):'')+' · dashed line = target '+DPT+'%</div>'+body+'</div>';
var oem=mb.querySelector('#m_oem');var oc=oem?oem.closest('.card'):null;var grid=oc?oc.parentElement:null;
var vis=grid?[].slice.call(grid.children).filter(function(e){return e.offsetParent!==null&&e.style.display!=='none';}):[];
if(grid&&grid.classList.contains('grid')&&vis.length<2){oc.insertAdjacentHTML('afterend',card);}
else{var host=(grid&&grid.parentElement)||mb;host.insertAdjacentHTML('beforeend',card);}}
function dpPopCardWide(k){var mb=$('mbox');if(!mb||mb.querySelector('.dp-card'))return;var after=mb.querySelector('.kpis.mg-k2')||mb.querySelector('.kpis');if(!after)return;var o=dpOf(k);var h;
if(!DP||!DP.ok){h='<div class=dp-card style="--k:#9aa0a6"><div class=dp-score><div class=l>DPMS score</div><div class=v>—</div><div class=d>'+esc((DP&&DP.err)||'DPMS sheet not available')+'</div></div></div>';}
else if(!o){h='<div class=dp-card style="--k:#9aa0a6"><div class=dp-score><div class=l>DPMS score</div><div class=v>—</div><div class=d>Dealer not found in CRM - CSD MASTER (cDelrName). Target '+DPT+'%.</div></div></div>';}
else{var L=o.last||[];var s=L[3];var gap=s!=null?s-DPT:null;var prev=null;for(var i=o.m.length-1;i>=0;i--){if(o.m[i]&&o.m[i][2]!=null){prev=[DP.months[i],o.m[i][2]];break;}}
h='<div class=dp-card style="--k:'+dpBand(s)+'"><div class=dp-score><div class=l>DPMS score</div><div class=v>'+dpFmt(s)+'</div>'
+'<div class=d>as on '+dpDate(L[0])+(L[1]!=null?' · closed '+(L[2]||0)+' / booked '+L[1]:'')+'</div>'
+'<div class=d>target '+DPT+'% · '+(gap==null?'no calls on this date':(gap>=0?'<b style=color:#1e8e3e>on target +'+gap.toFixed(1)+' pp</b>':'<b style=color:#c62828>below target '+gap.toFixed(1)+' pp</b>'))+'</div>'
+(prev?'<div class=d>'+dpMon(prev[0])+' month-end '+dpFmt(prev[1])+'</div>':'')
+'<div class=dp-src>CRM: '+esc(o.crm)+(o.how&&o.how!=='name'?' · matched by '+o.how:'')+'</div></div>'
+'<div class=dp-ch><div class=dp-ct>Last 6 months · month-end DPMS</div>'+dpBars(o)+'</div>'
+'<div class=dp-ch><div class=dp-ct>'+dpMon(DP.cur)+' · daily DPMS</div>'+dpLine(o)+'</div></div>';}
after.insertAdjacentHTML('afterend',h);}

function tgFY(){try{return /26\s*-\s*27/.test(String(cyLbl()));}catch(e){return false;}}
function tgIdx(){if(_TGK)return _TGK;_TGK={d:new Map(),s:new Map()};TGT.rows.forEach(function(r){var sk=stKey(r[0]),k=sk+'|'+dKey(r[1]);[[_TGK.d,k],[_TGK.s,sk]].forEach(function(p){var x=p[0].get(p[1]);if(!x){x={t:new Array(12).fill(0),l:new Array(12).fill(0)};p[0].set(p[1],x);}for(var i=0;i<12;i++){x.t[i]+=(+r[2][i]||0);x.l[i]+=(+r[3][i]||0);}});});return _TGK;}
function tgMonths(){return [...S.months].filter(function(m){return m>=0&&m<12;});}
function tgOf(k){if(!k||!tgFY())return null;var I=tgIdx();var x=sqzGet((String(k).indexOf('|')>=0?I.d:I.s),k);if(!x)return null;var t=0,l=0;tgMonths().forEach(function(m){t+=x.t[m];l+=x.l[m];});return {t:t,l:l};}
function tgVal(a,m){var g=tgOf(a&&a._k);if(!g)return null;var cb=a.cb||0,ci=a.ci||0,vis=cb+g.l;if(m==='tg')return g.t>0?cb/g.t:null;if(m==='dv')return vis;if(m==='cv')return vis>0?cb/vis:null;return ci>0?vis/ci:null;}
function tgRows(a){var g=tgOf(a&&a._k);if(!g)return '';var cb=Math.round(a.cb||0),ci=Math.round(a.ci||0),T=Math.round(g.t),L=Math.round(g.l),vis=cb+L;var R=function(l,v,f){return '<tr><td>'+l+'</td><td class=r><b>'+v+'</b></td></tr>'+(f?'<tr><td colspan=2 style="font-size:10.5px;color:#5f6368;padding:0 0 5px;text-align:right">'+f+'</td></tr>':'');};var P=function(n,d){return d>0?Math.round(n/d*100)+'%':null;};var per='';try{per=periodLabel();}catch(e){}return '<tr><td colspan=2 style="padding:6px 0 2px;font-weight:700;text-align:left;border-top:1px solid #dadce0">Target and deal visibility'+(per?' · '+per:'')+'</td></tr>'+R('Target (state sheet)',T,'Target Sales row of the state planning sheet, selected months')+R('Target achieved',P(cb,T)||'no target',T>0?'= BULL '+cb+' ÷ target '+T+' × 100':'No target in the sheet for these months')+R('Knowingly lost',L,'Lost to Competition row of the state planning sheet')+R('Deal visibility',vis,'= BULL '+cb+' + knowingly lost '+L)+R('Conversion',P(cb,vis)||'–',vis>0?'= BULL '+cb+' ÷ deal visibility '+vis+' × 100':'No BULL sale or knowingly lost case')+R('Coverage',ci>0?(vis/ci*100).toFixed(1)+'%':'–',ci>0?'= deal visibility '+vis+' ÷ industry '+ci+' × 100':'No industry registrations');}
function tgTip(key,a){if(!tgOf(key))return '';return '<table style=margin-top:4px>'+tgRows({cb:a?a.cb||0:0,ci:a?a.ci||0:0,_k:key})+'</table>';}
function tgDealerLeg(k,dk,m){if(!TGM[m]||m==='dp'||m==='cpm')return '';if(!tgFY())return '<span class=flat>· targets are loaded for FY 2026-27 only</span>';var nmz=function(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|since|from|new|dealer)\b/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(function(w){return w.length>1&&!/^\d/.test(w);});};var dn=nmz(dims.dealer[k]);var keys=new Set([...dk.keys()]);var best=null;TGT.dealers.forEach(function(d){var t=nmz(d[0]);if(!t.length||!dn.length||t[0]!==dn[0])return;if(t.length>1&&dn.length>1&&t[1]!==dn[1])return;var ov=d[2].filter(function(x){return keys.has(stKey(d[1])+'|'+dKey(x));}).length;if(!ov&&d[2].length)return;if(!best||ov>best.ov)best={d:d,ov:ov};});if(!best)return '<span class=flat>· dealer target: not found in the state sheet</span>';var t=0;tgMonths().forEach(function(mm){t+=(+best.d[3][mm]||0);});var cb=0,ds=0;dk.forEach(function(x){cb+=x.cb||0;var g=tgOf(x._k);if(g)ds+=g.t;});return '<span class=flat>· dealer target (state sheet) '+Math.round(t)+' · BULL '+Math.round(cb)+' · achieved '+(t>0?Math.round(cb/t*100)+'% (= BULL '+Math.round(cb)+' ÷ dealer target '+Math.round(t)+')':'no target')+(Math.abs(ds-t)>0.5?' · district split covers '+Math.round(ds)+' of '+Math.round(t):'')+'</span>';}
const ASPD=window.__BMI.ASPD;let _ASPI=null;
function sqzK(k){return String(k).toLowerCase().replace(/[^a-z|]/g,'').replace(/(.)\1+/g,'$1');}
function sqzGet(M,k){var x=M.get(k);if(x)return x;if(!M._sq){M._sq=new Map();M.forEach(function(v,kk){M._sq.set(sqzK(kk),v);});}return M._sq.get(sqzK(k));}
function aspIdx(){if(_ASPI)return _ASPI;_ASPI=new Map();(ASPD.rows||[]).forEach(function(r){var k=stKey(r[0])+'|'+dKey(r[1]);var l=_ASPI.get(k);if(!l){l=[];_ASPI.set(k,l);}l.push(r);});return _ASPI;}
function aspW(r){return !(r[4]==='Inactive'||r[4]==='Removed');}
function aspN(key){return (sqzGet(aspIdx(),key)||[]).filter(aspW).length;}
function aspCell(key){var l=sqzGet(aspIdx(),key)||[];var w=l.filter(aspW),ina=l.length-w.length;if(!l.length)return '<span style="color:#b4232a;white-space:nowrap">&#10007; None</span>';var nm=w.map(function(r){return r[2]+(r[5]==='BA'?' (BA)':'');});var t=nm.slice(0,2).join(', ')+(nm.length>2?' +'+(nm.length-2):'');return (w.length?'<span style="color:#0b7a37" title="'+esc(nm.join(', '))+'">&#10003; '+w.length+' \u00b7 '+esc(t)+'</span>':'<span style="color:#b4232a">&#10007; None working</span>')+(ina?'<div class=flat>'+ina+' inactive</div>':'');}
function lkMapVal(a, m){ if(m==='cpm')return cpVal(a); if(m==='dp')return dpVal(a); if(TGM[m])return tgVal(a,m); if (!a) return null; if(m==='um'){return Math.max(0,Math.round((a.ci||0)-(a.cb||0)));} const ms=a.ci?a.cb/a.ci:null, ls=a.li?a.lb/a.li:null;
  if (m==='ms') return ms; if (m==='dms') return ms!=null&&ls!=null? ms-ls : null; if (m==='cb') return a.cb; return a.ci; }
function lkMapFmt(v, m){ if (v==null) return m==='tg'?'no target':m==='dp'?'no DPMS':m==='cpm'?'no cost data':'no data'; if(m==='dp')return (+v).toFixed(1)+'%'; if(m==='cpm')return cpFmt(v); if(m==='tg'||m==='cv')return Math.round(v*100)+'%'; if(m==='co')return (v*100).toFixed(1)+'%'; return m==='ms'? (v*100).toFixed(1)+'%' : m==='dms'? ((v>=0?'+':'')+(v*100).toFixed(1)+' pp') : Math.round(v).toLocaleString('en-IN'); }
const SHARE_RG = ['#c62828','#ef6c00','#f6c445','#8bc34a','#1e8e3e'];
function momMonths(){ const av=availMonths(S.fy); const sel=[...S.months].filter(function(x){return av.indexOf(x)>=0;}).sort(function(p,q){return p-q;}); if(!sel.length) return null; const L=sel[sel.length-1]; return {L:L, P:L>0?L-1:-1, lbl:ML[L]+' vs '+(L>0?ML[L-1]:ML[11]+' (last FY)')}; }
function momArrow(a,m){ if(!a||!a.mi) return 0; const mm=momMonths(); if(!mm) return 0; const L=mm.L; const ci=a.mi[L], cb=a.mb[L]; const pi=mm.P>=0?a.mi[mm.P]:(a.lmi?a.lmi[11]:0), pb=mm.P>=0?a.mb[mm.P]:(a.lmb?a.lmb[11]:0); let d; if(m==='ind'||m==='ci') d=ci-pi; else if(m==='cb') d=cb-pb; else { if(!(ci>0&&pi>0)) return 0; d=cb/ci-pb/pi; if(Math.abs(d)<0.0005) return 0; } return d>0?1:d<0?-1:0; }
function momTri(sel,x,y,dir,k){ k=k||1; sel.append('circle').attr('class','mom').attr('cx',x).attr('cy',y).attr('r',6.2*k).attr('fill','#fff').attr('stroke','#9aa0a6').attr('stroke-width',0.7).style('pointer-events','none'); sel.append('path').attr('class','mom').attr('transform','translate('+x+','+y+') scale('+k+')').attr('d',dir>0?'M0,-3.8L3.8,2.4H-3.8Z':'M0,3.8L3.8,-2.4H-3.8Z').attr('fill',dir>0?'#1e8e3e':'#c62828').style('pointer-events','none'); }
function momSum(list){ const s={mi:new Float64Array(12),mb:new Float64Array(12),lmi:new Float64Array(12),lmb:new Float64Array(12)}; list.forEach(function(r){ if(!r||!r.mi) return; for(let i=0;i<12;i++){ s.mi[i]+=r.mi[i]; s.mb[i]+=r.mb[i]; s.lmi[i]+=r.lmi[i]; s.lmb[i]+=r.lmb[i]; } }); return s; }
function momLeg(){ const mm=momMonths(); return mm?'<span class=mom-leg><b style=color:#1e8e3e>&#9650;</b><b style=color:#c62828>&#9660;</b> '+mm.lbl+'</span>':''; }
const BLUES = ['#cde2fb','#9ec5f4','#6da7ec','#3987e5','#256abf','#184f95','#0d366b'];
async function lkDrawMap(){
  const body = $('mapbody'); if (!body) return;
  $('mapmode').querySelectorAll('button').forEach(b=> b.onclick = () => { S.mapm=b.dataset.m; $('mapmode').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); lkDrawMap(); });
  if ($('mapback')) $('mapback').onclick = () => { S.geo.state=-1; render(); };
  let G; try { G = await lkGeo(); } catch(e) { body.innerHTML = '<div class="mmsg">The map could not load (no internet access to the map file). The table still works.</div>'; return; }
  if (!document.body.contains(body)) return;
  const m = S.mapm, selSt = S.geo.state>=0 ? stKey(dims.state[S.geo.state]) : null;
  const agg = new Map();
  const add = (key, a) => { let x = agg.get(key); if(!x){ x={ci:0,cb:0,li:0,lb:0,name:''}; agg.set(key,x); } x.ci+=a.ci; x.cb+=a.cb; x.li+=a.li; x.lb+=a.lb; return x; };
  let feats, nameOf, keyOf;
  if (!selSt) {
    A.state.forEach((a,k)=>{ add(stKey(dims.state[k]), a).name = dims.state[k]; });
    feats = G.states.features; keyOf = f => stKey(f.properties.st_nm); nameOf = f => f.properties.st_nm;
  } else {
    A.dist.forEach((a,k)=>{ if ([...a.st].some(s=>stKey(dims.state[s])===selSt)) add(dKey(dims.district[k]), a).name = dims.district[k]; });
    feats = G.districts.features.filter(f=>stKey(f.properties.st_nm)===selSt); keyOf = f => dKey(f.properties.district); nameOf = f => f.properties.district;
  }
  const vals = feats.map(f=>lkMapVal(agg.get(keyOf(f)), m)).filter(v=>v!=null);
  let lo = Math.min(...vals, 0), hi = Math.max(...vals, 0);
  if (m==='ms') { const s=vals.slice().sort((a,b)=>a-b); hi = s.length? s[Math.floor((s.length-1)*0.95)] : 0; lo = 0; }
  if (m==='dms') { const s=vals.map(Math.abs).sort((a,b)=>a-b); const r = Math.max(s.length? s[Math.floor((s.length-1)*0.9)] : 0, 0.005); lo=-r; hi=r; }
  const color = v => { if (v==null) return '#e6e6e6';
    if (m==='dms') { const t=Math.max(-1,Math.min(1,v/hi)); return t>=0 ? d3.interpolateRgb('#f0efec','#1f9d63')(t) : d3.interpolateRgb('#f0efec','#d43d47')(-t); }
    const t = hi>lo ? Math.max(0,Math.min(1,(v-lo)/(hi-lo))) : 0; return d3.interpolateRgbBasis(BLUES)(t); };
  const W = body.clientWidth || 900, H = body.clientHeight || 880;
  const fc = {type:'FeatureCollection', features:feats};
  const proj = d3.geoMercator().fitExtent([[16,16],[W-16,H-16]], fc), path = d3.geoPath(proj);
  body.innerHTML = '<svg viewBox="0 0 '+W+' '+H+'"></svg><div class="mtip" id="maptip"></div>';
  const svg = d3.select(body).select('svg'), tip = $('maptip');
  svg.selectAll('path').data(feats).join('path').attr('class','rg').attr('d',path)
    .attr('fill', f=>color(lkMapVal(agg.get(keyOf(f)), m)))
    .on('mousemove', (ev,f)=>{ const a=agg.get(keyOf(f)), r=body.getBoundingClientRect();
      const row=(l,v)=>'<tr><td>'+l+'</td><td style="text-align:right;font-weight:600">'+v+'</td></tr>';
      tip.innerHTML = '<b>'+esc(nameOf(f))+(selSt?'':'')+'</b>' + (a ? '<table>'+row('Industry '+cyLbl(), lkN(a.ci))+row('BULL '+cyLbl(), lkN(a.cb))+row('Share '+cyLbl(), lkP(a.ci?a.cb/a.ci:null,1))+row('Industry '+lyLbl(), lkN(a.li))+row('BULL '+lyLbl(), lkN(a.lb))+row('Share '+lyLbl(), lkP(a.li?a.lb/a.li:null,1))+'</table>' : '<div>No registrations in the selected period</div>')
        + (selSt? '' : '<div style="margin-top:4px;color:#1a73e8">Click to see districts</div>');
      tip.style.display='block'; let x=ev.clientX-r.left+14, y=ev.clientY-r.top+14; if (x+220>r.width) x-=240; if (y+170>r.height) y-=180; tip.style.left=x+'px'; tip.style.top=y+'px'; })
    .on('mouseleave', ()=>{ tip.style.display='none'; })
    .on('click', (ev,f)=>{ if (selSt) return; const k = dims.state.findIndex(s=>stKey(s)===keyOf(f)); if (k>=0){ S.geo.state=k; render(); } });
  const showLbl = f => { const v=lkMapVal(agg.get(keyOf(f)), m); const b=path.bounds(f); return v!=null && (b[1][0]-b[0][0])>(selSt?34:28) && (b[1][1]-b[0][1])>16; };
  svg.selectAll('text').data(feats.filter(showLbl)).join('text').attr('class','lb').attr('text-anchor','middle')
    .attr('transform', f=>'translate('+path.centroid(f)+')').text(f=>lkMapFmt(lkMapVal(agg.get(keyOf(f)), m), m));
  const matched = feats.filter(f=>agg.has(keyOf(f))).length, unmatched = [...agg.entries()].filter(([k,a])=>!feats.some(f=>keyOf(f)===k) && (a.ci||a.li));
  const stops = m==='dms' ? 'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)' : 'linear-gradient(90deg,'+BLUES.join(',')+')';
  $('mapleg').innerHTML = '<span>'+MAPM[m].l+' · '+periodLabel()+'</span><span>'+lkMapFmt(lo,m)+'</span><span class="bar" style="background:'+stops+'"></span><span>'+lkMapFmt(hi,m)+(m==='ms'?'+':'')+'</span><span><span class="nd"></span>no data</span>'
    + (selSt && unmatched.length ? '<span style="color:#80868b">· '+unmatched.length+' newer district(s) have no boundary on this map: '+esc(unmatched.slice(0,6).map(([,a])=>a.name).join(', '))+(unmatched.length>6?'…':'')+'</span>' : '')
    + '<span style="margin-left:auto;color:#80868b">Boundaries: india-maps-data (DataMeet)</span>';
}

let LKW = {};
S.lksort = {};
function lkW(f){ if (S.geo[f]<0) return A; if (!LKW[f]) { const s=S.geo[f]; S.geo[f]=-1; LKW[f]=compute(); S.geo[f]=s; } return LKW[f]; }
const LK_NAME = {dealer:'Dealer',district:'District',rto:'RTO',state:'State'};
function lkRow(f,k){ return ' data-f="'+f+'" data-v="'+k+'" title="Click to filter by this '+LK_NAME[f]+(S.geo[f]===k?' (click again to clear)':'')+'"'+(S.geo[f]===k?' class="lk-on"':''); }
function lkOn(f,k){ return S.geo[f]===k ? ' lk-on' : ''; }
function lkMonCls(i){ const av=availMonths(S.fy); return (S.months.size===1 && S.months.has(i) && av.length>1) ? ' msel' : ''; }
function lkSorter(p, def){ const s=S.lksort[p]||[def,-1], key=s[0], d=s[1];
  const val=([k,a])=> key==='n'? dims[p][k] : key==='lms'? (a.li?a.lb/a.li:null) : key==='ms'? (a.ci?a.cb/a.ci:null) : a[key];
  return (x,y)=>{ const u=val(x), v=val(y); if(u==null&&v==null) return 0; if(u==null) return 1; if(v==null) return -1; return ((typeof u==='string'? u.localeCompare(v) : u-v)*d) || (y[1].ci-x[1].ci); }; }
function lkHdr(p, cols){ const s=p?S.lksort[p]:null;
  const cell=(label,key)=>{ if(!p||!key) return '<td class="ch">'+label+'</td>'; const on=s&&s[0]===key; return '<td class="ch lk-sort" data-sort="'+p+'|'+key+'" title="Click to sort">'+label+(on?(s[1]<0?' ▼':' ▲'):'')+'</td>'; };
  return cols.map(c=>cell(c, cols.length===1?'n':null)).join('')+cell('Ind sales','li')+cell('Bull','lb')+cell('Mkt Share','lms')+cell('Ind Sales','ci')+cell('Bull','cb')+cell('Mkt Share','ms'); }
function lkSelBar(){ const av=availMonths(S.fy), chips=[];
  FILTERS.forEach(f=>{ if (S.geo[f.k]>=0) chips.push('<span class="lk-chip" data-clear="'+f.k+'">'+f.label+': <b>'+esc(dims[f.k][S.geo[f.k]])+'</b> ✕</span>'); });
  if (S.dse) chips.push('<span class="lk-chip" data-clear="dse">DSE: <b>'+esc(S.dse)+'</b> ✕</span>');
  if (S.months.size<av.length) chips.push('<span class="lk-chip" data-clear="month">Months: <b>'+[...S.months].sort((a,b)=>a-b).map(m=>ML[m]).join(', ')+'</b> ✕</span>');
  return '<div class="lk-selbar"><span class="lk-hint">Click any dealer, district, RTO, state or month to filter (click again to clear) · click a column header to sort</span>'+chips.join('')+(chips.length>1?'<span class="lk-chip clr" data-clear="all">Clear all</span>':'')+'</div>'; }
$('lk').addEventListener('click', e => {
  if (e.target.closest('select') || e.target.closest('.lk-map')) return;
  const av = availMonths(S.fy);
  const c = e.target.closest('[data-clear]');
  if (c) { const k=c.dataset.clear; if (k==='all'){ S.dse=''; FILTERS.forEach(f=>S.geo[f.k]=-1); S.months=new Set(av); } else if (k==='dse') S.dse=''; else if (k==='month') S.months=new Set(av); else S.geo[k]=-1; render(); return; }
  const so = e.target.closest('[data-sort]');
  if (so) { const [p,key]=so.dataset.sort.split('|'); const cur=S.lksort[p]; S.lksort[p]=[key, cur&&cur[0]===key ? -cur[1] : (key==='n'?1:-1)]; renderTrad(); return; }
  const t = e.target.closest('[data-f]'); if (!t) return;
  const f=t.dataset.f, v=+t.dataset.v;
  if (f==='month') { if (!av.includes(v)) return; S.months = (S.months.size===1 && S.months.has(v)) ? new Set(av) : new Set([v]); }
  else S.geo[f] = S.geo[f]===v ? -1 : v;
  render();
});

S.gp='b';S.gmm='ms';S.gmLvl='st';const QT=String.fromCharCode(34);const pill=(c,t)=>'<span class='+QT+'pill '+c+QT+'>'+t+'</span>';const gW=(function(){let c={};const f=function(key){if(S.geo[key]<0)return A;if(!c[key]){const s=S.geo[key];S.geo[key]=-1;c[key]=compute();S.geo[key]=s;}return c[key];};f.reset=function(){c={};};return f;})();const gpCell=function(v,tot,bold){const p=tot>0?v/tot:null;const n=fmt(v);const s=pct(p,p!=null&&p>0&&p<0.01?2:1);const w=function(x){return bold?'<b>'+x+'</b>':x;};if(S.gp==='n')return w(n);if(S.gp==='p')return w(s);return w(n)+' <span class=flat>('+s+')</span>';};const gpHdr=function(nm){return S.gp==='p'?nm+' %':S.gp==='b'?nm+' (% of total)':nm;};const gpFoot=function(v){return S.gp==='p'?'100%':fmt(v)+(S.gp==='b'?' <span class=flat>(100%)</span>':'');};const barSt=function(v,mx){return v==null||!mx?'':'background:linear-gradient(90deg,rgba(42,120,214,.25) '+Math.min(100,v/mx*100).toFixed(0)+'%,transparent 0);';};const stClick=function(r){S.geo.state=S.geo.state===r.k?-1:r.k;render();};const stSel=function(r){return S.geo.state===r.k?'background:var(--accentSoft);':'';};function geoRto(hasLY){const t=A.tot;const rr=[...A.rto.entries()].filter(e=>e[1].ci>0||e[1].li>0).map(e=>{const k=e[0],a=e[1];return {k:k,n:dims.rto[k],di:dims.district[a.di],st:[...a.st].map(s=>dims.state[s]).join(', '),dl:dims.dealer[a.dl],ci:a.ci,cb:a.cb,ms:ms_(a),lb:a.lb,dms:dms_(a),comp:topComp(a),lead:leader(a),key:dvKey([...a.st].map(s=>dims.state[s])[0],dims.district[a.di])};});let fr=S.rto==='ws'?rr.filter(r=>r.ci>0&&r.cb===0):S.rto==='win'?rr.filter(r=>r.lead===BULL):rr;const q=S.rq.toLowerCase();if(q)fr=fr.filter(r=>(r.n+' '+r.di+' '+r.st+' '+r.dl).toLowerCase().includes(q));let mx=0;fr.forEach(r=>{if(r.ms>mx)mx=r.ms;});table($('tb_rto2'),[{k:'n',h:'RTO',l:1,csv:r=>r.n,f:(r,i)=>'<span class=flat>'+(i+1)+'.</span> <b>'+esc(r.n)+'</b>'},{k:'di',h:'District',l:1},{k:'st',h:'State',l:1},{k:'dl',h:'Dealer',l:1},{k:'ci',h:gpHdr('Industry'),f:r=>gpCell(r.ci,t.ci,false)},{k:'cb',h:gpHdr('BULL'),f:r=>gpCell(r.cb,t.cb,true)},{k:'ms',h:'BULL share',f:r=>'<b>'+pct(r.ms)+'</b>',st:r=>barSt(r.ms,mx)},{k:'lb',h:'BULL LY',f:r=>hasLY?fmt(r.lb):'—'},{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},...dvRtoCols(),{k:'tag',h:'Flag',l:1,sv:r=>r.cb===0?0:r.lead===BULL?2:1,csv:r=>r.ci>0&&r.cb===0?'White space':r.lead===BULL?'BULL leads':'',f:r=>r.ci>0&&r.cb===0?pill('r','White space'):r.lead===BULL?pill('g','BULL leads'):''}],fr,{sort:'ci',limit:400,foot:{n:'Total (all RTOs in view)',ci:gpFoot(t.ci),cb:gpFoot(t.cb),ms:pct(ms_(t))}});}function geoState(hasLY){const W=gW('state'),t=W.tot,jc=COS.indexOf('JCB');const sr=[...W.state.entries()].filter(e=>e[1].ci>0||e[1].li>0).map(e=>{const k=e[0],a=e[1];return {k:k,n:dims.state[k],zone:a.zn>=0?dims.zone[a.zn]:'',ci:a.ci,cb:a.cb,ms:ms_(a),lms:lms_(a),dms:dms_(a),g:gr(a.cb,a.lb),gi:gr(a.ci,a.li),rto:a.rto.size,rtoB:a.rtoB.size,lead:leader(a),jcb:a.ci&&jc>=0?a.co[jc]/a.ci:null};});let mx=0;sr.forEach(r=>{if(r.ms>mx)mx=r.ms;});const sel=S.geo.state>=0?dims.state[S.geo.state]:null;$('st2s').innerHTML='Click a state to filter the whole dashboard (RTO scoreboard, charts, tabs)'+(sel?' · now filtered to <b>'+esc(sel)+'</b>, click it again to clear':'')+' · % = state share of all states in view';table($('tb_st2'),[{k:'n',h:'State',l:1,csv:r=>r.n,st:stSel,f:(r,i)=>'<span class=flat>'+(i+1)+'.</span> <b>'+esc(r.n)+'</b>'},{k:'zone',h:'Zone',l:1},{k:'ci',h:gpHdr('Industry'),f:r=>gpCell(r.ci,t.ci,false)},{k:'cb',h:gpHdr('BULL'),f:r=>gpCell(r.cb,t.cb,true)},{k:'ms',h:'BULL share',f:r=>'<b>'+pct(r.ms)+'</b>',st:r=>barSt(r.ms,mx)},{k:'lms',h:'Share LY',f:r=>hasLY?pct(r.lms):'—'},{k:'dms',h:'Δ share',f:r=>ppSpan(r.dms)},{k:'g',h:'BULL YoY',f:r=>growth(r.g)},{k:'gi',h:'Industry YoY',f:r=>growth(r.gi)},{k:'rto',h:'RTO coverage',sv:r=>r.rto?r.rtoB/r.rto:0,f:r=>fmt(r.rtoB)+' / '+fmt(r.rto)+' <span class=flat>('+pct(r.rto?r.rtoB/r.rto:null,0)+')</span>'},{k:'lead',h:'Market leader',l:1,sv:r=>r.lead>=0?COS[r.lead]:'',f:r=>r.lead>=0?COS[r.lead]:'—'},{k:'jcb',h:'JCB share',f:r=>pct(r.jcb)}],sr,{sort:'ci',click:stClick,foot:{n:'Total (all states in view)',ci:gpFoot(t.ci),cb:gpFoot(t.cb),ms:pct(ms_(t)),dms:ppSpan(dms_(t)),g:growth(gr(t.cb,t.lb)),gi:growth(gr(t.ci,t.li))}});}function geoOem(){const W=gW('state'),oc=CO_ORDER.filter(c=>W.tot.co[c]>0);const sr=[...W.state.entries()].filter(e=>e[1].ci>0).map(e=>({k:e[0],n:dims.state[e[0]],ci:e[1].ci,a:e[1]}));const cols=[{k:'n',h:'State',l:1,st:stSel,f:r=>'<b>'+esc(r.n)+'</b>'},{k:'ci',h:'Industry',f:r=>fmt(r.ci)}].concat(oc.map(c=>({k:'c'+c,h:COS[c],cls:'c',sv:r=>r.a.co[c]/r.ci,csv:r=>(r.a.co[c]/r.ci*100).toFixed(1),f:r=>{const v=r.a.co[c];if(!v)return '·';const s=pct(v/r.ci,S.gp==='p'?1:0);return S.gp==='n'?fmt(v):S.gp==='p'?s:fmt(v)+' <span class=flat>('+s+')</span>';},st:r=>(c===BULL?'font-weight:700;':'')+heat(r.a.co[c]/r.ci,0.9)})));table($('tb_sm2'),cols,sr,{sort:'ci',cls:'hm',maxh:520,click:stClick});}function geoTables(h){geoRto(h);geoState(h);geoOem();}const GMM={ms:{l:'BULL share %',f:'pct'},cbp:{l:'% of BULL volume',f:'pct'},cb:{l:'BULL volume',f:'n'},cip:{l:'% of industry',f:'pct'},ci:{l:'Industry volume',f:'n'},dms:{l:'Share change vs LY',f:'pp'}};const gmVal=(a,m,tot)=>{if(!a)return null;const ms=a.ci?a.cb/a.ci:null,ls=a.li?a.lb/a.li:null;if(m==='ms')return ms;if(m==='dms')return ms!=null&&ls!=null?ms-ls:null;if(m==='cb')return a.cb;if(m==='ci')return a.ci;if(m==='cbp')return tot.cb>0?a.cb/tot.cb:null;return tot.ci>0?a.ci/tot.ci:null;};const gmFmt=(v,m)=>{if(v==null)return 'no data';const f=GMM[m].f;if(f==='pct')return (v*100).toFixed(m==='ms'||v>=0.1?1:2)+'%';if(f==='pp')return (v>=0?'+':'')+(v*100).toFixed(1)+' pp';return Math.round(v).toLocaleString('en-IN');};let gmTok=0;async function geoDrawMap(){const body=$('gm_body');if(!body||S.tab!=='dl')return;const tok=++gmTok;const m=S.gmm,selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=selSt?'di':S.gmLvl;$('gm_lvl').style.display=selSt?'none':'';$('gm_back').style.display=selSt?'':'none';$('gm_lvl').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.gmLvl));$('gm_mode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));$('gm_t').textContent=selSt?dims.state[S.geo.state].toUpperCase()+' · DISTRICT MAP':lvl==='di'?'INDIA · DISTRICT MAP':'INDIA · STATE MAP';$('gm_s').textContent=GMM[m].l+' · '+periodLabel()+' · % = share of '+(selSt?dims.state[S.geo.state]:'all-India')+' total in view'+(selSt?'':' · click a region to filter to its state');let G;try{G=await lkGeo();}catch(e){body.innerHTML='<div class=gm-msg>The map could not load (no access to the map file). The tables still work.</div>';return;}if(tok!==gmTok||S.tab!=='dl')return;const agg=new Map();const add=(key,name,a)=>{let x=agg.get(key);if(!x){x={ci:0,cb:0,li:0,lb:0,name:name,_k:key,mi:new Float64Array(12),mb:new Float64Array(12),lmi:new Float64Array(12),lmb:new Float64Array(12)};agg.set(key,x);}x.ci+=a.ci;x.cb+=a.cb;x.li+=a.li;x.lb+=a.lb;if(a.mi)for(let i=0;i<12;i++){x.mi[i]+=a.mi[i];x.mb[i]+=a.mb[i];x.lmi[i]+=a.lmi[i];x.lmb[i]+=a.lmb[i];}};let feats,keyOf,nameOf;if(lvl==='st'){A.state.forEach((a,k)=>add(stKey(dims.state[k]),dims.state[k],a));feats=G.states.features;keyOf=f=>stKey(f.properties.st_nm);nameOf=f=>f.properties.st_nm;}else{A.rto.forEach(a=>{const s0=[...a.st][0];if(s0==null)return;const sk=stKey(dims.state[s0]);if(selSt&&sk!==selSt)return;add(sk+'|'+dKey(dims.district[a.di]),dims.district[a.di],a);});feats=G.districts.features.filter(f=>!selSt||stKey(f.properties.st_nm)===selSt);if(S.geo.district>=0){const dn=dKey(dims.district[S.geo.district]);const one=feats.filter(f=>dKey(f.properties.district)===dn);if(one.length)feats=one;}else if(S.geo.dealer>=0){const _dk=f=>stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);const own=feats.filter(f=>{const x=agg.get(_dk(f));return x&&(x.ci>0||x.li>0);});if(own.length)feats=own;}keyOf=f=>stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);nameOf=f=>f.properties.district;}const tot={ci:0,cb:0};agg.forEach(x=>{tot.ci+=x.ci;tot.cb+=x.cb;});const vals=feats.map(f=>gmVal(agg.get(keyOf(f)),m,tot)).filter(v=>v!=null);let lo=Math.min(0,...vals),hi=Math.max(0,...vals);if(m==='dms'){const s=vals.map(Math.abs).sort((a,b)=>a-b);const r=Math.max(s.length?s[Math.floor((s.length-1)*0.9)]:0,0.005);lo=-r;hi=r;}else{const s=vals.slice().sort((a,b)=>a-b);hi=s.length?s[Math.floor((s.length-1)*0.95)]:0;lo=0;}const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2f3545':'#dfe2e8';const colr=v=>{if(v==null)return nd;if(m==='dms'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(BLUES)(t);};const W=body.clientWidth||800,H=body.clientHeight||640;const proj=d3.geoMercator().fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:feats});const path=d3.geoPath(proj);body.innerHTML='<svg></svg><div class=gm-tip id=gm_tip></div>';const svg=d3.select(body).select('svg');svg.attr('viewBox','0 0 '+W+' '+H);const tip=$('gm_tip');svg.selectAll('path').data(feats).join('path').attr('class','rg').attr('d',path).style('fill',f=>colr(gmVal(agg.get(keyOf(f)),m,tot))).on('mousemove',(ev,f)=>{const a=agg.get(keyOf(f)),r=body.getBoundingClientRect();const row=(l,v)=>'<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';tip.innerHTML='<b>'+esc(nameOf(f))+'</b>'+(a?'<table>'+row('Industry '+cyLbl(),lkN(a.ci))+row('BULL '+cyLbl(),lkN(a.cb))+row('BULL share',lkP(a.ci?a.cb/a.ci:null,1))+row('% of industry',lkP(tot.ci?a.ci/tot.ci:null,2))+row('% of BULL',lkP(tot.cb?a.cb/tot.cb:null,2))+row('Industry '+lyLbl(),lkN(a.li))+row('BULL '+lyLbl(),lkN(a.lb))+row('Share '+lyLbl(),lkP(a.li?a.lb/a.li:null,1))+'</table>':'<div>No registrations in the selected period</div>')+(selSt?'':'<div class=gm-hint>Click to filter to this state</div>');tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+220>r.width)x-=240;if(y+230>r.height)y-=240;tip.style.left=x+'px';tip.style.top=y+'px';}).on('mouseleave',()=>{tip.style.display='none';}).on('click',(ev,f)=>{if(selSt)return;const k=dims.state.findIndex(s=>stKey(s)===stKey(f.properties.st_nm));if(k>=0){S.geo.state=k;render();}});if(lvl==='st'||selSt||S.geo.dealer>=0){const showLbl=f=>{const v=gmVal(agg.get(keyOf(f)),m,tot);const b=path.bounds(f);return v!=null&&(b[1][0]-b[0][0])>(selSt?34:30)&&(b[1][1]-b[0][1])>16;};svg.selectAll('text').data(feats.filter(showLbl)).join('text').attr('class','lb').attr('text-anchor','middle').attr('transform',f=>'translate('+path.centroid(f)+')').text(f=>gmFmt(gmVal(agg.get(keyOf(f)),m,tot),m));}const fk=new Set(feats.map(keyOf));const miss=[...agg.entries()].filter(e=>!fk.has(e[0])&&(e[1].ci||e[1].li));const grad=m==='um'?'linear-gradient(90deg,#1f9d63,#d43d47)':m==='dms'?'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)':'linear-gradient(90deg,'+BLUES.join(',')+')';$('gm_leg').innerHTML='<span>'+GMM[m].l+'</span><span>'+gmFmt(lo,m)+'</span><span class=gm-bar style='+QT+'background:'+grad+QT+'></span><span>'+gmFmt(hi,m)+(m==='dms'?'':'+')+'</span><span><i class=gm-nd></i> no data</span>'+(miss.length?'<span class=flat>· '+miss.length+' without a boundary on this map: '+esc(miss.slice(0,5).map(e=>e[1].name).join(', '))+(miss.length>5?'…':'')+'</span>':'');let pool=[...agg.entries()].map(e=>({name:e[1].name,v:gmVal(e[1],m,tot),x:e[1]})).filter(r=>r.v!=null);if(m==='ms'||m==='dms')pool=pool.filter(r=>r.x.ci>=20);pool.sort((a,b)=>b.v-a.v);const top=m==='dms'&&pool.length>12?pool.slice(0,6).concat(pool.slice(-6)):pool.slice(0,12);const mxv=Math.max(1e-9,...top.map(r=>Math.abs(r.v)));$('gm_side').innerHTML='<div class=gm-list><div class=gm-lh>'+(m==='dms'?'Biggest movers':'Top regions')+' · '+GMM[m].l+'</div>'+top.map(r=>'<div class=gm-li><span class=gm-n>'+esc(r.name)+'</span><span class=gm-v>'+gmFmt(r.v,m)+'</span><div class=gm-b><i style='+QT+'width:'+(Math.abs(r.v)/mxv*100).toFixed(0)+'%;background:'+(m==='dms'&&r.v<0?'#d43d47':m==='dms'?'#1f9d63':'#3987e5')+QT+'></i></div><div class=gm-x>BULL '+fmt(r.x.cb)+' of '+fmt(r.x.ci)+' industry</div></div>').join('')+((m==='ms'||m==='dms')?'<div class=note>Regions with industry of 20 or more only</div>':'')+'</div>';}function renderGeoPlus(h){geoTables(h);geoDrawMap();}const _rg=renderGeo;renderGeo=function(h){_rg(h);gW.reset();renderGeoPlus(h);};(function(){const geo=$('t-geo');if(!geo)return;const grid=geo.querySelector('.grid.g2');$('tb_rto').closest('.card').style.display='none';$('tb_st').closest('.card').style.display='none';const mk=s=>{const d=document.createElement('div');d.innerHTML=s;return d.firstElementChild;};const bar=mk('<div class=card><div class=chead><div><h3>State &amp; RTO view</h3><div class=cs>Order: RTO scoreboard, state share scoreboard, OEM share by state, India map, then the charts. Choose how values are shown.</div></div><div class=tools><span class=cs style=margin:0>Show values as</span><div class=seg id=gp_mode><button data-v=n>Numbers</button><button data-v=b class=on>Numbers + %</button><button data-v=p>% only</button></div></div></div></div>');bar.classList.add('geo-bar');const cRto=mk('<div class=card><div class=chead><div><h3>RTO scoreboard</h3><div class=cs>Every RTO with registrations in the selected period · % = the RTO share of total industry or total BULL in view · BULL share = BULL divided by industry in that RTO</div></div><div class=tools><div class=seg id=rtomode2><button data-v=all class=on>All</button><button data-v=ws>White space</button><button data-v=win>BULL leads</button></div><input class=search id=rsearch2><button class=btn id=rcsv2>CSV</button></div></div><div id=tb_rto2></div></div>');const cSt=mk('<div class=card><div class=chead><div><h3>State share scoreboard</h3><div class=cs id=st2s></div></div><div class=tools><button class=btn id=stcsv2>CSV</button></div></div><div id=tb_st2></div></div>');const cOem=mk('<div class=card><div class=chead><div><h3>OEM share by state</h3><div class=cs>Registrations and share of each OEM within every state · darker = higher share · click a state to filter</div></div><div class=tools><button class=btn id=smcsv2>CSV</button></div></div><div id=tb_sm2></div></div>');const cMap=mk('<div class=card><div class=chead><div><h3 id=gm_t>India map</h3><div class=cs id=gm_s></div></div><div class=tools><div class=seg id=gm_lvl><button data-v=st class=on>State</button><button data-v=di>District</button></div><div class=seg id=gm_mode>'+Object.keys(GMM).map(k=>'<button data-v='+k+(k===S.gmm?' class=on':'')+'>'+GMM[k].l+'</button>').join('')+'</div><button class=btn id=gm_back style=display:none>← All India</button></div></div><div class=geo-grid><div><div class=gm-body id=gm_body><div class=gm-msg>Open this tab to load the map…</div></div><div class=gm-leg id=gm_leg></div></div><div id=gm_side></div></div></div>');[bar,cRto,cSt,cOem,cMap].forEach(x=>{x.style.marginBottom='16px';geo.insertBefore(x,grid);});$('rsearch2').placeholder='Search RTO / district / dealer';})();seg('gp_mode','gp',()=>geoTables(S.fy>0));seg('rtomode2','rto',()=>geoRto(S.fy>0));seg('gm_lvl','gmLvl',geoDrawMap);seg('gm_mode','gmm',geoDrawMap);$('gm_back').onclick=()=>{S.geo.state=-1;render();};let rt2;$('rsearch2').oninput=e=>{clearTimeout(rt2);rt2=setTimeout(()=>{S.rq=e.target.value;geoRto(S.fy>0);},200);};$('rcsv2').onclick=()=>download('rto_scoreboard.csv',$('tb_rto2')._csv());$('stcsv2').onclick=()=>download('state_share_scoreboard.csv',$('tb_st2')._csv());$('smcsv2').onclick=()=>download('oem_share_by_state.csv',$('tb_sm2')._csv());$('tabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.t==='dl')setTimeout(geoDrawMap,40);}));S.mapv='perf';S.mapl='st';S.dmm='ms';S.dmsplit='1';const GREENS=['#e3f4e7','#b6e3c5','#7fcf9f','#3fb67a','#1f9d63','#14774a','#0c5535'];const DM_PAL=['#2a78d6','#eb6834','#1baf7a','#e0a100','#e87ba4','#6250d6','#0ea5b7','#e34948','#7b7a75','#008300'];function mapAgg(G,lvl,selSt){const agg=new Map();const add=(key,name,a)=>{let x=agg.get(key);if(!x){x={ci:0,cb:0,li:0,lb:0,name:name,_k:key,mi:new Float64Array(12),mb:new Float64Array(12),lmi:new Float64Array(12),lmb:new Float64Array(12)};agg.set(key,x);}x.ci+=a.ci;x.cb+=a.cb;x.li+=a.li;x.lb+=a.lb;if(a.mi)for(let i=0;i<12;i++){x.mi[i]+=a.mi[i];x.mb[i]+=a.mb[i];x.lmi[i]+=a.lmi[i];x.lmb[i]+=a.lmb[i];}};let feats,keyOf,nameOf;if(lvl==='st'){A.state.forEach((a,k)=>add(stKey(dims.state[k]),dims.state[k],a));feats=G.states.features;keyOf=f=>stKey(f.properties.st_nm);nameOf=f=>f.properties.st_nm;}else{A.rto.forEach(a=>{const s0=[...a.st][0];if(s0==null)return;const sk=stKey(dims.state[s0]);if(selSt&&sk!==selSt)return;add(sk+'|'+dKey(dims.district[a.di]),dims.district[a.di],a);});feats=G.districts.features.filter(f=>!selSt||stKey(f.properties.st_nm)===selSt);if(S.geo.district>=0){const dn=dKey(dims.district[S.geo.district]);const one=feats.filter(f=>dKey(f.properties.district)===dn);if(one.length)feats=one;}else if(S.geo.dealer>=0){const _dk=f=>stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);const own=feats.filter(f=>{const x=agg.get(_dk(f));return x&&(x.ci>0||x.li>0);});if(own.length)feats=own;}keyOf=f=>stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);nameOf=f=>f.properties.district;}const tot={ci:0,cb:0,li:0,lb:0};agg.forEach(x=>{tot.ci+=x.ci;tot.cb+=x.cb;tot.li+=x.li;tot.lb+=x.lb;});return {agg:agg,feats:feats,keyOf:keyOf,nameOf:nameOf,tot:tot,lvl:lvl,selSt:selSt};}function dseMap(lvl,selSt){const m=new Map();Object.keys(DSE).forEach(k=>{const p=k.split('|');const sk=stKey(p[0]);if(selSt&&sk!==selSt)return;const key=lvl==='st'?sk:sk+'|'+dKey(p[1]);let s=m.get(key);if(!s){s=new Set();m.set(key,s);}DSE[k].forEach(n=>s.add(n));});return m;}lkMapPanel=function(){const st=S.geo.state>=0?dims.state[S.geo.state]:null;return '<div class=lk-map><div class=mh><b>'+(st?esc(st).toUpperCase()+(S.geo.district>=0?' · '+esc(dims.district[S.geo.district]).toUpperCase()+' · DISTRICT MAP':' · DISTRICT MAPS'):(S.geo.dealer>=0&&dims.dealer[S.geo.dealer]?esc(dims.dealer[S.geo.dealer]).toUpperCase()+' · TERRITORY MAPS':'INDIA MAPS'))+'</b><span class=sp></span><div class=mseg id=mapview><button data-v=perf>Performance · 4 maps</button><button data-v=man>Manpower · DSE &amp; ASP</button></div>'+(st?(S.geo.district>=0?'<button class=mback data-bmi-alldist="1">← All districts</button>':'')+'<button class=mback id=mapback>← All India</button>':'<div class=mseg id=maplvl><button data-v=st>State</button><button data-v=di>District</button></div>')+'</div><div class=lk4 id=lk4><div class=mmsg style=position:static;padding:40px>Loading maps…</div></div></div>';};lkDrawMap=async function(){const host=$('lk4');if(!host)return;$('mapview').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.v===S.mapv);b.onclick=()=>{S.mapv=b.dataset.v;renderTrad();};});const lv=$('maplvl');if(lv)lv.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.v===S.mapl);b.onclick=()=>{S.mapl=b.dataset.v;renderTrad();};});if($('mapback'))$('mapback').onclick=()=>{S.geo.state=-1;render();};let G;try{G=await lkGeo();}catch(e){host.innerHTML='<div class=mmsg style=position:static;padding:40px>The maps could not load (no access to the map file). The table still works.</div>';return;}if(!document.body.contains(host)||$('lk4')!==host)return;const man=S.mapv==='man',selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=(selSt||S.geo.dealer>=0)?'di':S.mapl;const ag=mapAgg(G,lvl,selSt),dse=dseMap(lvl,selSt);if(!ag.feats.length){host.innerHTML='<div class=mmsg style=position:static;padding:40px>No map boundaries for this selection.</div>';return;}const dseOf=key=>dse.get(key)?dse.get(key).size:0;const specs=man?[{m:'dse',t:'DSE available (manpower)'},{m:'asp',t:'ASP available (service partners)'}]:[{m:'ms',t:'BULL share % · '+cyLbl()},{m:'dms',t:'Share change vs '+lyLbl()},{m:'cb',t:'BULL volume · '+cyLbl()},{m:'ci',t:'Industry volume · '+cyLbl()}];host.innerHTML=specs.map(p=>'<div class=lkp><div class=lkph>'+p.t+'</div><div class=lkpb id=lkp_'+p.m+'></div><div class=lkpl id=lkl_'+p.m+'></div></div>').join('')+(man?'<div class=lkgap id=lkgap></div>':'');const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2f3545':'#e6e6e6';const W=host.querySelector('.lkpb').clientWidth||640,H=S.mapBig?Math.max(900,window.innerHeight-160):Math.max(420,Math.min(760,Math.round(W*1.12)));host.querySelectorAll('.lkpb').forEach(function(e){e.style.height=H+'px';});const proj=d3.geoMercator().fitExtent([[8,8],[W-8,H-8]],{type:'FeatureCollection',features:ag.feats});const path=d3.geoPath(proj);const valOf=(m,f)=>{const key=ag.keyOf(f);if(m==='dse')return dseOf(key);if(m==='asp')return null;return lkMapVal(ag.agg.get(key),m);};const tipHtml=f=>{const key=ag.keyOf(f),a=ag.agg.get(key),ds=dse.get(key);const row=(l,v)=>'<tr><td>'+l+'</td><td style=text-align:right;font-weight:600>'+v+'</td></tr>';const names=ds&&ds.size?[...ds].slice(0,6).join(', ')+(ds.size>6?'…':''):'none';return '<b>'+esc(ag.nameOf(f))+'</b>'+(a?'<table>'+row('Industry '+cyLbl(),lkN(a.ci))+row('BULL '+cyLbl(),lkN(a.cb))+row('Share '+cyLbl(),lkP(a.ci?a.cb/a.ci:null,1))+row('Industry '+lyLbl(),lkN(a.li))+row('BULL '+lyLbl(),lkN(a.lb))+row('Share '+lyLbl(),lkP(a.li?a.lb/a.li:null,1))+'</table>':'<div>No registrations in the selected period</div>')+'<div style=margin-top:4px>DSE ('+dseOf(key)+'): '+esc(names)+'</div><div>ASP: no data yet</div>'+(selSt?'':'<div style=margin-top:4px;color:#1a73e8>Click to open districts</div>');};specs.forEach(sp=>{const m=sp.m,body=$('lkp_'+m);const vals=ag.feats.map(f=>valOf(m,f)).filter(v=>v!=null);let lo=0,hi=0;if(m==='dms'){const s=vals.map(Math.abs).sort((a,b)=>a-b);const r=Math.max(s.length?s[Math.floor((s.length-1)*0.9)]:0,0.005);lo=-r;hi=r;}else{const s=vals.slice().sort((a,b)=>a-b);hi=s.length?s[Math.floor((s.length-1)*0.95)]:0;}const scale=(m==='dse'||m==='asp')?GREENS:BLUES;const colr=(v,f)=>{if(m==='asp'||v==null)return nd;if(m==='dms'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}if(m==='dse'&&v===0){const a=ag.agg.get(ag.keyOf(f));return a&&a.ci>0?'#f1a9a0':(dark?'#2f3545':'#eeeeee');}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(scale)(t);};body.innerHTML='<svg></svg><div class=mtip></div>';const svg=d3.select(body).select('svg');svg.attr('viewBox','0 0 '+W+' '+H);const tip=body.querySelector('.mtip');svg.selectAll('path').data(ag.feats).join('path').attr('class','rg').attr('d',path).style('fill',f=>colr(valOf(m,f),f)).on('mousemove',(ev,f)=>{const key=ag.keyOf(f);document.querySelectorAll('.lk4 path.rg').forEach(p=>p.classList.toggle('hl',ag.keyOf(p.__data__)===key));const r=body.getBoundingClientRect();tip.innerHTML=tipHtml(f);tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+230>r.width)x-=250;if(y+260>r.height)y-=270;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';}).on('mouseleave',()=>{tip.style.display='none';document.querySelectorAll('.lk4 path.rg.hl').forEach(p=>p.classList.remove('hl'));}).on('click',(ev,f)=>{if(selSt)return;const k=dims.state.findIndex(s=>stKey(s)===stKey(f.properties.st_nm));if(k>=0){S.geo.state=k;render();}});if(m!=='asp'&&(lvl==='st'||selSt)){const showLbl=f=>{const v=valOf(m,f);const b=path.bounds(f);return v!=null&&(b[1][0]-b[0][0])>(selSt?34:30)&&(b[1][1]-b[0][1])>16;};svg.selectAll('text').data(ag.feats.filter(showLbl)).join('text').attr('class','lb').attr('text-anchor','middle').attr('transform',f=>'translate('+path.centroid(f)+')').text(f=>m==='dse'?String(valOf(m,f)):lkMapFmt(valOf(m,f),m));}if(m==='asp'){body.insertAdjacentHTML('beforeend','<div class=lkov>ASP data is not in the CE MARKETING ANALYSIS sheet yet.<br>Share the source (sheet, tab, column) and it will be mapped here.</div>');}const grad=m==='um'?'linear-gradient(90deg,#1f9d63,#d43d47)':m==='dms'?'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)':'linear-gradient(90deg,'+scale.join(',')+')';const fm=v=>m==='dse'?String(Math.round(v)):lkMapFmt(v,m);$('lkl_'+m).innerHTML=m==='asp'?'<span>No ASP data</span>':'<span>'+fm(lo)+'</span><span class=bar style='+QT+'background:'+grad+QT+'></span><span>'+fm(hi)+(m==='dms'?'':'+')+'</span><span><span class=nd></span>no data</span>'+(m==='dse'?'<span><i class=lkred></i> no DSE, industry present</span>':'');});if(man){const kpi=(l,v)=>'<div class=lkk><b>'+l+'</b><span>'+v+'</span></div>';const rows=[...ag.agg.entries()].map(e=>({k:e[0],x:e[1],d:dseOf(e[0])}));const allD=new Set();dse.forEach(s=>s.forEach(n=>allD.add(n)));const nod=rows.filter(r=>r.d===0&&r.x.ci>0).sort((a,b)=>b.x.ci-a.x.ci);const noI=nod.reduce((s,r)=>s+r.x.ci,0);const lbl=lvl==='st'?'STATES':'DISTRICTS';$('lkgap').innerHTML='<div class=lkkp>'+kpi('DSE IN VIEW',fmt(allD.size))+kpi(lbl+' WITHOUT DSE',fmt(nod.length))+kpi('INDUSTRY IN THOSE',fmt(noI))+kpi('ASP COUNT','—')+'</div><div class=lk-sub style=text-align:left>Manpower gaps: highest industry with no DSE assigned</div><table><tr><td class=ch>'+(lvl==='st'?'State':'District')+'</td><td class=ch>Industry</td><td class=ch>BULL</td><td class=ch>Share</td></tr>'+nod.slice(0,15).map(r=>'<tr><td class=t>'+esc(r.x.name)+'</td><td>'+lkN(r.x.ci)+'</td><td>'+lkN(r.x.cb)+'</td><td>'+lkP(r.x.ci?r.x.cb/r.x.ci:null,1)+'</td></tr>').join('')+'</table>'+(nod.length?'':'<div class=lk-note>Every region with industry has at least one DSE.</div>');}};const _od=openDealer;openDealer=function(k){_od(k);dealerMap(k).catch(function(e){});};let dmTok=0;function dmDeclutter(svg){const node=svg&&svg.node?svg.node():svg;if(!node)return;const vb=node.viewBox&&node.viewBox.baseVal;const sr=node.getBoundingClientRect();if(!sr.width)return;const k=vb&&vb.width?sr.width/vb.width:1;const W=sr.width/k,H=sr.height/k;const R=function(e){const b=e.getBoundingClientRect();return {x:(b.left-sr.left)/k,y:(b.top-sr.top)/k,w:b.width/k,h:b.height/k};};const hit=function(a,b){return a.x<b.x+b.w+2&&b.x<a.x+a.w+2&&a.y<b.y+b.h+1&&b.y<a.y+a.h+1;};const placed=[];node.querySelectorAll('g.momg > *, g.dmzl circle').forEach(function(e){placed.push(R(e));});const qty=[].slice.call(node.querySelectorAll('g.dmzl text.lb')),names=[].slice.call(node.querySelectorAll(':scope > text.lb'));const OFF=[[0,0],[0,-12],[0,12],[0,-24],[0,24],[-28,0],[28,0],[-28,-12],[28,-12],[-28,12],[28,12],[0,-36],[0,36],[-56,0],[56,0],[0,-48],[0,48]];qty.concat(names).forEach(function(t){const base=t.getAttribute('transform')||'';const r0=R(t);let best=null;for(let i=0;i<OFF.length;i++){const o=OFF[i];const r={x:r0.x+o[0],y:r0.y+o[1],w:r0.w,h:r0.h};if(r.x<0||r.y<0||r.x+r.w>W||r.y+r.h>H)continue;if(!placed.some(function(p){return hit(r,p);})){best=[o,r];break;}}if(!best)best=[[0,0],r0];if(best[0][0]||best[0][1])t.setAttribute('transform',(base?base+' ':'')+'translate('+best[0][0]+','+best[0][1]+')');placed.push(best[1]);});}
async function dealerMap(k){const mbox=$('mbox');if(!mbox)return;const kp=mbox.querySelector('.kpis');if(!kp)return;const tok=++dmTok;const rt=[];A.rto.forEach((r,rk)=>{if(r.dl===k&&(r.ci||r.li)){const s0=[...r.st][0];if(s0==null)return;rt.push({rk:rk,rn:dims.rto[rk],dn:dims.district[r.di],sk:stKey(dims.state[s0]),ci:r.ci,cb:r.cb,li:r.li,lb:r.lb,mi:r.mi,mb:r.mb,lmi:r.lmi,lmb:r.lmb});}});rt.sort((a,b)=>b.ci-a.ci);const rtoIdx=new Map(rt.map((r,i)=>[r.rk,i]));const card=document.createElement('div');card.className='card';card.style.marginBottom='16px';card.innerHTML='<div class=chead><div><h3>Territory map · districts and RTOs</h3><div class=cs id=dm_s></div></div><div class=tools><div class=seg id=dm_mode><button data-v=ci class=on>Industry</button><button data-v=ms>BULL share %</button><button data-v=cb>BULL volume</button><button data-v=dms>Share change</button><button data-v=tg>Target</button><button data-v=dv>Deal visibility</button><button data-v=cv>Conversion</button><button data-v=co>Coverage</button><button data-v=dp>DPMS</button><button data-v=mp>Machine population</button><button data-v=st>Technicians</button><button data-v=cpm>Cost / machine</button></div><div class=seg id=dm_split><button data-v=1 class=on>RTO split on</button><button data-v=0>off</button></div><div class=seg id=dm_cmp><button data-v=0>Single map</button><button data-v=1 class=on>Compare 2 maps</button></div></div></div><div class=lkbar id=dm_lay style=margin-bottom:10px;border-radius:8px><button class=lkc data-l=dealer>Dealer flags</button><button class=lkc data-l=so title="Showroom (S) and outlet (O) locations from the dealer details sheet">Showroom / outlet</button><button class=lkc data-l=mgr>Manager coverage (AM / AAM / TM)</button><button class=lkc data-l=dse>DSE</button><button class=lkc data-l=asp title="ASP / Bull Associate count per district from the ASP tracking sheets">ASP</button></div><div class=dm-grid id=dm_grid data-lay=s><div><div class=gm-body id=dm_body><div class=gm-msg>Loading map…</div></div><div class=gm-leg id=dm_leg></div></div><div id=dm_side></div></div>';kp.insertAdjacentElement('afterend',card);S.dmm='ci';S.dmsplit='1';let G;try{G=await lkGeo();}catch(e){$('dm_body').innerHTML='<div class=gm-msg>The map could not load (no access to the map file). The RTO list still works.</div>';return;}if(tok!==dmTok||!$('dm_body'))return;const dk=new Map();rt.forEach(r=>{const key=r.sk+'|'+dKey(r.dn);let x=dk.get(key);if(!x){x={name:r.dn,ci:0,cb:0,li:0,lb:0,rtos:[],_k:key,_dl:k};dk.set(key,x);}x.ci+=r.ci;x.cb+=r.cb;x.li+=r.li;x.lb+=r.lb;x.rtos.push(r);});const sset=new Set(rt.map(r=>r.sk));const keyOf=f=>stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);const ctx=G.districts.features.filter(f=>sset.has(stKey(f.properties.st_nm)));const mine=ctx.filter(f=>dk.has(keyOf(f)));const mk=new Set(mine.map(keyOf));const miss=[...dk.entries()].filter(e=>!mk.has(e[0]));const fitF=mine.length?mine:ctx;const drawOne=(bid,lid,m)=>{const body=$(bid);if(!body)return;gcRtoTable(lid,m,dk);if(!fitF.length){body.innerHTML='<div class=gm-msg>No map boundaries found for this territory.</div>';return;}const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2a3040':'#e4e7ec';const vals=[...dk.values()].map(x=>lkMapVal(x,m)).filter(v=>v!=null);let lo=0,hi=Math.max(0,...vals);if(m==='dms'){const r=Math.max(0.005,...vals.map(Math.abs));lo=-r;hi=r;}if(m==='ms'&&A.tot&&A.tot.ci>0)hi=2*A.tot.cb/A.tot.ci;if(m==='tg'||m==='cv'){lo=0;hi=1;}if(m==='dp'){lo=60;hi=100;}if(m==='mp'){lo=0;hi=Math.max(1,...vals);}if(m==='cpm'){var _cr=cpRange();lo=_cr[0];hi=_cr[1];}const colr=v=>{if(v==null)return nd;if(m==='dms'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(m==='cpm'?SHARE_RG.slice().reverse():(m==='ms'||m==='cb'||m==='tg'||m==='dv'||m==='cv'||m==='co'||m==='dp')?SHARE_RG:BLUES)(t);};const W=body.clientWidth||700,H=body.clientHeight||520;const proj=d3.geoMercator().fitExtent([[30,30],[W-30,H-30]],{type:'FeatureCollection',features:fitF});const path=d3.geoPath(proj);body.innerHTML='<svg></svg><div class=gm-tip id='+bid+'_tip></div>';const svg=d3.select(body).select('svg');svg.attr('viewBox','0 0 '+W+' '+H);const tip=$(bid+'_tip');const showTip=(ev,h)=>{const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+250>r.width)x-=270;if(y+220>r.height)y-=230;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};const row=(l,v)=>'<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';const rtoRow=r=>row(esc(r.rn),fmt(r.cb)+' / '+fmt(r.ci)+' · '+pct(r.ci?r.cb/r.ci:null,0));svg.selectAll('path.rg').data(ctx).join('path').attr('class','rg').attr('d',path).style('fill',f=>{const x=dk.get(keyOf(f));return x?(m==='st'?(svCol(x,m)||nd):colr(lkMapVal(x,m))):nd;}).style('opacity',f=>dk.has(keyOf(f))?1:0.55).on('mousemove',(ev,f)=>{const x=dk.get(keyOf(f));showTip(ev,'<b>'+esc(f.properties.district)+'</b>'+(x?'<table>'+row('Industry',fmt(x.ci))+row('BULL',fmt(x.cb))+row('BULL share',pct(x.ci?x.cb/x.ci:null,1))+row('BULL LY',fmt(x.lb))+tgRows(x)+cpRows(x._k)+svRows(x)+'</table><div class=gm-hint>RTO-wise (BULL / industry)</div><table>'+x.rtos.map(rtoRow).join('')+'</table>':'<div>Outside this dealer territory</div>'));}).on('mouseleave',()=>{tip.style.display='none';});if(TGM[m]&&!(gcRm(m)&&S.dmsplit==='1')){mine.forEach(f=>{const x=dk.get(keyOf(f));if(!x)return;const c=path.centroid(f);if(!isFinite(c[0]))return;const tt=svg.append('text').attr('class','lb dmname').attr('text-anchor','middle').attr('transform','translate('+c[0]+','+(c[1]-6)+')').style('font-size','11px');tt.append('tspan').attr('x',0).text(x.name);tt.append('tspan').attr('x',0).attr('dy','1.15em').style('font-weight','400').text(lkMapFmt(lkMapVal(x,m),m));});}if(S.dmsplit==='1'&&(!TGM[m]||gcRm(m))){var dmzNote='';const zr=[];mine.forEach(f=>{const x=dk.get(keyOf(f));if(x)x.rtos.forEach(r=>zr.push(r));});
const _tgz=(typeof TGM!=='undefined')&&!!TGM[m]&&!gcRm(m);const zv=gcRm(m)?gcRvs(mine.map(f=>dk.get(keyOf(f))),m):zr.map(r=>lkMapVal(r,m)).filter(v=>v!=null);
if(m==='dms'){const r0=Math.max(0.005,...zv.map(Math.abs));lo=-r0;hi=r0;}else if(m==='cv'){lo=0;hi=1;}else if(m==='co'){lo=0;hi=Math.max(0.01,...zv);}else if(m!=='ms'&&!_tgz){lo=0;hi=Math.max(1,...zv);}
svg.selectAll('path.rg').style('fill',f=>{const x=dk.get(keyOf(f));return x?(m==='st'?(svCol(x,m)||nd):colr(lkMapVal(x,m))):nd;});
let defs=svg.select('defs');if(defs.empty())defs=svg.insert('defs',':first-child');
const hid='dmzh_'+bid;defs.append('pattern').attr('id',hid).attr('width',7).attr('height',7).attr('patternUnits','userSpaceOnUse').attr('patternTransform','rotate(45)').append('line').attr('x1',0).attr('y1',0).attr('x2',0).attr('y2',7).attr('stroke','#d61f26').attr('stroke-width',1).attr('opacity',0.4);
const zg=svg.append('g').attr('class','dmz');const lgz=svg.append('g').attr('class','dmzl');
let nUn=0,nZ=0;const unl=[];
const zTip=(ev,grp)=>{const ci=grp.reduce((s,r)=>s+r.ci,0),cb=grp.reduce((s,r)=>s+r.cb,0),lb=grp.reduce((s,r)=>s+r.lb,0);showTip(ev,'<b>'+grp.map(r=>esc(r.rn)).join('<br>')+'</b><div>'+esc(grp[0].dn)+' · approximate RTO zone</div><table>'+row('Industry',fmt(ci))+row('BULL',fmt(cb))+row('BULL share',pct(ci?cb/ci:null,1))+row('BULL LY',fmt(lb))+gcTipRows(grp,dk)+'</table>'+(ci>0&&cb===0?'<div class=gm-hint>White space: no BULL sale</div>':''));};
const hideZ=()=>{tip.style.display='none';};
mine.forEach((f,fi)=>{const x=dk.get(keyOf(f));if(!x)return;const c=path.centroid(f);const bb=path.bounds(f);
const loc=x.rtos.filter(r=>r.ci>0||r.cb>0||r.li>0).map(r=>{const ll=(typeof RTOPT!=='undefined'&&typeof rtoKey==='function')?RTOPT[rtoKey(r.rn)]:null;return {r:r,p:ll?proj(ll):null};});
loc.filter(o=>!o.p||!isFinite(o.p[0])).forEach(o=>{nUn++;unl.push(o.r.rn);});
const ok=loc.filter(o=>o.p&&isFinite(o.p[0]));
const grps=[];ok.forEach(o=>{const g=grps.find(G2=>Math.hypot(G2.p[0]-o.p[0],G2.p[1]-o.p[1])<5);if(g)g.rs.push(o.r);else grps.push({p:o.p.slice(),rs:[o.r]});});
const nameLbl=(y)=>{const tt=svg.append('text').attr('class','lb dmname').attr('text-anchor','middle').attr('transform','translate('+c[0]+','+y+')').style('font-size','11px');tt.append('tspan').attr('x',0).text(x.name);tt.append('tspan').attr('x',0).attr('dy','1.15em').style('font-weight','400').style('font-size','10px').text(gcRm(m)?(grps.length<2?'':'District '+gcRf(lkMapVal(x,m),m)):'BULL '+fmt(x.cb)+' / Ind '+fmt(x.ci)+' · '+pct(x.ci?x.cb/x.ci:null,1));return tt;};
if(grps.length<2){if(x.ci>0&&x.cb===0)zg.append('path').attr('d',path(f)).attr('fill','url(#'+hid+')').style('pointer-events','none');nameLbl(c[1]-24);lgz.append('text').attr('class','lb').attr('text-anchor','middle').attr('transform','translate('+c[0]+','+(c[1]+8)+')').style('font-size','12px').text(gcRm(m)?gcRf(lkMapVal(x,m),m):fmt(x.cb)+' / '+fmt(x.ci));return;}
nZ++;let x0=bb[0][0],y0=bb[0][1],x1=bb[1][0],y1=bb[1][1];grps.forEach(g=>{x0=Math.min(x0,g.p[0]);y0=Math.min(y0,g.p[1]);x1=Math.max(x1,g.p[0]);y1=Math.max(y1,g.p[1]);});
const vor=d3.Delaunay.from(grps.map(g=>g.p)).voronoi([x0-4,y0-4,x1+4,y1+4]);
const cid='dmzc_'+bid+'_'+fi;defs.append('clipPath').attr('id',cid).append('path').attr('d',path(f));
const gg=zg.append('g').attr('clip-path','url(#'+cid+')');
grps.forEach((g,i)=>{const cell=vor.cellPolygon(i);if(!cell)return;const d='M'+cell.map(p=>p[0]+','+p[1]).join('L')+'Z';
const agg={ci:0,cb:0,li:0,lb:0};g.rs.forEach(r=>{agg.ci+=r.ci;agg.cb+=r.cb;agg.li+=r.li;agg.lb+=r.lb;});g.agg=agg;
gg.append('path').attr('d',d).style('fill',_tgz?'none':colr(gcRm(m)?gcRv(agg,x,m):lkMapVal(agg,m))).attr('stroke','#fff').attr('stroke-width',1.2).on('mousemove',ev=>{ev.stopPropagation();zTip(ev,g.rs);}).on('mouseleave',hideZ);
if(agg.ci>0&&agg.cb===0)gg.append('path').attr('d',d).attr('fill','url(#'+hid+')').style('pointer-events','none');});
svg.append('path').attr('d',path(f)).attr('fill','none').attr('stroke','#1f2937').attr('stroke-width',1.2).style('pointer-events','none');
grps.forEach(g=>{const r0=g.rs.slice().sort((p,q)=>q.ci-p.ci)[0];const col=DM_PAL[rtoIdx.get(r0.rk)%DM_PAL.length];
lgz.append('circle').attr('cx',g.p[0]).attr('cy',g.p[1]).attr('r',4).attr('fill',col).attr('stroke','#fff').attr('stroke-width',1.2).on('mousemove',ev=>zTip(ev,g.rs)).on('mouseleave',hideZ);
if(g.agg&&g.agg.ci>0)lgz.append('text').attr('class','lb').attr('text-anchor','middle').attr('x',g.p[0]).attr('y',g.p[1]-7).style('font-size','10px').text((gcRm(m)?gcRf(gcRv(g.agg,x,m),m)+' est.':fmt(g.agg.cb)+'/'+fmt(g.agg.ci))+(g.rs.length>1?' ('+g.rs.length+' RTOs)':''));});
nameLbl(bb[0][1]-18);});
dmzNote=(nZ?'<span class=flat>· '+nZ+' district(s) split into approximate RTO zones (nearest RTO office, not official boundaries); label = '+(gcRm(m)?'selected measure (est.)':'BULL/industry')+'; red hatch = white space</span>':'')+(nUn?'<span class=flat>· '+nUn+' RTO(s) without office location, see list: '+esc(unl.slice(0,3).join(', '))+(nUn>3?'…':'')+'</span>':'');}{const mx=Math.max(1,...[...dk.values()].map(x=>x.ci));const mg=svg.append('g').attr('class','momg');mine.forEach(f=>{const x=dk.get(keyOf(f));if(!x)return;const dir=momArrow(momSum(x.rtos),m);if(!dir)return;const c=path.centroid(f);if(!isFinite(c[0]))return;const rr=0;momTri(mg,c[0]+rr+8,c[1],dir,1.3);});}{const L=S.dml||{};if(L.dealer||L.mgr||L.dse){const MGd=mgScan();const dsm=L.dse?dseMap('di',null):null;const mx2=Math.max(1,...[...dk.values()].map(x=>x.ci));const lg=svg.append('g').attr('class','dmlay');const hide=()=>{tip.style.display='none';};if(L.dealer){const fk=new Map(ctx.map(ff=>[keyOf(ff),ff]));const cnt=new Map();const fg=svg.append('g').attr('class','dmflags');const logo=document.getElementById('__logo');const src=logo?logo.getAttribute('src'):'';MGd.dealers.forEach(e=>{const f=fk.get(e.anchor);if(!f)return;const c=path.centroid(f);if(!isFinite(c[0]))return;const own=dk.get(e.anchor);const rr=0;const i=cnt.get(e.anchor)||0;cnt.set(e.anchor,i+1);const on=e.k===k;const gg=fg.append('g').attr('transform','translate('+(c[0]-rr-44-i*10)+','+(c[1]+4)+')').style('cursor','default');const fb='-'+(Math.random()*1.4).toFixed(2)+'s';gg.append('path').attr('d','M0,0V-27').attr('stroke','#111').attr('stroke-width',1.4).attr('stroke-linecap','round').attr('fill','none');const fp=gg.append('path').attr('d','M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z').attr('fill',on?'#ffd600':'#fff').attr('stroke','#d61f26').attr('stroke-width',on?1.8:1.2).attr('stroke-linejoin','round');fp.append('animate').attr('attributeName','d').attr('values','M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z;M0,-26 C10,-22.5 21,-29.5 34,-26 L34,-14 C21,-17.5 10,-10.5 0,-14 Z;M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z').attr('dur','1.4s').attr('begin',fb).attr('repeatCount','indefinite').attr('calcMode','spline').attr('keySplines','.45 0 .55 1;.45 0 .55 1');if(src){const fl=gg.append('image').attr('href',src).attr('x',3).attr('y',-23.2).attr('width',28).attr('height',6.1);fl.append('animateTransform').attr('attributeName','transform').attr('type','skewY').attr('values','-4;4;-4').attr('dur','1.4s').attr('begin',fb).attr('repeatCount','indefinite').attr('calcMode','spline').attr('keySplines','.45 0 .55 1;.45 0 .55 1');}gg.append('circle').attr('r',1.8).attr('fill','#111');const ad=A.dealer.get(e.k);gg.on('mousemove',ev=>showTip(ev,'<b>'+esc(e.name)+(on?' (this dealer)':'')+'</b><div>AM: '+esc(nmList(e.sh,dims.sh,3))+'</div><div>AAM: '+esc(nmList(e.aam,dims.aam||[],3))+'</div><div>TM: '+esc(nmList(e.tm,dims.tm||[],3))+'</div><div>Territory: '+e.dists.size+' districts</div>'+(ad?'<div>BULL '+fmt(ad.cb)+' of '+fmt(ad.ci)+' industry · '+pct(ad.ci?ad.cb/ad.ci:null,1)+'</div>':''))).on('mouseleave',hide);});}ctx.forEach(f=>{const key=keyOf(f);const own=dk.get(key);const d=MGd.dist.get(key);if(!own)return;const c=path.centroid(f);if(!isFinite(c[0]))return;const rr=0;const x0=c[0]-rr-13;let y=c[1]-15;y+=15;if(L.mgr&&own){const am=d?d.sh.size+d.aam.size:0,tmn=d?d.tm.size:0;const col=am&&tmn?'#1e8e3e':(am||tmn)?'#f29900':'#c62828';lg.append('rect').attr('x',x0-5).attr('y',y-5).attr('width',10).attr('height',10).attr('fill',col).attr('stroke','#fff').attr('stroke-width',1).on('mousemove',ev=>showTip(ev,'<b>'+esc(f.properties.district)+' · manager coverage</b><table>'+row('AM',esc(d?nmList(d.sh,dims.sh,3):'none'))+row('AAM',esc(d?nmList(d.aam,dims.aam||[],3):'none'))+row('TM',esc(d?nmList(d.tm,dims.tm||[],3):'none'))+'</table>')).on('mouseleave',hide);}y+=15;if(L.dse&&own){const s=dsm.get(key);const n=s?s.size:0;lg.append('circle').attr('cx',x0).attr('cy',y).attr('r',7).attr('fill',n?'#0b8a8a':'#c62828').attr('stroke','#fff').attr('stroke-width',1).on('mousemove',ev=>showTip(ev,'<b>'+esc(f.properties.district)+' · DSE</b><div>'+(n?esc([...s].slice(0,8).join(', '))+(n>8?' +'+(n-8)+' more':''):'No DSE')+'</div>')).on('mouseleave',hide);lg.append('text').attr('x',x0).attr('y',y).attr('dy','0.35em').attr('text-anchor','middle').style('font','700 8px Arial').style('fill','#fff').style('pointer-events','none').text(n);}});}}$('dm_s').innerHTML='Territory of <b>'+esc(dims.dealer[k])+'</b>: '+dk.size+' districts, '+rt.length+' RTOs · '+periodLabel()+(S.dmsplit==='1'?' · each district is split into approximate RTO zones (part of the district nearest to each RTO office, dot colour = RTO colour in the list), label = BULL / industry, red hatch = white space · zones are an estimate, not official RTO boundaries':' · district totals (RTO split off)');const grad=m==='um'?'linear-gradient(90deg,#1f9d63,#d43d47)':m==='dms'?'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)':'linear-gradient(90deg,'+(m==='cpm'?SHARE_RG.slice().reverse():(m==='ms'||m==='cb'||m==='tg'||m==='dv'||m==='cv'||m==='co'||m==='dp')?SHARE_RG:BLUES).join(',')+')';const lf=v=>m==='dms'?(v>=0?'+':'')+(v*100).toFixed(1)+' pp':m==='ms'?(v*100).toFixed(1)+'%':(m==='tg'||m==='cv')?Math.round(v*100)+'%':m==='co'?(v*100).toFixed(1)+'%':m==='cpm'?cpFmt(v):m==='dp'?Math.round(v)+'%':fmt(v);$(lid).innerHTML=m==='st'?svLeg(m):'<span>'+lf(lo)+'</span><span class=gm-bar style='+QT+'background:'+grad+QT+'></span><span>'+lf(hi)+(m==='ms'?'+':'')+'</span>'+(m==='ms'?'<span>yellow = BULL average '+lf(hi/2)+'</span>':'')+'<span><i class=gm-nd></i> outside territory</span>'+((m==='dp'||m==='mp'||m==='st')?'':momLeg())+dmLayLeg()+tgDealerLeg(k,dk,m)+(typeof dmzNote!=='undefined'&&S.dmsplit==='1'?dmzNote:'')+(miss.length?'<span class=flat>· no boundary for: '+esc(miss.slice(0,4).map(e=>e[1].name).join(', '))+'</span>':'');try{dmDeclutter(svg);}catch(e){}$('dm_side').innerHTML='<div class=gm-list><div class=gm-lh>RTO-wise by district · BULL / industry</div>'+[...dk.values()].sort((a,b)=>b.ci-a.ci).map(x=>'<div class=dm-d><div class=dm-dh><b>'+esc(x.name)+'</b><span>'+fmt(x.cb)+' / '+fmt(x.ci)+' · '+pct(x.ci?x.cb/x.ci:null)+'</span></div>'+x.rtos.slice().sort((a,b)=>b.ci-a.ci).map(r=>'<div class=dm-r><i class=dm-dot style='+QT+'background:'+DM_PAL[rtoIdx.get(r.rk)%DM_PAL.length]+QT+'></i><span>'+esc(r.rn)+'</span><span>'+fmt(r.cb)+' / '+fmt(r.ci)+'</span><span class=dm-p>'+(r.ci>0&&r.cb===0?pill('r','White space'):pct(r.ci?r.cb/r.ci:null))+'</span></div>').join('')+'</div>').join('')+'</div>';};const paneSeg=(p,v)=>'<div class="seg dm-ps" data-p='+p+'>'+[['ci','Industry'],['ms','BULL share %'],['cb','BULL volume'],['dms','Share change'],['tg','Target'],['dv','Deal visibility'],['cv','Conversion'],['co','Coverage'],['dp','DPMS'],['mp','Machine population'],['st','Technicians'],['cpm','Cost / machine']].map(b=>'<button data-v='+b[0]+(b[0]===v?' class=on':'')+'>'+b[1]+'</button>').join('')+'</div>';const draw=()=>{const grid=$('dm_grid');if(!grid)return;const cmp=S.dmcmp==='1';const mb=$('mbox');if(mb)mb.classList.toggle('dm-wide',cmp);$('dm_mode').style.display=cmp?'none':'';const lay=cmp?'c':'s';if(grid.dataset.lay!==lay){grid.dataset.lay=lay;grid.className='dm-grid'+(cmp?' dm-cmp':'');grid.innerHTML=cmp?'<div class=dm-pane>'+paneSeg('L',S.dmm)+'<div class=gm-body id=dm_body></div><div class=gm-leg id=dm_leg></div></div><div class=dm-pane>'+paneSeg('R',S.dmm2)+'<div class=gm-body id=dm_body2></div><div class=gm-leg id=dm_leg2></div></div><div id=dm_side class=dm-sidefull></div>':'<div><div class=gm-body id=dm_body></div><div class=gm-leg id=dm_leg></div></div><div id=dm_side></div>';grid.querySelectorAll('.dm-ps button').forEach(b=>{b.onclick=()=>{if(b.parentNode.dataset.p==='R')S.dmm2=b.dataset.v;else S.dmm=b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));draw();};});}if(cmp)drawOne('dm_body2','dm_leg2',S.dmm2);drawOne('dm_body','dm_leg',S.dmm);$('dm_mode').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===S.dmm));$('dm_lay').querySelectorAll('button[data-l]').forEach(x=>x.classList.toggle('on',!!S.dml[x.dataset.l]));};S.dmm2=S.dmm2||'ms';S.dmcmp='1';S.dml=S.dml||{dealer:false,mgr:false,dse:false};seg('dm_mode','dmm',draw);seg('dm_split','dmsplit',draw);seg('dm_cmp','dmcmp',draw);$('dm_lay').querySelectorAll('button[data-l]').forEach(b=>{b.onclick=()=>{S.dml[b.dataset.l]=!S.dml[b.dataset.l];draw();};});draw();}(function(){const dl=$('t-dl'),geo=$('t-geo');if(!dl||!geo)return;const hm=$('tb_hm').closest('.card');const bar=geo.querySelector('.geo-bar');if(bar){const h=bar.querySelector('h3');if(h)h.innerHTML='RTO &amp; state scoreboards';const c=bar.querySelector('.cs');if(c)c.textContent='Below the dealer scorecard: RTO scoreboard, state share, OEM share by state and the India map. Choose how values are shown.';}const order=[bar,$('tb_rto2').closest('.card'),$('tb_st2').closest('.card'),$('tb_sm2').closest('.card'),$('gm_body').closest('.card'),geo.querySelector('.grid.g2')];order.forEach(x=>{if(x)dl.insertBefore(x,hm);});hm.style.marginTop='0';const tb=document.querySelector('#tabs button[data-t=geo]');if(tb)tb.remove();})();S.lay={dealer:false,mgr:false,dse:false,gd:false,gm:false};S.mapBig=null;S.dense=25;S.mapDealer=-1;let lkTok=0;let MG=null;const okNm=function(arr,i){return arr&&arr[i]!=null&&arr[i]!=='OPEN';};const nmList=function(set,arr,max){const a=[...set].map(function(i){return arr[i];});return a.length?a.slice(0,max).join(', ')+(a.length>max?' +'+(a.length-max)+' more':''):'none';};function mgScan(){if(MG)return MG;const dist=new Map(),st=new Map(),dealers=new Map();const mk=function(o){o.dealers=new Set();o.aam=new Set();o.tm=new Set();o.sh=new Set();return o;};for(let i=0;i<N;i++){const o=i*F;const sn=dims.state[R[o+ST]],dn=dims.district[R[o+DI]];const sk=stKey(sn),key=sk+'|'+dKey(dn);const dl=R[o+DL],aam=R[o+AAM],tm=R[o+TM],sh=R[o+SH],q=R[o+Q];let d=dist.get(key);if(!d){d=mk({name:dn,st:sn,sk:sk});dist.set(key,d);}let s=st.get(sk);if(!s){s=mk({name:sn});st.set(sk,s);}const hD=dl!==OPEN,hA=okNm(dims.aam,aam),hT=okNm(dims.tm,tm),hS=okNm(dims.sh,sh);[d,s].forEach(function(x){if(hD)x.dealers.add(dl);if(hA)x.aam.add(aam);if(hT)x.tm.add(tm);if(hS)x.sh.add(sh);});if(hD){let e=dealers.get(dl);if(!e){e=mk({k:dl,name:dims.dealer[dl],dists:new Map()});dealers.set(dl,e);}e.dists.set(key,(e.dists.get(key)||0)+q);if(hA)e.aam.add(aam);if(hT)e.tm.add(tm);if(hS)e.sh.add(sh);}}dealers.forEach(function(e){let best=null,bv=-1;e.dists.forEach(function(v,k){if(v>bv){bv=v;best=k;}});e.anchor=best;});MG={dist:dist,st:st,dealers:dealers};return MG;}function denseCalc(){const m=mgScan();const dd=new Map();A.rto.forEach(function(a){const s0=[...a.st][0];if(s0==null)return;const sk=stKey(dims.state[s0]);const key=sk+'|'+dKey(dims.district[a.di]);let x=dd.get(key);if(!x){x={key:key,name:dims.district[a.di],st:dims.state[s0],sk:sk,ci:0,cb:0};dd.set(key,x);}x.ci+=a.ci;x.cb+=a.cb;});const arr=[...dd.values()].filter(function(x){return x.ci>0;}).sort(function(a,b){return b.ci-a.ci;});const n=Math.max(1,Math.ceil(arr.length*S.dense/100));const dense=arr.slice(0,n);const cut=dense.length?dense[dense.length-1].ci:0;dense.forEach(function(x){const r=m.dist.get(x.key);x.nd=!r||r.dealers.size===0;x.nm=!r||(r.aam.size===0&&r.tm.size===0);});const cov=new Map();arr.forEach(function(x){let c=cov.get(x.sk);if(!c){c={tot:0,ok:0};cov.set(x.sk,c);}c.tot++;const r=m.dist.get(x.key);if(r&&(r.aam.size>0||r.tm.size>0))c.ok++;});return {all:arr,dense:dense,cut:cut,cov:cov};}lkMapPanel=function(){const st=S.geo.state>=0?dims.state[S.geo.state]:null;return '<div class=lk-map><div class=mh><b>'+(st?esc(st).toUpperCase()+(S.geo.district>=0?' · '+esc(dims.district[S.geo.district]).toUpperCase()+' · DISTRICT MAP':' · DISTRICT MAPS'):(S.geo.dealer>=0&&dims.dealer[S.geo.dealer]?esc(dims.dealer[S.geo.dealer]).toUpperCase()+' · TERRITORY MAPS':'INDIA MAPS'))+'</b><span class=sp></span>'+(st?(S.geo.district>=0?'<button class=mback data-bmi-alldist="1">← All districts</button>':'')+'<button class=mback id=mapback>← All India</button>':'<div class=mseg id=maplvl><button data-v=st>State</button><button data-v=di>District</button></div>')+'</div><div class=lkbar id=lkbar><button class=lkc data-l=dealer>Dealer flags</button><button class=lkc data-l=so title="Showroom (S) and outlet (O) locations from the dealer details sheet">Showroom / outlet</button><button class=lkc data-l=mgr>Manager coverage (AM / AAM / TM)</button><button class=lkc data-l=dse>DSE</button><button class=lkc data-l=gd>Gap: dense, no dealer</button><button class=lkc data-l=gm>Gap: dense, no manager</button><button class=lkc data-l=asp title="ASP / Bull Associate count per district from the ASP tracking sheets">ASP</button><select id=lkdense><option value=10>Dense = top 10%</option><option value=25>Dense = top 25%</option><option value=50>Dense = top 50%</option></select></div><div class=lkinfo id=lkinfo></div><div class=lk4 id=lk4><div class=mmsg style=position:static;padding:40px>Loading maps…</div></div></div>';};lkDrawMap=async function(){const host=$('lk4');if(!host)return;const tok=++lkTok;const lv=$('maplvl');if(lv)lv.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.mapl);b.onclick=function(){S.mapl=b.dataset.v;renderTrad();};});if($('mapback'))$('mapback').onclick=function(){S.geo.state=-1;S.mapDealer=-1;render();};$('lkbar').querySelectorAll('button.lkc').forEach(function(b){if(b.disabled)return;b.classList.toggle('on',!!S.lay[b.dataset.l]);b.onclick=function(){S.lay[b.dataset.l]=!S.lay[b.dataset.l];lkDrawMap();};});const sel=$('lkdense');sel.value=String(S.dense);sel.onchange=function(){S.dense=+sel.value;lkDrawMap();};let G;try{G=await lkGeo();}catch(e){host.innerHTML='<div class=mmsg style=position:static;padding:40px>The maps could not load (no access to the map file). The table still works.</div>';return;}if(tok!==lkTok||!document.body.contains(host)||$('lk4')!==host)return;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=(selSt||S.geo.dealer>=0)?'di':S.mapl;const ag=mapAgg(G,lvl,selSt),dse=dseMap(lvl,selSt),MGd=mgScan(),dn=denseCalc();if(!G.__df){G.__df=new Map();G.districts.features.forEach(function(f){G.__df.set(stKey(f.properties.st_nm)+'|'+dKey(f.properties.district),f);});}const DF=G.__df;const QT2=String.fromCharCode(34);if(!ag.feats.length){host.innerHTML='<div class=mmsg style=position:static;padding:40px>No map boundaries for this selection.</div>';return;}const dseOf=function(key){return dse.get(key)?dse.get(key).size:0;};if(!S.bm)S.bm='ind';if(!S.bm2)S.bm2='ms';const _ttl=function(v){return (S.geo&&S.geo.dealer>=0&&dims.dealer[S.geo.dealer]?dims.dealer[S.geo.dealer]+' ':'')+(v==='mp'?'Machine population · dealers serving the area':v==='st'?'Service technicians · dealers serving the area':v==='cpm'?'Cost per machine (₹) · '+periodLabel()+' · FY '+cyLbl()+' · lower is better':v==='dp'?'DPMS score · as on '+dpDate(DP.asOf)+' · target '+DPT+'%':v==='tg'?'Target achieved % · '+cyLbl():v==='dv'?'Deal visibility (BULL + knowingly lost) · '+cyLbl():v==='cv'?'Conversion % · '+cyLbl():v==='co'?'Coverage % · '+cyLbl():v==='um'?'Units missed (industry − BULL) · '+cyLbl():v==='cb'?'BULL volume · '+cyLbl():v==='ind'?'Industry volume · '+cyLbl():v==='dms'?'BULL share change vs '+lyLbl():'BULL share % · '+cyLbl());};const specs0=[{id:'L',m:S.bm,t:_ttl(S.bm)},{id:'R',m:S.bm2,t:_ttl(S.bm2)}];if(S.mapBig&&S.mapBig!=='L'&&S.mapBig!=='R')S.mapBig=null;const specs=S.mapBig?specs0.filter(function(p){return p.id===S.mapBig;}):specs0;host.classList.toggle('big',!!S.mapBig);host.innerHTML=specs.map(function(p){return '<div class=lkp data-p='+p.id+'><div class=lkph><span>'+p.t+'</span>'+(p.m!=='ci'?'<span class=lkbm>'+[['ms','BULL share %'],['cb','BULL volume'],['ind','Industry'],['dms','Share change'],['um','Units missed'],['tg','Target'],['dv','Deal visibility'],['cv','Conversion'],['co','Coverage'],['dp','DPMS'],['mp','Machine population'],['st','Technicians'],['cpm','Cost / machine']].map(function(o){return '<button class="lkbmb'+(o[0]===p.m?' on':'')+'" data-v='+o[0]+'>'+o[1]+'</button>';}).join('')+'</span>':'')+'<button class=lkx data-m='+p.id+'>'+(S.mapBig?'Normal size':'Expand map')+'</button></div><div class=lkpb id=lkp_'+p.id+' data-m='+p.m+'></div><div class=lkpl id=lkl_'+p.id+'></div></div>';}).join('')+'<div class=lkgap id=lkgap></div>';host.querySelectorAll('button.lkbmb').forEach(function(b){b.onclick=function(){var pn=b.closest('.lkp');if(pn&&pn.dataset.p==='R')S.bm2=b.dataset.v;else S.bm=b.dataset.v;lkDrawMap();};});host.querySelectorAll('button.lkx').forEach(function(b){b.onclick=function(){S.mapBig=S.mapBig?null:b.dataset.m;lkDrawMap();};});const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2f3545':'#e6e6e6';const W=host.querySelector('.lkpb').clientWidth||640,H=S.mapBig?Math.max(900,window.innerHeight-160):Math.max(420,Math.min(760,Math.round(W*1.12)));host.querySelectorAll('.lkpb').forEach(function(e){e.style.height=H+'px';});const proj=d3.geoMercator().fitExtent([[8,8],[W-8,H-8]],{type:'FeatureCollection',features:ag.feats});const path=d3.geoPath(proj);const infoFor=function(key){const r=lvl==='st'?MGd.st.get(key):MGd.dist.get(key);if(!r)return '<div style=margin-top:4px>Dealers: none · AM / AAM / TM: none</div>';return '<div style=margin-top:4px>Dealers ('+r.dealers.size+'): '+esc(nmList(r.dealers,dims.dealer,4))+'</div><div>AM: '+esc(nmList(r.sh,dims.sh,3))+'</div><div>AAM: '+esc(nmList(r.aam,dims.aam||[],3))+'</div><div>TM: '+esc(nmList(r.tm,dims.tm||[],3))+'</div>';};const tipHtml=function(f){const key=ag.keyOf(f),a=ag.agg.get(key),ds=dse.get(key);const row=function(l,v){return '<tr><td>'+l+'</td><td style=text-align:right;font-weight:600>'+v+'</td></tr>';};const names=ds&&ds.size?[...ds].slice(0,6).join(', ')+(ds.size>6?'…':''):'none';return '<b>'+esc(ag.nameOf(f))+'</b>'+(a?'<table>'+row('Industry '+cyLbl(),lkN(a.ci))+row('BULL '+cyLbl(),lkN(a.cb))+row('Share '+cyLbl(),lkP(a.ci?a.cb/a.ci:null,1))+row('Industry '+lyLbl(),lkN(a.li))+row('BULL '+lyLbl(),lkN(a.lb))+row('Share '+lyLbl(),lkP(a.li?a.lb/a.li:null,1))+'</table>':'<div>No registrations in the selected period</div>')+infoFor(key)+tgTip(key,a)+dpTip(key)+svTip(key)+cpTip(key)+'<div>DSE ('+dseOf(key)+'): '+esc(names)+'</div>'+(selSt?'':'<div style=margin-top:4px;color:#1a73e8>Click to open districts</div>');};specs.forEach(function(sp){const m=sp.m,body=$('lkp_'+sp.id);const vals=ag.feats.map(function(f){return lkMapVal(ag.agg.get(ag.keyOf(f)),m);}).filter(function(v){return v!=null;});let lo=0,hi=0;if(m==='dms'){const s=vals.map(Math.abs).sort(function(a,b){return a-b;});const r=Math.max(s.length?s[Math.floor((s.length-1)*0.9)]:0,0.005);lo=-r;hi=r;}else{const s=vals.slice().sort(function(a,b){return a-b;});hi=s.length?s[Math.floor((s.length-1)*0.95)]:0;}if(m==='ms'&&A&&A.tot&&A.tot.ci>0){lo=0;hi=2*A.tot.cb/A.tot.ci;}if(m==='tg'||m==='cv'){lo=0;hi=1;}if(m==='dp'){lo=60;hi=100;}if(m==='mp'){lo=0;hi=Math.max(1,...vals);}if(m==='cpm'){var _cr=cpRange();lo=_cr[0];hi=_cr[1];}const colr=function(v){if(v==null)return nd;if(m==='um'){const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgb('#1f9d63','#d43d47')(Math.sqrt(t));}if(m==='dms'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(m==='cpm'?SHARE_RG.slice().reverse():(m==='ms'||m==='cb'||m==='tg'||m==='dv'||m==='cv'||m==='co'||m==='dp')?SHARE_RG:BLUES)(t);};body.innerHTML='<svg></svg><div class=mtip></div>';const svg=d3.select(body).select('svg');svg.attr('viewBox','0 0 '+W+' '+H);const tip=body.querySelector('.mtip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+240>r.width)x-=260;if(y+280>r.height)y-=290;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};svg.selectAll('path.rg').data(ag.feats).join('path').attr('class','rg').attr('d',path).style('fill',function(f){var _a=ag.agg.get(ag.keyOf(f));return m==='st'?(svCol(_a,m)||nd):colr(lkMapVal(_a,m));}).on('mousemove',function(ev,f){const key=ag.keyOf(f);document.querySelectorAll('.lk4 path.rg').forEach(function(p){p.classList.toggle('hl',ag.keyOf(p.__data__)===key);});place(ev,tipHtml(f));}).on('mouseleave',function(){tip.style.display='none';document.querySelectorAll('.lk4 path.rg.hl').forEach(function(p){p.classList.remove('hl');});}).on('click',function(ev,f){if(selSt||S.geo.dealer>=0){if(!selSt){const sk=dims.state.findIndex(function(s){return stKey(s)===stKey(f.properties.st_nm);});if(sk>=0)S.geo.state=sk;}const k=dims.district.findIndex(function(d){return dKey(d)===dKey(f.properties.district);});if(k>=0){S.geo.district=S.geo.district===k?-1:k;render();}return;}const k=dims.state.findIndex(function(s){return stKey(s)===stKey(f.properties.st_nm);});if(k>=0){S.geo.state=k;render();}});if(lvl==='st'||selSt||S.geo.dealer>=0){const showLbl=function(f){const v=lkMapVal(ag.agg.get(ag.keyOf(f)),m);const b=path.bounds(f);return v!=null&&(b[1][0]-b[0][0])>(selSt?34:30)&&(b[1][1]-b[0][1])>16;};svg.selectAll('text').data(ag.feats.filter(showLbl)).join('text').attr('class','lb').attr('text-anchor','middle').attr('transform',function(f){return 'translate('+path.centroid(f)+')';}).each(function(f){const a=ag.agg.get(ag.keyOf(f));const t=d3.select(this);t.text(null);t.append('tspan').text(lkMapFmt(lkMapVal(a,m),m));if(m==='ms'&&a){t.append('tspan').attr('x',0).attr('dy','1.1em').style('font-size','0.85em').style('opacity',0.85).text('BULL '+lkN(a.cb));}});const mg=svg.append('g').attr('class','momg');ag.feats.forEach(function(f){const dir=momArrow(ag.agg.get(ag.keyOf(f)),m);if(!dir)return;const b=path.bounds(f);if((b[1][0]-b[0][0])<(selSt?20:16)||(b[1][1]-b[0][1])<14)return;const c=path.centroid(f);if(!isFinite(c[0]))return;momTri(mg,c[0],c[1]-14,dir,1);});}const inSel=function(f){return (!selSt||stKey(f.properties.st_nm)===selSt)&&(!(S.geo.district>=0)||dKey(f.properties.district)===dKey(dims.district[S.geo.district]));};const pid='hatch_'+sp.id;const pat=svg.append('defs').append('pattern').attr('id',pid).attr('width',7).attr('height',7).attr('patternUnits','userSpaceOnUse').attr('patternTransform','rotate(45)');pat.append('rect').attr('width',7).attr('height',7).attr('fill','rgba(255,255,255,0.5)');pat.append('line').attr('x1',0).attr('y1',0).attr('x2',0).attr('y2',7).attr('stroke','#d43d47').attr('stroke-width',2.6);const og=svg.append('g').style('pointer-events','none');if(S.mapDealer>=0){const e=MGd.dealers.get(S.mapDealer);if(e){const fs=[...e.dists.keys()].map(function(k){return DF.get(k);}).filter(Boolean).filter(inSel);og.selectAll('path.dt').data(fs).join('path').attr('class','dt').attr('d',path).attr('fill','rgba(255,214,0,0.5)').attr('stroke','#111').attr('stroke-width',1.6);}}if(S.lay.gd){const fs=dn.dense.filter(function(x){return x.nd;}).map(function(x){return DF.get(x.key);}).filter(Boolean).filter(inSel);og.selectAll('path.gd').data(fs).join('path').attr('class','gd').attr('d',path).attr('fill','url(#'+pid+')').attr('stroke','#d43d47').attr('stroke-width',1);}if(S.lay.gm){const fs=dn.dense.filter(function(x){return x.nm;}).map(function(x){return DF.get(x.key);}).filter(Boolean).filter(inSel);og.selectAll('path.gm').data(fs).join('path').attr('class','gm').attr('d',path).attr('fill','none').attr('stroke','#6a1b9a').attr('stroke-width',2).attr('stroke-dasharray','4 2');}const mk=svg.append('g');const pos=function(f){return path.centroid(f);};if(S.lay.mgr){if(lvl==='di'){dn.all.forEach(function(x){const f=DF.get(x.key);if(!f||!inSel(f))return;const r=MGd.dist.get(x.key);const c=pos(f);if(!isFinite(c[0]))return;const a=r&&r.aam.size>0,t=r&&r.tm.size>0;mk.append('rect').attr('x',c[0]-4).attr('y',c[1]+3).attr('width',8).attr('height',8).attr('fill',a&&t?'#1f9d63':(a||t)?'#e0a100':'#d43d47').attr('stroke','#fff').attr('stroke-width',1).style('pointer-events','none');});}else{ag.feats.forEach(function(f){const key=ag.keyOf(f);const c=pos(f);const cv=dn.cov.get(key);if(!cv||!isFinite(c[0]))return;const p=cv.tot?cv.ok/cv.tot:0;mk.append('rect').attr('x',c[0]-26).attr('y',c[1]+4).attr('width',24).attr('height',11).attr('rx',2).attr('fill',p>=0.9?'#1f9d63':p>=0.6?'#e0a100':'#d43d47').attr('stroke','#fff').style('pointer-events','none');mk.append('text').attr('x',c[0]-14).attr('y',c[1]+13).attr('text-anchor','middle').attr('font-size',8).attr('font-weight',700).attr('fill','#fff').style('pointer-events','none').text(Math.round(p*100)+'%');});}}if(S.lay.dse){ag.feats.forEach(function(f){const key=ag.keyOf(f);const n=dseOf(key);if(!n)return;const c=pos(f);if(!isFinite(c[0]))return;mk.append('circle').attr('cx',c[0]+10).attr('cy',c[1]+10).attr('r',lvl==='st'?7:5).attr('fill','#0ea5b7').attr('stroke','#fff').style('pointer-events','none');if(lvl==='st'||n>9)mk.append('text').attr('x',c[0]+10).attr('y',c[1]+13).attr('text-anchor','middle').attr('font-size',8).attr('font-weight',700).attr('fill','#fff').style('pointer-events','none').text(n);});}if(S.lay.dealer){MGd.dealers.forEach(function(e){const f=DF.get(e.anchor);if(!f||!inSel(f))return;const c=pos(f);if(!isFinite(c[0]))return;const on=S.mapDealer===e.k;const gg=mk.append('g').attr('transform','translate('+c[0]+','+c[1]+')').style('cursor','pointer');if(!selSt&&!(S.geo.dealer>=0)){gg.append('path').attr('d','M0,0V-9').attr('stroke','#111').attr('stroke-width',1.2).attr('fill','none');gg.append('circle').attr('cx',0).attr('cy',-13).attr('r',on?8:6.5).attr('fill',on?'#ffd600':'#fff').attr('stroke','#d61f26').attr('stroke-width',on?2:1.3);gg.append('svg').attr('x',on?-6.5:-5.5).attr('y',on?-17.5:-16.6).attr('width',on?13:11).attr('height',on?8.5:7.2).attr('viewBox','0 0 76 50').append('image').attr('href',document.getElementById('__logo').getAttribute('src')).attr('width',230).attr('height',50);gg.append('circle').attr('r',1.6).attr('fill','#111');}else{var fb='-'+(Math.random()*1.4).toFixed(2)+'s';gg.append('path').attr('d','M0,0V-27').attr('stroke','#111').attr('stroke-width',1.4).attr('stroke-linecap','round').attr('fill','none');var fp=gg.append('path').attr('d','M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z').attr('fill',on?'#ffd600':'#fff').attr('stroke','#d61f26').attr('stroke-width',on?1.8:1.2).attr('stroke-linejoin','round');fp.append('animate').attr('attributeName','d').attr('values','M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z;M0,-26 C10,-22.5 21,-29.5 34,-26 L34,-14 C21,-17.5 10,-10.5 0,-14 Z;M0,-26 C10,-29.5 21,-22.5 34,-26 L34,-14 C21,-10.5 10,-17.5 0,-14 Z').attr('dur','1.4s').attr('begin',fb).attr('repeatCount','indefinite').attr('calcMode','spline').attr('keySplines','.45 0 .55 1;.45 0 .55 1');var fl=gg.append('image').attr('href',document.getElementById('__logo').getAttribute('src')).attr('x',3).attr('y',-23.2).attr('width',28).attr('height',6.1);fl.append('animateTransform').attr('attributeName','transform').attr('type','skewY').attr('values','-4;4;-4').attr('dur','1.4s').attr('begin',fb).attr('repeatCount','indefinite').attr('calcMode','spline').attr('keySplines','.45 0 .55 1;.45 0 .55 1');gg.append('circle').attr('r',1.8).attr('fill','#111');}gg.on('mousemove',function(ev){ev.stopPropagation();const ad=A.dealer.get(e.k);place(ev,'<b>'+esc(e.name)+'</b><div>AM: '+esc(nmList(e.sh,dims.sh,3))+'</div><div>AAM: '+esc(nmList(e.aam,dims.aam||[],3))+'</div><div>TM: '+esc(nmList(e.tm,dims.tm||[],3))+'</div><div>Territory: '+e.dists.size+' districts</div>'+(ad?'<div>BULL '+fmt(ad.cb)+' of '+fmt(ad.ci)+' industry · '+pct(ad.ci?ad.cb/ad.ci:null,1)+'</div>':'')+'<div style=margin-top:4px;color:#1a73e8>Click to show its territory on all maps</div>');}).on('mouseleave',function(){tip.style.display='none';}).on('click',function(ev){ev.stopPropagation();S.mapDealer=S.mapDealer===e.k?-1:e.k;lkDrawMap();});});}const grad=m==='um'?'linear-gradient(90deg,#1f9d63,#d43d47)':m==='dms'?'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)':'linear-gradient(90deg,'+(m==='cpm'?SHARE_RG.slice().reverse():(m==='ms'||m==='cb'||m==='tg'||m==='dv'||m==='cv'||m==='co'||m==='dp')?SHARE_RG:BLUES).join(',')+')';$('lkl_'+sp.id).innerHTML=m==='st'?svLeg(m)+'<span><span class=nd></span>no data</span>':'<span>'+lkMapFmt(lo,m)+'</span><span class=bar style='+QT2+'background:'+grad+QT2+'></span><span>'+lkMapFmt(hi,m)+(m==='dms'?'':'+')+'</span>'+(m==='ms'?'<span>yellow = BULL average '+lkMapFmt(hi/2,m)+'</span>':'')+'<span><span class=nd></span>no data</span>'+((lvl==='st'||selSt)&&m!=='dp'&&m!=='mp'&&m!=='st'?momLeg():'');});const ndl=dn.dense.filter(function(x){return x.nd;}),nml=dn.dense.filter(function(x){return x.nm;});const sum=function(a){return a.reduce(function(s,x){return s+x.ci;},0);};const kpi=function(l,v){return '<div class=lkk><b>'+l+'</b><span>'+v+'</span></div>';};const tbl=function(title,rows){return '<div><div class=lk-sub style=text-align:left>'+title+'</div><table><tr><td class=ch>District</td><td class=ch>State</td><td class=ch>Industry</td><td class=ch>BULL</td><td class=ch>Share</td></tr>'+rows.slice(0,12).map(function(x){return '<tr><td class=t>'+esc(x.name)+'</td><td class=t>'+esc(x.st)+'</td><td>'+lkN(x.ci)+'</td><td>'+lkN(x.cb)+'</td><td>'+lkP(x.ci?x.cb/x.ci:null,1)+'</td></tr>';}).join('')+'</table>'+(rows.length?'':'<div class=lk-note>None in the dense set.</div>')+'</div>';};$('lkgap').innerHTML='<div class=lkkp>'+kpi('DEALERS',fmt(MGd.dealers.size))+kpi('DENSE DISTRICTS',fmt(dn.dense.length))+kpi('DENSE, NO DEALER',fmt(ndl.length)+' ('+fmt(sum(ndl))+')')+kpi('DENSE, NO AAM / TM',fmt(nml.length)+' ('+fmt(sum(nml))+')')+kpi('ASP','—')+'</div><div class=lkgaps>'+gapTbl(ndl,nml)+'</div>';const info=$('lkinfo');const leg='<div class=lkleg>Bull flag = dealer · hatched = dense district with no dealer · purple dashed = dense district with no AAM or TM · square = manager coverage (green both, amber one, red none; % at state level) · teal circle = DSE count · Dense = top '+S.dense+'% of districts by industry ('+fmt(dn.cut)+'+ units, '+periodLabel()+')</div>';if(S.mapDealer>=0&&MGd.dealers.get(S.mapDealer)){const e=MGd.dealers.get(S.mapDealer),ad=A.dealer.get(e.k);info.innerHTML='<div><b>'+esc(e.name)+'</b> · AM '+esc(nmList(e.sh,dims.sh,3))+' · AAM '+esc(nmList(e.aam,dims.aam||[],3))+' · TM '+esc(nmList(e.tm,dims.tm||[],3))+' · '+e.dists.size+' districts'+(ad?' · BULL '+fmt(ad.cb)+' of '+fmt(ad.ci)+' ('+pct(ad.ci?ad.cb/ad.ci:null,1)+')':'')+' <button id=lkopen>Dealer details</button><button id=lkclr>Clear</button></div>'+leg;$('lkopen').onclick=function(){openDealer(e.k);};$('lkclr').onclick=function(){S.mapDealer=-1;lkDrawMap();};}else{info.innerHTML=leg;}};S.trp='v';(function(){const card=$('c_tr_stack').closest('.card'),h3=card.querySelector('h3'),cs=card.querySelector('.cs');const ch=document.createElement('div');ch.className='chead';const l=document.createElement('div');l.appendChild(h3);l.appendChild(cs);ch.appendChild(l);const tl=document.createElement('div');tl.className='tools';tl.innerHTML='<div class=seg id=trp_mode><button data-v=v class=on>Volume</button><button data-v=p>% share</button></div>';ch.appendChild(tl);card.insertBefore(ch,card.firstChild);const txt='Stacked by OEM. Geography filters apply; month chips do not.';seg('trp_mode','trp',function(){cs.textContent=S.trp==='p'?'Each bar is 100% of that month industry registrations, split by OEM. Hover for the volume behind each share. Geography filters apply; month chips do not.':txt;renderTrends();});})();S.fcl='dealer';S.fcq='';S.fcsel=null;const FCK={K1:40,K2:25,damp:0.85,gr:0.6,wr:0.5,minMu:5};const FCSC={cons:{l:'Conservative',gr:0,damp:0.7},base:{l:'Base',gr:0.6,damp:0.85},mom:{l:'Momentum',gr:1,damp:1}};S.fcs='base';const FCLV=[['dealer','Dealer'],['state','State'],['zone','Zone'],['sh','AM'],['aam','AAM'],['tm','TM']];const fcN=function(v){return v==null||!isFinite(v)?'—':v>=10?Math.round(v).toLocaleString('en-IN'):(Math.round(v*10)/10).toFixed(1);};const fcLab=function(m){return ML[m]+' '+FYS[S.fy].split('-')[m<9?0:1].trim();};function fcYtd(a,cut){let ci=0,cb=0;for(let m=0;m<cut;m++){ci+=a.mi[m];cb+=a.mb[m];}return {ci:ci,cb:cb};}function fcPrior(a,lvl,cut){if(lvl!=='dealer'&&lvl!=='aam'&&lvl!=='tm')return null;if(!a.st||!a.st.size)return null;const sa=A.state.get([...a.st][0]);if(!sa)return null;const y=fcYtd(sa,cut);return y.ci>0?y.cb/y.ci:null;}function fcCalc(a,t,sp,cut,hz,c){let cyI=0,lyI=0,cyB=0,tcy=0,tly=0,tcb=0,r3c=0,r3l=0,t3c=0,t3l=0;for(let m=0;m<cut;m++){cyI+=a.mi[m];lyI+=a.lmi[m];cyB+=a.mb[m];tcy+=t.mi[m];tly+=t.lmi[m];tcb+=t.mb[m];if(m>=cut-3){r3c+=a.mi[m];r3l+=a.lmi[m];t3c+=t.mi[m];t3l+=t.lmi[m];}}const gNY=tly>0?tcy/tly:1,gNR=t3l>0?t3c/t3l:gNY;const gNat=(1-FCK.gr)*gNY+FCK.gr*gNR;const w=lyI/(lyI+FCK.K1);const gOY=lyI>0?cyI/lyI:gNY,gOR=r3l>0?r3c/r3l:gNR;const gOwn=lyI>0?(1-FCK.gr)*gOY+FCK.gr*gOR:gNat;let g=w*gOwn+(1-w)*gNat;g=1+FCK.damp*(g-1);g=Math.max(0.5,Math.min(1.8,g));let rI=0,rB=0;for(let m=Math.max(0,cut-3);m<cut;m++){rI+=a.mi[m];rB+=a.mb[m];}const prior=sp!=null?sp:(tcy>0?tcb/tcy:0);const sY=(cyB+FCK.K2*prior)/(cyI+FCK.K2);const sR=(rB+FCK.K2*sY)/(rI+FCK.K2);const s=Math.max(0,Math.min(1,(1-FCK.wr)*sY+FCK.wr*sR));const fcI=new Array(12).fill(null),fcB=new Array(12).fill(null);let muI=0,mu=0;const avgT=cut>0?tly/cut:0;const end=Math.min(12,cut+hz);for(let m=cut;m<end;m++){let i;if(lyI===0)i=(avgT>0&&cut>0)?(cyI/cut)*(t.lmi[m]/avgT):0;else i=a.lmi[m]*g;fcI[m]=i;fcB[m]=i*s;muI+=i;mu+=i*s;}const sd=Math.sqrt(mu+c*c*mu*mu);return {fcI:fcI,fcB:fcB,muI:muI,mu:mu,sd:sd,lo:Math.max(0,mu-1.28*sd),hi:mu+1.28*sd,s:s,sY:sY,sR:sR,g:g};}function fcBack(lvl,t,cut,hz){if(cut-hz<3)return null;const cb=cut-hz;const rows=[];A[lvl].forEach(function(a){let act=0,ly=0;for(let m=cb;m<cut;m++){act+=a.mb[m];ly+=a.lmb[m];}const r=fcCalc(a,t,fcPrior(a,lvl,cb),cb,hz,0);if(r.mu+act>0)rows.push({act:act,ly:ly,mu:r.mu});});if(rows.length<5)return null;const big=rows.filter(function(r){return r.mu>=FCK.minMu;});const cr=big.length>=8?big:rows;const cover=function(x){let ok=0;cr.forEach(function(r){const sd=Math.sqrt(r.mu+x*x*r.mu*r.mu);if(r.act>=r.mu-1.28*sd&&r.act<=r.mu+1.28*sd)ok++;});return ok/cr.length;};let cc=1.5;for(let x=0.05;x<=1.5;x+=0.05){if(cover(x)>=0.8){cc=x;break;}}let sa=0,em=0,en=0,sm=0;rows.forEach(function(r){sa+=r.act;em+=Math.abs(r.act-r.mu);en+=Math.abs(r.act-r.ly);sm+=r.mu;});return {n:rows.length,nc:cr.length,c:cc,cover:cover(cc),wape:sa?em/sa:null,wapeN:sa?en/sa:null,bias:sa?(sm-sa)/sa:null,act:sa,fc:sm,from:cb,to:cut-1};}function fcTotErr(lvl,t,cut){let e=0.1,n=0;for(let hz=1;hz<=3;hz++){const b=fcBack(lvl,t,cut,hz);if(b&&b.bias!=null){e=Math.max(e,Math.abs(b.bias));n++;}}return {e:Math.min(e,0.6),n:n};}function renderForecast(){if(S.tab!=='fc')return;Object.assign(FCK,FCSC[S.fcs]);const fy=S.fy,av=availMonths(fy),cut=av.length,lvl=S.fcl;const msg=$('fc_msg'),body=$('fc_body');const stop=function(t){msg.textContent=t;msg.style.display='';body.style.display='none';};if(fy<1)return stop('The forecast compares with the previous year. Select the latest financial year in the filter.');if(cut>=12)return stop('This financial year is complete, so there is nothing left to forecast. Select the current year.');if(cut<3)return stop('At least 3 months of data are needed to forecast.');msg.style.display='none';body.style.display='';const t=A.tot,hz=12-cut;const bt=fcBack(lvl,t,cut,3);const c=bt?bt.c:0.5;const te=fcTotErr(lvl,t,cut);const eT=te.e;const rows=[];A[lvl].forEach(function(a,k){const y=fcYtd(a,cut);let lyI=0,ly12=0,lyY=0;for(let m=0;m<12;m++){lyI+=a.lmi[m];ly12+=a.lmb[m];if(m<cut)lyY+=a.lmb[m];}if(!(y.ci>0||lyI>0))return;const r=fcCalc(a,t,fcPrior(a,lvl,cut),cut,hz,c);const nm=dims[lvl][k];const row={k:k,a:a,r:r,n:nm==='OPEN'?'OPEN (not assigned)':nm,open:nm==='OPEN',ytdB:y.cb,ytdI:y.ci,lyY:lyY,ly12:ly12,mu:r.mu,lo:r.lo,hi:r.hi,fyP:y.cb+r.mu,fyG:ly12>0?(y.cb+r.mu)/ly12-1:null,fcI:r.muI,s:r.s,tr:r.sR-r.sY};row.conf=(r.mu>=25?2:r.mu>=8?1:0)-(y.ci<30?1:0);row.conf=Math.max(0,row.conf);row.zone=lvl==='dealer'&&a.zn>=0?dims.zone[a.zn]:'';row.am=lvl==='dealer'||lvl==='aam'||lvl==='tm'?[...a.sh].map(function(i){return dims.sh[i];}).filter(function(x){return x!=='OPEN';}).join(', '):'';row.tm=lvl==='dealer'?[...a.tms].map(function(i){return dims.tm[i];}).filter(function(x){return x!=='OPEN';}).join(', '):'';rows.push(row);});const ins=function(r){const p=[];if(r.ytdI===0&&r.mu===0)return 'No registrations in this territory yet';if(r.tr>=0.01)p.push('BULL share rising '+pp(r.tr)+' in last 3 months');else if(r.tr<=-0.01)p.push('BULL share falling '+pp(r.tr)+' in last 3 months');if(r.ly12>=10&&r.fyG!=null)p.push('FY projection '+fcN(r.fyP)+' vs '+fcN(r.ly12)+' last year ('+(r.fyG>=0?'+':'')+(r.fyG*100).toFixed(0)+'%)');if(r.fcI>=10&&r.mu<1&&!r.open)p.push('about '+fcN(r.fcI)+' industry units expected but BULL near zero');if(r.open)p.push('industry with no dealer assigned: about '+fcN(r.fcI)+' units expected');if(r.conf===0)p.push('small base, indicative only');return p.length?p.join(' · '):'Stable, in line with last year pattern';};rows.forEach(function(r){r.ins=ins(r);});const tot=function(f){return rows.reduce(function(s,r){return s+f(r);},0);};const sumMu=tot(function(r){return r.mu;}),sumLo=tot(function(r){return r.lo;}),sumHi=tot(function(r){return r.hi;}),sumY=tot(function(r){return r.ytdB;}),sumLy=tot(function(r){return r.ly12;}),sumI=tot(function(r){return r.fcI;});let lyRestI=0;for(let m=cut;m<12;m++)lyRestI+=t.lmi[m];const nxt=tot(function(r){return r.r.fcB[cut]||0;});const nxtLo=nxt*(1-eT),nxtHi=nxt*(1+eT);const sumLo2=sumMu*(1-eT),sumHi2=sumMu*(1+eT);const fyP=sumY+sumMu;const fyLoT=sumY+sumLo2,fyHiT=sumY+sumHi2;const lastLab=fcLab(11),firstLab=fcLab(cut);$('fc_sub').textContent=fyLabel(fy)+' · actuals to '+fcLab(cut-1)+' · forecast '+firstLab+' to '+lastLab+' · by '+FCLV.filter(function(x){return x[0]===lvl;})[0][1]+' · geography filters apply, month chips do not';const kp=[{l:'Next month ('+firstLab+')',v:fcN(nxt),d:'range '+fcN(nxtLo)+' to '+fcN(nxtHi)+' BULL units'},{l:'Rest of FY ('+ML[cut]+'-'+ML[11]+')',v:fcN(sumMu),d:'range '+fcN(sumLo2)+' to '+fcN(sumHi2)+' (+/-'+(eT*100).toFixed(0)+(te.n?'% from backtest)':'% default, no backtest possible at this level)')},{l:fyLabel(fy)+' projection',v:fcN(fyP),d:(sumLy>0?growth(fyP/sumLy-1)+' vs '+fcN(sumLy)+' last year':'')+' · range '+fcN(fyLoT)+' to '+fcN(fyHiT)+' · actual so far '+fcN(sumY)},{l:'Industry outlook ('+ML[cut]+'-'+ML[11]+')',v:fcN(sumI),d:lyRestI>0?growth(sumI/lyRestI-1)+' vs same months last year':''},{l:'Backtest error (dealer level)',v:bt&&bt.wape!=null?pct(bt.wape,0):'—',d:bt?'repeating last year gives '+pct(bt.wapeN,0)+' error · tested on '+ML[bt.from]+'-'+ML[bt.to]+', '+bt.n+' '+FCLV.filter(function(x){return x[0]===lvl;})[0][1]+'s':'too few rows or months to backtest at this level'}];$('fc_kpis').innerHTML=kp.map(function(x){return '<div class=kpi><div class=l>'+x.l+'</div><div class=v>'+x.v+'</div><div class=d>'+x.d+'</div></div>';}).join('');FCM={cut:cut,hz:hz,c:c,t:t,eT:eT,fy:fy,nxt:nxt,sumMu:sumMu,sumLo2:sumLo2,sumHi2:sumHi2,fyP:fyP,sumLy:sumLy,sumY:sumY,sumI:sumI,lyRestI:lyRestI,bt:bt};try{fcMapRender();}catch(e){console.error(e);}const top=rows.slice().sort(function(a,b){return b.mu-a.mu;}).filter(function(r){return !r.open;}).slice(0,5);const risk=rows.filter(function(r){return !r.open&&r.ly12>=15&&r.fyG!=null&&r.fyG<=-0.2;}).sort(function(a,b){return b.ly12-a.ly12;}).slice(0,5);const rise=rows.filter(function(r){return !r.open&&r.ly12>=15&&r.fyG!=null&&r.fyG>=0.2;}).sort(function(a,b){return b.fyP-a.fyP;}).slice(0,5);const opn=rows.filter(function(r){return r.open;})[0];const wsp=rows.filter(function(r){return !r.open&&r.fcI>=20&&r.mu<1;}).length;const low=rows.filter(function(r){return r.conf===0&&r.mu>0;}).length;const li=[];li.push('Industry in view is expected to register about <b>'+fcN(sumI)+'</b> units in '+ML[cut]+'-'+ML[11]+(lyRestI>0?' ('+growth(sumI/lyRestI-1)+' vs same months last year)':'')+'.');li.push('BULL is projected at <b>'+fcN(sumMu)+'</b> units in '+ML[cut]+'-'+ML[11]+' (range '+fcN(sumLo2)+' to '+fcN(sumHi2)+'), taking '+fyLabel(fy)+' to <b>'+fcN(fyP)+'</b>'+(sumLy>0?' against '+fcN(sumLy)+' last year ('+growth(fyP/sumLy-1)+')':'')+'.');if(top.length)li.push('Biggest expected contributors: '+top.map(function(r){return '<b>'+esc(r.n)+'</b> ('+fcN(r.mu)+')';}).join(', ')+'.');if(risk.length)li.push('Likely to finish well below last year (20% or more): '+risk.map(function(r){return '<b>'+esc(r.n)+'</b> ('+fcN(r.fyP)+' vs '+fcN(r.ly12)+')';}).join(', ')+'.');if(rise.length)li.push('Likely to finish well above last year (20% or more): '+rise.map(function(r){return '<b>'+esc(r.n)+'</b> ('+fcN(r.fyP)+' vs '+fcN(r.ly12)+')';}).join(', ')+'.');if(opn)li.push('Territory with no dealer or owner assigned holds about <b>'+fcN(opn.fcI)+'</b> forecast industry units that BULL cannot capture without coverage.');if(wsp)li.push('<b>'+wsp+'</b> '+FCLV.filter(function(x){return x[0]===lvl;})[0][1]+'s have 20+ forecast industry units but near-zero BULL expected.');if(low)li.push(low+' rows have a small base, so treat their numbers as indicative.');$('fc_ins').innerHTML=li.map(function(s){return '<div class=insight>'+s+'</div>';}).join('');const sel=S.fcsel!=null?rows.filter(function(r){return r.k===S.fcsel;})[0]:null;const LYb=new Array(12).fill(0),CYb=new Array(12).fill(null),FCb=new Array(12).fill(null),HIb=new Array(12).fill(null),LOb=new Array(12).fill(null),LYi=new Array(12).fill(0),CYi=new Array(12).fill(0),FCi=new Array(12).fill(null);const use=sel?[sel]:rows;use.forEach(function(r){for(let m=0;m<12;m++){LYb[m]+=r.a.lmb[m];LYi[m]+=r.a.lmi[m];if(m<cut){CYb[m]=(CYb[m]||0)+r.a.mb[m];CYi[m]+=r.a.mi[m];}else{const v=r.r.fcB[m]||0,sd=Math.sqrt(v+c*c*v*v);FCb[m]=(FCb[m]||0)+v;HIb[m]=(HIb[m]||0)+v+1.28*sd;LOb[m]=(LOb[m]||0)+Math.max(0,v-1.28*sd);FCi[m]=(FCi[m]||0)+(r.r.fcI[m]||0);}}});if(!sel){for(let m=cut;m<12;m++){HIb[m]=FCb[m]*(1+eT);LOb[m]=FCb[m]*(1-eT);}}const labs=ML.map(function(l,i){return fcLab(i);});$('fc_ct').textContent=(sel?sel.n:'All '+FCLV.filter(function(x){return x[0]===lvl;})[0][1]+'s in view')+' · BULL registrations';$('fc_ct2').textContent=(sel?sel.n:'All in view')+' · BULL market share';const ds=[barDs(fyLabel(fy-1)+' actual',LYb,col('--ly')),barDs(fyLabel(fy)+' actual',CYb,col('--s1')),barDs('Forecast',FCb,'rgba(42,120,214,0.35)',{borderColor:col('--s1'),borderWidth:1.5}),lineDs('Range high',HIb,col('--s2'),{borderDash:[5,4],pointRadius:2}),lineDs('Range low',LOb,col('--s2'),{borderDash:[5,4],pointRadius:2})];chart('c_fc_main',{type:'bar',data:{labels:labs,datasets:ds},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}});const shr=function(b,i,m){return i[m]>0&&b[m]!=null?+(b[m]/i[m]*100).toFixed(2):null;};const sLY=[],sCY=[],sFC=[];for(let m=0;m<12;m++){sLY.push(LYi[m]>0?+(LYb[m]/LYi[m]*100).toFixed(2):null);sCY.push(m<cut?shr(CYb,CYi,m):null);sFC.push(m>=cut&&FCi[m]>0?+(FCb[m]/FCi[m]*100).toFixed(2):(m===cut-1?sCY[m]:null));}chart('c_fc_share',{type:'line',data:{labels:labs,datasets:[lineDs(fyLabel(fy-1)+' share',sLY,col('--ly'),{borderDash:[5,4]}),lineDs(fyLabel(fy)+' actual',sCY,col('--s1')),lineDs('Forecast share',sFC,col('--s2'),{borderDash:[3,3]})]},options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:function(v){return v+'%';}}}},plugins:{tooltip:{callbacks:{label:function(x){return x.dataset.label+': '+(x.parsed.y==null?'—':x.parsed.y.toFixed(1)+'%');}}}}}});const q=S.fcq.toLowerCase();const fr=q?rows.filter(function(r){return (r.n+' '+r.zone+' '+r.am+' '+r.tm).toLowerCase().indexOf(q)>=0;}):rows;const cols=[{k:'n',h:FCLV.filter(function(x){return x[0]===lvl;})[0][1],l:1,csv:function(r){return r.n;},st:function(r){return S.fcsel===r.k?'background:var(--accentSoft)':'';},f:function(r,i){return '<span class=flat>'+(i+1)+'.</span> <b>'+esc(r.n)+'</b>';}}];if(lvl==='dealer'){cols.push({k:'zone',h:'Zone',l:1},{k:'am',h:'AM',l:1},{k:'tm',h:'TM',l:1});}cols.push({k:'ytdB',h:'BULL YTD',f:function(r){return fcN(r.ytdB);}},{k:'lyY',h:'LY same months',f:function(r){return fcN(r.lyY);}});for(let m=cut;m<12;m++){(function(m){cols.push({k:'m'+m,h:fcLab(m),sv:function(r){return r.r.fcB[m];},f:function(r){return fcN(r.r.fcB[m]);},st:function(r){return heat(r.r.fcB[m]||0,Math.max(1,...fr.map(function(x){return x.r.fcB[m]||0;})));}});})(m);}cols.push({k:'mu',h:'Rest of FY',f:function(r){return '<b>'+fcN(r.mu)+'</b>';}},{k:'rng',h:'Range',sv:function(r){return r.hi;},f:function(r){return '<span class=flat>'+fcN(r.lo)+' to '+fcN(r.hi)+'</span>';},csv:function(r){return fcN(r.lo)+' to '+fcN(r.hi);}},{k:'fyP',h:fyLabel(fy)+' projection',f:function(r){return '<b>'+fcN(r.fyP)+'</b>';}},{k:'ly12',h:'Last FY',f:function(r){return fcN(r.ly12);}},{k:'fyG',h:'vs last FY',f:function(r){return growth(r.fyG);}},{k:'fcI',h:'Industry fcst',f:function(r){return fcN(r.fcI);}},{k:'s',h:'Share fcst',f:function(r){return pct(r.s);}},{k:'tr',h:'Share trend',f:function(r){return ppSpan(r.tr);}},{k:'conf',h:'Confidence',l:1,csv:function(r){return ['Low','Medium','High'][r.conf];},f:function(r){return pill(r.conf===2?'g':r.conf===1?'y':'r',['Low','Medium','High'][r.conf]);}},{k:'ins',h:'Auto insight',l:1,f:function(r){return '<span style=white-space:normal;display:inline-block;min-width:260px>'+esc(r.ins)+'</span>';}});const ft={n:'Total ('+fr.length+')',ytdB:fcN(fr.reduce(function(s,r){return s+r.ytdB;},0)),mu:fcN(fr.reduce(function(s,r){return s+r.mu;},0)),fyP:fcN(fr.reduce(function(s,r){return s+r.fyP;},0)),ly12:fcN(fr.reduce(function(s,r){return s+r.ly12;},0))};for(let m=cut;m<12;m++)ft['m'+m]=fcN(fr.reduce(function(s,r){return s+(r.r.fcB[m]||0);},0));table($('tb_fc'),cols,fr,{sort:'mu',click:function(r){S.fcsel=S.fcsel===r.k?null:r.k;renderForecast();},foot:ft});$('fc_how').innerHTML='<b>How this forecast is built</b><ol><li>Industry for each future month = same month last year x a growth factor. The factor blends year-to-date growth with the last 3 months growth, and the territory own growth with national growth (more weight on the territory when it has more volume). It is limited to 0.5x to 1.8x. Scenario: Conservative uses year-to-date growth pulled 30% toward flat; Base blends 60% recent and 40% year-to-date growth, pulled 15% toward flat; Momentum assumes the last 3 months growth continues unchanged.</li><li>BULL share = average of the year-to-date share and the last-3-month share, pulled toward the state share (dealers, AAM, TM) or national share (others) when the base is small.</li><li>BULL forecast = industry forecast x BULL share.</li><li>Dealer range = 80% interval, and the total range is plus or minus the largest total error seen in backtests. Their widths were set by testing: the last 3 months ('+(bt?ML[bt.from]+'-'+ML[bt.to]:'n/a')+') were hidden, forecast from earlier months and compared with actuals. '+(bt?(bt.cover*100).toFixed(0)+'% of '+bt.n+' of '+bt.nc+' larger rows fell inside the range; forecast total '+fcN(bt.fc)+' vs actual '+fcN(bt.act)+' ('+(bt.bias>=0?'+':'')+(bt.bias*100).toFixed(0)+'% bias). A negative bias means actual BULL registrations were higher than forecast, because industry accelerated after the training months; if you expect the recent pace to continue, use the Momentum scenario.':'Not enough months to test.')+'</li></ol><b>Limits to keep in mind</b><ul><li>Only '+(12+cut)+' months of history (Apr '+FYS[0].split('-')[0]+' onward): seasonality is learned from a single prior year.</li><li>The model does not know about price changes, schemes, monsoon, elections, supply shortages, dealer appointments or exits, or targets. Dealer targets are not in the sheet; share them to show forecast against plan.</li><li>Each grouping (dealer, state, zone, AM, AAM, TM) is forecast separately from its own history, so totals can differ by a few percent between groupings.</li><li>Dealer-level numbers are small, so single dealers can miss by a few units. Use the range and the confidence tag.</li><li>This is a statistical model with rule-written notes. It is not a language model, and it does not change any figures in the sheet.</li></ul>';};(function(){const nav=$('tabs');const b=document.createElement('button');b.dataset.t='fc';b.textContent='Forecast';const after=nav.querySelector('button[data-t=dl]');nav.insertBefore(b,after?after.nextSibling:null);const sec=document.createElement('section');sec.className='tab';sec.id='t-fc';sec.innerHTML='<div class=card style=margin-bottom:16px><div class=chead><div><h3>AI Forecast</h3><div class=cs id=fc_sub></div></div><div class=tools><div class=seg id=fc_lvl>'+FCLV.map(function(x){return '<button data-v='+x[0]+(x[0]===S.fcl?' class=on':'')+'>'+x[1]+'</button>';}).join('')+'</div><div class=seg id=fc_scn><button data-v=cons>Conservative</button><button data-v=base class=on>Base</button><button data-v=mom>Momentum</button></div><input class=search id=fcq><button class=btn id=fccsv>CSV</button></div></div></div><div id=fc_msg class=empty style=display:none></div><div id=fc_body><div class=kpis id=fc_kpis></div><div class=ins id=fc_ins></div><div class=grid style=grid-template-columns:repeat(2,minmax(0,1fr))><div class=card><h3 id=fc_ct></h3><div class=cs>Last year, this year so far and forecast with range. Click a row in the table to see one dealer.</div><div class=cv style=height:380px><canvas id=c_fc_main></canvas></div></div><div class=card><h3 id=fc_ct2></h3><div class=cs>Share by month: last year, actual and forecast</div><div class=cv style=height:380px><canvas id=c_fc_share></canvas></div></div></div><div class=card style=margin-bottom:16px><div class=chead><div><h3>Forecast scoreboard</h3><div class=cs>Expected BULL registrations per month, rest of year, FY projection and confidence. Click a row to chart it, click again to clear.</div></div></div><div id=tb_fc></div></div><div class=card><div id=fc_how class=note style=font-size:12px;line-height:1.5></div></div></div>';const dlsec=$('t-dl');dlsec.parentNode.insertBefore(sec,dlsec.nextSibling);$('fcq').placeholder='Search name, zone, AM, TM';b.onclick=function(){$('tabs').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});document.querySelectorAll('.tab').forEach(function(s){s.classList.toggle('on',s.id==='t-fc');});S.tab='fc';document.body.classList.remove('trad');renderForecast();Object.values(CH).forEach(function(c){c.resize();});};})();seg('fc_lvl','fcl',function(){S.fcsel=null;renderForecast();});seg('fc_scn','fcs',function(){renderForecast();});let fct;$('fcq').oninput=function(e){clearTimeout(fct);fct=setTimeout(function(){S.fcq=e.target.value;renderForecast();},200);};$('fccsv').onclick=function(){download('forecast_'+S.fcl+'.csv',$('tb_fc')._csv());};const _rfc=render;render=function(){_rfc();try{renderForecast();}catch(e){console.error(e);}};S.fml='st';S.fmm='mu';S.fmdl=false;let FCM=null;let fmTok=0;const FCMM={mu:'Forecast BULL (rest of FY)',fyP:'FY projection',fyG:'FY projection vs last FY',s:'Forecast BULL share',fcI:'Forecast industry'};function fcSimple(lvl){const out=[];A[lvl].forEach(function(a,k){const y=fcYtd(a,FCM.cut);let lyI=0,ly12=0;for(let m=0;m<12;m++){lyI+=a.lmi[m];ly12+=a.lmb[m];}if(!(y.ci>0||lyI>0))return;const r=fcCalc(a,FCM.t,fcPrior(a,lvl,FCM.cut),FCM.cut,FCM.hz,FCM.c);const nm=dims[lvl][k];out.push({k:k,n:nm==='OPEN'?'OPEN (not assigned)':nm,open:nm==='OPEN',mu:r.mu,fyP:y.cb+r.mu,ly12:ly12,fyG:ly12>0?(y.cb+r.mu)/ly12-1:null,fcI:r.muI,ytdI:y.ci});});return out;}function fcRegions(lvl,selSt){const out=new Map();const mk=function(key,name,a,sp){const y=fcYtd(a,FCM.cut);let ly12=0,lyI=0;for(let m=0;m<12;m++){ly12+=a.lmb[m];lyI+=a.lmi[m];}if(!(y.ci>0||lyI>0))return;const r=fcCalc(a,FCM.t,sp,FCM.cut,FCM.hz,FCM.c);out.set(key,{name:name,ytdB:y.cb,ytdI:y.ci,ly12:ly12,mu:r.mu,lo:r.lo,hi:r.hi,fyP:y.cb+r.mu,fyG:ly12>0?(y.cb+r.mu)/ly12-1:null,fcI:r.muI,s:r.s,fcB:r.fcB});};if(lvl==='st'){A.state.forEach(function(a,k){mk(stKey(dims.state[k]),dims.state[k],a,null);});}else{const agg=new Map();A.rto.forEach(function(a){const s0=[...a.st][0];if(s0==null)return;const sk=stKey(dims.state[s0]);if(selSt&&sk!==selSt)return;const key=sk+'|'+dKey(dims.district[a.di]);let x=agg.get(key);if(!x){x={name:dims.district[a.di],s0:s0,mi:new Float64Array(12),mb:new Float64Array(12),lmi:new Float64Array(12),lmb:new Float64Array(12)};agg.set(key,x);}for(let m=0;m<12;m++){x.mi[m]+=a.mi[m];x.mb[m]+=a.mb[m];x.lmi[m]+=a.lmi[m];x.lmb[m]+=a.lmb[m];}});agg.forEach(function(x,key){const sa=A.state.get(x.s0);let sp=null;if(sa){const y=fcYtd(sa,FCM.cut);sp=y.ci>0?y.cb/y.ci:null;}mk(key,x.name,x,sp);});}return out;}async function fcMapRender(){const body=$('fm_body');if(!body||S.tab!=='fc'||!FCM)return;const tok=++fmTok;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=selSt?'di':S.fml,m=S.fmm;$('fm_lvl').style.display=selSt?'none':'';$('fm_back').style.display=selSt?'':'none';$('fm_lvl').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.fml);});$('fm_met').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===m);});$('fm_dl').classList.toggle('primary',!!S.fmdl);$('fm_t').textContent=selSt?dims.state[S.geo.state].toUpperCase()+' · DISTRICT FORECAST MAP':lvl==='di'?'INDIA · DISTRICT FORECAST MAP':'INDIA · STATE FORECAST MAP';$('fm_s').textContent=FCMM[m]+' · '+fcLab(FCM.cut)+' to '+fcLab(11)+' · click a region to filter the whole dashboard to its state'+(lvl==='di'?' · district numbers are built from smaller bases, so treat them as indicative':'');let G;try{G=await lkGeo();}catch(e){body.innerHTML='<div class=gm-msg>The map could not load (no access to the map file). The tables still work.</div>';return;}if(tok!==fmTok||S.tab!=='fc')return;if(!G.__df){G.__df=new Map();G.districts.features.forEach(function(f){G.__df.set(stKey(f.properties.st_nm)+'|'+dKey(f.properties.district),f);});}const DF=G.__df;const QQ=String.fromCharCode(34);const regs=fcRegions(lvl,selSt);const feats=lvl==='st'?G.states.features:G.districts.features.filter(function(f){return !selSt||stKey(f.properties.st_nm)===selSt;});const keyOf=lvl==='st'?function(f){return stKey(f.properties.st_nm);}:function(f){return stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);};const nameOf=lvl==='st'?function(f){return f.properties.st_nm;}:function(f){return f.properties.district;};if(!feats.length){body.innerHTML='<div class=gm-msg>No map boundaries for this selection.</div>';return;}const val=function(r){if(!r)return null;if(m==='fyG')return r.ly12>=15?r.fyG:null;if(m==='s')return r.ytdI>=30?r.s:null;return r[m];};const vals=feats.map(function(f){return val(regs.get(keyOf(f)));}).filter(function(v){return v!=null&&isFinite(v);});let lo=0,hi=0;if(m==='fyG'){const s=vals.map(Math.abs).sort(function(a,b){return a-b;});hi=Math.max(0.2,s.length?s[Math.floor((s.length-1)*0.9)]:0.2);lo=-hi;}else{const s=vals.slice().sort(function(a,b){return a-b;});hi=s.length?s[Math.floor((s.length-1)*0.95)]:0;}const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2f3545':'#e6e6e6';const colr=function(v){if(v==null||!isFinite(v))return nd;if(m==='fyG'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(BLUES)(t);};const fm=function(v){return v==null||!isFinite(v)?'no data':m==='fyG'?((v>=0?'+':'')+(v*100).toFixed(0)+'%'):m==='s'?(v*100).toFixed(1)+'%':fcN(v);};const W=body.clientWidth||800,H=body.clientHeight||620;const proj=d3.geoMercator().fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:feats});const path=d3.geoPath(proj);body.innerHTML='<svg></svg><div class=gm-tip id=fm_tip></div>';const svg=d3.select(body).select('svg');svg.attr('viewBox','0 0 '+W+' '+H);const tip=$('fm_tip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+250>r.width)x-=270;if(y+260>r.height)y-=270;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};const row=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};const monthRows=function(r){let h='';for(let i=FCM.cut;i<12;i++)h+=row(fcLab(i),fcN(r.fcB[i]));return h;};svg.selectAll('path.rg').data(feats).join('path').attr('class','rg').attr('d',path).style('fill',function(f){return colr(val(regs.get(keyOf(f))));}).on('mousemove',function(ev,f){const r=regs.get(keyOf(f));place(ev,'<b>'+esc(nameOf(f))+'</b>'+(r?'<table>'+row('Forecast, rest of FY',fcN(r.mu)+' ('+fcN(r.lo)+' to '+fcN(r.hi)+')')+row(fyLabel(FCM.fy)+' projection',fcN(r.fyP))+row('Actual so far',fcN(r.ytdB))+row('Last FY',fcN(r.ly12))+row('vs last FY',r.fyG==null?'—':(r.fyG>=0?'+':'')+(r.fyG*100).toFixed(0)+'%')+row('Forecast industry',fcN(r.fcI))+row('Forecast share',pct(r.s))+'</table><div class=gm-hint>Monthly forecast</div><table>'+monthRows(r)+'</table>':'<div>No registrations in this region</div>')+(selSt?'':'<div class=gm-hint>Click to filter to this state</div>'));}).on('mouseleave',function(){tip.style.display='none';}).on('click',function(ev,f){if(selSt||S.geo.dealer>=0){if(!selSt){const sk=dims.state.findIndex(function(s){return stKey(s)===stKey(f.properties.st_nm);});if(sk>=0)S.geo.state=sk;}const k=dims.district.findIndex(function(d){return dKey(d)===dKey(f.properties.district);});if(k>=0){S.geo.district=S.geo.district===k?-1:k;render();}return;}const k=dims.state.findIndex(function(s){return stKey(s)===stKey(f.properties.st_nm);});if(k>=0){S.geo.state=k;render();}});if(lvl==='st'||selSt||S.geo.dealer>=0){const showLbl=function(f){const v=val(regs.get(keyOf(f)));const b=path.bounds(f);return v!=null&&(b[1][0]-b[0][0])>(selSt?34:30)&&(b[1][1]-b[0][1])>16;};svg.selectAll('text').data(feats.filter(showLbl)).join('text').attr('class','lb').attr('text-anchor','middle').attr('transform',function(f){return 'translate('+path.centroid(f)+')';}).text(function(f){return fm(val(regs.get(keyOf(f))));});}const inSel=function(f){return (!selSt||stKey(f.properties.st_nm)===selSt)&&(!(S.geo.district>=0)||dKey(f.properties.district)===dKey(dims.district[S.geo.district]));};if(S.fcl==='dealer'&&S.fcsel!=null&&typeof mgScan==='function'){const e=mgScan().dealers.get(S.fcsel);if(e){const fs=[...e.dists.keys()].map(function(k){return DF.get(k);}).filter(Boolean).filter(inSel);svg.append('g').style('pointer-events','none').selectAll('path').data(fs).join('path').attr('d',path).attr('fill','rgba(255,214,0,0.4)').attr('stroke','#111').attr('stroke-width',1.5);}}if(S.fmdl&&typeof mgScan==='function'){const MGd=mgScan();const dg=svg.append('g');fcSimple('dealer').filter(function(d){return !d.open&&d.mu>0;}).forEach(function(d){const e=MGd.dealers.get(d.k);if(!e)return;const f=DF.get(e.anchor);if(!f||!inSel(f))return;const c=path.centroid(f);if(!isFinite(c[0]))return;const on=S.fcl==='dealer'&&S.fcsel===d.k;dg.append('circle').attr('cx',c[0]).attr('cy',c[1]).attr('r',3+Math.min(11,1.1*Math.sqrt(d.mu))).attr('fill',on?'#ffd600':'rgba(214,31,38,0.6)').attr('stroke',on?'#111':'#fff').attr('stroke-width',on?2:1).style('cursor','pointer').on('mousemove',function(ev){ev.stopPropagation();place(ev,'<b>'+esc(d.n)+'</b><table>'+row('Forecast, rest of FY',fcN(d.mu))+row(fyLabel(FCM.fy)+' projection',fcN(d.fyP))+row('Last FY',fcN(d.ly12))+row('vs last FY',d.fyG==null?'—':(d.fyG>=0?'+':'')+(d.fyG*100).toFixed(0)+'%')+'</table><div class=gm-hint>Click to chart this dealer below</div>');}).on('mouseleave',function(){tip.style.display='none';}).on('click',function(ev){ev.stopPropagation();S.fcl='dealer';$('fc_lvl').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v==='dealer');});S.fcsel=S.fcsel===d.k&&S.fcl==='dealer'?null:d.k;renderForecast();});});}const grad=m==='fyG'?'linear-gradient(90deg,#d43d47,#f0efec,#1f9d63)':'linear-gradient(90deg,'+BLUES.join(',')+')';$('fm_leg').innerHTML='<span>'+(m==='fyG'?fm(lo):fm(0))+'</span><span class=gm-bar style='+QQ+'background:'+grad+QQ+'></span><span>'+fm(hi)+(m==='fyG'?'':'+')+'</span><span><i class=gm-nd></i> no data'+(m==='fyG'?' or last-year base under 15':m==='s'?' or industry under 30':'')+'</span>'+(S.fmdl?'<span>Bubble = dealer forecast (rest of FY)</span>':'');let pool=[...regs.entries()].map(function(e){return {name:e[1].name,v:val(e[1]),r:e[1]};}).filter(function(x){return x.v!=null&&isFinite(x.v);});pool.sort(function(a,b){return b.v-a.v;});const top=pool.slice(0,12);const mxv=Math.max(1e-9,...top.map(function(x){return Math.abs(x.v);}));$('fm_side').innerHTML='<div class=gm-list><div class=gm-lh>Top regions · '+FCMM[m]+'</div>'+top.map(function(x){return '<div class=gm-li><span class=gm-n>'+esc(x.name)+'</span><span class=gm-v>'+fm(x.v)+'</span><div class=gm-b><i style='+QQ+'width:'+(Math.abs(x.v)/mxv*100).toFixed(0)+'%;background:'+(m==='fyG'&&x.v<0?'#d43d47':m==='fyG'?'#1f9d63':'#3987e5')+QQ+'></i></div><div class=gm-x>Rest of FY '+fcN(x.r.mu)+' · FY '+fcN(x.r.fyP)+' vs '+fcN(x.r.ly12)+' last year</div></div>';}).join('')+'</div>';}function fcAiPayload(){const F=FCM;const d=fcSimple('dealer'),s=fcSimple('state');const rnd=function(v){return v==null||!isFinite(v)?null:Math.round(v*10)/10;};const pk=function(r){return {name:r.n,restOfFy:rnd(r.mu),fyProjection:rnd(r.fyP),lastFy:rnd(r.ly12),growthPct:r.fyG==null?null:Math.round(r.fyG*100)};};const topD=d.filter(function(r){return !r.open;}).sort(function(a,b){return b.mu-a.mu;}).slice(0,8).map(pk);const risk=d.filter(function(r){return !r.open&&r.ly12>=15&&r.fyG!=null&&r.fyG<=-0.2;}).sort(function(a,b){return b.ly12-a.ly12;}).slice(0,5).map(pk);const rise=d.filter(function(r){return !r.open&&r.ly12>=15&&r.fyG!=null&&r.fyG>=0.2;}).sort(function(a,b){return b.fyP-a.fyP;}).slice(0,5).map(pk);const topS=s.filter(function(r){return !r.open;}).sort(function(a,b){return b.mu-a.mu;}).slice(0,8).map(function(r){const o=pk(r);o.state=o.name;delete o.name;return o;});const opn=d.filter(function(r){return r.open;})[0];const ws=d.filter(function(r){return !r.open&&r.fcI>=20&&r.mu<1;}).length;const geo=[];['zone','state','district','dealer'].forEach(function(k){if(S.geo[k]>=0)geo.push(k+': '+dims[k][S.geo[k]]);});return {fy:fyLabel(F.fy),asOf:fcLab(F.cut-1),forecastMonths:fcLab(F.cut)+' to '+fcLab(11),scenario:FCSC[S.fcs].l,geographyFilters:geo.length?geo:['All India'],totals:{nextMonth:rnd(F.nxt),restOfFy:rnd(F.sumMu),restOfFyRange:rnd(F.sumLo2)+' to '+rnd(F.sumHi2),fyProjection:rnd(F.fyP),lastFy:rnd(F.sumLy),actualSoFar:rnd(F.sumY),industryOutlookRestOfFy:rnd(F.sumI),industryGrowthPct:F.lyRestI>0?Math.round((F.sumI/F.lyRestI-1)*100):null},backtest:F.bt?{dealerErrorPct:Math.round(F.bt.wape*100),repeatLastYearErrorPct:Math.round(F.bt.wapeN*100),biasPct:Math.round(F.bt.bias*100),testedMonths:ML[F.bt.from]+' to '+ML[F.bt.to]}:null,totalRangePct:Math.round(F.eT*100),topDealers:topD,dealersLikelyBelowLastYear:risk,dealersLikelyAboveLastYear:rise,topStates:topS,dealersWithIndustryButNearZeroBull:ws,industryInOpenTerritory:opn?Math.round(opn.fcI):null,limits:'Only 19 months of history, one prior year for seasonality, no targets or price or scheme data. Model estimates, not commitments.'};}(function(){const ins=$('fc_ins');if(!ins)return;const mk=function(s){const d=document.createElement('div');d.innerHTML=s;return d.firstElementChild;};const ai=mk('<div class=card style=margin-bottom:16px><div class=chead><div><h3>BULL Insights</h3><div class=cs>BULL Insights writes a short briefing from the totals, top and at-risk dealers and states on this page. It receives no staff names. Figures remain model estimates.</div></div><div class=tools><button class=btn id=fc_ai_btn>Generate briefing</button><button class=btn id=fc_ai_copy style=display:none>Copy</button></div></div><div id=fc_ai_out class=note style=font-size:13px;line-height:1.55;white-space:normal></div></div>');const mp=mk('<div class=card style=margin-bottom:16px><div class=chead><div><h3 id=fm_t>INDIA · STATE FORECAST MAP</h3><div class=cs id=fm_s></div></div><div class=tools><div class=seg id=fm_lvl><button data-v=st class=on>State</button><button data-v=di>District</button></div><div class=seg id=fm_met><button data-v=mu class=on>Forecast units</button><button data-v=fyP>FY projection</button><button data-v=fyG>vs last FY</button><button data-v=s>Share</button><button data-v=fcI>Industry</button></div><button class=btn id=fm_dl>Dealer bubbles</button><button class=btn id=fm_back style=display:none>← All India</button></div></div><div class=geo-grid><div><div class=gm-body id=fm_body style=height:620px><div class=gm-msg>Open this tab to load the map…</div></div><div class=gm-leg id=fm_leg></div></div><div id=fm_side></div></div></div>');ins.parentNode.insertBefore(ai,ins.nextSibling);ai.parentNode.insertBefore(mp,ai.nextSibling);})();seg('fm_lvl','fml',function(){fcMapRender();});seg('fm_met','fmm',function(){fcMapRender();});$('fm_dl').onclick=function(){S.fmdl=!S.fmdl;fcMapRender();};$('fm_back').onclick=function(){S.geo.state=-1;render();};$('fc_ai_btn').onclick=function(){if(!FCM)return;const out=$('fc_ai_out'),btn=$('fc_ai_btn'),cp=$('fc_ai_copy');const payload=fcAiPayload();btn.disabled=true;btn.textContent='Preparing BULL Insights, about 30 seconds...';out.textContent='';cp.style.display='none';fetch('/api/page-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json();}).then(function(j){if(j&&j.ok&&j.text){const clean=String(j.text).split('**').join('');const html=clean.split('\n').map(function(l){const t=l.trim();if(!t)return '';if(/^[*-] /.test(t))return '<div style=padding-left:14px>• '+esc(t.slice(2))+'</div>';if(t.slice(-1)===':'&&t.length<60)return '<div style=margin-top:10px><b>'+esc(t)+'</b></div>';return '<div>'+esc(t)+'</div>';}).join('');out.innerHTML=html+'<div class=flat style=margin-top:10px>BULL Insights for '+esc(payload.scenario)+' scenario, '+esc(payload.geographyFilters.join(', '))+', data to '+esc(payload.asOf)+'. Model estimates, not commitments.</div>';cp.style.display='';cp.onclick=function(){try{navigator.clipboard.writeText(clean);cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy';},1500);}catch(e){}};}else{out.textContent='The AI service could not answer: '+((j&&(j.message||j.detail))||'unknown error');}}).catch(function(){out.textContent='The AI service could not be reached. Try again in a minute.';}).then(function(){btn.disabled=false;btn.textContent='Generate briefing';});};S.lay.rto=false;S.fmrto=false;function rtoMap(selSt){const map=new Map();A.rto.forEach(function(a,rk){const s0=[...a.st][0];if(s0==null)return;const sk=stKey(dims.state[s0]);if(selSt&&sk!==selSt)return;const key=sk+'|'+dKey(dims.district[a.di]);let arr=map.get(key);if(!arr){arr=[];map.set(key,arr);}arr.push({rk:rk,rn:dims.rto[rk],a:a,s0:s0,dn:dims.district[a.di],ci:a.ci,cb:a.cb,li:a.li,lb:a.lb});});map.forEach(function(arr){arr.sort(function(x,y){return y.ci-x.ci;});});return map;}function rtoDonuts(svg,path,feats,keyOf,rmap,wt,showTip,hideTip,sc){svg.selectAll('g.rtog').remove();const g=svg.append('g').attr('class','rtog');let n=0;feats.forEach(function(f){const arr=rmap.get(keyOf(f));if(!arr||arr.length<2)return;const data=arr.filter(function(r){return wt(r)>0.05;});if(data.length<2)return;const tot=data.reduce(function(s,r){return s+wt(r);},0);const c=path.centroid(f);if(!isFinite(c[0]))return;const rr=(4+Math.min(9,Math.sqrt(tot)/sc.den))*sc.k;const gg=g.append('g').attr('transform','translate('+c[0]+','+c[1]+')');const pie=d3.pie().sort(null).value(wt)(data);const arc=d3.arc().innerRadius(rr*0.45).outerRadius(rr);gg.selectAll('path').data(pie).join('path').attr('d',arc).style('fill',function(d,i){return DM_PAL[i%DM_PAL.length];}).style('opacity',function(d){return sc.fade(d.data)?0.4:1;}).attr('stroke','#fff').attr('stroke-width',0.8).on('mousemove',function(ev,d){ev.stopPropagation();showTip(ev,d.data);}).on('mouseleave',hideTip);n++;});return n;}const _lp=lkMapPanel;lkMapPanel=function(){return _lp().replace('<button class=lkc disabled>','<button class=lkc data-l=rto>RTO view (district level)</button><button class=lkc disabled>');};const _ld=lkDrawMap;lkDrawMap=async function(){await _ld();try{await lkRtoOverlay();}catch(e){console.error(e);}};async function lkRtoOverlay(){const host=$('lk4');if(!host||!S.lay.rto)return;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=(selSt||S.geo.dealer>=0)?'di':S.mapl;const info=$('lkinfo');if(lvl!=='di'){if(info)info.insertAdjacentHTML('beforeend','<div class=lkleg>RTO view works at district level: choose District or open a state.</div>');return;}const G=await lkGeo();if($('lk4')!==host)return;const ag=mapAgg(G,lvl,selSt);const pb=host.querySelector('.lkpb');if(!pb||!pb.querySelector('svg'))return;const W=pb.clientWidth||640,H=parseFloat(pb.style.height)||430;const proj=d3.geoMercator().fitExtent([[8,8],[W-8,H-8]],{type:'FeatureCollection',features:ag.feats});const path=d3.geoPath(proj);const rmap=rtoMap(selSt);const row=function(l,v){return '<tr><td>'+l+'</td><td style=text-align:right;font-weight:600>'+v+'</td></tr>';};let donuts=0;host.querySelectorAll('.lkpb').forEach(function(body){const svg=d3.select(body).select('svg');const tip=body.querySelector('.mtip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+240>r.width)x-=260;if(y+280>r.height)y-=290;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};svg.selectAll('path.rg').on('mousemove.rto',function(ev,f){const arr=rmap.get(ag.keyOf(f));if(!arr||!arr.length)return;let h;if(arr.length===1)h='<div style=margin-top:4px><b>RTO:</b> '+esc(arr[0].rn)+'</div>';else h='<div style=margin-top:4px><b>RTOs ('+arr.length+') BULL / industry</b></div><table>'+arr.slice(0,8).map(function(r){return row(esc(r.rn),fmt(r.cb)+' / '+fmt(r.ci));}).join('')+'</table>'+(arr.length>8?'<div>+'+(arr.length-8)+' more</div>':'');tip.insertAdjacentHTML('beforeend',h);});donuts=rtoDonuts(svg,path,ag.feats,ag.keyOf,rmap,function(r){return r.ci;},function(ev,r){place(ev,'<b>'+esc(r.rn)+'</b><div>'+esc(r.dn)+'</div><table>'+row('Industry '+cyLbl(),lkN(r.ci))+row('BULL '+cyLbl(),lkN(r.cb))+row('Share '+cyLbl(),lkP(r.ci?r.cb/r.ci:null,1))+row('Industry '+lyLbl(),lkN(r.li))+row('BULL '+lyLbl(),lkN(r.lb))+'</table>');},function(){tip.style.display='none';},{k:selSt?1.8:1,den:5,fade:function(r){return r.cb===0;}});});if(info)info.insertAdjacentHTML('beforeend','<div class=lkleg>RTO view: '+donuts+' districts have more than one RTO and show a donut, slice = RTO industry volume, faded slice = no BULL sale. Districts with one RTO show the RTO name on hover. Slices show the split only: RTO boundaries are not in the map data.</div>');}const _fmr=fcMapRender;fcMapRender=async function(){await _fmr();try{await fcRtoOverlay();}catch(e){console.error(e);}};async function fcRtoOverlay(){const body=$('fm_body');if(!body||!S.fmrto||!FCM||S.tab!=='fc')return;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=selSt?'di':S.fml;$('fm_rto').classList.add('primary');if(lvl!=='di'){$('fm_s').textContent+=' · RTO view needs the District level';return;}const G=await lkGeo();if($('fm_body')!==body||!body.querySelector('svg'))return;const feats=G.districts.features.filter(function(f){return !selSt||stKey(f.properties.st_nm)===selSt;});const keyOf=function(f){return stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);};const W=body.clientWidth||800,H=body.clientHeight||620;const proj=d3.geoMercator().fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:feats});const path=d3.geoPath(proj);const rmap=rtoMap(selSt);rmap.forEach(function(arr){arr.forEach(function(r){const sa=A.state.get(r.s0);let sp=null;if(sa){const y=fcYtd(sa,FCM.cut);sp=y.ci>0?y.cb/y.ci:null;}const y2=fcYtd(r.a,FCM.cut);const c=fcCalc(r.a,FCM.t,sp,FCM.cut,FCM.hz,FCM.c);let ly12=0;for(let m=0;m<12;m++)ly12+=r.a.lmb[m];r.f={mu:c.mu,lo:c.lo,hi:c.hi,fyP:y2.cb+c.mu,ytdB:y2.cb,ly12:ly12};});});const svg=d3.select(body).select('svg');const tip=$('fm_tip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+250>r.width)x-=270;if(y+260>r.height)y-=270;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};const row=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};svg.selectAll('path.rg').on('mousemove.rto',function(ev,f){const arr=rmap.get(keyOf(f));if(!arr||!arr.length)return;let h;if(arr.length===1)h='<div class=gm-hint>RTO: '+esc(arr[0].rn)+'</div>';else h='<div class=gm-hint>RTOs ('+arr.length+') forecast, rest of FY</div><table>'+arr.slice().sort(function(x,y){return y.f.mu-x.f.mu;}).slice(0,8).map(function(r){return row(esc(r.rn),fcN(r.f.mu));}).join('')+'</table>';tip.insertAdjacentHTML('beforeend',h);});const n=rtoDonuts(svg,path,feats,keyOf,rmap,function(r){return r.f.mu;},function(ev,r){place(ev,'<b>'+esc(r.rn)+'</b><div>'+esc(r.dn)+'</div><table>'+row('Forecast, rest of FY',fcN(r.f.mu)+' ('+fcN(r.f.lo)+' to '+fcN(r.f.hi)+')')+row(fyLabel(FCM.fy)+' projection',fcN(r.f.fyP))+row('Actual so far',fcN(r.f.ytdB))+row('Last FY',fcN(r.f.ly12))+'</table>');},function(){tip.style.display='none';},{k:selSt?1.8:1,den:2.5,fade:function(r){return r.f.mu<1;}});$('fm_s').textContent+=' · RTO view: '+n+' multi-RTO districts split by RTO forecast (slice = forecast BULL units, faded = under 1 unit); single-RTO districts show the RTO on hover; RTO boundaries are not in the map data';}$('fm_dl').insertAdjacentHTML('afterend','<button class=btn id=fm_rto>RTO view</button>');$('fm_rto').onclick=function(){S.fmrto=!S.fmrto;$('fm_rto').classList.toggle('primary',S.fmrto);fcMapRender();};const RTOPT={};'AN1,92737,11672;AP102,77496,13804;AP103,79464,13654;AP104,79061,14718;AP105,81797,17022;AP107,80053,16214;AP113,78570,13371;AP116,80994,16439;AP121,78443,15480;AP127,80368,15815;AP130,84687,19120;AP131,83051,17693;AP135,83426,18774;AP137,81498,16551;AP141,81804,17001;AP16,80635,16503;AP2,77605,14656;AP202,77376,15154;AP203,78526,13578;AP204,78567,14769;AP205,82009,16590;AP207,80478,15905;AP21,78054,15766;AP216,81147,16185;AP221,77257,15629;AP226,79871,14137;AP227,79908,15218;AP230,83768,18605;AP231,83186,17690;AP237,81292,17129;AP26,79967,14411;AP27,80025,15486;AP3,79091,13185;AP30,83892,18333;AP302,78146,14148;AP303,78726,13210;AP304,78229,14443;AP305,82347,17243;AP307,80164,16092;AP31,83248,17749;AP316,80278,16782;AP321,78548,15843;AP326,79980,14914;AP327,79270,15751;AP330,84423,18767;AP331,82621,17660;AP337,81710,17016;AP35,83387,18125;AP37,81089,16732;AP4,78805,14443;AP402,77993,14911;AP403,78958,13654;AP404,79127,14228;AP405,81917,16853;AP407,79439,16475;AP41,82692,18144;AP416,80838,16792;AP426,80003,13718;AP427,79675,15761;AP430,84222,18595;AP437,81517,16821;AP5,82250,16982;AP502,76855,14699;AP503,79546,13459;AP504,78751,14033;AP505,82149,17073;AP507,80564,16443;AP516,80866,16361;AP537,81699,16750;AP602,77716,14413;AP603,79666,13729;AP605,82024,16838;AP607,79909,16467;AP616,80117,16898;AP637,81725,16518;AP7,80420,16337;AP702,77113,14560;AP705,81837,16754;AP707,80654,16231;AP905,79091,13185;AR1,93601,27082;AR10,95904,28801;AR11,96164,27925;AR12,95744,27136;AR13,95496,26992;AR14,95026,28634;AR15,93260,28098;AR16,95843,28143;AR17,96835,28036;AR18,95319,26889;AR19,93705,28023;AR2,93715,27150;AR20,95872,27664;AR21,94799,28170;AR22,94604,27802;AR24,92818,27098;AR25,94761,27899;AR26,94315,28698;AR27,93826,27600;AR28,92422,27265;AR3,91867,27594;AR4,92422,27265;AR5,93042,27363;AR6,93813,27541;AR7,94217,27981;AR8,94799,28170;AR9,95338,28042;AS1,91731,26113;AS10,92361,24872;AS11,92794,24828;AS12,92796,26622;AS13,92026,26435;AS14,91430,26460;AS15,91006,26334;AS16,90288,26421;AS17,89982,26024;AS18,90615,26147;AS19,90563,26448;AS2,92686,26355;AS21,92335,26244;AS22,94558,27475;AS23,95332,27504;AS24,92565,24687;AS25,91667,26187;AS26,90503,26523;AS27,92099,26748;AS28,91339,26661;AS29,94168,26946;AS3,94223,26744;AS31,92927,25996;AS32,93156,26762;AS33,95007,27024;AS4,94649,27000;AS5,93961,26498;AS6,94908,27486;AS7,94105,27238;AS8,93018,25167;AS9,93430,25847;BR1,85078,25591;BR10,86989,25251;BR11,87468,25771;BR19,86592,25893;BR2,85006,24791;BR21,85507,25188;BR22,84519,26804;BR24,84013,24955;BR25,84989,25203;BR26,84373,24755;BR27,85541,24888;BR28,84442,26468;BR29,84358,26228;BR3,84647,25549;BR30,85521,26564;BR31,85209,25693;BR32,86070,26346;BR33,85777,25859;BR34,86480,25508;BR37,87945,26094;BR38,87457,26149;BR39,87554,25560;BR4,84742,25780;BR43,86797,25922;BR44,83984,25566;BR45,83613,25049;BR46,86228,24929;BR5,84898,26632;BR50,86606,26127;BR51,86913,24893;BR52,85836,25144;BR53,86093,25150;BR55,85302,26511;BR56,84675,25232;BR6,85381,26123;BR7,85894,26119;BR8,86464,25377;BR9,86137,25417;CG10,82225,22099;CG11,82613,22004;CG12,82746,22368;CG13,83405,21888;CG14,84140,22878;CG15,83201,23159;CG16,82569,23271;CG17,82068,19066;CG18,81344,18912;CG19,81509,20266;CG20,80804,18805;CG21,81246,19720;CG22,82155,21657;CG23,82058,20640;CG24,81251,20707;CG25,81548,21695;CG26,81684,18389;CG27,81669,19586;CG28,81674,22047;CG29,82882,23215;CG30,83611,23611;CG31,81910,22750;CG4,81646,21253;CG5,81555,20663;CG6,82084,21101;CG7,81293,21190;CG8,81001,21102;CG9,81219,22007;CH1,76778,30742;DD1,72971,20267;DD2,70990,20718;DD3,72843,20426;DL51,77219,28679;GA10,74044,15008;GA11,73808,15713;GA12,74094,15403;GA3,73810,15589;GA4,73946,15590;GA5,73998,15407;GA6,73810,15392;GA7,73834,15498;GA8,73975,15294;GA9,74071,15214;GJ1,72581,23067;GJ10,70013,22457;GJ11,70457,21548;GJ12,69680,23237;GJ13,71617,22715;GJ14,71218,21583;GJ15,72958,20589;GJ16,73022,21742;GJ17,73624,22762;GJ18,72672,23242;GJ19,73119,21122;GJ2,72368,23574;GJ20,74263,22822;GJ21,72982,20932;GJ22,73544,21857;GJ23,72962,22545;GJ24,72126,23822;GJ25,69602,21695;GJ26,73332,21099;GJ27,72645,23001;GJ3,70833,22305;GJ30,73689,20759;GJ31,73301,23481;GJ32,70417,20979;GJ33,71693,22182;GJ34,73984,22358;GJ35,73609,23167;GJ36,70897,22791;GJ37,69685,22211;GJ38,72337,22805;GJ39,70048,23118;GJ4,72123,21763;GJ5,72815,21183;GJ6,73243,22349;GJ7,72856,22697;GJ8,72443,24188;GJ9,72943,23615;HP10,77749,31200;HP100,77192,30715;HP101,76060,31657;HP102,76870,31761;HP11,76968,31153;HP12,76714,31028;HP123,77280,31690;HP125,77700,30617;HP127,76714,31027;HP13,77105,30969;HP14,77097,30910;HP15,76956,30839;HP16,77298,30849;HP17,77624,30436;HP18,77294,30563;HP19,76117,31688;HP20,76257,31472;HP21,76467,31528;HP22,76483,31705;HP23,76707,31446;HP25,78268,31539;HP26,77929,31567;HP27,78583,31761;HP28,76736,31699;HP29,76793,31991;HP3,77150,31101;HP30,77211,31383;HP31,76884,31514;HP32,77034,31577;HP33,76955,31703;HP34,77111,31958;HP35,77417,31434;HP36,76214,31882;HP37,76537,32110;HP38,75883,32301;HP39,76323,32207;HP40,76274,32102;HP41,78068,32228;HP43,76669,32724;HP44,76151,32838;HP46,76543,32440;HP47,75964,32532;HP51,77150,31101;HP53,76641,32043;HP54,76006,32149;HP55,76341,31780;HP56,76594,31901;HP57,76017,32433;HP58,77190,32245;HP6,77630,31448;HP63,77150,31101;HP64,77097,30910;HP65,76955,31703;HP66,77111,31958;HP67,76483,31705;HP68,76324,32207;HP69,76761,31337;HP71,77291,30559;HP72,76257,31472;HP73,76121,32567;HP74,76646,31645;HP75,77663,31110;HP76,76916,31879;HP77,78091,31208;HP78,76345,31631;HP79,77428,30694;HP8,77592,30949;HP80,76230,31423;HP82,76926,31597;HP83,76318,31876;HP85,77707,30678;HP86,77003,30888;HP88,75938,32111;HP89,76632,31376;HP9,77364,31117;HP90,76179,32217;HP91,76720,31231;HP92,77667,31458;HP93,76714,31028;HP94,76384,32111;HP95,77449,31316;HP96,76451,32008;HP97,75689,32139;HP98,76963,30905;HP99,77541,31117;HR1,76827,30348;HR10,77000,29001;HR11,76721,29128;HR12,76602,28864;HR13,76924,28669;HR14,76664,28600;HR15,76306,28963;HR16,76141,28806;HR17,75607,28916;HR18,75803,28433;HR19,76280,28600;HR2,77292,30165;HR20,75702,29126;HR21,75957,29093;HR22,75474,29503;HR23,75908,29702;HR24,75055,29538;HR25,74694,29953;HR26,77029,28449;HR27,77027,28111;HR28,76946,27787;HR29,77320,28342;HR3,76858,30699;HR30,77332,28107;HR31,76324,29310;HR32,76133,29587;HR33,76658,29408;HR34,76140,28260;HR35,76114,28060;HR36,76609,28184;HR4,77131,30482;HR40,76612,29520;HR41,76578,29982;HR42,77027,29140;HR43,76477,28402;HR44,74666,29453;HR48,75917,28879;HR49,76937,30839;HR5,77004,29695;HR50,77363,27904;HR51,77325,28383;HR52,77231,28039;HR54,77044,30227;HR59,75564,29665;HR6,76962,29378;HR60,77021,29257;HR7,76866,29967;HR71,77301,30298;HR72,77029,28449;HR75,77048,29881;HR76,76785,28324;HR77,76581,28686;HR78,76862,30171;HR79,76916,28882;HR8,76426,29802;HR80,75895,29368;HR81,76554,28078;HR82,76303,28335;HR83,76257,29673;HR85,76827,30348;HR86,76141,29224;HR87,77301,28394;HR88,75946,28517;HR89,76822,28569;HR9,76308,30041;HR90,76188,29478;HR91,76978,29535;HR92,77146,30029;HR93,77204,27878;HR94,74972,29839;HR95,76758,28775;HR96,76956,28210;HR97,77048,29998;HR98,77076,28424;JH1,85324,23377;JH10,86432,23804;JH11,86272,24172;JH12,85594,24475;JH13,84883,24211;JH14,83790,24160;JH15,86692,24492;JH16,87837,24640;JH17,87212,24825;JH18,87646,25226;JH19,84493,23750;JH2,85365,24000;JH20,84500,22614;JH21,86827,23983;JH22,85959,22731;JH23,85286,23051;JH24,85572,23614;JH3,84070,24041;JH4,87246,24263;JH5,86199,22810;JH6,85808,22547;JH7,84536,23037;JH8,84700,23451;JH9,86157,23642;JK1,74765,34100;JK11,74322,33365;JK12,74110,33769;JK13,74898,33863;JK14,75153,32931;JK15,74649,34417;JK16,74768,34211;JK17,75765,33332;JK18,75018,33641;JK19,75241,33229;JK2,74883,32709;JK20,74840,33080;JK21,75087,32564;JK22,74839,33742;JK3,75109,33739;JK4,74730,34022;JK5,74461,34263;JK6,75543,33144;JK8,75579,32379;JK9,74281,34491;KA1,77647,12922;KA10,76929,11909;KA11,76885,12521;KA12,75720,12452;KA13,76132,13022;KA14,75576,13939;KA15,75032,14145;KA16,76411,14233;KA17,75907,14479;KA18,75811,13340;KA19,74839,12861;KA2,77554,12994;KA20,74787,13363;KA21,75197,12777;KA22,74519,15866;KA23,74562,16417;KA24,74840,15803;KA25,75075,15401;KA26,75604,15384;KA27,75377,14817;KA28,75717,16814;KA29,75663,16170;KA3,77665,13004;KA30,74128,14818;KA31,74851,14626;KA32,76831,17332;KA33,77126,16753;KA34,76899,15148;KA35,76377,15258;KA36,77364,16189;KA37,76192,15348;KA38,77481,17935;KA39,77210,18032;KA4,77556,13019;KA40,77741,13459;KA41,77487,12961;KA42,77295,12732;KA43,77719,13268;KA44,76475,13265;KA45,76279,12313;KA46,75803,12948;KA47,74453,14298;KA48,75289,16473;KA49,74850,16160;KA5,77584,12928;KA50,77555,13151;KA51,77611,12887;KA52,77434,13053;KA53,77716,13023;KA54,76751,12808;KA55,76672,12347;KA56,76929,17823;KA59,77703,12761;KA6,77122,13335;KA63,75145,15316;KA64,77225,13663;KA65,74615,15250;KA66,75805,13714;KA67,78045,13384;KA68,75618,14621;KA69,75303,15947;KA7,78135,13119;KA70,75053,12864;KA71,75053,16708;KA8,78240,12982;KA9,76642,12299;KL1,76952,8488;KL10,76078,11041;KL11,75791,11284;KL12,76089,11626;KL13,75372,11875;KL14,75018,12519;KL16,76825,8681;KL17,76567,10001;KL18,75587,11599;KL19,77158,8344;KL2,76574,8892;KL20,77085,8405;KL21,77002,8606;KL22,76900,8598;KL23,76535,9055;KL24,76772,9000;KL25,76926,9026;KL26,76731,9158;KL27,76569,9381;KL28,76652,9448;KL29,76499,9172;KL3,76780,9261;KL30,76617,9319;KL31,76538,9238;KL32,76340,9683;KL33,76538,9443;KL34,76755,9565;KL35,76694,9712;KL36,76394,9755;KL37,77086,9569;KL38,76713,9899;KL39,76347,9948;KL4,76328,9493;KL40,76497,10116;KL41,76355,10109;KL42,76220,10144;KL43,76254,9946;KL44,76621,10065;KL45,76208,10360;KL46,76045,10594;KL47,76199,10229;KL48,76246,10659;KL49,76546,10646;KL5,76534,9590;KL50,76451,10988;KL51,76360,10774;KL52,76182,10803;KL53,76221,10983;KL54,75919,10780;KL55,75922,10914;KL56,75697,11440;KL57,75912,11360;KL58,75518,11767;KL59,75360,12038;KL6,76942,9847;KL60,75092,12313;KL61,76637,9089;KL62,76777,9382;KL63,76390,10196;KL64,76333,10309;KL65,75915,11040;KL66,76474,9422;KL67,76610,9791;KL68,76958,10010;KL69,77159,9833;KL7,76344,10017;KL70,76755,10698;KL71,76240,11285;KL72,76018,11749;KL73,76266,11663;KL75,76111,10415;KL76,75832,11419;KL77,75756,11565;KL78,75674,11991;KL79,75286,12366;KL8,76189,10522;KL80,76844,9079;KL81,76733,8731;KL82,76870,8871;KL83,76842,9233;KL84,76001,11130;KL85,75839,11184;KL86,75211,12154;KL9,76658,10761;LA1,76152,34540;LA2,77568,34137;LD1,72641,10565;LD2,72197,10867;MH1,72817,18973;MH10,74583,16876;MH11,74013,17690;MH12,73864,18530;MH13,75891,17640;MH14,73845,18655;MH15,73796,20033;MH16,74747,19092;MH17,74672,19616;MH18,74774,20872;MH19,75559,20992;MH2,72831,19132;MH20,75311,19863;MH21,75829,19854;MH22,76777,19263;MH23,75753,19050;MH24,76612,18391;MH25,76046,18228;MH26,77335,19115;MH27,77779,20940;MH28,76179,20551;MH29,78144,20392;MH3,72875,19034;MH30,77018,20672;MH31,79065,21147;MH32,78614,20745;MH33,79975,20173;MH34,79302,19961;MH35,80203,21446;MH36,79655,21158;MH37,77132,20126;MH38,77116,19689;MH39,74232,21348;MH4,72982,19199;MH40,79104,21181;MH41,74522,20563;MH42,74601,18185;MH43,73010,19085;MH44,76375,18697;MH45,75003,17860;MH46,73107,19031;MH47,72852,19262;MH48,72842,19470;MH49,79138,21164;MH5,73137,19207;MH50,74131,17297;MH51,74466,16709;MH52,75013,20465;MH53,74439,17987;MH54,75223,20667;MH55,77114,18392;MH56,76571,20710;MH6,73103,18737;MH7,73708,16114;MH8,73347,16992;MH9,74240,16715;ML10,91877,25922;ML11,92351,25368;ML12,91459,25367;ML13,90632,25895;ML14,89921,25468;ML15,91644,25553;ML4,92211,25459;ML5,91886,25568;ML6,91267,25515;ML7,90612,25511;ML8,90183,25520;ML9,90642,25209;MN1,93894,24795;MN2,93704,24354;MN3,93969,25147;MN4,94004,24637;MN5,93758,24609;MN6,93948,24825;MN7,94359,25092;MN8,94020,25271;MN9,94001,24332;MP10,75624,21829;MP11,75278,22588;MP12,76302,21824;MP13,75801,23164;MP14,75032,24087;MP15,78758,23794;MP16,79592,24932;MP17,81349,24547;MP18,81444,23272;MP19,80876,24566;MP20,79901,23199;MP21,80338,23885;MP22,79539,22143;MP28,78912,22064;MP30,78775,26558;MP31,76726,25674;MP32,78489,25597;MP33,77673,25489;MP34,79400,23784;MP35,80176,24730;MP36,78872,24758;MP37,77057,23174;MP38,77816,23328;MP39,76722,24005;MP4,77435,23224;MP40,77795,23525;MP41,76048,22996;MP42,76324,23445;MP43,75077,23293;MP44,74891,24415;MP45,74616,22783;MP46,74936,22031;MP47,77089,22339;MP48,77870,21980;MP49,79140,22941;MP5,77733,22739;MP50,80115,21803;MP51,80361,22565;MP52,81068,22957;MP53,81866,24388;MP54,80834,23558;MP6,78018,26463;MP65,81724,23115;MP66,82588,24064;MP67,77701,24591;MP68,76167,21294;MP69,74372,22369;MP7,78233,26197;MP70,75998,23679;MP71,78804,25345;MP8,77325,24677;MP9,75909,22675;MZ1,92718,23727;MZ2,92743,22891;MZ3,92980,22491;MZ4,93321,23477;MZ5,92676,24237;MZ6,92854,23326;MZ7,92898,22526;MZ8,92490,23945;NL1,94106,25712;NL2,94515,26325;NL3,94809,26232;NL4,95025,26721;NL5,94257,26104;NL6,94531,26019;NL7,93732,25912;NL8,94460,25706;OD1,86915,21486;OD10,82707,18816;OD11,86743,21953;OD111,86163,22279;OD12,84236,20479;OD13,85841,19803;OD14,84838,22226;OD15,84023,21419;OD16,84052,22130;OD17,83623,21343;OD18,83421,19172;OD19,85059,20823;OD2,85821,20339;OD20,84101,18773;OD201,85613,20169;OD21,86227,20282;OD22,86529,21094;OD23,83991,21872;OD24,82540,19258;OD25,85084,20097;OD26,82518,20852;OD27,84302,20849;OD28,84784,21529;OD29,86370,20523;OD3,83471,20687;OD30,81872,18329;OD31,83899,20843;OD32,84579,19948;OD33,85829,20361;OD34,86333,20834;OD35,85229,20951;OD4,86134,20704;OD5,85858,20463;OD6,85598,20617;OD7,85026,19374;OD8,83191,19915;OD9,85614,21630;OD901,85384,22096;PB10,75825,30911;PB11,76368,30349;PB12,76519,30981;PB13,75841,30238;PB19,75531,30358;PB2,74864,31629;PB22,74031,30397;PB23,76392,30649;PB28,75885,30515;PB29,75154,30825;PB3,74900,30172;PB30,74526,30478;PB31,75408,30001;PB32,76124,31122;PB35,75641,32276;PB4,74759,30682;PB42,76196,30154;PB46,74931,31447;PB5,74613,30949;PB6,75414,32045;PB65,76692,30694;PB7,75892,31547;PB70,76837,30589;PB77,74403,30715;PB78,75987,31187;PB8,75592,31320;PB9,75404,31392;PB91,75836,30901;PY1,79809,11921;PY2,79844,10917;PY5,79773,11939;PY51,79755,11913;RJ1,74699,26509;RJ10,74954,28263;RJ11,77896,26733;RJ12,73768,23845;RJ13,73896,29897;RJ14,75816,26877;RJ15,70956,26894;RJ16,72634,25323;RJ17,76177,24582;RJ18,75370,28093;RJ19,73062,26306;RJ2,76603,27617;RJ20,75864,25082;RJ21,73700,27223;RJ22,73266,25806;RJ23,75176,27618;RJ24,72832,24864;RJ25,76369,26051;RJ26,75848,26213;RJ27,73733,24607;RJ28,76471,25109;RJ29,76360,26907;RJ3,74431,23596;RJ30,73854,25051;RJ31,74318,29637;RJ32,76188,27693;RJ33,75940,24648;RJ34,77041,26459;RJ35,74765,24040;RJ36,74334,26081;RJ37,74595,27396;RJ38,72771,24448;RJ39,72232,25870;RJ4,71424,25768;RJ40,76815,28206;RJ41,75737,27182;RJ42,74828,26587;RJ43,72376,27100;RJ44,74453,27763;RJ46,72300,24982;RJ47,75223,26662;RJ48,75112,25990;RJ49,74752,29180;RJ5,77471,27207;RJ50,73482,27547;RJ51,74932,25643;RJ52,75939,27347;RJ53,75785,28003;RJ54,73541,26387;RJ55,71909,26906;RJ57,73071,25151;RJ58,74013,24145;RJ59,75817,26877;RJ6,74570,25318;RJ7,73358,28085;RJ8,75632,25431;RJ9,74611,24910;SK1,88614,27334;SK2,88258,27289;SK3,88533,27491;SK4,88286,27131;SK5,88358,27164;SK6,88203,27169;SK7,88611,27245;SK8,88498,27232;TN1,80242,13099;TN10,80196,13060;TN18,80171,13214;TN19,79987,12736;TN2,80223,13095;TN20,79893,13142;TN21,79716,12871;TN22,80203,13004;TN23,79157,12931;TN24,78202,12558;TN25,79085,12236;TN28,78126,11252;TN29,78146,12104;TN3,80292,13132;TN30,78120,11650;TN31,79739,11731;TN32,79480,11930;TN33,77773,11300;TN34,77859,11363;TN36,77471,11449;TN37,77012,11012;TN38,76948,11080;TN39,77311,11118;TN4,80293,13132;TN40,76940,11309;TN41,77027,10655;TN42,77338,11064;TN43,76712,11410;TN45,78647,10790;TN46,78899,11272;TN47,78094,10916;TN48,78704,10863;TN49,79089,10729;TN5,80217,13136;TN50,79603,10777;TN508,79889,12499;TN51,79842,10797;TN511,80112,13057;TN512,80228,12899;TN513,80108,12931;TN514,78891,12944;TN515,78606,12639;TN516,79260,12691;TN517,78023,11150;TN52,77909,11500;TN526,78162,11471;TN527,78477,12072;TN535,78042,11740;TN54,78201,11654;TN544,79711,11447;TN55,78812,10375;TN553,79315,11583;TN56,77589,11283;TN562,79475,11600;TN57,77962,10393;TN571,79683,12193;TN577,79238,11704;TN578,77696,11477;TN579,77216,11519;TN58,78095,9914;TN580,77287,11196;TN581,77243,10568;TN582,76511,11520;TN583,78769,10734;TN584,78428,10648;TN585,78387,10891;TN586,78558,11101;TN587,79336,10415;TN588,79438,10667;TN589,79655,11107;TN59,78152,9947;TN590,77800,11783;TN591,78583,11614;TN592,78997,10158;TN593,77562,11003;TN594,77517,10755;TN595,77738,10485;TN596,77766,10163;TN597,77520,10433;TN598,77952,9810;TN599,77970,10079;TN6,80264,13030;TN60,77499,10017;TN600,78347,10025;TN601,77324,9802;TN602,78771,10072;TN603,78584,9549;TN604,77758,9464;TN605,77678,9555;TN606,78120,8503;TN607,77892,9185;TN608,77588,8388;TN609,79638,13101;TN61,79076,11137;TN610,77535,9192;TN611,77440,8713;TN612,80154,13118;TN613,78386,11656;TN614,79944,12956;TN615,78995,11740;TN616,78074,12299;TN617,77956,10529;TN620,77120,11027;TN621,78434,10963;TN622,78100,9526;TN623,79765,11190;TN624,78543,12448;TN625,80127,13409;TN626,79549,11759;TN627,79417,12252;TN628,78792,12839;TN629,78612,10528;TN63,78491,9859;TN630,79648,10566;TN632,77911,10779;TN633,76953,10325;TN634,79615,13182;TN635,79564,12673;TN636,77789,9950;TN637,78065,11016;TN638,77736,11385;TN639,80050,12631;TN64,78145,9938;TN640,78225,10215;TN641,78982,10357;TN643,77554,9452;TN644,77499,8866;TN65,78854,9360;TN66,76975,11009;TN67,77949,9555;TN68,79370,10928;TN69,78099,8785;TN7,80259,12977;TN70,77835,12760;TN72,77734,8694;TN73,79323,12941;TN74,77488,8222;TN75,77289,8254;TN76,77296,8991;TN81,78709,10835;TN85,80115,13009;TN86,77695,11370;TN88,78164,11264;TN9,80209,13032;TN90,78135,11630;TN99,76935,10947;TR1,91283,23842;TR2,91999,24331;TR3,91499,23536;TR4,91888,23916;TR5,92173,24391;TR6,91612,24069;TR7,91332,23617;TR8,91392,23239;UK1,79637,29624;UK10,78412,30735;UK11,79252,30288;UK12,78780,30143;UK13,78970,30277;UK14,78278,30100;UK15,78488,29753;UK16,77690,30441;UK17,77944,29887;UK18,79006,29210;UK19,79127,29384;UK2,79774,29808;UK3,80112,29085;UK4,79494,29216;UK5,80213,29596;UK6,79403,28995;UK7,78059,30344;UK8,78067,29975;UK9,78440,30384;UP11,77583,29971;UP12,77751,29469;UP13,77829,28415;UP14,77463,28653;UP15,77723,28951;UP16,77507,28488;UP17,77213,28977;UP19,77325,29454;UP20,78139,29399;UP21,78763,28799;UP22,79020,28767;UP23,78450,28884;UP24,79096,28028;UP25,79431,28351;UP26,79806,28619;UP27,79949,27928;UP30,80132,27385;UP31,80789,27949;UP32,80885,26781;UP33,81248,26286;UP34,80741,27536;UP35,80498,26532;UP36,81674,26179;UP37,77768,28756;UP38,78582,28587;UP40,81580,27578;UP41,81173,26920;UP42,82125,26758;UP43,81944,27124;UP44,82048,26249;UP45,82562,26440;UP46,81907,27707;UP47,82193,27408;UP50,83163,26052;UP51,82759,26780;UP52,83771,26521;UP53,83422,26724;UP54,83557,25919;UP55,83065,27277;UP56,83539,27140;UP57,83958,26866;UP58,83066,26793;UP60,84138,25793;UP61,83529,25580;UP62,82700,25724;UP63,82583,25119;UP64,83058,24643;UP65,82983,25270;UP66,82464,25361;UP67,83191,25266;UP70,81767,25454;UP71,80817,25949;UP72,81938,25974;UP73,81369,25554;UP74,79942,27021;UP75,79001,26790;UP76,79608,27373;UP77,79943,26373;UP78,80303,26480;UP79,79550,26549;UP80,77975,27208;UP81,78049,27904;UP82,78710,27539;UP83,78455,27128;UP84,79051,27240;UP85,77704,27432;UP86,78078,27606;UP87,78729,27869;UP90,80368,25470;UP91,80142,25926;UP92,79456,26015;UP93,78596,25448;UP94,78419,24709;UP95,79877,25276;UP96,80945,25213;WB1,88354,22530;WB11,88337,22580;WB13,88109,22469;WB15,88401,22884;WB17,88342,22756;WB18,87783,22884;WB19,88338,22527;WB23,88362,22762;WB25,88486,22722;WB29,87896,22265;WB31,87750,21778;WB32,88138,22071;WB33,87320,22427;WB35,87327,22343;WB37,86964,23692;WB39,87298,23536;WB41,87870,23240;WB43,88351,23234;WB45,87784,24175;WB47,87685,23667;WB49,86999,22453;WB5,88401,22515;WB50,87732,22663;WB51,88482,23407;WB53,87527,23909;WB55,86364,23331;WB57,88261,24092;WB59,88149,25655;WB61,88774,25228;WB63,89440,26323;WB65,88147,25000;WB67,87064,23234;WB69,89531,26503;WB7,88430,22580;WB71,88735,26520;WB73,88429,26708;WB75,88129,23648;WB76,88263,27048;WB78,88470,27065;WB81,86650,23535;WB83,88015,25389;WB85,89213,26340;WB87,87314,23068;WB89,88447,22978;WB9,88299,22507;WB91,88186,26256;WB93,88062,24473;WB95,88432,22361;WB97,88190,22185'.split(';').forEach(function(s){const p=s.split(',');if(p.length===3)RTOPT[p[0]]=[+p[1]/1000,+p[2]/1000];});const rtoKey=function(n){const i=n.lastIndexOf(' - ');const s=i>=0?n.slice(i+3):n;return s.split(' ').join('').split('-').join('').toUpperCase();};function rtoZones(svg,proj,path,feats,keyOf,rmap,colorOf,showTip,hideTip,pid){svg.selectAll('g.rtog').remove();let defs=svg.select('defs');if(defs.empty())defs=svg.insert('defs',':first-child');const g=svg.append('g').attr('class','rtog');let nz=0,nu=0,np=0;feats.forEach(function(f,fi){const arr=rmap.get(keyOf(f));if(!arr||arr.length<2)return;const loc=arr.filter(function(r){return r.ll;});nu+=arr.length-loc.length;if(loc.length<2)return;const pts=loc.map(function(r,i){const p=proj(r.ll);return [p[0]+i*0.01,p[1]+i*0.013];});if(pts.some(function(p){return !isFinite(p[0])||!isFinite(p[1]);}))return;const bb=path.bounds(f);let x0=bb[0][0],y0=bb[0][1],x1=bb[1][0],y1=bb[1][1];pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);});const vor=d3.Delaunay.from(pts).voronoi([x0-4,y0-4,x1+4,y1+4]);const cid='rz'+pid+'_'+fi;defs.append('clipPath').attr('id',cid).append('path').attr('d',path(f));const gg=g.append('g').attr('clip-path','url(#'+cid+')');loc.forEach(function(r,i){const cell=vor.cellPolygon(i);if(!cell)return;gg.append('path').attr('d','M'+cell.map(function(p){return p[0]+','+p[1];}).join('L')+'Z').attr('fill',colorOf(r)).attr('stroke','#fff').attr('stroke-width',0.7).on('mousemove',function(ev){ev.stopPropagation();showTip(ev,r,f);}).on('mouseleave',hideTip);});loc.forEach(function(r,i){g.append('circle').attr('cx',pts[i][0]).attr('cy',pts[i][1]).attr('r',2).attr('fill','#222').attr('stroke','#fff').attr('stroke-width',0.8).on('mousemove',function(ev){ev.stopPropagation();showTip(ev,r,f);}).on('mouseleave',hideTip);np++;});nz++;});const first=svg.node().querySelector('text,g');if(first&&g.node()!==first)svg.node().insertBefore(g.node(),first);return {zones:nz,unlocated:nu,pins:np};}function rtoScale(vals,m){let lo=0,hi=0;if(m==='dms'||m==='fyG'){const s=vals.map(Math.abs).sort(function(a,b){return a-b;});hi=Math.max(m==='fyG'?0.2:0.005,s.length?s[Math.floor((s.length-1)*0.9)]:0);lo=-hi;}else{const s=vals.slice().sort(function(a,b){return a-b;});hi=s.length?s[Math.floor((s.length-1)*0.95)]:0;}const dark=document.documentElement.dataset.theme==='dark';const nd=dark?'#2f3545':'#e6e6e6';return function(v){if(v==null||!isFinite(v))return nd;if(m==='dms'||m==='fyG'){const t=Math.max(-1,Math.min(1,v/hi));return t>=0?d3.interpolateRgb('#f0efec','#1f9d63')(t):d3.interpolateRgb('#f0efec','#d43d47')(-t);}const t=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0;return d3.interpolateRgbBasis(m==='cpm'?SHARE_RG.slice().reverse():(m==='ms'||m==='cb'||m==='tg'||m==='dv'||m==='cv'||m==='co'||m==='dp')?SHARE_RG:BLUES)(t);};}lkRtoOverlay=async function(){const host=$('lk4');if(!host||!S.lay.rto)return;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=(selSt||S.geo.dealer>=0)?'di':S.mapl;const info=$('lkinfo');if(lvl!=='di'){if(info)info.insertAdjacentHTML('beforeend','<div class=lkleg>RTO view works at district level: choose District or open a state.</div>');return;}const G=await lkGeo();if($('lk4')!==host)return;const ag=mapAgg(G,lvl,selSt);const pb=host.querySelector('.lkpb');if(!pb||!pb.querySelector('svg'))return;const W=pb.clientWidth||640,H=parseFloat(pb.style.height)||430;const proj=d3.geoMercator().fitExtent([[8,8],[W-8,H-8]],{type:'FeatureCollection',features:ag.feats});const path=d3.geoPath(proj);const rmap=rtoMap(selSt);rmap.forEach(function(arr){arr.forEach(function(r){r.ll=RTOPT[rtoKey(r.rn)]||null;});});const row=function(l,v){return '<tr><td>'+l+'</td><td style=text-align:right;font-weight:600>'+v+'</td></tr>';};let tot={zones:0,unlocated:0,pins:0};host.querySelectorAll('.lkpb').forEach(function(body){const m=body.dataset.m||body.id.replace('lkp_','');const svg=d3.select(body).select('svg');const tip=body.querySelector('.mtip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+240>r.width)x-=260;if(y+280>r.height)y-=290;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};svg.selectAll('path.rg').on('mousemove.rto',function(ev,f){const arr=rmap.get(ag.keyOf(f));if(!arr||!arr.length)return;let h;if(arr.length===1)h='<div style=margin-top:4px><b>RTO:</b> '+esc(arr[0].rn)+'</div>';else h='<div style=margin-top:4px><b>RTOs ('+arr.length+') BULL / industry</b></div><table>'+arr.slice(0,8).map(function(r){return row(esc(r.rn),fmt(r.cb)+' / '+fmt(r.ci));}).join('')+'</table>'+(arr.length>8?'<div>+'+(arr.length-8)+' more</div>':'');tip.insertAdjacentHTML('beforeend',h);});const vals=ag.feats.map(function(f){return lkMapVal(ag.agg.get(ag.keyOf(f)),m);}).filter(function(v){return v!=null;});const colr=rtoScale(vals,m);const res=rtoZones(svg,proj,path,ag.feats,ag.keyOf,rmap,function(r){return ((typeof TGM!=='undefined')&&TGM[m])?'none':colr(lkMapVal(r,m));},function(ev,r){place(ev,'<b>'+esc(r.rn)+'</b><div>'+esc(r.dn)+' · approximate zone</div><table>'+row('Industry '+cyLbl(),lkN(r.ci))+row('BULL '+cyLbl(),lkN(r.cb))+row('Share '+cyLbl(),lkP(r.ci?r.cb/r.ci:null,1))+row('Industry '+lyLbl(),lkN(r.li))+row('BULL '+lyLbl(),lkN(r.lb))+'</table>');},function(){tip.style.display='none';},m);tot=res;});if(info)info.insertAdjacentHTML('beforeend','<div class=lkleg>RTO view: '+tot.zones+' multi-RTO districts are split into approximate RTO zones. Each zone is the part of the district nearest to that RTO office (dots), coloured by that RTO. Zones are an estimate, not the real RTO boundaries. '+(tot.unlocated?tot.unlocated+' RTOs without a known office location are not shown. ':'')+'Districts with one RTO show the RTO name on hover.</div>');};fcRtoOverlay=async function(){const body=$('fm_body');if(!body||!S.fmrto||!FCM||S.tab!=='fc')return;const selSt=S.geo.state>=0?stKey(dims.state[S.geo.state]):null,lvl=selSt?'di':S.fml;$('fm_rto').classList.add('primary');if(lvl!=='di'){$('fm_s').textContent+=' · RTO view needs the District level';return;}const G=await lkGeo();if($('fm_body')!==body||!body.querySelector('svg'))return;const feats=G.districts.features.filter(function(f){return !selSt||stKey(f.properties.st_nm)===selSt;});const keyOf=function(f){return stKey(f.properties.st_nm)+'|'+dKey(f.properties.district);};const W=body.clientWidth||800,H=body.clientHeight||620;const proj=d3.geoMercator().fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:feats});const path=d3.geoPath(proj);const rmap=rtoMap(selSt);const m=S.fmm;rmap.forEach(function(arr){arr.forEach(function(r){r.ll=RTOPT[rtoKey(r.rn)]||null;const sa=A.state.get(r.s0);let sp=null;if(sa){const y=fcYtd(sa,FCM.cut);sp=y.ci>0?y.cb/y.ci:null;}const y2=fcYtd(r.a,FCM.cut);const c=fcCalc(r.a,FCM.t,sp,FCM.cut,FCM.hz,FCM.c);let ly12=0;for(let i=0;i<12;i++)ly12+=r.a.lmb[i];r.f={mu:c.mu,lo:c.lo,hi:c.hi,fyP:y2.cb+c.mu,ytdB:y2.cb,ytdI:y2.ci,ly12:ly12,muI:c.muI,s:c.s,fyG:ly12>0?(y2.cb+c.mu)/ly12-1:null};});});const regs=fcRegions('di',selSt);const dval=function(r){if(!r)return null;if(m==='fyG')return r.ly12>=15?r.fyG:null;if(m==='s')return r.ytdI>=30?r.s:null;return r[m];};const rval=function(r){const f=r.f;if(m==='fyG')return f.ly12>=15?f.fyG:null;if(m==='s')return f.ytdI>=30?f.s:null;if(m==='fcI')return f.muI;return f[m];};const vals=feats.map(function(f){return dval(regs.get(keyOf(f)));}).filter(function(v){return v!=null&&isFinite(v);});const colr=rtoScale(vals,m);const svg=d3.select(body).select('svg');const tip=$('fm_tip');const place=function(ev,h){const r=body.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+250>r.width)x-=270;if(y+260>r.height)y-=270;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};const row=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};svg.selectAll('path.rg').on('mousemove.rto',function(ev,f){const arr=rmap.get(keyOf(f));if(!arr||!arr.length)return;let h;if(arr.length===1)h='<div class=gm-hint>RTO: '+esc(arr[0].rn)+'</div>';else h='<div class=gm-hint>RTOs ('+arr.length+') forecast, rest of FY</div><table>'+arr.slice().sort(function(x,y){return y.f.mu-x.f.mu;}).slice(0,8).map(function(r){return row(esc(r.rn),fcN(r.f.mu));}).join('')+'</table>';tip.insertAdjacentHTML('beforeend',h);});const res=rtoZones(svg,proj,path,feats,keyOf,rmap,function(r){return colr(rval(r));},function(ev,r){place(ev,'<b>'+esc(r.rn)+'</b><div>'+esc(r.dn)+' · approximate zone</div><table>'+row('Forecast, rest of FY',fcN(r.f.mu)+' ('+fcN(r.f.lo)+' to '+fcN(r.f.hi)+')')+row(fyLabel(FCM.fy)+' projection',fcN(r.f.fyP))+row('Actual so far',fcN(r.f.ytdB))+row('Last FY',fcN(r.f.ly12))+row('Forecast share',pct(r.f.s))+'</table>');},function(){tip.style.display='none';},'f');$('fm_s').textContent+=' · RTO view: '+res.zones+' multi-RTO districts split into approximate RTO zones (nearest RTO office, dots), coloured by the same metric; zones are an estimate, not real RTO boundaries'+(res.unlocated?'; '+res.unlocated+' RTOs without a known location are not shown':'');};const _odp=openDealer;openDealer=function(k){_odp(k);try{dpUp(k);}catch(e){console.error(e);}};function dpUp(k){const mb=$('mbox');const a=A.dealer.get(k);if(!mb||!a)return;const name=dims.dealer[k];mb.querySelectorAll('.kpis .kpi .l').forEach(function(l){if(l.textContent.trim().toLowerCase()==='bull share')l.textContent='BULL – '+name+' share';});const nm=function(set,arr){return [...(set||[])].map(function(i){return arr&&arr[i];}).filter(function(x){return x&&x!=='OPEN';});};const dse=new Set();try{const e=mgScan().dealers.get(k);const dm=dseMap('di',null);if(e)e.dists.forEach(function(v,key){const s=dm.get(key);if(s)s.forEach(function(n){dse.add(n);});});}catch(e){}const roles=[['AM',nm(a.sh,dims.sh)],['AAM',nm(a.aams,dims.aam)],['TM',nm(a.tms,dims.tm)],['DSE',[...dse]],['ASP',null]];const h='<div class=dp-roles>'+roles.map(function(r){const v=r[1];const cls=v==null?'na':v.length?'ok':'no';const t=v==null?'no data':v.length?esc(v.slice(0,3).join(', '))+(v.length>3?' +'+(v.length-3)+' more':''):'OPEN';return '<span class=\"dp-r '+cls+'\"><b>'+r[0]+'</b> '+(v==null?'':v.length?'✓ ':'✗ ')+t+'</span>';}).join('')+'</div>';const hd=mb.querySelector('.mhead .cs');if(hd&&!mb.querySelector('.dp-roles'))hd.insertAdjacentHTML('afterend',h);const rt=$('m_rto');if(rt){const card=rt.closest('.card');const g=card&&card.parentElement;if(g&&g.classList.contains('g2'))g.parentElement.insertBefore(card,g.nextSibling);}}const _lkSW=lkStatewise;lkStatewise=function(){const out=_lkSW();if(!(S.geo.state>=0))return out;const mk='<table><tr><td style="background:#f0f4c3;border:0;text-align:center" colspan="7"><div class="lk-sub" style="font-size:18px">STATE WISE';const i=out.indexOf(mk);if(i<0)return out;const j=out.indexOf('</table>',i);if(j<0)return out;const W=lkW('district');const rows=[...W.dist.entries()].filter(([,a])=>a.ci||a.li).sort(lkSorter('district','li'));const t=W.tot;let h='<table><tr><td style="background:#f0f4c3;border:0;text-align:center" colspan="7"><div class="lk-sub" style="font-size:18px">'+esc(dims.state[S.geo.state]).toUpperCase()+' · DISTRICT WISE</div><span class="lk-chip" data-clear="state" style="display:inline-block;margin:4px 0 2px">← All states</span></td></tr><tr><td style="background:#f0f4c3;border:0"></td><td class="yh" colspan="3">'+lyLbl()+'</td><td class="yh" colspan="3">'+cyLbl()+'</td></tr><tr>'+lkHdr('district',['District'])+'</tr>';rows.forEach(([k,a])=>{const l=a.li?a.lb/a.li:null,cc=a.ci?a.cb/a.ci:null;h+='<tr'+lkRow('district',k)+'><td class="nm">'+esc(dims.district[k])+'</td><td>'+lkN(a.li)+'</td><td>'+lkN(a.lb)+'</td><td>'+(l==null?'-':l.toFixed(2))+'</td><td>'+lkN(a.ci)+'</td><td>'+lkN(a.cb)+'</td><td class="'+(cc==null?'':(l==null||cc>=l?'g':'r'))+'">'+lkP(cc,1)+'</td></tr>';});h+='<tr><td class="gt t">'+esc(dims.state[S.geo.state])+' total</td><td class="gt">'+lkN(t.li)+'</td><td class="gt">'+lkN(t.lb)+'</td><td class="gt">'+(t.li?(t.lb/t.li).toFixed(2):'-')+'</td><td class="gt">'+lkN(t.ci)+'</td><td class="gt">'+lkN(t.cb)+'</td><td class="gt">'+lkP(t.ci?t.cb/t.ci:null,1)+'</td></tr></table>';return out.slice(0,i)+h+out.slice(j+8);};function covMaps(){const mg=mgScan(),dm=dseMap('di',null);const am=new Map(),ds=new Map();mg.dist.forEach(function(r){r.sh.forEach(function(i){am.set(i,(am.get(i)||0)+1);});});dm.forEach(function(s){s.forEach(function(n){ds.set(n,(ds.get(n)||0)+1);});});return {am:am,ds:ds};}function covChip(name,c){const bg=c>3?'#7f0000':c===3?'#e53935':c===2?'#f9c74f':'#2e9e5b';const fg=c===2?'#3e2f00':'#fff';return '<span style="display:block;margin:1px 0;padding:1px 7px;border-radius:9px;font-size:11px;line-height:1.5;background:'+bg+';color:'+fg+'" title="Covers '+c+' district'+(c===1?'':'s')+'">'+esc(name)+' &middot; '+c+'</span>';}function covCell(list){return list.length?list.slice(0,3).map(function(x){return covChip(x.n,x.c);}).join('')+(list.length>3?'<span class=flat>+'+(list.length-3)+' more</span>':''):'<span style="color:#b4232a">&#10007; None</span>';}function covMax(list){return list.reduce(function(m,x){return Math.max(m,x.c);},0);}function covLegend(){const b=function(bg,fg,t){return '<span style="display:inline-block;margin:0 3px;padding:0 7px;border-radius:9px;background:'+bg+';color:'+fg+'">'+t+'</span>';};return 'AM / DSE colour = districts covered: '+b('#2e9e5b','#fff','1')+b('#f9c74f','#3e2f00','2')+b('#e53935','#fff','3')+b('#7f0000','#fff','more than 3');}function covList(set,arr,m){return [...(set||[])].map(function(i){return {n:arr&&arr[i],c:m.get(i)||0};}).filter(function(x){return x.n&&x.n!=='OPEN';});}function covDse(ds,m){return ds?[...ds].map(function(x){return {n:x,c:m.get(x)||0};}):[];}const _odr=openDealer;openDealer=function(k){_odr(k);try{rtoUp(k);}catch(e){console.error(e);}};function rtoUp(k){const a=A.dealer.get(k),rt=$('m_rto');if(!a||!rt)return;const mg=mgScan(),dm=dseMap('di',null);const nl=function(set,arr){return [...(set||[])].map(function(i){return arr&&arr[i];}).filter(function(x){return x&&x!=='OPEN';});};const cv=covMaps();const rows=[...A.rto.entries()].filter(function(e){return e[1].dl===k&&(e[1].ci||e[1].li);}).map(function(e){const rk=e[0],r=e[1];const s0=[...r.st][0];const sn=s0==null?'':dims.state[s0];const dn=dims.district[r.di];const key=stKey(sn)+'|'+dKey(dn);const g=mg.dist.get(key);const ds=dm.get(key);return {key:key,n:dims.rto[rk],di:dn,ci:r.ci,cb:r.cb,ms:ms_(r),lb:r.lb,dms:dms_(r),comp:topComp(r),lead:leader(r),dl:g?nl(g.dealers,dims.dealer):[],am:g?covList(g.sh,dims.sh,cv.am):[],tm:g?nl(g.tm,dims.tm):[],dse:covDse(ds,cv.ds)};});const ok=function(v){return v.length?'<span style="color:#0b7a37;white-space:nowrap">&#10003; '+esc(v.slice(0,2).join(', '))+(v.length>2?' +'+(v.length-2):'')+'</span>':'<span style="color:#b4232a;white-space:nowrap">&#10007; None</span>';};table(rt,[{k:'n',h:'RTO',l:1,f:function(r){return '<b>'+esc(r.n)+'</b><br><span class="flat">'+esc(r.di)+'</span>';}},{k:'ci',h:'Industry',f:function(r){return fmt(r.ci);}},{k:'cb',h:'BULL',f:function(r){return fmt(r.cb);}},{k:'ms',h:'Share',f:function(r){return pct(r.ms);}},{k:'dms',h:'&#916; share',f:function(r){return ppSpan(r.dms);}},{k:'dl',h:'Dealer available',l:1,sv:function(r){return r.dl.length;},f:function(r){return ok(r.dl);}},{k:'am',h:'AM / TM',l:1,sv:function(r){return covMax(r.am)*100+r.tm.length;},f:function(r){var am=r.am.map(function(x){return {n:bmiSn(x.n),c:x.c};}),tm=r.tm.map(bmiSn);if(!am.length&&!tm.length)return '<span style="color:#b4232a;white-space:nowrap">&#10007; None</span>';var p=[];if(am.length)p.push('<span class=flat>AM </span>'+covCell(am));if(tm.length)p.push('<span class=flat>TM </span>'+ok(tm));return p.join('<span class=flat> / </span>');}},{k:'dse',h:'DSE available',l:1,sv:function(r){return covMax(r.dse);},f:function(r){return covCell(r.dse);}},{k:'asp',h:'ASP (district)',l:1,sv:function(r){return aspN(r.key);},f:function(r){return aspCell(r.key);}},{k:'tag',h:'',l:1,sv:function(r){return r.cb;},f:function(r){return r.ci>0&&r.cb===0?'<span class="pill r">White space</span>':r.lead===BULL?'<span class="pill g">Leads</span>':'';}}],rows,{sort:'ci',maxh:300});const rc=rt.closest('.card'),oe=$('m_oem'),oc=oe&&oe.closest('.card');const cs0=rc&&rc.querySelector('.cs');if(cs0&&cs0.innerHTML.indexOf('districts covered')<0)cs0.innerHTML+=' &middot; '+covLegend();if(rc&&oc){const g=oc.closest('.grid');if(g&&g.parentElement&&(rc.compareDocumentPosition(g)&2)){g.parentElement.insertBefore(rc,g);}}}function amAamTm(r){const nm=function(set,arr){return [...(set||[])].map(function(i){return arr&&arr[i];}).filter(function(x){return x&&x!=='OPEN';});};const am=r?nm(r.sh,dims.sh):[],aam=r?nm(r.aam,dims.aam||[]):[],tm=r?nm(r.tm,dims.tm||[]):[];if(!am.length&&!aam.length&&!tm.length)return '<span style="color:#b4232a;white-space:nowrap">&#10007; Not available</span>';const ln=function(l,v){return v.length?'<div style="font-size:11px;color:#5f6368">'+l+': '+esc(v.slice(0,2).join(', '))+(v.length>2?' +'+(v.length-2):'')+'</div>':'';};return '<span style="color:#0b7a37;font-weight:600;white-space:nowrap">&#10003; Available</span>'+ln('AM',am)+ln('AAM',aam)+ln('TM',tm);}function gapTbl(ndl,nml){const mg=mgScan(),dm=dseMap('di',null),cv=covMaps();const seen=new Set(),rows=[];ndl.concat(nml).forEach(function(x){if(!seen.has(x.key)){seen.add(x.key);rows.push(x);}});rows.sort(function(a,b){return b.ci-a.ci;});const cell=function(txt,has){return has?'<span style="color:#0b7a37">&#10003; '+esc(txt)+'</span>':'<span style="color:#b4232a">&#10007; None</span>';};const H=['District','State','Industry','BULL','Share','AM / AAM / TM','Dealer','DSE','ASP'];const body=rows.map(function(x){const r=mg.dist.get(x.key);const g=function(pick,arr){const s=r?pick(r):null;if(!s||!s.size)return cell('',false);return cell(nmList(s,arr,2),true);};const ds=dm.get(x.key);return '<tr><td class=t>'+esc(x.name)+'</td><td class=t>'+esc(x.st)+'</td><td>'+lkN(x.ci)+'</td><td>'+lkN(x.cb)+'</td><td>'+lkP(x.ci?x.cb/x.ci:null,1)+'</td><td class=t>'+amAamTm(r)+'</td><td class=t>'+g(function(q){return q.dealers;},dims.dealer)+'</td><td class=t>'+covCell(covDse(ds,cv.ds))+'</td><td class=t>'+aspCell(x.key)+'</td></tr>';}).join('');return '<div style="grid-column:1/-1;width:100%"><div class=lk-sub style=text-align:left>Dense districts with no dealer or no AAM / TM (industry in period) &middot; '+rows.length+' districts &middot; <span style="font-weight:400;font-size:11px">'+covLegend()+'</span></div><div style="max-height:460px;overflow:auto"><table><tr>'+H.map(function(h){return '<td class=ch>'+h+'</td>';}).join('')+'</tr>'+body+'</table></div>'+(rows.length?'':'<div class=lk-note>None in the dense set.</div>')+'</div>';}S.atkKey='';S.atkLast=null;
(function(){var st=document.createElement('style');st.textContent='.atk-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:16px}.atk-k>div{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:12px 14px}.atk-k b{display:block;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}.atk-k span{display:block;font-size:24px;font-weight:700;margin-top:2px}.atk-k i{display:block;font-style:normal;font-size:12px;color:var(--muted)}.atk-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;margin-bottom:16px}.atk-c{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px 16px}.atk-c h4{margin:0;font-size:14px}.atk-c .s{color:var(--muted);font-size:12px;margin:2px 0 8px}.atk-r{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--border);font-size:12.5px}.atk-r .n{color:var(--muted);white-space:nowrap;text-align:right}.atk-r em{display:block;font-style:normal;color:var(--muted);font-size:11.5px}.atk-up{color:var(--good)}.atk-dn{color:var(--bad)}.atk-t{width:100%;border-collapse:collapse;font-size:12.5px}.atk-t th{text-align:left;color:var(--muted);font-size:11px;text-transform:uppercase;padding:6px 8px;border-bottom:1px solid var(--border)}.atk-t td{padding:7px 8px;border-bottom:1px solid var(--border)}.atk-t td.r,.atk-t th.r{text-align:right}.atk-tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:var(--accentSoft);color:var(--accent)}';document.head.appendChild(st);})();
function atkBuild(){var t=A.tot,avg=t.ci>0?t.cb/t.ci:0,lyAvg=t.li>0?t.lb/t.li:null;var av=availMonths(S.fy),last=av.length?av[av.length-1]:-1;var nxt=[];for(var k=1;k<=3;k++){var m=last+k;if(last<0||m>11)break;nxt.push({month:ML[m],lyIndustry:Math.round(t.lmi[m]),lyBull:Math.round(t.lmb[m]),lyShare:t.lmi[m]>0?t.lmb[m]/t.lmi[m]:null});}
var r3i=0,r3b=0;av.slice(-3).forEach(function(m){r3i+=t.mi[m];r3b+=t.mb[m];});
var dl=[];A.dealer.forEach(function(a,k){if(k===OPEN)return;if(!(a.ci>0||a.li>0))return;var s=ms_(a),ls=lms_(a),x0=[...a.st][0];var ri=0,rb=0;av.slice(-3).forEach(function(m){ri+=a.mi[m];rb+=a.mb[m];});dl.push({name:dims.dealer[k],zone:a.zn>=0?dims.zone[a.zn]:'',state:x0!=null?dims.state[x0]:'',ci:a.ci,cb:a.cb,li:a.li,lb:a.lb,s:s,ls:ls,d:(s!=null&&ls!=null)?s-ls:null,miss:Math.max(0,a.ci-a.cb),rec:Math.max(0,a.ci-a.cb),rtos:a.rto.size,rtosB:a.rtoB.size,rs:ri>0?rb/ri:null,comp:topComp(a)});});
var rt=[];A.rto.forEach(function(a,rk){if(!(a.ci>0))return;var x0=[...a.st][0];rt.push({rto:dims.rto[rk],dist:dims.district[a.di],dealer:a.dl===OPEN?'Open territory':dims.dealer[a.dl],state:x0!=null?dims.state[x0]:'',ci:a.ci,cb:a.cb,s:ms_(a),win:Math.max(0,a.ci-a.cb),comp:topComp(a)});});
var byWin=function(a,b){return b.win-a.win;};
var lose=dl.filter(function(r){return r.d!=null&&r.d<=-0.01&&r.li>=20;}).sort(function(a,b){return b.rec-a.rec;});
var gain=dl.filter(function(r){return r.d!=null&&r.d>=0.01&&r.li>=20;}).sort(function(a,b){return b.d-a.d;});
var loseN=new Set(lose.map(function(r){return r.name;}));
var head=dl.filter(function(r){return r.ci>=30&&r.s!=null&&r.s<avg&&!loseN.has(r.name);}).sort(function(a,b){return b.miss-a.miss;});
var zero=dl.filter(function(r){return r.cb===0&&r.ci>0;}).sort(function(a,b){return b.ci-a.ci;});
var ws=rt.filter(function(r){return r.cb===0&&r.ci>=15;}).sort(function(a,b){return b.ci-a.ci;});
var weak=rt.filter(function(r){return r.cb>0&&r.ci>=30&&r.s!=null&&r.s<avg*0.6;}).sort(byWin);
var oem=[];COS.forEach(function(n,c){if(c===BULL)return;var v=t.co[c];if(v>0)oem.push({name:n,units:v,share:t.ci>0?v/t.ci:null,lyShare:t.li>0?t.lco[c]/t.li:null});});oem.sort(function(a,b){return b.units-a.units;});
var tg=[];lose.slice(0,8).forEach(function(r){tg.push({act:'Recover share',who:r.name,where:r.zone+' · '+r.state,ci:r.ci,cb:r.cb,s:r.s,d:r.d,win:r.rec,note:'Share down vs last year; main rival '+r.comp});});
head.slice(0,8).forEach(function(r){tg.push({act:'Lift to average share',who:r.name,where:r.zone+' · '+r.state,ci:r.ci,cb:r.cb,s:r.s,d:r.d,win:r.miss,note:'Below BULL average share; main rival '+r.comp});});
ws.slice(0,10).forEach(function(r){tg.push({act:'Open white space',who:r.rto+' ('+r.dist+')',where:r.dealer+' · '+r.state,ci:r.ci,cb:0,s:0,d:null,win:r.ci,note:'Industry registrations but no BULL; main rival '+r.comp});});
weak.slice(0,6).forEach(function(r){tg.push({act:'Lift weak RTO',who:r.rto+' ('+r.dist+')',where:r.dealer+' · '+r.state,ci:r.ci,cb:r.cb,s:r.s,d:null,win:r.win,note:'BULL share under 60% of its own average; main rival '+r.comp});});
tg.sort(byWin);tg=tg.slice(0,25);
var missTot=dl.reduce(function(s,r){return s+r.miss;},0);
return {t:t,avg:avg,lyAvg:lyAvg,nxt:nxt,r3:r3i>0?r3b/r3i:null,dl:dl,rt:rt,lose:lose,gain:gain,head:head,zero:zero,ws:ws,weak:weak,oem:oem,tg:tg,missTot:missTot,av:av,last:last};}
function atkPayload(D){var rnd=function(v,d){d=d||0;var p=Math.pow(10,d);return v==null||!isFinite(v)?null:Math.round(v*p)/p;};var t=D.t;var geo=[];FILTERS.forEach(function(f){if(f.k==='sh'||f.k==='zh')return;if(S.geo[f.k]>=0)geo.push(f.label+': '+dims[f.k][S.geo[f.k]]);});if(S.dse)geo.push('DSE: '+S.dse);
var dp=function(r){return {dealer:r.name,zone:r.zone,state:r.state,industry:Math.round(r.ci),bull:Math.round(r.cb),bullLastYear:Math.round(r.lb),sharePct:rnd(r.s*100,1),lastYearSharePct:r.ls==null?null:rnd(r.ls*100,1),changePp:r.d==null?null:rnd(r.d*100,1),last3MonthsSharePct:r.rs==null?null:rnd(r.rs*100,1),unitsMissedIndustryMinusBull:Math.round(r.miss),rtosWithBull:r.rtosB+' of '+r.rtos,mainRival:r.comp};};
return {mode:'attack',definitions:'Units missed = industry units minus BULL units (registrations that went to other OEMs) for the selected period and filters. Always describe these figures as units missed (industry minus BULL); never call them units below average share. biggestHeadroomDealers = large dealers below the BULL average share, ranked by units missed.',fy:fyLabel(S.fy),period:periodLabel(),geographyFilters:geo.length?geo:['All India'],
totals:{industry:Math.round(t.ci),bull:Math.round(t.cb),sharePct:rnd(D.avg*100,1),lastYearSharePct:D.lyAvg==null?null:rnd(D.lyAvg*100,1),bullGrowthPct:t.lb>0?Math.round((t.cb/t.lb-1)*100):null,industryGrowthPct:t.li>0?Math.round((t.ci/t.li-1)*100):null,last3MonthsSharePct:D.r3==null?null:rnd(D.r3*100,1),unitsMissedIndustryMinusBullAllDealers:Math.round(D.missTot)},
nextMonthsLastYear:D.nxt.map(function(x){return {month:x.month,industry:x.lyIndustry,bull:x.lyBull,sharePct:x.lyShare==null?null:rnd(x.lyShare*100,1)};}),
rivals:D.oem.slice(0,5).map(function(o){return {oem:o.name,units:Math.round(o.units),sharePct:rnd(o.share*100,1),lastYearSharePct:o.lyShare==null?null:rnd(o.lyShare*100,1)};}),
dealersLosingShare:D.lose.slice(0,8).map(dp),dealersGainingShare:D.gain.slice(0,5).map(dp),biggestHeadroomDealers:D.head.slice(0,8).map(dp),
dealersWithZeroBull:{count:D.zero.length,industryInThem:Math.round(D.zero.reduce(function(s,r){return s+r.ci;},0)),top:D.zero.slice(0,5).map(function(r){return {dealer:r.name,zone:r.zone,state:r.state,industry:Math.round(r.ci)};})},
whiteSpaceRtos:{count:D.ws.length,industryInThem:Math.round(D.ws.reduce(function(s,r){return s+r.ci;},0)),top:D.ws.slice(0,10).map(function(r){return {rto:r.rto,district:r.dist,dealer:r.dealer,state:r.state,industry:Math.round(r.ci),mainRival:r.comp};})},
limits:'Registration data only. No price, scheme, stock, target or sales-team activity data. Months are limited to the selected period and one prior year.'};}
function atkRow(n,sub,right,cls){return '<div class=atk-r><div><b>'+esc(n)+'</b>'+(sub?'<em>'+esc(sub)+'</em>':'')+'</div><div class="n '+(cls||'')+'">'+right+'</div></div>';}
function atkCard(h,s,rows){return '<div class=atk-c><h4>'+h+'</h4><div class=s>'+s+'</div>'+(rows.length?rows.join(''):'<div class=s>Nothing to show for this selection.</div>')+'</div>';}
function renderAtk(){var host=$('ai_kpis');if(!host||!A)return;var D=atkBuild();S.atkLast=D;var key=JSON.stringify([S.fy,[...S.months],S.geo]);if(key!==S.atkKey){S.atkKey=key;$('ai_out').innerHTML='';$('ai_copy').style.display='none';}
var t=D.t,dpp=D.lyAvg==null?null:D.avg-D.lyAvg;
$('ai_sub').textContent=periodLabel()+(S.fy>0?' vs same months '+fyLabel(S.fy-1):'')+' · priorities below are calculated from your registration data and follow the filters above';
var kp=function(l,v,d){return '<div><b>'+l+'</b><span>'+v+'</span><i>'+d+'</i></div>';};
host.innerHTML=kp('BULL share',pct(D.avg),dpp==null?'no last-year base':pp(dpp)+' vs last year')+kp('Last 3 months share',pct(D.r3),D.r3==null?'':(D.r3>=D.avg?'above':'below')+' the period average')+kp('Units missed',fmt(D.missTot),'industry − BULL, all dealers in view')+kp('Dealers losing share',fmt(D.lose.length),'down 1 pp or more vs last year')+kp('White-space RTOs',fmt(D.ws.length),fmt(D.ws.reduce(function(s,r){return s+r.ci;},0))+' industry units, no BULL')+kp('Dealers with zero BULL',fmt(D.zero.length),fmt(D.zero.reduce(function(s,r){return s+r.ci;},0))+' industry units');
var cards=[];
cards.push(atkCard('1 · Recover share (defend first)','Dealers whose share fell 1 pp or more; units = what returning to last year share would add',D.lose.slice(0,6).map(function(r){return atkRow(r.name,r.zone+' · '+r.state+' · rival '+r.comp,pct(r.s)+' from '+pct(r.ls)+'<br>+'+fmt(r.rec)+' units','atk-dn');})));
cards.push(atkCard('2 · Open white space','RTOs with industry registrations and no BULL sale',D.ws.slice(0,8).map(function(r){return atkRow(r.rto,r.dist+' · '+r.dealer+' · rival '+r.comp,fmt(r.ci)+' industry<br>0 BULL','atk-dn');})));
cards.push(atkCard('3 · Lift to average share','Large markets where the dealer is below BULL average share; units = industry − BULL',D.head.slice(0,6).map(function(r){return atkRow(r.name,r.zone+' · '+r.state+' · rival '+r.comp,pct(r.s)+' vs '+pct(D.avg)+'<br>+'+fmt(r.miss)+' units');})));
cards.push(atkCard('4 · Activate dealers with zero BULL','Dealers with industry registrations in their territory but no BULL registration',D.zero.slice(0,6).map(function(r){return atkRow(r.name,r.zone+' · '+r.state,fmt(r.ci)+' industry<br>0 BULL','atk-dn');})));
cards.push(atkCard('5 · Timing: next months last year','What the market and BULL did in the coming months last year, to plan stock, schemes and demos',D.nxt.map(function(x){return atkRow(x.month,'Last year industry '+fmt(x.lyIndustry)+' · BULL '+fmt(x.lyBull),x.lyShare==null?'—':pct(x.lyShare));})));
cards.push(atkCard('6 · Rivals','Main competitors by share of industry in this selection',D.oem.slice(0,5).map(function(o){var d=(o.share!=null&&o.lyShare!=null)?o.share-o.lyShare:null;return atkRow(o.name,fmt(o.units)+' units',pct(o.share)+(d==null?'':'<br>'+pp(d)),d==null?'':d>0?'atk-dn':'atk-up');})));
cards.push(atkCard('7 · Replicate what works','Dealers gaining the most share; copy their approach',D.gain.slice(0,5).map(function(r){return atkRow(r.name,r.zone+' · '+r.state,pct(r.s)+' from '+pct(r.ls)+'<br>'+pp(r.d),'atk-up');})));
$('ai_cards').innerHTML=cards.join('');
var rows=D.tg.map(function(r,i){return '<tr><td>'+(i+1)+'</td><td><span class=atk-tag>'+esc(r.act)+'</span></td><td><b>'+esc(r.who)+'</b><div style="color:var(--muted);font-size:11.5px">'+esc(r.where)+'</div></td><td class=r>'+fmt(r.ci)+'</td><td class=r>'+fmt(r.cb)+'</td><td class=r>'+pct(r.s)+'</td><td class=r>'+(r.d==null?'—':pp(r.d))+'</td><td class=r><b>+'+fmt(r.win)+'</b></td><td>'+esc(r.note)+'</td></tr>';}).join('');
$('tb_ai').innerHTML='<div style=overflow-x:auto><table class=atk-t><tr><th>#</th><th>Action</th><th>Target</th><th class=r>Industry</th><th class=r>BULL</th><th class=r>Share</th><th class=r>vs LY</th><th class=r>Units to win</th><th>Why</th></tr>'+rows+'</table></div>';}
function atkCsv(){var D=S.atkLast;if(!D)return '';var q=function(v){return '"'+String(v==null?'':v).split('"').join('""')+'"';};var L=['Rank,Action,Target,Where,Industry,BULL,Share %,Change pp,Units to win,Why'];D.tg.forEach(function(r,i){L.push([i+1,r.act,r.who,r.where,Math.round(r.ci),Math.round(r.cb),r.s==null?'':(r.s*100).toFixed(1),r.d==null?'':(r.d*100).toFixed(1),Math.round(r.win),r.note].map(q).join(','));});return L.join(String.fromCharCode(10));}
(function(){var nav=$('tabs');var b=document.createElement('button');b.dataset.t='ai';b.textContent='AI Attack Plan';var after=nav.querySelector('button[data-t=fc]')||nav.querySelector('button[data-t=dl]');nav.insertBefore(b,after?after.nextSibling:null);var sec=document.createElement('section');sec.className='tab';sec.id='t-ai';sec.innerHTML='<div class=card style=margin-bottom:16px><div class=chead><div><h3>AI Attack Plan: how to grow BULL sales in the next 30 to 90 days</h3><div class=cs id=ai_sub></div></div><div class=tools><button class="btn primary" id=ai_btn>BULL Insights</button><button class=btn id=ai_copy style=display:none>Copy</button><button class=btn id=ai_csv>Target list CSV</button></div></div><div id=ai_out class=note style="font-size:13px;line-height:1.55;white-space:normal"></div></div><div class=atk-k id=ai_kpis></div><div class=atk-g id=ai_cards></div><div class=card><div class=chead><div><h3>Priority target list</h3><div class=cs>Ranked by estimated units to win. Units to win = industry units minus BULL units (registrations that went to other OEMs). These are targets from past registrations, not forecasts.</div></div></div><div id=tb_ai></div></div>';var dlsec=$('t-fc')||$('t-dl');dlsec.parentNode.insertBefore(sec,dlsec.nextSibling);b.onclick=function(){$('tabs').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});document.querySelectorAll('.tab').forEach(function(s){s.classList.toggle('on',s.id==='t-ai');});S.tab='ai';document.body.classList.remove('trad');renderAtk();Object.values(CH).forEach(function(c){c.resize();});};})();
$('ai_csv').onclick=function(){download('bull_attack_targets.csv',atkCsv());};
$('ai_btn').onclick=function(){var D=S.atkLast||atkBuild();var out=$('ai_out'),btn=$('ai_btn'),cp=$('ai_copy');var payload=atkPayload(D);btn.disabled=true;btn.textContent='Preparing BULL Insights, about 30 seconds...';out.textContent='';cp.style.display='none';fetch('/api/page-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json();}).then(function(j){if(j&&j.ok&&j.text){var clean=String(j.text).split('**').join('');var html=clean.split(String.fromCharCode(10)).map(function(l){var t=l.trim();if(!t)return '';if(/^[*-] /.test(t))return '<div style=padding-left:14px>• '+esc(t.slice(2))+'</div>';if(t.slice(-1)===':'&&t.length<70)return '<div style=margin-top:10px><b>'+esc(t)+'</b></div>';if(/^[0-9]\)/.test(t))return '<div style=margin-top:10px><b>'+esc(t)+'</b></div>';return '<div>'+esc(t)+'</div>';}).join('');out.innerHTML=html+'<div class=flat style=margin-top:10px>BULL Insights from '+esc(payload.period)+' registration data ('+esc(payload.geographyFilters.join(', '))+'). Actions are recommendations; figures come from the data on this page.</div>';cp.style.display='';cp.onclick=function(){try{navigator.clipboard.writeText(clean);cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy';},1500);}catch(e){}};}else{out.textContent='The AI service could not answer: '+((j&&(j.message||j.detail))||'unknown error');}}).catch(function(){out.textContent='The AI service could not be reached. Try again in a minute.';}).then(function(){btn.disabled=false;btn.textContent='BULL Insights';});};
const _rAtk=render;render=function(){_rAtk();try{if(S.tab==='ai')renderAtk();}catch(e){console.error(e);}};
function bmiSn(n){var w=String(n==null?'':n).trim().split(/\s+/);if(w.length<2)return w[0]||'';return w[0]+' '+w.slice(1).map(function(x){return x.charAt(0).toUpperCase();}).join(' ');}function dpAiData(k){const a=A.dealer.get(k);if(!a)return null;const av=availMonths(S.fy);const sel=[...S.months].filter(function(x){return av.indexOf(x)>=0;}).sort(function(p,q){return p-q;});const r1=function(v,d){d=d||0;const p=Math.pow(10,d);return v==null||!isFinite(v)?null:Math.round(v*p)/p;};const sp=function(n,d){return d>0?r1(n/d*100,1):null;};const tS=ms_(a);const rts=[];A.rto.forEach(function(r,rk){if(r.dl!==k||!(r.ci||r.li))return;const s=ms_(r),ls=lms_(r);const tgt=Math.max(tS||0,ls||0);rts.push({rto:dims.rto[rk],district:dims.district[r.di],industry:Math.round(r.ci),bull:Math.round(r.cb),sharePct:sp(r.cb,r.ci),lastYearIndustry:Math.round(r.li),lastYearBull:Math.round(r.lb),lastYearSharePct:sp(r.lb,r.li),changePp:(s!=null&&ls!=null)?r1((s-ls)*100,1):null,mainRival:topComp(r),whiteSpace:r.ci>0&&r.cb===0,unitsToWin:Math.max(0,Math.round(r.ci-r.cb))});});rts.sort(function(x,y){return y.unitsToWin-x.unitsToWin||y.industry-x.industry;});const riv=[];COS.forEach(function(n,c){if(c===BULL)return;if(a.co[c]>0||a.lco[c]>0)riv.push({oem:n,units:Math.round(a.co[c]),sharePct:sp(a.co[c],a.ci),lastYearUnits:Math.round(a.lco[c]),lastYearSharePct:sp(a.lco[c],a.li)});});riv.sort(function(x,y){return y.units-x.units;});const last=av.length?av[av.length-1]:-1;const nxt=[];for(let i=1;i<=3;i++){const m=last+i;if(last<0||m>11)break;nxt.push({month:ML[m],lastYearIndustry:Math.round(a.lmi[m]),lastYearBull:Math.round(a.lmb[m])});}const T=A.tot;return {mode:'dealer',dealer:dims.dealer[k],states:[...a.st].map(function(s){return dims.state[s];}),am:[...a.sh].map(function(s){return dims.sh[s];}).filter(function(x){return x&&x!=='OPEN';}),aam:[...a.aams].map(function(s){return dims.aam[s];}).filter(function(x){return x&&x!=='OPEN';}),tm:[...a.tms].map(function(s){return dims.tm[s];}).filter(function(x){return x&&x!=='OPEN';}),fy:fyLabel(S.fy),period:periodLabel(),totals:{industry:Math.round(a.ci),bull:Math.round(a.cb),sharePct:sp(a.cb,a.ci),lastYearIndustry:Math.round(a.li),lastYearBull:Math.round(a.lb),lastYearSharePct:sp(a.lb,a.li),rtosWithBull:a.rtoB.size+' of '+a.rto.size,bullAverageSharePctInDashboardSelection:sp(T.cb,T.ci)},months:sel.map(function(m){return {month:ML[m],industry:Math.round(a.mi[m]),bull:Math.round(a.mb[m]),sharePct:sp(a.mb[m],a.mi[m]),lastYearIndustry:Math.round(a.lmi[m]),lastYearBull:Math.round(a.lmb[m]),lastYearSharePct:sp(a.lmb[m],a.lmi[m])};}),nextMonthsLastYear:nxt,rivals:riv.slice(0,5),rtos:rts.slice(0,30),definitions:'unitsToWin = RTO industry units minus BULL units (registrations that went to other OEMs); whiteSpace = industry but no BULL registration.',limits:'Registration data only. No price, scheme, stock, enquiry, target or sales-team activity data.'};}
function dpAiCard(k){const mb=$('mbox');if(!mb||$('dpai'))return;const D=dpAiData(k);if(!D)return;const anchor=($('dm_body')&&$('dm_body').closest('.card'))||mb.querySelector('.kpis');if(!anchor)return;const top=D.rtos.filter(function(r){return r.unitsToWin>0;}).slice(0,5);const card=document.createElement('div');card.className='card';card.id='dpai';card.style.marginBottom='16px';card.innerHTML='<div class=chead><div><h3>AI insights · vs last year and what to attack</h3><div class=cs>'+esc(D.period)+' · BULL Insights reads only the registration figures of this dealer territory; actions are recommendations, not facts.</div></div><div class=tools><button class=\"btn primary\" id=dpai_btn>BULL Insights</button><button class=btn id=dpai_copy style=display:none>Copy</button></div></div>'+(top.length?'<div class=dpai-t><b>Top RTOs to attack (from data)</b><table><tr><th>RTO</th><th>District</th><th class=r>Industry</th><th class=r>BULL</th><th class=r>Share</th><th class=r>LY share</th><th class=r>Units to win</th></tr>'+top.map(function(r){return '<tr><td><b>'+esc(r.rto)+'</b>'+(r.whiteSpace?' <span class=\"pill r\">White space</span>':'')+'</td><td>'+esc(r.district)+'</td><td class=r>'+fmt(r.industry)+'</td><td class=r>'+fmt(r.bull)+'</td><td class=r>'+(r.sharePct==null?'—':r.sharePct.toFixed(1)+'%')+'</td><td class=r>'+(r.lastYearSharePct==null?'—':r.lastYearSharePct.toFixed(1)+'%')+'</td><td class=r><b>+'+fmt(r.unitsToWin)+'</b></td></tr>';}).join('')+'</table><div class=flat style=\"font-size:11px;margin-top:4px\">Units to win = RTO industry units minus BULL units.</div></div>':'')+'<div id=dpai_out class=note style=\"font-size:13px;line-height:1.55;white-space:normal;margin-top:10px\"></div>';anchor.insertAdjacentElement('afterend',card);$('dpai_btn').onclick=function(){const out=$('dpai_out'),btn=$('dpai_btn'),cp=$('dpai_copy');btn.disabled=true;btn.textContent='Preparing BULL Insights, about 30 seconds...';out.textContent='';cp.style.display='none';fetch('/api/page-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(D)}).then(function(r){return r.json();}).then(function(j){if(j&&j.ok&&j.text){const clean=String(j.text).split('**').join('');out.innerHTML=clean.split(String.fromCharCode(10)).map(function(l){const t=l.trim();if(!t)return '';if(/^[*-] /.test(t))return '<div style=padding-left:14px>• '+esc(t.slice(2))+'</div>';if(t.slice(-1)===':'&&t.length<70)return '<div style=margin-top:10px><b>'+esc(t)+'</b></div>';return '<div>'+esc(t)+'</div>';}).join('')+'<div class=flat style=margin-top:10px>BULL Insights from '+esc(D.period)+' registration data for '+esc(D.dealer)+'. Figures come from this page; actions are recommendations.</div>';cp.style.display='';cp.onclick=function(){try{navigator.clipboard.writeText(clean);cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy';},1500);}catch(e){}};}else{out.textContent='The AI service could not answer: '+((j&&(j.message||j.detail))||'unknown error');}}).catch(function(){out.textContent='The AI service could not be reached. Try again in a minute.';}).then(function(){btn.disabled=false;btn.textContent='BULL Insights';});};}
const _odai=openDealer;openDealer=function(k){_odai(k);try{dpAiCard(k);}catch(e){console.error(e);}};
(function(){const _odl=openDealer;openDealer=function(k){_odl(k);try{if(!window.__bmiAuto)bmiLog('Opened dealer',dims.dealer[k]);}catch(e){}};const _dl=download;download=function(n,t){try{bmiLog('Downloaded CSV',n);}catch(e){}return _dl(n,t);};})();
window.__bmiAllDist=function(){S.geo.district=-1;render();};const _lkdz=lkDrawMap;lkDrawMap=async function(){try{if(S.geo.district>=0&&S.geo.state>=0&&S.__dzLast!==S.geo.district){S.lay=S.lay||{};S.lay.rto=true;}S.__dzLast=S.geo.district;}catch(e){}return _lkdz.apply(this,arguments);};function dmLayLeg(){const L=S.dml||{};const p=[];if(L.dealer)p.push('<span><b style=color:#d61f26>&#9873;</b> BULL flag = dealer main district (yellow = this dealer)</span>');if(L.mgr)p.push('<span>&#9632; AM/AAM + TM: <b style=color:#1e8e3e>both</b>, <b style=color:#f29900>one</b>, <b style=color:#c62828>none</b></span>');if(L.dse)p.push('<span><b style=color:#0b8a8a>&#9679;</b> DSE count</span>');return p.join('');}var SC_W={ms:35,sc:20,gw:15,h2h:10,reach:10,cons:10};
var SC_K=[['ms','Market share','#1a73e8'],['sc','Share gain vs LY','#7b3fe4'],['gw','Growth vs industry','#e8710a'],['h2h','Head-to-head vs main rival','#0b8a8a'],['reach','RTO coverage','#d61f26'],['cons','Monthly consistency','#5f6368']];
var SC_G=[[85,'A+','#0b7a37'],[70,'A','#1e8e3e'],[55,'B','#d49b00'],[40,'C','#e8710a'],[0,'D','#c62828']];
function scN(s){return String(s==null?'':s).toLowerCase().replace(/\s+/g,' ').trim();}
function scGrade(v){for(var i=0;i<SC_G.length;i++){if(v>=SC_G[i][0])return SC_G[i];}return SC_G[SC_G.length-1];}
function scFy(v){var s=String(v==null?'':v);var m=s.match(/(20\d\d)/);if(m)return +m[1];m=s.match(/(\d\d)\s*[-\/]\s*(\d\d)/);if(m)return 2000+(+m[1]);return NaN;}
function scMo(v){if(typeof v==='number'&&v>=1&&v<=12)return (v+8)%12;var s=String(v==null?'':v).trim().slice(0,3).toUpperCase();var i=ML.map(function(x){return String(x).toUpperCase().slice(0,3);}).indexOf(s);if(i>=0)return i;var n=parseInt(s,10);return n>=1&&n<=12?(n+8)%12:-1;}
function scP(arr,p){var a=arr.filter(function(x){return x!=null&&isFinite(x);}).sort(function(x,y){return x-y;});if(!a.length)return null;return a[Math.min(a.length-1,Math.floor((a.length-1)*p))];}
function scBuild(){var rows=[];var av=availMonths(S.fy).filter(function(m){return S.months.has(m);});A.dealer.forEach(function(a,k){if(k===OPEN||!(a.ci>0))return;var rv=-1,ru=0;a.co.forEach(function(v,c){if(c!==BULL&&v>ru){ru=v;rv=c;}});var rlu=rv>=0?a.lco[rv]:0;var mi=av.filter(function(m){return a.mi[m]>0;});var act=mi.filter(function(m){return a.mb[m]>0;});var sg=a.lb>0?a.cb/a.lb-1:null,ig=a.li>0?a.ci/a.li-1:null;rows.push({k:k,a:a,name:dims.dealer[k],zone:a.zn>=0&&dims.zone?dims.zone[a.zn]:'',state:[...a.st].map(function(s){return dims.state[s];}).join(', '),tiv:a.ci,sales:a.cb,lost:a.ci-a.cb,ltiv:a.li,lsales:a.lb,llost:a.li-a.lb,share:a.cb/a.ci,ls:lms_(a),d:lms_(a)==null?null:a.cb/a.ci-lms_(a),sg:sg,ig:ig,rel:(sg!=null&&ig!=null)?sg-ig:null,riv:rv>=0?COS[rv]:'\u2014',ru:ru,rlu:rlu,h2h:(a.cb+ru)>0?a.cb/(a.cb+ru):null,reach:a.rto.size?a.rtoB.size/a.rto.size:0,rt:a.rto.size,rtB:a.rtoB.size,mN:mi.length,mA:act.length,cons:mi.length?act.length/mi.length:0,small:a.ci<10});});
var big=rows.filter(function(r){return !r.small;});var T=scP(big.map(function(r){return r.share;}),0.75)||scP(rows.map(function(r){return r.share;}),0.75)||0.1;T=Math.max(T,0.01);var cl=function(x){return Math.max(0,Math.min(1,x));};
rows.forEach(function(r){var p={};p.ms=SC_W.ms*Math.min(1,r.share/T);p.sc=r.d==null?SC_W.sc/2:SC_W.sc*cl((r.d+0.03)/0.06);p.gw=r.rel==null?(r.lsales===0&&r.sales>0?SC_W.gw:SC_W.gw/2):SC_W.gw*cl((r.rel+0.2)/0.4);p.h2h=r.h2h==null?0:SC_W.h2h*Math.min(1,r.h2h/0.5);p.reach=SC_W.reach*r.reach;p.cons=SC_W.cons*r.cons;r.p=p;r.score=Math.round((p.ms+p.sc+p.gw+p.h2h+p.reach+p.cons)*10)/10;r.g=scGrade(r.score);});
rows.sort(function(x,y){return y.score-x.score||y.sales-x.sales;});var MGd=null;try{MGd=mgScan();}catch(e){}rows.forEach(function(r,i){r.rank=i+1;var e=MGd&&MGd.dealers.get(r.k);var d=e&&e.anchor?MGd.dist.get(e.anchor):null;r.anchor=e?e.anchor:null;r.pst=d?d.st:([...r.a.st].map(function(x){return dims.state[x];})[0]||'');r.zone=r.zone||'Other';});return {rows:rows,T:T};}
function scRing(v,size,col,thick){size=size||56;thick=thick||6;var r=(size-thick)/2,c=2*Math.PI*r,f=Math.max(0,Math.min(1,v/100));return '<svg width='+size+' height='+size+' viewBox="0 0 '+size+' '+size+'" class=sc-ring><circle cx='+size/2+' cy='+size/2+' r='+r+' fill=none stroke="var(--sc-track)" stroke-width='+thick+' /><circle cx='+size/2+' cy='+size/2+' r='+r+' fill=none stroke="'+col+'" stroke-width='+thick+' stroke-linecap=round stroke-dasharray="'+(c*f).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 '+size/2+' '+size/2+')" /><text x=50% y=50% dy=0.35em text-anchor=middle class=sc-rt style="font-size:'+Math.round(size*0.3)+'px">'+Math.round(v)+'</text></svg>';}
function scBars(p){return '<div class=sc-bars>'+SC_K.map(function(x){var w=SC_W[x[0]];var f=p[x[0]]/w;return '<span title="'+x[1]+': '+p[x[0]].toFixed(1)+' of '+w+'" style="flex:'+w+'"><i style="width:'+(f*100).toFixed(0)+'%;background:'+x[2]+'"></i></span>';}).join('')+'</div>';}
var scState={q:'',g:'all',sort:'score',small:true,zone:'',st:'',view:'z',ml:'st'};
function scGr(v){return v==null?'\u2014':(v>=0?'+':'')+(v*100).toFixed(0)+'%';}
function scRender(){var host=$('sc_main');if(!host||!A)return;var D=scBuild();S.scLast=D;var rows=D.rows;
$('sc_sub').innerHTML=esc(periodLabel())+' vs same months last year \u00b7 '+rows.length+' dealers \u00b7 global filters apply';
var avg=rows.length?rows.reduce(function(s,r){return s+r.score;},0)/rows.length:0;var cnt={};SC_G.forEach(function(g){cnt[g[1]]=0;});rows.forEach(function(r){cnt[r.g[1]]++;});
var tl=rows.reduce(function(s,r){return s+r.lost;},0),tll=rows.reduce(function(s,r){return s+r.llost;},0);
var kp=[['Dealers scored',fmt(rows.length),'in this selection'],['Average score',avg.toFixed(1),'out of 100 \u00b7 grade '+scGrade(avg)[1]],['A+ and A',fmt(cnt['A+']+cnt['A']),'dealers at 70 or more'],['Need attention',fmt(cnt['C']+cnt['D']),'dealers below 55'],['Lost to competition',fmt(tl),'units \u00b7 LY '+fmt(tll)+' ('+scGr(tll?tl/tll-1:null)+')'],['Share benchmark',pct(D.T,1),'top-quartile dealer share']];
$('sc_kpi').innerHTML=kp.map(function(x){return '<div class=sc-k><i>'+x[0]+'</i><b>'+x[1]+'</b><span>'+x[2]+'</span></div>';}).join('');
var tot=rows.length||1;$('sc_dist').innerHTML='<div class=sc-dbar>'+SC_G.map(function(g){var n=cnt[g[1]];return n?'<span style="flex:'+n+';background:'+g[2]+'" title="'+g[1]+': '+n+'">'+(n/tot>0.06?g[1]+' \u00b7 '+n:'')+'</span>':'';}).join('')+'</div><div class=sc-dleg>'+SC_G.map(function(g,i){return '<span><i style=background:'+g[2]+'></i>'+g[1]+' '+(i===0?'85\u2013100':i===SC_G.length-1?'below 40':g[0]+'\u2013'+(SC_G[i-1][0]-1))+'</span>';}).join('')+'</div>';
var top=rows.filter(function(r){return !r.small;}).slice(0,3);$('sc_pod').innerHTML=top.map(function(r,i){return '<div class="sc-pc sc-p'+(i+1)+'" data-k='+r.k+'><div class=sc-medal>'+(i+1)+'</div><div class=sc-pn>'+esc(r.name)+'</div><div class=sc-ps>'+esc(r.state)+'</div>'+scRing(r.score,84,r.g[2],8)+'<div class=sc-pg style=background:'+r.g[2]+'>Grade '+r.g[1]+'</div><div class=sc-pm><span>Share <b>'+pct(r.share,1)+'</b></span><span>vs LY <b>'+(r.d==null?'\u2014':pp(r.d))+'</b></span></div></div>';}).join('');
var q=scN(scState.q);var L=rows.filter(function(r){return (!scState.zone||r.zone===scState.zone)&&(!scState.st||r.pst===scState.st)&&(scState.g==='all'||r.g[1]===scState.g)&&(!scState.small||!r.small)&&(!q||scN(r.name+' '+r.state+' '+r.zone).indexOf(q)>=0);});
var key=scState.sort;if(key!=='score')L=L.slice().sort(function(x,y){return (y[key]==null?-1e9:y[key])-(x[key]==null?-1e9:x[key]);});
$('sc_n').textContent=L.length+' of '+rows.length+' dealers';
$('sc_tb').innerHTML='<table class=sc-t><thead><tr><th>#</th><th>Dealer</th><th>Score</th><th class=hm>Score build-up</th><th class=r>Industry</th><th class=r>Sales</th><th class=r>Lost to competition</th><th class=r>Market share</th><th class=r>Share vs LY</th><th class=r>Sales LY</th><th class=r>Lost LY</th><th class=r>Sales growth</th><th class=r>Industry growth</th><th>Main rival</th><th class=r>RTO coverage</th></tr></thead><tbody>'+L.map(function(r){return '<tr data-k='+r.k+'><td class=sc-rk>'+r.rank+'</td><td><b>'+esc(r.name)+'</b><div class=sc-sm>'+esc(r.state)+(r.zone?' \u00b7 '+esc(r.zone):'')+(r.small?' \u00b7 <span class=sc-warn>low volume</span>':'')+'</div></td><td><button class=sc-sb data-k='+r.k+' title="Why this score?">'+scRing(r.score,46,r.g[2],5)+'<span class=sc-gb style=background:'+r.g[2]+'>'+r.g[1]+'</span></button></td><td class=hm>'+scBars(r.p)+'</td><td class=r>'+fmt(r.tiv)+'</td><td class=r><b>'+fmt(r.sales)+'</b></td><td class=r>'+fmt(r.lost)+'</td><td class=r>'+pct(r.share,1)+'</td><td class=r>'+(r.d==null?'\u2014':'<span class='+(r.d>=0?'sc-up':'sc-dn')+'>'+pp(r.d)+'</span>')+'</td><td class=r>'+fmt(r.lsales)+'</td><td class=r>'+fmt(r.llost)+'</td><td class=r><span class='+(r.sg==null?'':(r.sg>=0?'sc-up':'sc-dn'))+'>'+scGr(r.sg)+'</span></td><td class=r>'+scGr(r.ig)+'</td><td>'+esc(r.riv)+' <span class=sc-sm>'+fmt(r.ru)+'</span></td><td class=r>'+r.rtB+' / '+r.rt+'</td></tr>';}).join('')+'</tbody></table>'+(L.length?'':'<div class=sc-empty>No dealers match these filters.</div>');scFltChips();scZones(D);if(scState.view==='m')scMap(D);}
function scAgg(list){var o={n:list.length,sales:0,lost:0,tiv:0,lsales:0,ltiv:0,sum:0,g:{}};SC_G.forEach(function(g){o.g[g[1]]=0;});list.forEach(function(r){o.sales+=r.sales;o.lost+=r.lost;o.tiv+=r.tiv;o.lsales+=r.lsales;o.ltiv+=r.ltiv;o.sum+=r.score;o.g[r.g[1]]++;});o.avg=o.n?o.sum/o.n:0;o.share=o.tiv?o.sales/o.tiv:null;o.ls=o.ltiv?o.lsales/o.ltiv:null;o.d=o.share!=null&&o.ls!=null?o.share-o.ls:null;o.best=list.slice().sort(function(a,b){return b.score-a.score;})[0];o.worst=list.slice().sort(function(a,b){return a.score-b.score;})[0];return o;}
function scMix(g,n){return '<div class=sc-mix>'+SC_G.map(function(x){return g[x[1]]?'<span style="flex:'+g[x[1]]+';background:'+x[2]+'" title="'+x[1]+': '+g[x[1]]+'"></span>':'';}).join('')+'</div>';}
function scFltChips(){var h=[];if(scState.zone)h.push('<button class=sc-fc data-c=zone>Zone: '+esc(scState.zone)+' \u2715</button>');if(scState.st)h.push('<button class=sc-fc data-c=st>State: '+esc(scState.st)+' \u2715</button>');$('sc_flt').innerHTML=h.join('');$('sc_flt').querySelectorAll('button').forEach(function(b){b.onclick=function(){scState[b.dataset.c]='';scRender();};});}
function scZones(D){var host=$('sc_zone');if(!host)return;var rows=D.rows.filter(function(r){return !scState.small||!r.small;});var zm=new Map();rows.forEach(function(r){var z=zm.get(r.zone);if(!z){z={n:r.zone,rows:[],st:new Map()};zm.set(r.zone,z);}z.rows.push(r);var sl=z.st.get(r.pst);if(!sl){sl=[];z.st.set(r.pst,sl);}sl.push(r);});
var Z=[...zm.values()].map(function(z){z.a=scAgg(z.rows);return z;}).sort(function(a,b){return b.a.avg-a.a.avg;});var all=scAgg(rows);
host.innerHTML='<div class=sc-zg>'+[{n:'All India',a:all,st:null,all:1}].concat(Z).map(function(z){var a=z.a,g=scGrade(a.avg);var on=z.all?!scState.zone:scState.zone===z.n;return '<div class="sc-zc'+(on?' on':'')+'" data-z="'+(z.all?'':esc(z.n))+'"><div class=sc-zh><div><div class=sc-zn>'+esc(z.n)+'</div><div class=sc-sm>'+a.n+' dealers \u00b7 best: '+(a.best?esc(a.best.name)+' '+Math.round(a.best.score):'\u2014')+'</div></div>'+scRing(a.avg,58,g[2],6)+'</div>'+scMix(a.g)+'<div class=sc-zm><span>Sales <b>'+fmt(a.sales)+'</b></span><span>Lost <b>'+fmt(a.lost)+'</b></span><span>Share <b>'+pct(a.share,1)+'</b></span><span>vs LY <b class='+(a.d==null?'':a.d>=0?'sc-up':'sc-dn')+'>'+(a.d==null?'\u2014':pp(a.d))+'</b></span></div>'+(z.st?'<div class=sc-zs>'+[...z.st.entries()].map(function(e){var sa=scAgg(e[1]);var sg=scGrade(sa.avg);return '<button class="sc-sc'+(scState.st===e[0]?' on':'')+'" data-s="'+esc(e[0])+'" title="'+esc(e[0])+': '+sa.n+' dealers, average '+sa.avg.toFixed(1)+'"><i style=background:'+sg[2]+'></i>'+esc(e[0])+' <b>'+Math.round(sa.avg)+'</b></button>';}).join('')+'</div>':'')+'</div>';}).join('')+'</div>';
host.querySelectorAll('.sc-zc').forEach(function(c){c.onclick=function(ev){var sb=ev.target.closest('.sc-sc');if(sb){scState.st=scState.st===sb.dataset.s?'':sb.dataset.s;scRender();return;}scState.zone=c.dataset.z&&scState.zone!==c.dataset.z?c.dataset.z:'';scState.st='';scRender();};});}
var scMapTok=0;async function scMap(D){var host=$('sc_map');if(!host)return;var tok=++scMapTok;var G;try{G=await lkGeo();}catch(e){host.innerHTML='<div class=sc-empty>The map could not load (no access to the map file).</div>';return;}if(tok!==scMapTok)return;
var rows=D.rows.filter(function(r){return (!scState.small||!r.small)&&(!scState.zone||r.zone===scState.zone);});var by=new Map();rows.forEach(function(r){var k=stKey(r.pst);var x=by.get(k);if(!x){x={n:r.pst,rows:[]};by.set(k,x);}x.rows.push(r);});by.forEach(function(x){x.a=scAgg(x.rows);});
var feats=G.states.features;var fit=feats.filter(function(f){return by.has(stKey(f.properties.st_nm));});if(scState.zone&&!fit.length)fit=feats;var W=host.clientWidth||900,H=Math.round(Math.min(680,Math.max(420,W*0.85)));
host.innerHTML='<div class=sc-mapw style=height:'+H+'px><svg viewBox="0 0 '+W+' '+H+'"></svg><div class=sc-tip id=sc_tip></div></div><div class=sc-mleg>'+SC_G.map(function(g,i){return '<span><i style=background:'+g[2]+'></i>'+g[1]+' '+(i===0?'85+':i===SC_G.length-1?'<40':g[0]+'+')+'</span>';}).join('')+'<span><i style=background:#e4e7ec></i>no dealer</span><span class=sc-sm>'+(scState.ml==='st'?'State colour = average dealer score. Tap a state to filter the list.':'Dot = dealer at its main district, size = industry, colour = grade. Tap a dot for the score breakdown.')+'</span></div>';
var proj=d3.geoMercator().fitExtent([[12,12],[W-12,H-12]],{type:'FeatureCollection',features:scState.zone?fit:feats});var path=d3.geoPath(proj);var svg=d3.select(host).select('svg');var tip=$('sc_tip');
var show=function(ev,h){var b=host.getBoundingClientRect();tip.innerHTML=h;tip.style.display='block';var x=ev.clientX-b.left+14,y=ev.clientY-b.top+14;if(x+260>b.width)x-=280;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';};var hide=function(){tip.style.display='none';};
svg.selectAll('path.st').data(feats).join('path').attr('class','st').attr('d',path).attr('fill',function(f){var x=by.get(stKey(f.properties.st_nm));if(scState.ml!=='st')return x?'#eef1f5':'#f6f7f9';return x?scGrade(x.a.avg)[2]:'#e4e7ec';}).attr('fill-opacity',function(f){var x=by.get(stKey(f.properties.st_nm));return scState.st&&x&&x.n!==scState.st?0.35:1;}).attr('stroke',scState.ml==='st'?'#fff':'#b9c0ca').attr('stroke-width',0.8).style('cursor',function(f){return by.has(stKey(f.properties.st_nm))?'pointer':'default';})
.on('mousemove',function(ev,f){var x=by.get(stKey(f.properties.st_nm));if(!x){show(ev,'<b>'+esc(f.properties.st_nm)+'</b><div>No BULL dealer in this selection</div>');return;}var a=x.a;show(ev,'<b>'+esc(x.n)+'</b><div>Average score <b>'+a.avg.toFixed(1)+'</b> \u00b7 grade '+scGrade(a.avg)[1]+' \u00b7 '+a.n+' dealers</div>'+scMix(a.g)+'<div>Sales '+fmt(a.sales)+' \u00b7 lost '+fmt(a.lost)+' \u00b7 share '+pct(a.share,1)+(a.d==null?'':' ('+pp(a.d)+' vs LY)')+'</div><div>Best: '+esc(a.best.name)+' '+Math.round(a.best.score)+'</div><div>Lowest: '+esc(a.worst.name)+' '+Math.round(a.worst.score)+'</div>');}).on('mouseleave',hide)
.on('click',function(ev,f){var x=by.get(stKey(f.properties.st_nm));if(!x)return;scState.st=scState.st===x.n?'':x.n;scRender();});
if(scState.ml==='st'){svg.selectAll('text.sl').data(feats.filter(function(f){var x=by.get(stKey(f.properties.st_nm));if(!x)return false;var b=path.bounds(f);return (b[1][0]-b[0][0])>26;})).join('text').attr('class','sl').attr('transform',function(f){return 'translate('+path.centroid(f)+')';}).attr('text-anchor','middle').attr('dy','0.35em').text(function(f){return Math.round(by.get(stKey(f.properties.st_nm)).a.avg);});}
else{var dk=new Map();G.districts.features.forEach(function(f){dk.set(stKey(f.properties.st_nm)+'|'+dKey(f.properties.district),f);});var mx=Math.max(1,...rows.map(function(r){return r.tiv;}));var pts=rows.filter(function(r){return r.anchor&&dk.has(r.anchor)&&(!scState.st||r.pst===scState.st);}).map(function(r){var c=path.centroid(dk.get(r.anchor));return {r:r,x:c[0],y:c[1]};}).filter(function(p){return isFinite(p.x);}).sort(function(a,b){return b.r.tiv-a.r.tiv;});
svg.selectAll('circle.dl').data(pts).join('circle').attr('class','dl').attr('cx',function(p){return p.x;}).attr('cy',function(p){return p.y;}).attr('r',function(p){return 4+Math.sqrt(p.r.tiv/mx)*14;}).attr('fill',function(p){return p.r.g[2];}).attr('fill-opacity',0.85).attr('stroke','#fff').attr('stroke-width',1.2).style('cursor','pointer')
.on('mousemove',function(ev,p){var r=p.r;show(ev,'<b>'+esc(r.name)+'</b><div>Score <b>'+r.score.toFixed(1)+'</b> \u00b7 grade '+r.g[1]+' \u00b7 rank '+r.rank+'</div><div>Sales '+fmt(r.sales)+' \u00b7 lost '+fmt(r.lost)+' of '+fmt(r.tiv)+' \u00b7 share '+pct(r.share,1)+'</div><div>vs LY '+(r.d==null?'\u2014':pp(r.d))+' \u00b7 main rival '+esc(r.riv)+'</div><div style=color:#1a73e8;margin-top:4px>Tap for the score breakdown</div>');}).on('mouseleave',hide).on('click',function(ev,p){hide();scWhy(p.r.k);});}}
function scWhy(k){var D=S.scLast||scBuild();var r=D.rows.find(function(x){return x.k===k;});if(!r)return;var a=r.a,T=D.T;var M=$('scM');
var needS=Math.max(0,Math.round(T*r.tiv-r.sales));
var comp=[['ms','Market share',SC_W.ms,r.p.ms,'Sales / Industry x 100 = '+fmt(r.sales)+' / '+fmt(r.tiv)+' = <b>'+pct(r.share,1)+'</b>. Benchmark = top-quartile dealer share in this selection, '+pct(T,1)+'.',r.share>=T?'Full points: share is at or above the benchmark.':needS<1?'Practically at the benchmark (less than one unit short).':'Short by '+fmt(needS)+' sales. At '+pct(T,1)+' share BULL would have '+fmt(Math.round(T*r.tiv))+' sales instead of '+fmt(r.sales)+'; those units went to competition.'],
['sc','Share gain vs last year',SC_W.sc,r.p.sc,r.d==null?'No industry in the same months last year, so half points are given.':'Share '+pct(r.share,1)+' vs '+pct(r.ls,1)+' in the same months last year = <b>'+pp(r.d)+'</b>. +3 pp or more = full points, -3 pp or worse = 0.',r.d==null?'':(r.d>=0.03?'Full points.':Math.abs(r.d)<0.0005?'Share unchanged vs last year: half points.':r.d>=0?'Share grew but by less than +3 pp.':'Share fell by '+(Math.abs(r.d)*100).toFixed(1)+' pp: competition took '+fmt(r.lost)+' of '+fmt(r.tiv)+' this year vs '+fmt(r.llost)+' of '+fmt(r.ltiv)+' last year.')],
['gw','Sales growth vs industry growth',SC_W.gw,r.p.gw,r.rel==null?(r.lsales===0&&r.sales>0?'No BULL sales in the same months last year, now '+fmt(r.sales)+': full points.':'Not enough last-year data, so half points are given.'):'BULL sales '+fmt(r.lsales)+' \u2192 '+fmt(r.sales)+' (<b>'+scGr(r.sg)+'</b>) vs industry '+fmt(r.ltiv)+' \u2192 '+fmt(r.tiv)+' ('+scGr(r.ig)+'). BULL grew '+(r.rel>=0?'faster':'slower')+' than the market by '+Math.abs(r.rel*100).toFixed(0)+' points. +20 points or better = full, -20 or worse = 0.',r.rel==null?'':(r.rel>=0.2?'Full points.':Math.abs(r.rel)<0.005?'BULL grew in line with the market: half points.':r.rel>=0?'BULL outgrew the market, but by less than 20 points.':'BULL grew slower than the market, so competitors gained the difference.')],
['h2h','Head-to-head vs main rival',SC_W.h2h,r.p.h2h,'BULL '+fmt(r.sales)+' vs '+esc(r.riv)+' '+fmt(r.ru)+': BULL wins <b>'+pct(r.h2h,0)+'</b> of the units the two sold. 50% (level with the main rival) or more = full points.',r.h2h!=null&&r.h2h>=0.5?'Full points: BULL is level with or ahead of '+esc(r.riv)+'.':esc(r.riv)+' sold '+fmt(Math.max(0,r.ru-r.sales))+' more than BULL in this territory (last year '+fmt(r.rlu)+').'],
['reach','RTO coverage',SC_W.reach,r.p.reach,'RTOs with a BULL sale / RTOs with industry = '+r.rtB+' / '+r.rt+' = <b>'+pct(r.reach,0)+'</b>.',r.rtB>=r.rt?'Full points: BULL sold in every RTO.':(r.rt-r.rtB)+' RTO(s) with industry but no BULL sale (not covered).'],
['cons','Monthly consistency',SC_W.cons,r.p.cons,'Months with a BULL sale / months with industry = '+r.mA+' / '+r.mN+' = <b>'+pct(r.cons,0)+'</b>.',r.mA>=r.mN?'Full points: BULL sold every month.':(r.mN-r.mA)+' month(s) with industry but no BULL sale.']];
var gaps=comp.map(function(c){return {n:c[1],lost:c[2]-c[3]};}).sort(function(x,y){return y.lost-x.lost;});
var dd=new Map();A.rto.forEach(function(x,rk){if(x.dl!==k||!(x.ci||x.li))return;var dn=dims.district[x.di];var key=dKey(dn);var o=dd.get(key);if(!o){o={n:dn,ci:0,cb:0,li:0,lb:0,co:new Float64Array(COS.length),rt:[],ws:[]};dd.set(key,o);}o.ci+=x.ci;o.cb+=x.cb;o.li+=x.li;o.lb+=x.lb;x.co.forEach(function(v,c){o.co[c]+=v;});o.rt.push(dims.rto[rk]);if(x.ci>0&&x.cb===0)o.ws.push(dims.rto[rk]);});
var dl=[...dd.values()].sort(function(x,y){return y.ci-x.ci;});
var worst=dl.filter(function(o){return o.ci>0;}).map(function(o){return {n:o.n,sh:Math.max(0,Math.round(T*o.ci-o.cb)),o:o};}).filter(function(w){return w.sh>0;}).sort(function(x,y){return y.sh-x.sh;}).slice(0,3);
var ws=[];dl.forEach(function(o){o.ws.forEach(function(w){ws.push(w);});});
var oem=[];COS.forEach(function(n,c){if(c===BULL)return;if(a.co[c]>0||a.lco[c]>0)oem.push({n:n,u:a.co[c],l:a.lco[c]});});oem.sort(function(x,y){return y.u-x.u;});
var mo=availMonths(S.fy).filter(function(m){return S.months.has(m);});var mmax=Math.max(0.01,...mo.map(function(m){return Math.max(a.mi[m]?a.mb[m]/a.mi[m]:0,a.lmi[m]?a.lmb[m]/a.lmi[m]:0);}));
var spark='<div class=sc-spark>'+mo.map(function(m){var s=a.mi[m]?a.mb[m]/a.mi[m]:0,l=a.lmi[m]?a.lmb[m]/a.lmi[m]:0;return '<div title="'+ML[m]+': '+pct(s,1)+' (LY '+pct(l,1)+')"><span class=ly style="height:'+(l/mmax*100).toFixed(0)+'%"></span><span class="cy'+(s<l?' dn':'')+'" style="height:'+(s/mmax*100).toFixed(0)+'%"></span><em>'+ML[m]+'</em></div>';}).join('')+'</div>';
var weak=mo.filter(function(m){return a.lmi[m]&&a.mi[m]&&(a.mb[m]/a.mi[m])<(a.lmb[m]/a.lmi[m]);}).map(function(m){return ML[m];});
M.innerHTML='<div class=sc-mb><div class=sc-mh>'+scRing(r.score,96,r.g[2],9)+'<div class=sc-mt><div class=sc-mk>Rank '+r.rank+' of '+D.rows.length+' \u00b7 Grade <b style=color:'+r.g[2]+'>'+r.g[1]+'</b></div><h2>'+esc(r.name)+'</h2><div class=sc-sm>'+esc(r.state)+(r.zone?' \u00b7 '+esc(r.zone):'')+' \u00b7 '+esc(periodLabel())+' vs same months last year</div></div><button class=sc-x id=scX>Close</button></div>'+
'<div class=sc-slide><div class=sc-sh>BULL metrics for this dealer</div><div class=sc-mg>'+[['Sales',fmt(r.sales),'nos \u00b7 LY '+fmt(r.lsales)],['Lost to competition',fmt(r.lost),'nos \u00b7 LY '+fmt(r.llost)],['Industry (TIV)',fmt(r.tiv),'nos \u00b7 LY '+fmt(r.ltiv)],['Market share',pct(r.share,1),'LY '+pct(r.ls,1)],['Lost share',pct(1-r.share,1),'100 - market share'],['Sales growth',scGr(r.sg),'industry '+scGr(r.ig)],['RTO coverage',r.rtB+' / '+r.rt,'RTOs with a BULL sale']].map(function(x){return '<div><i>'+x[0]+'</i><b>'+x[1]+'</b><span>'+x[2]+'</span></div>';}).join('')+'</div><div class=sc-eg>In plain words: of '+fmt(r.tiv)+' machines registered in this territory, BULL sold '+fmt(r.sales)+' and competition took '+fmt(r.lost)+'. In the same months last year BULL sold '+fmt(r.lsales)+' and lost '+fmt(r.llost)+' of '+fmt(r.ltiv)+'.</div></div>'+
'<div class=sc-sh>How the score of '+r.score.toFixed(1)+' is built</div><div class=sc-comp>'+comp.map(function(c){var f=c[3]/c[2];var col=f>=0.85?'#1e8e3e':f>=0.5?'#d49b00':'#c62828';return '<div class=sc-ci><div class=sc-ch><b>'+c[1]+'</b><span><b style=color:'+col+'>'+c[3].toFixed(1)+'</b> / '+c[2]+(c[2]-c[3]>0.05?' <em>-'+(c[2]-c[3]).toFixed(1)+'</em>':'')+'</span></div><div class=sc-cb><i style="width:'+(f*100).toFixed(0)+'%;background:'+col+'"></i></div><div class=sc-cf>'+c[4]+'</div>'+(c[5]?'<div class=sc-cw>'+c[5]+'</div>':'')+'</div>';}).join('')+'</div>'+
'<div class=sc-two><div class=sc-box><div class=sc-sh>Where the points were lost</div><ol class=sc-ol>'+gaps.filter(function(g){return g.lost>0.05;}).map(function(g){return '<li><b>'+g.n+'</b>: '+g.lost.toFixed(1)+' points</li>';}).join('')+'</ol><div class=sc-sh style=margin-top:10px>Who took the lost units</div><ul class=sc-ul>'+oem.slice(0,5).map(function(o){return '<li><b>'+esc(o.n)+'</b>: '+fmt(o.u)+' ('+pct(r.tiv?o.u/r.tiv:null,1)+' share) \u00b7 LY '+fmt(o.l)+' ('+pct(r.ltiv?o.l/r.ltiv:null,1)+')</li>';}).join('')+'</ul>'+(worst.length?'<div class=sc-sh style=margin-top:10px>Districts with the biggest gap to the benchmark</div><ul class=sc-ul>'+worst.map(function(w){return '<li><b>'+esc(w.n)+'</b>: '+fmt(w.sh)+' more sales needed (BULL '+fmt(w.o.cb)+' of '+fmt(w.o.ci)+') \u00b7 main rival '+esc(topComp(w.o))+'</li>';}).join('')+'</ul>':'')+(ws.length?'<div class=sc-sh style=margin-top:10px>RTOs not covered (industry, no BULL sale)</div><div class=sc-sm>'+esc(ws.slice(0,10).join(', '))+(ws.length>10?' +'+(ws.length-10)+' more':'')+'</div>':'')+'</div>'+
'<div class=sc-box><div class=sc-sh>Monthly BULL share vs last year</div>'+spark+'<div class=sc-sm style=margin-top:6px><span class=sc-lg><i class=cy></i>this year</span> <span class=sc-lg><i class=ly></i>last year</span>'+(weak.length?' \u00b7 below LY in: <b>'+esc(weak.join(', '))+'</b>':'')+'</div></div></div>'+
'<div class=sc-sh>District-wise</div><div class=sc-tw><table class=sc-t><thead><tr><th>District</th><th class=r>Industry</th><th class=r>Sales</th><th class=r>Lost to competition</th><th class=r>Market share</th><th class=r>Sales LY</th><th class=r>Lost LY</th><th class=r>Share LY</th><th class=r>Change</th><th>Main rival</th></tr></thead><tbody>'+dl.map(function(o){var sh=o.ci?o.cb/o.ci:null,lsh=o.li?o.lb/o.li:null,dd2=sh!=null&&lsh!=null?sh-lsh:null;return '<tr><td><b>'+esc(o.n)+'</b><div class=sc-sm>'+o.rt.length+' RTOs'+(o.ws.length?' \u00b7 '+o.ws.length+' not covered':'')+'</div></td><td class=r>'+fmt(o.ci)+'</td><td class=r><b>'+fmt(o.cb)+'</b></td><td class=r>'+fmt(o.ci-o.cb)+'</td><td class=r>'+pct(sh,1)+'</td><td class=r>'+fmt(o.lb)+'</td><td class=r>'+fmt(o.li-o.lb)+'</td><td class=r>'+pct(lsh,1)+'</td><td class=r>'+(dd2==null?'\u2014':'<span class='+(dd2>=0?'sc-up':'sc-dn')+'>'+pp(dd2)+'</span>')+'</td><td>'+esc(topComp(o))+'</td></tr>';}).join('')+'</tbody></table></div>'+
'<div class=sc-note>Lost to competition = industry registrations in the dealer territory that went to other OEMs (industry minus BULL). The benchmark is the top-quartile dealer share in the current selection, so it changes with the filters.</div></div>';
M.classList.add('on');$('scX').onclick=function(){M.classList.remove('on');};try{bmiLog('Opened dealer',r.name+' (score card)');}catch(e){}}
function scCsv(){var D=S.scLast;if(!D)return '';var q=function(v){return '"'+String(v==null?'':v).split('"').join('""')+'"';};var L=['Rank,Dealer,State,Zone,Score,Grade,Industry,Sales,Lost to competition,Market share %,Industry LY,Sales LY,Lost LY,Share LY %,Share change pp,Sales growth %,Industry growth %,Main rival,Main rival units,RTOs with BULL,RTOs with industry,Pts market share,Pts share gain,Pts growth vs industry,Pts head-to-head,Pts RTO coverage,Pts consistency'];D.rows.forEach(function(r){L.push([r.rank,r.name,r.state,r.zone,r.score,r.g[1],Math.round(r.tiv),Math.round(r.sales),Math.round(r.lost),(r.share*100).toFixed(1),Math.round(r.ltiv),Math.round(r.lsales),Math.round(r.llost),r.ls==null?'':(r.ls*100).toFixed(1),r.d==null?'':(r.d*100).toFixed(1),r.sg==null?'':(r.sg*100).toFixed(0),r.ig==null?'':(r.ig*100).toFixed(0),r.riv,Math.round(r.ru),r.rtB,r.rt,r.p.ms.toFixed(1),r.p.sc.toFixed(1),r.p.gw.toFixed(1),r.p.h2h.toFixed(1),r.p.reach.toFixed(1),r.p.cons.toFixed(1)].map(q).join(','));});return L.join(String.fromCharCode(10));}
(function(){var nav=$('tabs');var b=document.createElement('button');b.dataset.t='sc';b.textContent='Score Card';var after=nav.querySelector('button[data-t=ai]')||nav.querySelector('button[data-t=dl]');nav.insertBefore(b,after?after.nextSibling:null);var sec=document.createElement('section');sec.className='tab';sec.id='t-sc';
sec.innerHTML='<div class=sc-hero><div><div class=sc-eyebrow>8 Steps to Success</div><h2>Dealer Score Card</h2><div class=sc-hs id=sc_sub></div></div><div class=sc-ht><button class=sc-hb id=sc_how>How the score works</button><button class=sc-hb id=sc_csv>Download CSV</button></div></div>'+
'<div class=sc-kpis id=sc_kpi></div><div class=sc-card><div class=sc-sh>Grade distribution</div><div id=sc_dist></div></div><div class=sc-card><div class=sc-gh><div class=sc-sh style=margin:0>Zone and India map view</div><div class=sc-chips id=sc_gv><button data-v=z class=on>Zone view</button><button data-v=m>India map</button></div><div class=sc-chips id=sc_ml style=display:none><button data-v=st class=on>States by score</button><button data-v=dl>Dealer dots</button></div><span id=sc_flt class=sc-flt></span></div><div id=sc_zone></div><div id=sc_map style=display:none></div></div><div class=sc-pod id=sc_pod></div>'+
'<div class="sc-card sc-how" id=sc_hw style=display:none><div class=sc-sh>How the score works (100 points, registration data only)</div><div class=sc-hg><div><table class=sc-t><tr><th>Component</th><th>Formula</th><th class=r>Points</th></tr><tr><td><b>Market share</b></td><td>Sales / Industry x 100, against the top-quartile dealer share</td><td class=r>35</td></tr><tr><td><b>Share gain vs LY</b></td><td>Share change vs same months last year: +3 pp = full, -3 pp = 0</td><td class=r>20</td></tr><tr><td><b>Growth vs industry</b></td><td>BULL sales growth minus industry growth: +20 points = full, -20 = 0</td><td class=r>15</td></tr><tr><td><b>Head-to-head vs main rival</b></td><td>BULL / (BULL + main rival): 50% or more = full</td><td class=r>10</td></tr><tr><td><b>RTO coverage</b></td><td>RTOs with a BULL sale / RTOs with industry</td><td class=r>10</td></tr><tr><td><b>Monthly consistency</b></td><td>Months with a BULL sale / months with industry</td><td class=r>10</td></tr></table></div><div><ul class=sc-ul><li><b>Sales</b>: BULL registrations (nos)</li><li><b>Lost to competition</b>: other OEM registrations in the territory = Industry - Sales (nos)</li><li><b>Market share</b> = Sales / Industry x 100</li><li><b>Lost share</b> = 100 - Market share</li><li><b>Sales LY, Lost LY</b>: same months of last financial year</li><li><b>RTO coverage</b>: RTOs with a BULL sale out of RTOs with industry; the rest are not covered</li></ul><div class=sc-sm>Grades: A+ 85+, A 70+, B 55+, C 40+, D below 40. Dealers with industry under 10 units are marked low volume and hidden by default. Weights are a proposal for management review.</div></div></div></div>'+
'<div class=sc-card><div class=sc-tools><input id=sc_q placeholder="Search dealer, state, zone"><div class=sc-chips id=sc_g>'+['all','A+','A','B','C','D'].map(function(g){return '<button data-g="'+g+'"'+(g==='all'?' class=on':'')+'>'+(g==='all'?'All grades':g)+'</button>';}).join('')+'</div><select id=sc_sort><option value=score>Sort: Score</option><option value=share>Market share</option><option value=d>Share vs LY</option><option value=sales>Sales</option><option value=lost>Lost to competition</option><option value=sg>Sales growth</option><option value=tiv>Industry</option></select><label class=sc-ck><input type=checkbox id=sc_small checked> Hide low volume</label><span class=sc-sm id=sc_n></span></div><div class=sc-tw id=sc_tb></div><div class=sc-sm style=margin-top:8px>Tap a score to see how it was calculated, who took the lost units and where the dealer lost points.</div></div>'+
'<div id=sc_main></div>';
var ai=$('t-ai')||$('t-fc')||$('t-dl');ai.parentNode.insertBefore(sec,ai.nextSibling);var M=document.createElement('div');M.id='scM';M.className='sc-modal';document.body.appendChild(M);M.addEventListener('click',function(e){if(e.target===M)M.classList.remove('on');});
b.onclick=function(){$('tabs').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});document.querySelectorAll('.tab').forEach(function(s){s.classList.toggle('on',s.id==='t-sc');});S.tab='sc';document.body.classList.remove('trad');scRender();};
$('sc_how').onclick=function(){var h=$('sc_hw');h.style.display=h.style.display==='none'?'':'none';};$('sc_csv').onclick=function(){download('bull_dealer_score_card.csv',scCsv());};
$('sc_q').oninput=function(e){scState.q=e.target.value;scRender();};$('sc_sort').onchange=function(e){scState.sort=e.target.value;scRender();};$('sc_small').onchange=function(e){scState.small=e.target.checked;scRender();};
$('sc_g').querySelectorAll('button').forEach(function(x){x.onclick=function(){scState.g=x.dataset.g;$('sc_g').querySelectorAll('button').forEach(function(y){y.classList.toggle('on',y===x);});scRender();};});
$('sc_gv').querySelectorAll('button').forEach(function(x){x.onclick=function(){scState.view=x.dataset.v;$('sc_gv').querySelectorAll('button').forEach(function(y){y.classList.toggle('on',y===x);});$('sc_zone').style.display=scState.view==='z'?'':'none';$('sc_map').style.display=scState.view==='m'?'':'none';$('sc_ml').style.display=scState.view==='m'?'':'none';scRender();};});$('sc_ml').querySelectorAll('button').forEach(function(x){x.onclick=function(){scState.ml=x.dataset.v;$('sc_ml').querySelectorAll('button').forEach(function(y){y.classList.toggle('on',y===x);});scRender();};});sec.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('.sc-sb,.sc-pc');if(t)scWhy(+t.dataset.k);});})();
const _rSc=render;render=function(){_rSc();try{if(S.tab==='sc')scRender();}catch(e){console.error(e);}};
var bsState={q:'',sort:'sales',open:null};
function bsNm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\b(m s|ms|pvt|private|ltd|limited|llp|and|the|co|company|firm|since|from|new|dealer)\b/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(function(w){return w.length>1&&!/^\d/.test(w);});}
function bsMatch(k,keys){var dn=bsNm(dims.dealer[k]);var best=null;if(typeof TGT==='undefined')return null;TGT.dealers.forEach(function(d){var t=bsNm(d[0]);if(!t.length||!dn.length||t[0]!==dn[0])return;if(t.length>1&&dn.length>1&&t[1]!==dn[1])return;var ov=d[2].filter(function(x){return keys.has(stKey(d[1])+'|'+dKey(x));}).length;if(!ov&&d[2].length)return;if(!best||ov>best.ov)best={d:d,ov:ov};});return best&&best.d;}
var BS_W={ach:35,ms:25,cov:20,conv:20};
function bsQ(a,p){a=a.filter(function(x){return x!=null&&isFinite(x);}).sort(function(x,y){return x-y;});if(!a.length)return null;var i=(a.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return a[lo]+(a[hi]-a[lo])*(i-lo);}
var BS_PEERS=window.__BMI.BS_PEERS;function bsPeerRows(){var fy=String(FYS[S.fy]||'').replace(/\s+/g,'');var ok=typeof tgFY==='function'&&tgFY();var mo=ok?tgMonths():[...S.months].filter(function(m){return m>=0&&m<12;});return BS_PEERS.map(function(p){var a=p.f[fy];if(!a)return null;var s=0,t=0,l=0;mo.forEach(function(m){s+=a[0][m]||0;t+=a[1][m]||0;if(p.l)l+=(+p.l[m]||0);});return bsMet({sales:s,tiv:t,T:null,L:(ok&&p.l)?l:null});}).filter(function(r){return r&&(r.tiv>0||r.sales>0);});}
function bsBench(rows){if(typeof BS_PEERS!=='undefined'&&BS_PEERS.length){rows=bsPeerRows();}var big=rows.filter(function(r){return r.tiv>=10;});var src=big.length>=4?big:rows;return {ms:Math.max(0.01,bsQ(src.map(function(r){return r.ms;}),0.75)||0.05),cov:Math.max(0.01,bsQ(src.map(function(r){return r.cov;}),0.75)||0.1)};}
function bsScoreOf(r,B){var p={},tot=0,pts=0;if(r.ach!=null)p.ach=BS_W.ach*Math.min(1,r.ach);if(r.ms!=null)p.ms=BS_W.ms*Math.min(1,r.ms/B.ms);if(r.cov!=null)p.cov=BS_W.cov*Math.min(1,r.cov/B.cov);if(r.conv!=null)p.conv=BS_W.conv*Math.min(1,r.conv);Object.keys(p).forEach(function(k){pts+=p[k];tot+=BS_W[k];});r.parts=p;r.score=tot?Math.round(pts/tot*1000)/10:null;r.partial=tot>0&&tot<100;r.wTot=tot;return r;}
function bsScores(D){var B=bsBench(D.rows);D.B=B;D.rows.forEach(function(r){bsScoreOf(r,B);(r.ds||[]).forEach(function(d){bsScoreOf(d,B);});});return D;}
function bsScoreCell(r){if(r.score==null)return '<td class=r>\u2014</td>';var g=(typeof scGrade==='function')?scGrade(r.score):[0,'',''];var P=r.parts||{};var f=function(k,l){return P[k]==null?l+' n/a':l+' '+P[k].toFixed(1)+'/'+BS_W[k];};var tip='BULL score '+r.score+' = '+[f('ach','Target achieved'),f('ms','Market share'),f('cov','Coverage'),f('conv','Conversion')].join(' + ')+(r.partial?' (partial: scaled from '+r.wTot+' available points to 100)':'');return '<td class=r title="'+tip+'"><span class=bs-sc style="background:'+g[2]+'">'+r.score.toFixed(1)+'</span> <b style="color:'+g[2]+'">'+g[1]+'</b>'+(r.partial?'<div class=sc-sm>partial</div>':'')+'</td>';}
function bsDlCells(r,lvl){if(lvl)return '<td></td><td></td><td></td><td></td><td></td><td></td>';var d=r.dr;if(!d)return '<td class=r>\u2014</td><td class=r>\u2014</td><td class=r>\u2014</td><td class=r>\u2014</td><td></td><td></td>';var ly=S.fy>0;return '<td class=r>'+fmt(d.rtoB)+' / '+fmt(d.rto)+'</td><td class=r>'+(ly?fmt(d.lb):'\u2014')+'</td><td class=r>'+(ly?growth(d.g):'\u2014')+'</td><td class=r>'+(ly?ppSpan(d.dms):'\u2014')+'</td><td>'+statusPill(d)+'</td><td>'+spark(d.tr)+'</td>';}
function bsDlCsv(r){var d=r.dr;if(!d)return ['','','','',''];return [d.rtoB,d.rto,S.fy>0?d.lb:'',d.g==null?'':(d.g*100).toFixed(1),d.dms==null?'':(d.dms*100).toFixed(1)];}
function bsDlFoot(rows){var c=0,l=0,n=0;rows.forEach(function(r){if(r.dr){c+=r.dr.cb;l+=r.dr.lb;n++;}});var ly=S.fy>0;return '<td></td><td class=r>'+(ly?fmt(l):'\u2014')+'</td><td class=r>'+(ly?growth(gr(c,l)):'\u2014')+'</td><td></td><td></td><td></td>';}
function bsBuild(){var fyOK=typeof tgFY==='function'&&tgFY();var mo=fyOK?tgMonths():[];var byD=new Map();
A.rto.forEach(function(x,rk){if(x.dl==null||x.dl===OPEN||!(x.ci>0||x.cb>0))return;var st=[...x.st][0];var key=stKey(dims.state[st])+'|'+dKey(dims.district[x.di]);var m=byD.get(x.dl);if(!m){m=new Map();byD.set(x.dl,m);}var o=m.get(key);if(!o){o={key:key,n:dims.district[x.di],st:dims.state[st],ci:0,cb:0};m.set(key,o);}o.ci+=x.ci;o.cb+=x.cb;});
var rows=[];A.dealer.forEach(function(a,k){if(k===OPEN||!(a.ci>0||a.cb>0))return;var dm=byD.get(k)||new Map();var keys=new Set([...dm.keys()]);var sd=fyOK?bsMatch(k,keys):null;var T=null,L=null;if(sd){T=0;L=0;mo.forEach(function(m){T+=(+sd[3][m]||0);L+=(+sd[4][m]||0);});}
var ds=[...dm.values()].map(function(o){var g=fyOK&&typeof tgOf==='function'?tgOf(o.key):null;return bsMet({n:o.n,st:o.st,sales:o.cb,tiv:o.ci,T:g?g.t:null,L:g?g.l:null});}).sort(function(x,y){return y.tiv-x.tiv;});
var r=bsMet({k:k,n:dims.dealer[k],st:[...a.st].map(function(s){return dims.state[s];}).join(', '),sales:a.cb,tiv:a.ci,T:T,L:L,sheet:sd?sd[0]:null});r.ds=ds;r.dsum=ds.reduce(function(s,d){return s+(d.T||0);},0);rows.push(r);});
var DR=new Map();try{dealerRows().forEach(function(d){DR.set(d.k,d);});}catch(e){}rows.forEach(function(r){r.dr=DR.get(r.k)||null;r.g=r.dr?r.dr.g:null;r.dms=r.dr?r.dr.dms:null;});return bsScores({rows:rows,fyOK:fyOK});}
function bsMet(o){o.ach=(o.T!=null&&o.T>0)?o.sales/o.T:null;o.vis=o.L!=null?o.sales+o.L:null;o.conv=(o.vis!=null&&o.vis>0)?o.sales/o.vis:null;o.ms=o.tiv>0?o.sales/o.tiv:null;o.cov=(o.vis!=null&&o.tiv>0)?o.vis/o.tiv:null;o.nc=o.cov!=null?1-o.cov:null;return o;}
function bsTot(rows){var t={sales:0,tiv:0,T:0,L:0,nT:0,nL:0};rows.forEach(function(r){t.sales+=r.sales;t.tiv+=r.tiv;if(r.T!=null){t.T+=r.T;t.nT++;}if(r.L!=null){t.L+=r.L;t.nL++;}});var s=0,ti=0,sT=0;rows.forEach(function(r){if(r.L!=null){s+=r.sales;ti+=r.tiv;}if(r.T!=null)sT+=r.sales;});
t.ach=t.T>0?sT/t.T:null;t.vis=t.nL?s+t.L:null;t.conv=t.vis>0?s/t.vis:null;t.ms=t.tiv>0?t.sales/t.tiv:null;t.cov=(t.vis!=null&&ti>0)?t.vis/ti:null;t.nc=t.cov!=null?1-t.cov:null;t.sT=sT;t.sL=s;t.tiL=ti;return t;}
function bsP(v,d){return v==null?'\u2014':(v*100).toFixed(d==null?1:d)+'%';}
function bsN(v){return v==null?'\u2014':Math.round(v).toLocaleString('en-IN');}
function bsHeat(v,full){if(v==null)return '';var t=Math.max(0,Math.min(1,v/(full||1)));var P=(typeof SHARE_RG!=='undefined'&&SHARE_RG.length>1)?SHARE_RG:['#c62828','#ef6c00','#f6c445','#8bc34a','#1e8e3e'];var x=t*(P.length-1),i=Math.min(P.length-2,Math.floor(x)),f=x-i;var h2=function(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];};var A1=h2(P[i]),B1=h2(P[i+1]);var c='rgb('+A1.map(function(v,j){return Math.round(v+(B1[j]-v)*f);}).join(',')+')';return ' style="background:'+c+';color:'+(t>0.25&&t<0.75?'#1f2937':'#fff')+';font-weight:700"';}
function bsRow(r,i,mx,lvl){var cls=lvl?'bs-sub':'bs-dl';var why=function(lab,v,f){return ' title="'+lab+': '+f+'"';};
var nm=lvl?'<td class=bs-nm style=padding-left:28px>'+esc(r.n)+'<div class=sc-sm>'+esc(r.st)+'</div></td>':'<td class=bs-nm><span class=bs-car title=\"Show district-wise\">'+(bsState.open===r.k?'\u25be':'\u25b8')+'</span> '+esc(r.n)+'<div class=sc-sm>'+esc(r.st)+(r.sheet?'':' \u00b7 not in a state sheet')+'</div></td>';
return '<tr class='+cls+(lvl?'':' data-k='+r.k)+'><td class=r>'+(lvl?'':i)+'</td>'+nm+
'<td class=r>'+bsN(r.T)+'</td><td class=r><b>'+bsN(r.sales)+'</b></td>'+
'<td class=r'+bsHeat(r.ach,1)+(r.ach!=null?why('Target achieved',0,'BULL '+bsN(r.sales)+' \u00f7 target '+bsN(r.T)+' \u00d7 100'):'')+'>'+bsP(r.ach,0)+'</td>'+
'<td class=r>'+bsN(r.L)+'</td>'+
'<td class=r'+(r.vis!=null?why('Deal visibility',0,'sales '+bsN(r.sales)+' + lost '+bsN(r.L)):'')+'>'+bsN(r.vis)+'</td>'+
'<td class=r'+bsHeat(r.conv,1)+(r.conv!=null?why('Conversion',0,'sales '+bsN(r.sales)+' \u00f7 deal visibility '+bsN(r.vis)+' \u00d7 100'):'')+'>'+bsP(r.conv,0)+'</td>'+
'<td class=r>'+bsN(r.tiv)+'</td>'+
'<td class=r'+bsHeat(r.ms,mx.ms)+(r.ms!=null?why('Market share',0,'sales '+bsN(r.sales)+' \u00f7 TIV '+bsN(r.tiv)+' \u00d7 100'):'')+'>'+bsP(r.ms)+'</td>'+
'<td class=r'+bsHeat(r.cov,mx.cov)+(r.cov!=null?why('Coverage',0,'deal visibility '+bsN(r.vis)+' \u00f7 TIV '+bsN(r.tiv)+' \u00d7 100'):'')+'>'+bsP(r.cov)+'</td>'+
'<td class=r'+(r.nc!=null?why('Not covered',0,'100 \u2212 coverage '+bsP(r.cov)):'')+'>'+bsP(r.nc)+'</td>'+dvCells(r,lvl)+bsDlCells(r,lvl)+'</tr>';}
function bmiMap(l,D,t){
if(l==='BULL score')return ['Total industry volume',bsN(t.tiv),'TIV · all registrations in the selected territory'];
if(l==='Target'){var ra=0,rb=0;try{A.rto.forEach(function(x){if(x.ci>0||x.cb>0){ra++;if(x.cb>0)rb++;}});}catch(e){}
return ['RTO coverage',ra?bsP(rb/ra,0):'—',ra?(bsN(rb)+' of '+bsN(ra)+' active RTOs have a BULL sale'):'no active RTOs'];}
if(l==='Target achieved'){var bk=0,cl=0,sc=0,ns=0,ad='',nd=0;
if(typeof dpOf==='function'){D.rows.forEach(function(r){var p=null;try{p=dpOf(r.k);}catch(e){}if(p&&p.last){nd++;var b=+p.last[1],c=+p.last[2],s=p.last[3];if(b>0){bk+=b;cl+=(c||0);}if(s!=null&&isFinite(+s)){sc+=(+s);ns++;}if(String(p.last[0])>ad)ad=String(p.last[0]);}});}
var v=bk>0?cl/bk*100:(ns?sc/ns:null);var tg=(typeof DPT!=='undefined'&&DPT)||90;
return ['DPMS score',v==null?'—':v.toFixed(1)+'%',v==null?'DPMS data not available':(bk>0?'calls closed ÷ booked':'average of '+ns+' dealers')+' · '+nd+' dealers · target '+tg+'%'+(ad&&typeof dpDate==='function'?' · '+dpDate(ad):'')];}
return null;}function bsRender(){var host=$('bs_main');if(!host||!A)return;var D=bsBuild();S.bsLast=D;var per='';try{per=periodLabel();}catch(e){}
$('bs_sub').textContent=(typeof fyLbl==='function'?'':'')+per+' \u00b7 '+D.rows.length+' dealers \u00b7 global filters apply \u00b7 target and knowingly lost from the state planning sheets, sales and TIV from RTO data';
var t=bsTot(D.rows);var K=function(l,v,s){var m=bmiMap(l,D,t);if(m){l=m[0];v=m[1];s=m[2];}return '<div class=sc-k><i>'+l+'</i><b>'+v+'</b><span>'+s+'</span></div>';};
var scs=D.rows.filter(function(r){return r.score!=null;});var avg=scs.length?scs.reduce(function(s,r){return s+r.score;},0)/scs.length:null;var gA=avg==null?null:(typeof scGrade==='function'?scGrade(avg):null);$('bs_kpi').innerHTML=K('BULL score',avg==null?'\u2014':avg.toFixed(1),'average of '+scs.length+' dealers'+(gA?' \u00b7 grade '+gA[1]:'')+' \u00b7 '+D.rows.filter(function(r){return r.score!=null&&r.score>=70;}).length+' at A or A+')+K('Sales',bsN(t.sales),'BULL registrations')+K('Lost to competition',bsN(t.L),'knowingly lost \u00b7 '+t.nL+' dealer sheets')+K('Deal visibility',bsN(t.vis),'= sales '+bsN(t.sL)+' + lost '+bsN(t.L))+K('Conversion',bsP(t.conv,0),'= sales \u00f7 deal visibility')+K('Market share',bsP(t.ms),'= sales '+bsN(t.sales)+' \u00f7 TIV '+bsN(t.tiv))+K('Coverage',bsP(t.cov),'= deal visibility \u00f7 TIV '+bsN(t.tiL))+K('Not covered market',bsP(t.nc),'= 100 \u2212 coverage')+K('Target',bsN(t.T),t.nT+' dealers with a target')+K('Target achieved',bsP(t.ach,0),'= sales '+bsN(t.sT)+' \u00f7 target '+bsN(t.T));
if(!D.fyOK)$('bs_kpi').insertAdjacentHTML('afterbegin','<div class=sc-k style="grid-column:1/-1;border-color:#f6c445"><b style=font-size:14px>Targets and knowingly lost are loaded for FY 2026-27 only</b><span>Choose FY 26-27 to see target, deal visibility, conversion and coverage.</span></div>');
var q=bsState.q.toLowerCase();var rows=D.rows.filter(function(r){return !q||r.n.toLowerCase().indexOf(q)>=0||r.st.toLowerCase().indexOf(q)>=0;});
var key={g:'g',dms:'dms',score:'score',ach:'ach',sales:'sales',conv:'conv',cov:'cov',ms:'ms',lost:'L',nc:'nc',tiv:'tiv'}[bsState.sort]||'ach';var asc=bsState.sort==='nc';
rows.sort(function(x,y){var a=x[key],b=y[key];if(key==='score'&&a!=null&&b!=null&&x.partial!==y.partial)return x.partial?1:-1;if(a==null&&b==null)return y.sales-x.sales;if(a==null)return 1;if(b==null)return -1;return asc?a-b:b-a;});
var mx={ms:Math.max(0.05,...rows.map(function(r){return r.ms||0;})),cov:Math.max(0.05,...rows.map(function(r){return r.cov||0;}))};
var h='<table class=bs-t><thead><tr class=bs-grp><th colspan=2></th><th colspan=10>BULL sales metrics</th><th colspan=4 class=dv-gh>Availability on ground</th><th colspan=6>Dealer performance vs last year</th></tr><tr><th>#</th><th>Dealer</th><th class=r>Target</th><th class=r>Sales</th><th class=r>Target ach.</th><th class=r>Lost to comp.</th><th class=r>Deal visibility</th><th class=r>Conversion</th><th class=r>TIV</th><th class=r>Market share</th><th class=r>Coverage</th><th class=r>Not covered</th><th>Dealer available</th><th>AM / TM</th><th>DSE available</th><th>ASP</th><th class=r>RTOs BULL / all</th><th class=r>BULL LY</th><th class=r>BULL YoY</th><th class=r>\u0394 share</th><th>Status</th><th>Share trend</th></tr></thead><tbody>';
rows.forEach(function(r,i){h+=bsRow(r,i+1,mx,0);if(bsState.open===r.k){r.ds.forEach(function(d){h+=bsRow(d,0,mx,1);});if(r.T!=null&&Math.abs(r.dsum-r.T)>0.5)h+='<tr class=bs-sub><td></td><td colspan=22 class=sc-sm style=padding-left:28px>Dealer target in the sheet is '+bsN(r.T)+'; its district rows add up to '+bsN(r.dsum)+' for these months.</td></tr>';}});
h+='</tbody><tfoot><tr><td></td><td><b>Total</b></td>'+'<td class=r>'+bsN(t.T)+'</td><td class=r><b>'+bsN(t.sales)+'</b></td><td class=r>'+bsP(t.ach,0)+'</td><td class=r>'+bsN(t.L)+'</td><td class=r>'+bsN(t.vis)+'</td><td class=r>'+bsP(t.conv,0)+'</td><td class=r>'+bsN(t.tiv)+'</td><td class=r>'+bsP(t.ms)+'</td><td class=r>'+bsP(t.cov)+'</td><td class=r>'+bsP(t.nc)+'</td><td></td><td></td><td></td><td></td>'+bsDlFoot(rows)+'</tr></tfoot></table>';
$('bs_n').textContent=rows.length+' dealers';host.innerHTML='<div class=sc-tw>'+h+'</div>';}
function bsCsv(){var D=S.bsLast;if(!D)return '';var q=function(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';};var L=['Dealer,State,District,Target,Sales,Target achieved %,Lost to competition,Deal visibility,Conversion %,TIV,Market share %,Coverage %,Not covered %,RTOs with BULL,RTOs total,BULL LY,BULL YoY %,Share change pp,Dealer available,AM / TM,DSE available,ASP'];var p=function(v){return v==null?'':(v*100).toFixed(1);};var row=function(r,dl,dn){L.push([dl,r.st,dn,r.T==null?'':Math.round(r.T),r.sales,p(r.ach),r.L==null?'':Math.round(r.L),r.vis==null?'':Math.round(r.vis),p(r.conv),r.tiv,p(r.ms),p(r.cov),p(r.nc)].concat(dn==='(dealer total)'?bsDlCsv(r):['','','','','']).concat(dvCsv(r,dn!=='(dealer total)')).map(q).join(','));};D.rows.forEach(function(r){row(r,r.n,'(dealer total)');r.ds.forEach(function(d){row(d,r.n,d.n);});});return L.join(String.fromCharCode(10));}
(function(){var nav=$('tabs');var b=document.createElement('button');b.dataset.t='bs';b.textContent='BULL Score Card';var after=nav.querySelector('button[data-t=sc]')||nav.querySelector('button[data-t=ai]');nav.insertBefore(b,after?after.nextSibling:null);var sec=document.createElement('section');sec.className='tab';sec.id='t-bs';
sec.innerHTML='<div class=sc-hero><div><div class=sc-eyebrow>8 Steps to Success</div><h2>BULL Score Card</h2><div class=sc-hs id=bs_sub></div></div><div class=sc-ht><button class=sc-hb id=bs_how>How the metrics work</button><button class=sc-hb id=bs_csv>Download CSV</button></div></div>'+
'<div class=sc-card id=bs_hw style=display:none><div class=sc-sh>Understanding of BULL metrics</div><div class=bs-how><div><b>Sales</b> = BULL registrations (Nos)<br><b>Lost to competition</b> = knowingly lost after fighting (Nos), from the state planning sheet<br><b>Deal visibility</b> = Sales + Lost to competition (Nos)<br><b>Conversion</b> = Sales \u00f7 Deal visibility \u00d7 100<br><b>Market share</b> = Sales \u00f7 TIV \u00d7 100<br><b>Coverage</b> = Deal visibility \u00f7 TIV (total industry volume) \u00d7 100<br><b>Not covered market</b> = 100 \u2212 Coverage %<br><b>BULL score</b> (out of 100) = Target achieved 35 (full points at 100%) + Market share 25 (vs top-quartile dealer share) + Coverage 20 (vs top-quartile dealer coverage) + Conversion 20 (full points at 100%). If a metric is not available the score is scaled from the available points and marked partial. Grades: A+ 85+, A 70\u201384, B 55\u201369, C 40\u201354, D below 40. Weights are a proposal for management review.<br><b>Target achieved</b> = Sales \u00f7 Target \u00d7 100 (target from the state planning sheet)</div><div class=bs-ex><b>Example</b>: 100 machines sold in your area; you sold 2 and lost 4 after fighting for the deal.<br>Sold = 2 \u00b7 Lost to competition = 4 \u00b7 Deal visibility = 4 + 2 = 6<br>Conversion = 2 \u00f7 6 \u00d7 100 = 33% \u00b7 Market share = 2 \u00f7 100 \u00d7 100 = 2%<br>Coverage = 6 \u00f7 100 \u00d7 100 = 6% \u00b7 Not covered = 100 \u2212 6 = 94%</div></div></div>'+
'<div class=sc-kpis id=bs_kpi></div><div class=sc-card><div class=sc-gh style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><div class=sc-sh style=margin:0>Dealer-wise BULL metrics</div><input id=bs_q placeholder="Search dealer or state" style="padding:6px 10px;border:1px solid var(--border);border-radius:8px"><select id=bs_sort style="padding:6px 8px;border:1px solid var(--border);border-radius:8px"><option value=ach>Target achieved</option><option value=sales selected>Sales</option><option value=conv>Conversion</option><option value=cov>Coverage</option><option value=ms>Market share</option><option value=lost>Lost to competition</option><option value=nc>Not covered (lowest first)</option><option value=tiv>TIV</option><option value=g>BULL YoY growth</option><option value=dms>Share change vs LY</option></select><span class=sc-sm id=bs_n></span></div><div id=bs_main></div><div class=sc-sm style=margin-top:8px>Click a dealer to see its territory map and full profile below this table. Click \u25b8 to see the same metrics district-wise. Hover a coloured cell for its working. \u2014 = not available (dealer not found in a state planning sheet, or no target for these months).</div></div>';
var at=$('t-sc')||$('t-ai')||$('t-dl');at.parentNode.insertBefore(sec,at.nextSibling);
b.onclick=function(){$('tabs').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});document.querySelectorAll('.tab').forEach(function(s){s.classList.toggle('on',s.id==='t-bs');});S.tab='bs';document.body.classList.remove('trad');bsRender();};
$('bs_how').onclick=function(){var h=$('bs_hw');h.style.display=h.style.display==='none'?'':'none';};$('bs_csv').onclick=function(){download('bull_score_card.csv',bsCsv());};
$('bs_q').oninput=function(e){bsState.q=e.target.value;bsRender();};$('bs_sort').onchange=function(e){bsState.sort=e.target.value;bsRender();};
sec.addEventListener('click',function(e){var tr=e.target.closest&&e.target.closest('tr.bs-dl');if(!tr)return;var k=+tr.dataset.k;bsState.open=bsState.open===k?null:k;bsRender();});})();
const _rBs=render;render=function(){_rBs();try{if(S.tab==='bs')bsRender();}catch(e){console.error(e);}};


(function(){try{
var mk=function(t,s){var d=document.createElement('div');d.className='mg-sec';d.innerHTML='<span>'+t+'</span><small>'+s+'</small>';return d;};
var dl=$('t-dl'),bs=$('t-bs'),bb=document.querySelector('#tabs button[data-t=bs]');
if(dl&&bs){var f=document.createDocumentFragment();while(bs.firstChild)f.appendChild(bs.firstChild);f.appendChild(mk('Dealer performance','share, growth vs last year, month heatmap and territory maps'));dl.insertBefore(f,dl.firstChild);bs.remove();if(bb)bb.remove();
var oc=$('tb_dl')&&$('tb_dl').closest('.card');if(oc)oc.style.display='none';
dl.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('.bs-car');var tr=e.target.closest&&e.target.closest('tr.bs-dl');if(!tr)return;var k=+tr.dataset.k;if(c){bsState.open=bsState.open===k?null:k;bsRender();return;}openDealer(k);});}
var ov=$('t-ov'),tt=$('t-tr'),tb=document.querySelector('#tabs button[data-t=tr]');
if(ov&&tt){ov.appendChild(mk('Month-wise trends','industry by OEM, share trend, BULL vs industry growth and the month-wise matrix'));while(tt.firstChild)ov.appendChild(tt.firstChild);tt.remove();if(tb)tb.remove();
if(ov.querySelector('button')){}var ob=document.querySelector('#tabs button[data-t=ov]');if(ob)ob.addEventListener('click',function(){setTimeout(function(){try{Object.values(CH).forEach(function(c){c.resize();});}catch(e){}},30);});}
}catch(e){console.error('merge tabs',e);}})();
const _rMg=render;render=function(){_rMg();try{if(S.tab==='dl')bsRender();}catch(e){console.error(e);}};

(function(){try{
var nav=$('tabs');if(!nav)return;
var bt=function(t){return nav.querySelector('button[data-t="'+t+'"]');};
var dl=bt('dl'),tr=bt('trad'),ov=bt('ov');
if(dl)dl.textContent='Dealer Performance Score';
var scb=bt('sc');if(scb)scb.remove();var scs=$('t-sc');if(scs)scs.remove();
[ov,tr,dl].forEach(function(b){if(b)nav.insertBefore(b,nav.firstChild);});
nav.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b===dl);});
document.querySelectorAll('.tab').forEach(function(s){s.classList.toggle('on',s.id==='t-dl');});
document.body.classList.remove('trad');S.tab='dl';
if(tr)tr.addEventListener('click',function(){setTimeout(function(){try{renderTrad();}catch(e){console.error(e);}},30);});
if(dl)dl.addEventListener('click',function(){setTimeout(function(){try{render();}catch(e){console.error(e);}},30);});
}catch(e){console.error('tab order',e);}})();

function mgCol(t){if(t==null)return '#9aa0a6';t=Math.max(0,Math.min(1,t));var P=['#c62828','#ef6c00','#f6c445','#8bc34a','#1e8e3e'];var x=t*(P.length-1),i=Math.min(P.length-2,Math.floor(x)),f=x-i;var h=function(c){c=c.replace('#','');return [0,2,4].map(function(j){return parseInt(c.slice(j,j+2),16);});};var a=h(P[i]),b=h(P[i+1]);return 'rgb('+a.map(function(v,j){return Math.round(v+(b[j]-v)*f);}).join(',')+')';}
function mgPopKpi(k){var mb=$('mbox');if(!mb||mb.querySelector('.mg-k2'))return;var kp=mb.querySelector('.kpis');if(!kp)return;var D=bsBuild();var r=D.rows.filter(function(x){return x.k===k;})[0];var B=D.B||{cov:0.1};
var miss=!D.fyOK?'targets loaded for FY 2026-27 only':'not found in a state planning sheet';
var box=function(l,v,d,t,tip){return '<div class=kpi style="--k:'+mgCol(t)+'"'+(tip?' title="'+tip+'"':'')+'><div class=l>'+l+'</div><div class=v>'+v+'</div><div class=d>'+d+'</div></div>';};
var h='';if(!r){h=box('Target achieved','—','no BULL or industry in this period',null)+box('Deal visibility','—','',null)+box('Conversion','—','',null)+box('Coverage','—','',null);}
else{h=box('Target achieved',bsP(r.ach,0),r.ach!=null?'= sales '+bsN(r.sales)+' ÷ target '+bsN(r.T):(r.T==null?miss:'no target for these months'),r.ach,'Target achieved = BULL sales ÷ target × 100')
+box('Deal visibility',bsN(r.vis),r.vis!=null?'= sales '+bsN(r.sales)+' + lost '+bsN(r.L):miss,r.cov!=null?r.cov/B.cov:null,'Deal visibility = BULL sales + knowingly lost to competition')
+box('Conversion',bsP(r.conv,0),r.conv!=null?'= sales '+bsN(r.sales)+' ÷ deal visibility '+bsN(r.vis):miss,r.conv,'Conversion = sales ÷ deal visibility × 100')
+box('Coverage',bsP(r.cov),r.cov!=null?'= deal visibility '+bsN(r.vis)+' ÷ TIV '+bsN(r.tiv)+' · not covered '+bsP(r.nc):miss,r.cov!=null?r.cov/B.cov:null,'Coverage = deal visibility ÷ TIV × 100; colour compared with top-quartile dealer coverage');
if(r.score!=null){var g=(typeof scGrade==='function')?scGrade(r.score):[0,'',mgCol(r.score/100)];h=box('BULL score',r.score.toFixed(1)+' <small style="font-size:15px;color:'+g[2]+'">'+g[1]+'</small>',r.partial?'partial · from available metrics':'target 35 · share 25 · coverage 20 · conversion 20',r.score/100,'Combined BULL score out of 100, same as the BULL Score Card')+h;}}
kp.insertAdjacentHTML('afterend','<div class="kpis mg-k2">'+h+'</div>');}
(function(){var _o=openDealer;openDealer=function(k){_o(k);try{mgPopKpi(k);}catch(e){console.error('popup kpi',e);}setTimeout(function(){try{mgPopKpi(k);}catch(e){}},80);};})();

var BL={tm:[],last:null,force:true,N:8,pend:false,click:false};
function blPos(i){var t=(i+0.5)/BL.N;return {x:48+24*t,y:128-114*t};}
function blInit(){var sub=$('bs_sub');if(!sub)return null;var hero=sub.closest('.sc-hero');if(!hero)return null;if(hero.querySelector('.bl-wrap'))return hero;
var txt=hero.firstElementChild;var w=document.createElement('div');w.className='bl-wrap';hero.insertBefore(w,txt);
var r='';for(var i=0;i<BL.N;i++){var t=(i+0.5)/BL.N,y=128-114*t;r+='<line x1="'+(34+24*t)+'" y1="'+y+'" x2="'+(62+24*t)+'" y2="'+y+'"/>';}
w.innerHTML='<svg class=bl-svg width="104" height="116" viewBox="0 0 120 132" aria-hidden="true"><g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".95"><line x1="34" y1="128" x2="58" y2="14"/><line x1="62" y1="128" x2="86" y2="14"/></g><g stroke="#fff" stroke-width="2.5" stroke-linecap="round">'+r+'</g><g id=bl_tr transform="translate(90,2)" opacity=".35"><path d="M2 2h14v5a7 7 0 0 1-14 0z" fill="#ffd54a"/><rect x="7" y="13" width="4" height="4" fill="#ffd54a"/><rect x="4" y="17" width="10" height="3" rx="1" fill="#ffd54a"/></g><g id=bl_man transform="translate(55,124)"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><line id=bl_ll x1="-1.5" y1="-5" x2="-5" y2="6" stroke="#1c2433" stroke-width="3.6"/><line id=bl_lr x1="1.5" y1="-5" x2="5" y2="3" stroke="#1c2433" stroke-width="3.6"/></g><path d="M-5.5 -17.5 Q0 -19 5.5 -17.5 L6 -4 L-6 -4 Z" fill="#1f2a44"/><path d="M-2.6 -18 L0 -13 L2.6 -18 Z" fill="#fff"/><path d="M-0.9 -16.6 L0.9 -16.6 L1.4 -10.5 L0 -9 L-1.4 -10.5 Z" fill="#d61f26"/><path d="M-2.6 -18 L0 -13 L-1 -6 M2.6 -18 L0 -13 L1 -6" stroke="#2f3d5e" stroke-width=".8" fill="none"/><circle cx="0" cy="-23" r="4.6" fill="#f1c9a5"/><path d="M-4.7 -24 Q-4.5 -28.6 0 -28.4 Q4.6 -28.6 4.7 -24 Q2.5 -26.2 -4.7 -24 Z" fill="#2a1c12"/><g stroke-linecap="round"><line id=bl_al x1="-4.6" y1="-15.5" x2="-7" y2="-20" stroke="#1f2a44" stroke-width="3.2"/><line id=bl_ar x1="4.6" y1="-15.5" x2="7" y2="-9" stroke="#1f2a44" stroke-width="3.2"/></g></g></svg>';
w.appendChild(txt);var sv=w.querySelector('.bl-svg');if(sv){sv.removeAttribute('aria-hidden');sv.setAttribute('role','button');sv.setAttribute('aria-label','Replay the climb');sv.insertAdjacentHTML('afterbegin','<title>Click to watch the climb again</title>');sv.addEventListener('click',function(){blReplay();});}sub.insertAdjacentHTML('afterend','<div class=bl-step id=bl_step></div>');return hero;}
function blPose(i,top){var m=$('bl_man');if(!m)return;var s=i%2?1:-1,set=function(id,a,v){var e=$(id);if(e)e.setAttribute(a,v);};
if(top){m.removeAttribute('transform');m.style.transform='translate(72px,22px)';set('bl_al','x2',-6);set('bl_al','y2',-28);set('bl_ar','x2',6);set('bl_ar','y2',-28);return;}
var p=blPos(i);m.removeAttribute('transform');m.style.transform='translate('+p.x+'px,'+p.y+'px)';set('bl_al','x2',-7*s);set('bl_al','y2',-20);set('bl_ar','x2',7*s);set('bl_ar','y2',-9);set('bl_ll','y2',s>0?6:3);set('bl_lr','y2',s<0?6:3);}
function blUpdate(){if(!blInit())return;var D=S.bsLast;if(!D)return;var sc=D.rows.filter(function(r){return r.score!=null;});var avg=sc.length?sc.reduce(function(s,r){return s+r.score;},0)/sc.length:null;
var key=avg==null?'none':avg.toFixed(1);if(key===BL.last&&!BL.force)return;BL.last=key;BL.force=false;
BL.tm.forEach(clearTimeout);BL.tm=[];var tr=$('bl_tr'),st=$('bl_step');
if(avg==null){if(tr)tr.setAttribute('opacity','.35');blPose(0,false);if(st)st.textContent='BULL score not available for this selection';return;}
var top=avg>=99.95,step=top?BL.N:Math.max(1,Math.min(BL.N,Math.ceil(avg/12.5)));var g=(typeof scGrade==='function')?scGrade(avg):null;
var fin='BULL score '+avg.toFixed(1)+(g?' · grade '+g[1]:'')+' · step '+step+' of '+BL.N+(top?' · trophy reached':' · '+(BL.N-step)+' step'+(BL.N-step===1?'':'s')+' to the trophy');
var done=function(){blPose(step-1,top);if(tr)tr.setAttribute('opacity',top?'1':'.35');if(st)st.textContent=fin;};
if(tr)tr.setAttribute('opacity','.35');
var calm=false;try{calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
if(calm&&!BL.click){done();return;}BL.click=false;
var svg=document.querySelector('.bl-svg');var vis=function(){if(!svg)return true;var r=svg.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<(window.innerHeight||800);};
if(!vis()){done();BL.pend=true;return;}BL.pend=false;
var m0=$('bl_man');if(m0){m0.style.transition='none';blPose(0,false);void m0.getBoundingClientRect();m0.style.transition='';}for(var i=0;i<step;i++){(function(i){BL.tm.push(setTimeout(function(){blPose(i,false);if(st)st.textContent='Climbing · step '+(i+1)+' of '+BL.N;},500+i*520));})(i);}
BL.tm.push(setTimeout(done,500+step*520+250));}
function blReplay(){BL.force=true;BL.click=true;blUpdate();}
(function(){var t=null;var chk=function(){if(!BL.pend)return;var svg=document.querySelector('.bl-svg');if(!svg)return;var r=svg.getBoundingClientRect();if(r.width>0&&r.bottom>0&&r.top<(window.innerHeight||800)){BL.force=true;blUpdate();}};window.addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(chk,150);},{passive:true});document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(chk,200);});})();
bsRender=(function(o){return function(){o.apply(this,arguments);try{blUpdate();}catch(e){console.error('ladder',e);}};})(bsRender);
window.addEventListener('load',function(){setTimeout(function(){try{BL.force=true;blUpdate();}catch(e){}},700);});
(function(){var b=document.querySelector('#tabs button[data-t=dl]');if(b)b.addEventListener('click',function(){BL.force=true;},true);})();
(function(){var _o=openDealer;openDealer=function(k){_o(k);try{dpPopCard(k);}catch(e){console.error('dpms card',e);}setTimeout(function(){try{dpPopCard(k);}catch(e){}},120);};})();
(function(){try{var _rt=renderTeam;renderTeam=function(h){_rt(h);try{cpTeamCard();}catch(e){console.error('cpm card',e);}};var s=$('cpm_q');if(s){var t;s.oninput=function(e){clearTimeout(t);t=setTimeout(function(){S.cpq=e.target.value;cpTeamCard();},200);};}var c=$('cpm_csv');if(c)c.onclick=function(){download('cost_per_machine_'+(FYS[S.fy]||'')+'.csv',$('tb_cpm')._csv());};setTimeout(function(){try{cpTeamCard();}catch(e){}},300);}catch(e){console.error('cpm hook',e);}})();

function dvKey(st,di){return stKey(st||'')+'|'+dKey(di||'');}
var dvC={a:null,v:null};
function dvCtx(){if(dvC.a!==A){dvC.a=A;dvC.v={mg:mgScan(),dm:dseMap('di',null),cv:covMaps()};}return dvC.v;}
function dvNames(set,arr){return [...(set||[])].map(function(i){return arr&&arr[i];}).filter(function(x){return x&&x!=='OPEN';});}
function dvInfo(keys){var c=dvCtx();var o={n:keys.length,dlD:0,dl:new Set(),am:new Set(),tm:new Set(),dse:new Set(),asp:0,aspD:0};keys.forEach(function(key){var g=c.mg.dist.get(key);if(g){var d=dvNames(g.dealers,dims.dealer);if(d.length)o.dlD++;d.forEach(function(x){o.dl.add(x);});if(g.sh)g.sh.forEach(function(i){o.am.add(i);});if(g.tm)g.tm.forEach(function(i){o.tm.add(i);});}var s=c.dm.get(key);if(s)s.forEach(function(x){o.dse.add(x);});var w=typeof aspN==='function'?aspN(key):0;o.asp+=w;if(w)o.aspD++;});return o;}
var DV_NO='<span style="color:#b4232a;white-space:nowrap">&#10007; None</span>';
function dvOk(t,col){return '<span style="color:'+(col||'#0b7a37')+';white-space:nowrap">&#10003; '+t+'</span>';}
function dvList(v){return esc(v.slice(0,2).join(', '))+(v.length>2?' +'+(v.length-2):'');}
function dvHtml(keys,one){var c=dvCtx(),o=dvInfo(keys);var dl;if(one){dl=o.dl.size?dvOk(dvList([...o.dl])):DV_NO;}else{dl=!o.dlD?DV_NO:dvOk(o.dlD+' / '+o.n+' districts',o.dlD===o.n?'#0b7a37':'#8a5a00');}
var am=covList(o.am,dims.sh,c.cv.am).map(function(x){return {n:bmiSn(x.n),c:x.c};}),tm=dvNames(o.tm,dims.tm).map(bmiSn);var at=(!am.length&&!tm.length)?DV_NO:((am.length?'<div><span class=flat>AM </span>'+covCell(am)+'</div>':'')+(tm.length?'<div><span class=flat>TM </span>'+dvOk(dvList(tm))+'</div>':''));
var dse=covCell(covDse(o.dse,c.cv.ds));var asp;if(typeof aspCell!=='function')asp='<span class=flat>no data</span>';else if(one)asp=aspCell(keys[0]);else asp=o.asp?dvOk(o.asp+' &middot; '+o.aspD+' / '+o.n+' districts'):DV_NO;
return [dl,at,dse,asp];}
function dvText(keys,one){var c=dvCtx(),o=dvInfo(keys);var am=dvNames(o.am,dims.sh),tm=dvNames(o.tm,dims.tm),at=[];if(am.length)at.push('AM: '+am.join('; '));if(tm.length)at.push('TM: '+tm.join('; '));var dse=covDse(o.dse,c.cv.ds).map(function(x){return x.n;});return [one?([...o.dl].join('; ')||'None'):(o.dlD+' of '+o.n+' districts'),at.join(' / ')||'None',dse.join('; ')||'None',o.asp?(o.asp+' in '+o.aspD+' of '+o.n+' districts'):'None'];}
function dvKeys(r,lvl){return lvl?[dvKey(r.st,r.n)]:(r.ds||[]).map(function(d){return dvKey(d.st,d.n);});}
function dvCells(r,lvl){try{return dvHtml(dvKeys(r,lvl),!!lvl).map(function(h){return '<td class=dv-av>'+h+'</td>';}).join('');}catch(e){console.error('availability',e);return '<td></td><td></td><td></td><td></td>';}}
function dvCsv(r,lvl){try{return dvText(dvKeys(r,lvl),!!lvl);}catch(e){return ['','','',''];}}
function dvRtoCols(){return [['Dealer available',0],['AM / TM',1],['DSE available',2],['ASP (district)',3]].map(function(x){return {k:'dv'+x[1],h:x[0],l:1,sv:function(r){var o=dvInfo([r.key]);return [o.dl.size,o.am.size+o.tm.size,o.dse.size,o.asp][x[1]];},f:function(r){return dvHtml([r.key],true)[x[1]];},csv:function(r){return dvText([r.key],true)[x[1]];}};});}
function dvClamp(t){return t==null||!isFinite(t)?null:Math.max(0,Math.min(1,t));}
function dvGrow(c,l){return l>0?dvClamp(0.5+(c/l-1)/0.4):null;}
function dvTone(el,t){t=dvClamp(t);el.classList.toggle('dv-t',t!=null);if(t!=null)el.style.setProperty('--dv',mgCol(t));}
function dvKpiTone(){var host=$('bs_kpi'),D=S.bsLast;if(!host||!D)return;var t=bsTot(D.rows),B=D.B||{ms:0.1,cov:0.1};var cb=0,lb=0,ci=0,li=0;if(S.fy>0)D.rows.forEach(function(r){if(r.dr){cb+=r.dr.cb;lb+=r.dr.lb;ci+=r.dr.ci;li+=r.dr.li;}});var ra=0,rb=0;A.rto.forEach(function(x){if(x.ci>0||x.cb>0){ra++;if(x.cb>0)rb++;}});
var cov=t.cov==null?null:t.cov/B.cov;var M={'total industry volume':dvGrow(ci,li),'sales':dvGrow(cb,lb),'lost to competition':t.conv,'deal visibility':cov,'conversion':t.conv,'market share':t.ms==null?null:t.ms/B.ms,'coverage':cov,'not covered market':cov,'rto coverage':ra?rb/ra:null,'target':t.ach,'target achieved':t.ach};
[...host.querySelectorAll('.sc-k')].forEach(function(k){var i=k.querySelector('i');if(!i)return;var l=i.textContent.trim().toLowerCase();if(l==='dpms score'){var v=parseFloat(k.querySelector('b').textContent);dvTone(k,isFinite(v)?(v-60)/30:null);}else dvTone(k,M[l]);});
if(!$('dv_kleg')){host.insertAdjacentHTML('afterend','<div id=dv_kleg class=sc-sm><span class=dv-bar></span> Box colour runs red (weak) to green (good). Volume and sales: against the same months last year (&minus;20% red, +20% green). Market share and coverage: against the top-quartile dealer. DPMS: 60% red, 90% green. Other percentages: by value. White = no data.</div>');}}
function dvPopTone(){var mb=$('mbox');if(!mb||!dvS.k&&dvS.k!==0)return;var a=A.dealer.get(dvS.k);if(!a)return;var D=S.bsLast||bsBuild(),B=D.B||{ms:0.1};var ly=S.fy>0;
[...mb.querySelectorAll('.kpi')].forEach(function(k){var le=k.querySelector('.l');if(!le)return;var l=le.textContent.trim().toLowerCase();if(k.closest('.mg-k2')){var c=k.style.getPropertyValue('--k').trim();var has=!!c&&c.toLowerCase()!=='#9aa0a6';k.classList.toggle('dv-t',has);if(has)k.style.setProperty('--dv',c);return;}
var t=null;if(l.indexOf('rto coverage')===0)t=a.rto.size?a.rtoB.size/a.rto.size:null;else if(l.indexOf('territory industry')===0)t=ly?dvGrow(a.ci,a.li):null;else if(l.indexOf('registrations')>=0)t=ly?dvGrow(a.cb,a.lb):null;else if(l.indexOf('share')>=0)t=a.ci?(a.cb/a.ci)/B.ms:null;else if(l.indexOf('dpms')>=0){var v=parseFloat((k.querySelector('.v')||{}).textContent);t=isFinite(v)?(v-60)/30:null;}else return;dvTone(k,t);});}
var dvS={k:null,sig:'',ready:false};
function dvSig(){return [dvS.k,S.fy,[...S.months].join(','),JSON.stringify(S.geo),S.dse||'',document.documentElement.dataset.theme||''].join('|');}
function dvMark(){var mb=$('mbox');if(!mb)return;var b=$('dm_body');var c=b&&b.closest('.card');if(c)c.classList.add('dv-map');dvPopTone();}
function dvSetup(){if(dvS.ready)return true;var dl=$('t-dl'),md=$('modal');var bar=dl&&dl.querySelector('.geo-bar');if(!bar||!md)return false;var h=document.createElement('div');h.id='dv-view';h.className='card';h.innerHTML='<div class=chead><div><h3>Dealer view &middot; territory map</h3><div class=cs>Map, compare option and RTO list for the selected dealer. Click a dealer in the table above to change it.</div></div><div class=tools><select id=dv_sel class=search></select><button class=btn id=dv_full>Show full dealer profile</button></div></div><div id=dv_none class=flat style=display:none>No dealer in the current selection.</div>';bar.parentNode.insertBefore(h,bar);h.appendChild(md);md.classList.add('dv-inline');closeModal=function(){};dvS.ready=true;
$('dv_sel').onchange=function(e){openDealer(+e.target.value);};$('dv_full').onclick=function(){var on=h.classList.toggle('dv-full');this.textContent=on?'Show map only':'Show full dealer profile';if(on)setTimeout(function(){Object.values(CH).forEach(function(c){try{c.resize();}catch(e){}});},60);};return true;}
function dvOptions(){var rows=bsBuild().rows.slice().sort(function(x,y){return y.sales-x.sales;});var sel=$('dv_sel');sel.innerHTML=rows.map(function(r){return '<option value='+r.k+'>'+esc(r.n)+'</option>';}).join('');sel.style.display=rows.length>1?'':'none';return rows;}
function dvAuto(){try{if(S.tab!=='dl'||!dvSetup())return;var rows=dvOptions();var none=!rows.length;$('dv_none').style.display=none?'':'none';$('modal').style.visibility=none?'hidden':'';if(none){$('mbox').innerHTML='';dvS.sig='';return;}if(!rows.some(function(r){return r.k===dvS.k;}))dvS.k=rows[0].k;$('dv_sel').value=dvS.k;if(dvS.sig===dvSig()&&$('dm_body')){dvMark();return;}window.__bmiAuto=true;try{openDealer(dvS.k);}finally{window.__bmiAuto=false;}}catch(e){console.error('dealer view',e);}}
(function(){var _od=openDealer;openDealer=function(k){var auto=!!window.__bmiAuto;var inline=dvSetup();if(inline&&!auto&&S.tab!=='dl'){var tb=document.querySelector('#tabs button[data-t=dl]');dvS.k=k;if(tb)tb.click();}dvS.k=k;_od(k);if(!inline)return;dvS.sig=dvSig();var sel=$('dv_sel');if(sel&&!sel.options.length)dvOptions();if(sel)sel.value=k;$('modal').style.visibility='';dvMark();setTimeout(dvMark,200);if(!auto)setTimeout(function(){var v=$('dv-view');if(v)v.scrollIntoView({behavior:'smooth',block:'start'});},80);};
var _bs=bsRender;bsRender=function(){_bs.apply(this,arguments);try{dvKpiTone();}catch(e){console.error('kpi colour',e);}};
var _r=render;render=function(){_r.apply(this,arguments);clearTimeout(dvS.t);dvS.t=setTimeout(dvAuto,120);};})();

// ---------- header, DSE filter, scoreboard filters ----------
var hfC={dm:null,name:null,hit:null};
function hfDsePass(i){
  if(hfC.name!==S.dse){hfC.name=S.dse;hfC.hit=new Map();}
  var st=R[i*F+ST],di=R[i*F+DI],id=st+'|'+di,v=hfC.hit.get(id);
  if(v===undefined){if(!hfC.dm)hfC.dm=dseMap('di',null);var s=hfC.dm.get(stKey(dims.state[st])+'|'+dKey(dims.district[di]));v=!!(s&&s.has(S.dse));hfC.hit.set(id,v);}
  return v;
}
function hfDseNames(){
  if(!hfC.dm)hfC.dm=dseMap('di',null);
  var seen=new Set(),names=new Set();
  for(var i=0;i<N;i++){if(!passGeo(i,'dse'))continue;var id=R[i*F+ST]+'|'+R[i*F+DI];if(seen.has(id))continue;seen.add(id);var s=hfC.dm.get(stKey(dims.state[R[i*F+ST]])+'|'+dKey(dims.district[R[i*F+DI]]));if(s)s.forEach(function(n){names.add(n);});}
  return [...names].sort(function(a,b){return a.localeCompare(b);});
}
function hfSync(){
  var h=$('f_dse');if(!h)return;
  var names=hfDseNames();if(S.dse&&names.indexOf(S.dse)<0)names.unshift(S.dse);
  h.innerHTML='<option value="">'+(names.length?'All ('+names.length+')':'No DSE data')+'</option>'+names.map(function(n){return '<option value="'+esc(n).replace(/"/g,'&quot;')+'">'+esc(n)+'</option>';}).join('');
  h.value=S.dse||'';h.disabled=!names.length;
  var d=$('hb_di'),e=$('hb_dse'),src=$('f_district');
  if(d&&src){d.innerHTML=src.innerHTML;d.value=String(S.geo.district);}
  if(e){e.innerHTML=h.innerHTML;e.value=h.value;e.disabled=h.disabled;}
}
function hfAfter(){
  try{if(!hfC.ready&&$('f_rto')){hfC.ready=true;hfSetup();}hfSync();var c=$('ctx');if(c&&S.dse&&c.textContent.indexOf('DSE: ')<0)c.insertAdjacentHTML('beforeend',' &middot; DSE: '+esc(S.dse));
    var t=$('tb_st2');if(t&&t.closest('.card'))t.closest('.card').style.display='none';
  }catch(e){console.error('header filters',e);}
}
function hfPick(v){S.dse=v;render();}
function hfSetup(){
  var fr=$('frow'),rto=$('f_rto');
  if(fr&&rto&&!$('f_dse')){var w=document.createElement('div');w.className='f';w.innerHTML='<label>DSE</label><select id="f_dse"></select>';fr.insertBefore(w,rto.parentNode);$('f_dse').onchange=function(e){hfPick(e.target.value);};}
  var c=$('ctx'),box=fr&&fr.parentNode;if(c&&box)box.appendChild(c);
  $('reset').addEventListener('click',function(){S.dse='';},true);
  var bar=document.querySelector('#t-dl .geo-bar');
  if(bar&&!$('hb_di')){
    var h3=bar.querySelector('h3');if(h3)h3.textContent='RTO scoreboard filters';
    var cs=bar.querySelector('.chead .cs');if(cs)cs.textContent='Choose a district or a DSE. These are the same filters as in the header and apply to the whole dashboard.';
    var tools=bar.querySelector('.tools');
    if(tools){Array.prototype.forEach.call(tools.children,function(x){x.style.display='none';});
      tools.insertAdjacentHTML('beforeend','<label class=hf-l>District <select id=hb_di class=search></select></label><label class=hf-l>DSE <select id=hb_dse class=search></select></label>');
      $('hb_di').onchange=function(e){S.geo.district=+e.target.value;render();};
      $('hb_dse').onchange=function(e){hfPick(e.target.value);};}
  }
  var hd=document.querySelector('header.top');
  if(hd&&!$('hf-hero')){var p=document.createElement('div');p.id='hf-hero';p.innerHTML='<div class=hf-t><b>Performance Leader</b><span>BULL CH76 Challenger</span></div>';
    var im=document.createElement('img');im.alt='BULL CH76 Challenger backhoe loader';im.referrerPolicy='no-referrer';im.onerror=function(){im.remove();};im.src='/n8n/img/ch76.webp';
    p.appendChild(im);hd.appendChild(p);hd.classList.add('hf-on');}
}
// Dealer logins have no 'Sales Team' tab; without this guard every filter change stopped half way.
try{renderTeam=(function(o){return function(){try{return o.apply(this,arguments);}catch(e){console.warn('renderTeam',e.message);}};})(renderTeam);}catch(e){}try{renderGeo=(function(o){return function(){try{return o.apply(this,arguments);}catch(e){console.warn('renderGeo',e.message);}};})(renderGeo);}catch(e){}try{renderCompetition=(function(o){return function(){try{return o.apply(this,arguments);}catch(e){console.warn('renderCompetition',e.message);}};})(renderCompetition);}catch(e){}try{renderTrad=(function(o){return function(){try{return o.apply(this,arguments);}catch(e){console.warn('renderTrad',e.message);}};})(renderTrad);}catch(e){}
var _hfR=render;render=function(){_hfR.apply(this,arguments);hfAfter();};

var SCD=window.__BMI.SCD;
// ---------- BULL Score Card ----------
var scT={map:null};
function scFlag(key,name){
  if(!scT.map){scT.map=new Map();Object.keys(SCD.flags).forEach(function(id){var p=id.split('|');scT.map.set(stKey(p[0])+'|'+dKey(p[1])+'|'+p.slice(2).join('|'),SCD.flags[id]);});}
  var v=scT.map.get(key+'|'+name);return v===undefined?null:v;
}
function scInfo(key){
  var o={all:[],yes:[],no:[],na:[]};var s=dvCtx().dm.get(key);
  if(s)s.forEach(function(n){o.all.push(n);var f=scFlag(key,n);(f===1?o.yes:f===0?o.no:o.na).push(n);});
  return o;
}
function scText(key){
  if(!SCD.col)return 'Not updated';var o=scInfo(key);if(!o.all.length)return 'No DSE';
  var t=[];if(o.yes.length)t.push('Trained: '+o.yes.join('; '));if(o.no.length)t.push('Not trained: '+o.no.join('; '));if(o.na.length)t.push('Not updated: '+o.na.join('; '));return t.join(' | ');
}
function scCell(key){
  if(!SCD.col)return '<span class=flat>Not updated</span>';
  var o=scInfo(key),n=o.all.length;if(!n)return '<span class=flat>No DSE</span>';
  if(o.yes.length===n)return '<span class="sc-tr y">&#10003; '+(n>1?'All '+n+' trained':'Trained')+'</span>';
  if(o.no.length===n)return '<span class="sc-tr n">&#10007; '+(n>1?'None of '+n+' trained':'Not trained')+'</span>';
  if(o.na.length===n)return '<span class=flat>Not updated</span>';
  return '<span class="sc-tr m">'+o.yes.length+' of '+n+' trained</span>'+(o.no.length?'<div class=sc-who>Not trained: '+esc(o.no.join(', '))+'</div>':'')+(o.na.length?'<div class=sc-who>Not updated: '+esc(o.na.join(', '))+'</div>':'');
}
var _scTb=table;
table=function(el,cols,rows,opt){
  if(el&&el.id==='tb_rto2'&&!cols.some(function(c){return c.k==='scTr';})){
    var col={k:'scTr',h:'DSE trained',l:1,sv:function(r){var o=scInfo(r.key);return o.all.length?o.yes.length/o.all.length:null;},f:function(r){return scCell(r.key);},csv:function(r){return scText(r.key);}};
    var at=cols.findIndex(function(c){return c.k==='dv2';});cols=cols.slice();cols.splice(at>=0?at+1:cols.length,0,col);
  }
  return _scTb.call(this,el,cols,rows,opt);
};
function scLayout(){
  try{
    var hero=$('hf-hero');if(hero){hero.remove();var hd=document.querySelector('header.top');if(hd)hd.classList.remove('hf-on');}
    var tb=$('tb_rto2'),main=$('bs_main');if(!tb||!main)return;
    var card=tb.closest('.card'),old=main.closest('.sc-card');if(!card||!old)return;
    old.style.display='none';
    if(old.previousElementSibling!==card){
      old.parentNode.insertBefore(card,old);
      var h=card.querySelector('h3');if(h)h.textContent='BULL Score Card';
      var b=$('rcsv2');if(b)b.onclick=function(){download('bull_score_card.csv',tb._csv());};
    }
    var tools=card.querySelector('.tools');
    ['hb_dse','hb_di'].forEach(function(id){var s=$(id);if(s&&tools&&s.closest('.tools')!==tools)tools.insertBefore(s.parentNode,tools.firstChild);});
    var bar=document.querySelector('#t-dl .geo-bar');if(bar&&$('hb_di')&&!bar.contains($('hb_di')))bar.style.display='none';
    var sub=document.querySelector('#dv-view .chead .cs');if(sub)sub.textContent='Map, compare option and RTO list for the selected dealer.';
  }catch(e){console.error('score card',e);}
}
// ---------- KPI box colours: fixed limits, so a dealer is not compared with himself ----------
// [value shown red, value shown green] in %. Change the limits here.
var SC_LIM={'coverage':[40,80],'conversion':[40,80],'market share':[10,30],'rto coverage':[50,100],'dpms score':[60,90],'lost':[40,10],'target achieved':[70,100]};
function scT01(v,k){var l=SC_LIM[k];return isFinite(v)?(v-l[0])/(l[1]-l[0]):null;}
function scNum(box){var b=box&&box.querySelector('b,.v');return b?parseFloat(b.textContent.replace(/,/g,'')):NaN;}
function scKpiColour(){
  var host=$('bs_kpi');if(!host)return;var by={};
  [...host.querySelectorAll('.sc-k')].forEach(function(k){var i=k.querySelector('i');if(i)by[i.textContent.trim().toLowerCase()]=k;});
  var cov=scNum(by['coverage']),conv=scNum(by['conversion']),nc=scNum(by['not covered market']);
  var tone={'coverage':scT01(cov,'coverage'),'deal visibility':scT01(cov,'coverage'),'not covered market':scT01(100-nc,'coverage'),'conversion':scT01(conv,'conversion'),'lost to competition':scT01(100-conv,'lost'),'market share':scT01(scNum(by['market share']),'market share'),'rto coverage':scT01(scNum(by['rto coverage']),'rto coverage'),'dpms score':scT01(scNum(by['dpms score']),'dpms score')};
  Object.keys(tone).forEach(function(l){if(by[l])dvTone(by[l],tone[l]);});
  var g=$('dv_kleg');if(g)g.innerHTML='<span class=dv-bar></span> Red = weak, green = good. Volume and sales: vs same months last year (&minus;20% red, +20% green). Market share 10% red, 30% green. Coverage and deal visibility 40% red, 80% green (not covered is the reverse). Conversion 40% red, 80% green. Lost to competition: share of visible deals lost, 40% red, 10% green. RTO coverage 50% red, 100% green. DPMS 60% red, 90% green. White = no data.';
}
var _scKt=dvKpiTone;dvKpiTone=function(){_scKt.apply(this,arguments);scKpiColour();};
var _scPt=dvPopTone;dvPopTone=function(){_scPt.apply(this,arguments);
  var mb=$('mbox');if(!mb)return;
  [...mb.querySelectorAll('.kpi')].forEach(function(k){var le=k.querySelector('.l');if(!le)return;var l=le.textContent.trim().toLowerCase(),v=scNum(k),t;
    if(l==='coverage'||l==='conversion'||l==='target achieved')t=scT01(v,l);else if(l.indexOf('share')>=0&&l.indexOf('change')<0)t=scT01(v,'market share');else return;
    if(t==null)return;if(k.closest('.mg-k2'))k.style.setProperty('--k',mgCol(Math.max(0,Math.min(1,t))));dvTone(k,t);});
};
var _scR=render;render=function(){_scR.apply(this,arguments);scLayout();};
setTimeout(scLayout,400);

var GCSO=window.__BMI.GCSO;var GCAL={'trichy':'tiruchirappalli','tiruchi':'tiruchirappalli','bhubaneswar':'khordha','guwahati':'kamrup metropolitan','guwhati':'kamrup metropolitan','bangalore':'bengaluru urban','bengaluru':'bengaluru urban','siliguri':'darjeeling','vashi':'thane','visakhapatnam':'visakhapatnam','vishapatnam':'visakhapatnam','anakapalle':'visakhapatnam','vijayawada':'krishna','shillong':'east khasi hills','agartala':'west tripura','panvel':'raigad','penvel':'raigad','nawanshahr':'shahid bhagat singh nagar','haldwani':'nainital','porvorim':'north goa','mangalore':'dakshina kannada','bellary':'ballari','vijaypur':'vijayapura','mysore':'mysuru','kamrej':'surat','ankleshwar':'bharuch','bhuj':'kutch','sarkhej':'ahmedabad','baroda':'vadodara','gothda':'panchmahal','chennai':'thiruvallur','kolathur':'thiruvallur','feroke':'kozhikode','alapuzha':'alappuzha','alathur':'palakkad','manguli':'cuttack','pahala':'khordha','charkhi dadri':'charkhi dadri','nizambad':'nizamabad','abdullapurmet':'ranga reddy','abdullapurmer':'ranga reddy','perumugai':'vellore','rajapalayam':'virudhunagar','sahakara nagar':'bengaluru urban','yelahanka':'bengaluru urban','mairwa':'siwan','digha':'patna','nehru place':'delhi','south delhi':'delhi','ghogomali':'darjeeling','banderdewa':'papum pare','signrauli':'singrauli','sirmour':'sirmaur','nahan':'sirmaur'};var GCSA={'maharastra':'maharashtra','uttrakhand':'uttarakhand','u p':'uttar pradesh','madhay pradesh':'madhya pradesh','h p':'himachal pradesh','mp':'madhya pradesh','madhay pradesh':'madhya pradesh','tamilnadu':'tamil nadu'};
// ---------- score card columns ----------
var gcC={a:null,m:null,so:null};
function gcDist(){
  if(gcC.a===A&&gcC.m)return gcC.m;var m=new Map();
  for(var i=0;i<N;i++){if(!passGeo(i,'rto'))continue;var o=i*F;if(R[o+FY]!==S.fy||!S.months.has(R[o+MO]))continue;
    var k=dvKey(dims.state[R[o+ST]],dims.district[R[o+DI]]),x=m.get(k);if(!x){x={s:0,t:0};m.set(k,x);}x.t+=R[o+Q];if(R[o+CO]===BULL)x.s+=R[o+Q];}
  gcC.a=A;gcC.m=m;return m;
}
function gcMet(key){
  var g=typeof tgOf==='function'?tgOf(key):null,x=gcDist().get(key);if(!g||!x)return null;
  var vis=x.s+g.l;return {vis:vis,cov:x.t>0?vis/x.t:null,conv:vis>0?x.s/vis:null};
}
function gcTint(v,lim){if(v==null||!isFinite(v))return '';var t=Math.max(0,Math.min(1,(v*100-lim[0])/(lim[1]-lim[0])));return 'background:color-mix(in srgb,'+mgCol(t)+' 22%,transparent);font-weight:700';}
function gcPct(v){return v==null||!isFinite(v)?'—':(v*100).toFixed(1)+'%';}
function gcCols(){
  var f=function(r,p){var x=gcMet(r.key);return x?x[p]:null;};
  return [
    {k:'gcVis',h:'Deal visibility (district)',sv:function(r){return f(r,'vis');},f:function(r){var v=f(r,'vis');return v==null?'—':fmt(v);},csv:function(r){var v=f(r,'vis');return v==null?'':v;},st:function(r){return gcTint(f(r,'cov'),SC_LIM.coverage);}},
    {k:'gcCov',h:'Coverage (district)',sv:function(r){return f(r,'cov');},f:function(r){return gcPct(f(r,'cov'));},csv:function(r){return gcPct(f(r,'cov'));},st:function(r){return gcTint(f(r,'cov'),SC_LIM.coverage);}},
    {k:'gcConv',h:'Conversion (district)',sv:function(r){return f(r,'conv');},f:function(r){return gcPct(f(r,'conv'));},csv:function(r){return gcPct(f(r,'conv'));},st:function(r){return gcTint(f(r,'conv'),SC_LIM.conversion);}}];
}
// ---------- outlet available (dealer details sheet) ----------
function gcNm(s){return String(s||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();}
function gcSq(s){return gcNm(s).replace(/\b(pvt|private|ltd|limited|llp|m s)\b/g,'').replace(/ /g,'');}
function gcOutIdx(){
  if(gcC.so)return gcC.so;
  var dist=new Map();dims.district.forEach(function(d){var k=gcNm(d);if(k)dist.set(k,dKey(d));});
  var out=[];
  (GCSO.rows||[]).forEach(function(row){
    var di='',a=' '+gcNm(row.a)+' ';
    if(row.di){var n=gcNm(row.di);di=dist.get(n)||dist.get(GCAL[n])||dKey(GCAL[n]||n);}
    else{var best=-1,len=0;var see=function(word,target){if(word.length<4)return;var i=a.lastIndexOf(' '+word+' ');if(i<0||!dist.has(target))return;var end=i+word.length;if(end>best||(end===best&&word.length>len)){best=end;len=word.length;di=dist.get(target);}};
      dist.forEach(function(v,k){see(k,k);});Object.keys(GCAL).forEach(function(k){see(k,GCAL[k]);});}
    var st=row.st?gcNm(GCSA[gcNm(row.st)]||row.st):'';
    if(di)out.push({d:gcSq(row.d),di:di,st:st?stKey(st):'',t:row.t});
  });
  gcC.so=out;return out;
}
function gcOutlets(r){
  var p=String(r.key).split('|'),dl=gcSq(r.dl),c={S:0,O:0,n:0};if(!dl)return c;
  gcOutIdx().forEach(function(x){if(x.di!==p[1]||(x.st&&x.st!==p[0]))return;if(!x.d||(x.d!==dl&&x.d.indexOf(dl)!==0&&dl.indexOf(x.d)!==0))return;c.n++;if(x.t)c[x.t]++;});
  return c;
}
function gcOutText(r){
  if(GCSO.status!=='ok')return 'Sheet not read';var c=gcOutlets(r);if(!c.n)return 'None';
  var t=[];if(c.S)t.push('Showroom '+c.S);if(c.O)t.push('Outlet '+c.O);var u=c.n-c.S-c.O;if(u)t.push('Location '+u);return t.join(', ');
}
var _gcTb=table;
table=function(el,cols,rows,opt){
  if(el&&el.id==='tb_rto2'&&!cols.some(function(c){return c.k==='gcVis';})){
    cols=cols.map(function(c){return c.k!=='dv0'?c:{k:'dv0',h:'Outlet available',l:1,sv:function(r){return gcOutlets(r).n;},csv:function(r){return gcOutText(r);},
      f:function(r){var t=gcOutText(r);return GCSO.status!=='ok'?'<span class=flat>'+t+'</span>':t==='None'?'<span class="sc-tr n">&#10007; None</span>':'<span class="sc-tr y">&#10003; '+esc(t)+'</span>';}};});
    var at=cols.findIndex(function(c){return c.k==='dms';});cols.splice.apply(cols,[at>=0?at+1:cols.length,0].concat(gcCols()));
  }
  return _gcTb.call(this,el,cols,rows,opt);
};
// ---------- RTO-wise deal visibility / conversion / coverage on the territory map ----------
function gcRm(m){return m==='dv'||m==='cv'||m==='co';}
function gcRv(a,x,m){
  var g=x&&typeof tgOf==='function'?tgOf(x._k):null;if(!g||!(x.ci>0)||!a)return null;
  var vis=a.cb+g.l*(a.ci/x.ci);if(m==='dv')return vis;if(m==='cv')return vis>0?a.cb/vis:null;return a.ci>0?vis/a.ci:null;
}
function gcLive(x){return x.rtos.filter(function(r){return r.ci>0;});}
function gcRvs(xs,m){var v=[];xs.forEach(function(x){if(x)gcLive(x).forEach(function(r){var t=gcRv(r,x,m);if(t!=null)v.push(t);});});return v;}
function gcRf(v,m){return v==null?'no data':m==='dv'?(Math.round(v*10)/10).toString():(v*100).toFixed(1)+'%';}
function gcTipRows(grp,dk){
  var x=dk.get(grp[0].sk+'|'+dKey(grp[0].dn));if(!x)return '';var a={ci:0,cb:0};grp.forEach(function(r){a.ci+=r.ci;a.cb+=r.cb;});
  var e=gcLive(x).length>grp.length?' (est.)':'';
  return [['Deal visibility','dv'],['Conversion','cv'],['Coverage','co']].map(function(p){return '<tr><td>'+p[0]+e+'</td><td class=r>'+gcRf(gcRv(a,x,p[1]),p[1])+'</td></tr>';}).join('');
}
function gcRtoTable(lid,m,dk){
  var leg=$(lid);if(!leg)return;var id='gc_rt_'+lid,box=$(id);
  if(!gcRm(m)){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id=id;box.className='gc-rt';leg.parentNode.insertBefore(box,leg.nextSibling);}
  var rows=[],est=false;
  dk.forEach(function(x){var live=gcLive(x),g=typeof tgOf==='function'?tgOf(x._k):null;live.forEach(function(r){var e=live.length>1&&g&&g.l>0;if(e)est=true;
    rows.push({r:r,x:x,e:e,l:g?g.l*(x.ci>0?r.ci/x.ci:0):null,dv:gcRv(r,x,'dv'),cv:gcRv(r,x,'cv'),co:gcRv(r,x,'co')});});});
  rows.sort(function(a,b){return b.r.ci-a.r.ci;});
  var c=function(k){return k===m?' class="r gc-on"':' class=r';};
  var num=function(v){return v==null?'—':(Math.round(v*10)/10).toString();};
  box.innerHTML='<table><thead><tr><th>RTO</th><th>District</th><th class=r>Industry</th><th class=r>BULL</th><th class=r>Knowingly lost</th><th'+c('dv')+'>Deal visibility</th><th'+c('cv')+'>Conversion</th><th'+c('co')+'>Coverage</th></tr></thead><tbody>'
    +rows.map(function(o){return '<tr><td>'+esc(o.r.rn)+(o.e?' <span class=gc-est>est.</span>':'')+'</td><td>'+esc(o.x.name)+'</td><td class=r>'+fmt(o.r.ci)+'</td><td class=r>'+fmt(o.r.cb)+'</td><td class=r>'+num(o.l)+'</td><td'+c('dv')+'>'+num(o.dv)+'</td><td'+c('cv')+'>'+gcPct(o.cv)+'</td><td'+c('co')+'>'+gcPct(o.co)+'</td></tr>';}).join('')
    +'</tbody></table>'+(est?'<div class=cs>est. = the district knowingly-lost figure is shared between its RTOs in proportion to industry volume. It is an estimate, not a recorded RTO figure.</div>':'');
}
// ---------- Activity list box ----------
function gcActivity(){
  var host=$('bs_kpi');if(!host||host.querySelector('[data-act]'))return;
  host.insertAdjacentHTML('beforeend','<div class=sc-k data-act=1><i>Activity list</i><b>—</b><span>activity data not provided yet</span></div>');
}
var _gcKt=dvKpiTone;dvKpiTone=function(){gcActivity();_gcKt.apply(this,arguments);};
// ---------- graphs after the heatmap ----------
function gcPlan(){
  var D=S.bsLast||bsBuild(),plan=new Array(12).fill(0),act=new Array(12).fill(0),ids=new Set(),names=[];
  D.rows.forEach(function(r){var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));var sd=bsMatch(r.k,keys);if(!sd)return;ids.add(r.k);names.push(r.n);for(var m=0;m<12;m++)plan[m]+=(+sd[3][m]||0);});
  for(var i=0;i<N;i++){var o=i*F;if(R[o+FY]===S.fy&&R[o+CO]===BULL&&ids.has(R[o+DL]))act[R[o+MO]]+=R[o+Q];}
  return {plan:plan,act:act,names:names,total:D.rows.length};
}
function gcPlanSvg(P){
  var W=900,H=280,l=44,r=16,t=18,b=30,iw=W-l-r,ih=H-t-b,av=availMonths(S.fy),last=av.length?av[av.length-1]:-1;
  var cp=[],ca=[],sp=0,sa=0;for(var m=0;m<12;m++){sp+=P.plan[m];cp.push(sp);if(m<=last){sa+=P.act[m];ca.push(sa);}}
  var max=Math.max(1,sp,sa)*1.1,x=function(m){return l+iw*(m+0.5)/12;},y=function(v){return t+ih-v/max*ih;},h='';
  for(var g=0;g<=4;g++){var v=max*g/4;h+='<line x1='+l+' x2='+(W-r)+' y1='+y(v)+' y2='+y(v)+' class=dp-grid /><text x='+(l-6)+' y='+(y(v)+3)+' text-anchor=end class=dp-ax>'+Math.round(v)+'</text>';}
  for(var k=0;k<12;k++)h+='<text x='+x(k)+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+ML[k]+'</text>';
  var line=function(a,col,dash){return '<polyline fill=none stroke="'+col+'" stroke-width=2.5 '+(dash?'stroke-dasharray="6 4" ':'')+'points="'+a.map(function(v,i){return x(i)+','+y(v);}).join(' ')+'" />';};
  h+=line(cp,'#64748b',true)+line(ca,'#047857');
  cp.forEach(function(v,i){h+='<circle cx='+x(i)+' cy='+y(v)+' r=3 fill="#64748b"><title>'+ML[i]+': plan to date '+Math.round(v)+'</title></circle><text x='+x(i)+' y='+(y(v)-8)+' text-anchor=middle class=dp-ax>'+Math.round(v)+'</text>';});
  ca.forEach(function(v,i){h+='<circle cx='+x(i)+' cy='+y(v)+' r=4 fill="#047857"><title>'+ML[i]+': actual to date '+v+' (plan '+Math.round(cp[i])+')</title></circle><text x='+x(i)+' y='+(y(v)+17)+' text-anchor=middle class=dp-vl style="fill:#047857">'+v+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="Target plan and actual, cumulative">'+h+'</svg>';
}
function gcDealer(){
  var D=S.bsLast||bsBuild();if(S.geo.dealer>=0)return S.geo.dealer;
  if(dvS.k!=null&&D.rows.some(function(r){return r.k===dvS.k;}))return dvS.k;return D.rows.length?D.rows[0].k:null;
}
function gcGraphs(){
  try{
    var hm=$('tb_hm');if(!hm)return;var host=$('gc_graphs');
    if(!host){host=document.createElement('div');host.id='gc_graphs';var c=hm.closest('.card');c.parentNode.insertBefore(host,c.nextSibling);}
    var a;
    if(!(typeof tgFY==='function'&&tgFY()))a='<div class=gc-no>Targets are loaded for FY 2026-27 only.</div>';
    else{var P=gcPlan();a=P.names.length?'<div class=mv-leg><i style="background:#2563eb"></i>Plan (cumulative) <i style="background:#111827"></i>Last year actual (cumulative) <i style="background:#1e8e3e"></i>Actual, on or above plan <i style="background:#c62828"></i>Actual, below plan</div>'+gcPlanSvg(P)+'<div class=cs>'+(P.total>1?P.names.length+' of '+P.total+' dealers with a planning sheet. ':esc(P.names[0])+'. ')+'Whole dealer territory; month, district, RTO and DSE filters do not cut this graph.</div>':'<div class=gc-no>No planning sheet found for the dealers in view.</div>';}
    var k=gcDealer(),o=k!=null&&typeof dpOf==='function'?dpOf(k):null;
    var d=o?'<div class=cs>'+esc(dims.dealer[k])+' · left: last 6 months (month-end) · right: current month day-wise · target '+DPT+'%</div>'+dpCombo(o,900,280):'<div class=gc-no>'+(k!=null?'No DPMS data for '+esc(dims.dealer[k])+'.':'No dealer in the current selection.')+'</div>';
    var h='<div class=card><div class=chead><div><h3>Dealer target: plan vs actual (month on month, cumulative)</h3></div></div>'+a+'</div><div class=card><div class=chead><div><h3>DPMS score trend</h3></div></div>'+d+'</div>';
    if(host._h!==h){host._h=h;host.innerHTML=h;}
  }catch(e){console.error('graphs',e);}
}
var _gcMk=dvMark;dvMark=function(){_gcMk.apply(this,arguments);gcGraphs();};
var _gcR=render;render=function(){_gcR.apply(this,arguments);gcActivity();gcGraphs();};
setTimeout(function(){gcActivity();gcGraphs();},700);

var ACT=window.__BMI.ACT;
// ---------- Activity list (state planning sheets) ----------
var acOpen=false;
function acData(){
  var D=S.bsLast||bsBuild(),mo=tgMonths().slice().sort(function(a,b){return a-b;}),M=mo.map(function(m){return {m:m,t:0,a:0};}),list=[];
  D.rows.forEach(function(r){
    var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));var sd=bsMatch(r.k,keys);if(!sd)return;
    var x=ACT[sd[0]+'|'+sd[3].join(',')];if(!x)return;
    var o={n:r.n,t:0,a:0,at:0};
    mo.forEach(function(m,i){var t=+x[0][m]||0,a=+x[1][m]||0;M[i].t+=t;M[i].a+=a;o.t+=t;o.a+=a;if(t>0)o.at+=a;});
    list.push(o);
  });
  var T=0,A=0,AT=0;M.forEach(function(x){T+=x.t;A+=x.a;if(x.t>0)AT+=x.a;});
  return {M:M,list:list,T:T,A:A,pct:T>0?AT/T:null,none:M.filter(function(x){return x.t===0;}).map(function(x){return ML[x.m];}),total:D.rows.length};
}
function acPct(v){return v==null?'—':Math.round(v*100)+'%';}
function acList(d){
  var host=$('bs_kpi'),box=$('ac_list');
  if(!acOpen||!d){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id='ac_list';box.className='card';var leg=$('dv_kleg')||host;leg.parentNode.insertBefore(box,leg.nextSibling);}
  var tr=function(n,t,a,p){return '<tr><td>'+n+'</td><td class=r>'+fmt(t)+'</td><td class=r>'+fmt(a)+'</td><td class=r>'+acPct(p)+'</td></tr>';};
  var head=function(n){return '<table><thead><tr><th>'+n+'</th><th class=r>Target</th><th class=r>Done</th><th class=r>Achieved</th></tr></thead><tbody>';};
  box.innerHTML='<h3>Activity list</h3><div class=cs>Activity -T and Activity -A rows of the state planning sheets, selected months'+(d.none.length?'. No target entered for '+d.none.join(', ')+'; those months are left out of Achieved.':'.')+'</div><div class=ac-two><div>'
    +head('Month')+d.M.map(function(x){return tr(ML[x.m],x.t,x.a,x.t>0?x.a/x.t:null);}).join('')+'</tbody></table></div><div>'
    +head('Dealer')+d.list.sort(function(a,b){return b.a-a.a;}).map(function(o){return tr(esc(o.n),o.t,o.a,o.t>0?o.at/o.t:null);}).join('')+'</tbody></table></div></div>';
}
gcActivity=function(){
  try{
    var host=$('bs_kpi');if(!host)return;
    var el=host.querySelector('[data-act]');
    if(!el){host.insertAdjacentHTML('beforeend','<div class=sc-k data-act=1><i>Activity list</i><b></b><span></span></div>');el=host.querySelector('[data-act]');
      }
    var ok=typeof tgFY==='function'&&tgFY(),d=ok?acData():null,has=d&&d.list.length;
    el.querySelector('b').textContent=has?fmt(d.A):'—';
    el.querySelector('span').textContent=!ok?'activity is loaded for FY 2026-27 only':!has?'no activity rows for the dealers in view':'done · target '+fmt(d.T)+(d.pct!=null?' · '+Math.round(d.pct*100)+'% achieved':'')+(d.total>1?' · '+d.list.length+' of '+d.total+' dealer sheets':'')+'';
    dvTone(el,has&&d.pct!=null?(d.pct-0.7)/0.3:null);
    acList(has?d:null);
  }catch(e){console.error('activity',e);}
};
// cumulative activity plan vs actual, same style as the dealer target graph
function acCum(){
  var D=S.bsLast||bsBuild(),P=new Array(12).fill(0),Q=new Array(12).fill(0),n=0,name='';
  D.rows.forEach(function(r){var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));var sd=bsMatch(r.k,keys);if(!sd)return;var x=ACT[sd[0]+'|'+sd[3].join(',')];if(!x)return;n++;name=r.n;for(var m=0;m<12;m++){P[m]+=+x[0][m]||0;Q[m]+=+x[1][m]||0;}});
  return {P:P,Q:Q,n:n,name:name,total:D.rows.length};
}
function acSvg(d){
  var W=900,H=280,l=44,r=16,t=18,b=30,iw=W-l-r,ih=H-t-b,av=availMonths(S.fy),last=av.length?av[av.length-1]:-1;
  var cp=[],ca=[],sp=0,sa=0;for(var m=0;m<12;m++){sp+=d.P[m];cp.push(sp);if(m<=last){sa+=d.Q[m];ca.push(sa);}}
  var max=Math.max(1,sp,sa)*1.1,x=function(i){return l+iw*(i+0.5)/12;},y=function(v){return t+ih-v/max*ih;},h='';
  for(var g=0;g<=4;g++){var v=max*g/4;h+='<line x1='+l+' x2='+(W-r)+' y1='+y(v)+' y2='+y(v)+' class=dp-grid /><text x='+(l-6)+' y='+(y(v)+3)+' text-anchor=end class=dp-ax>'+Math.round(v)+'</text>';}
  for(var k=0;k<12;k++)h+='<text x='+x(k)+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+ML[k]+'</text>';
  var line=function(a,col,dash){return '<polyline fill=none stroke="'+col+'" stroke-width=2.5 '+(dash?'stroke-dasharray="6 4" ':'')+'points="'+a.map(function(v,i){return x(i)+','+y(v);}).join(' ')+'" />';};
  h+=line(cp,'#64748b',true)+line(ca,'#047857');
  cp.forEach(function(v,i){var up=i>=ca.length||v>=ca[i];h+='<circle cx='+x(i)+' cy='+y(v)+' r=3 fill="#64748b"><title>'+ML[i]+': activity plan to date '+v+'</title></circle><text x='+x(i)+' y='+(y(v)+(up?-8:17))+' text-anchor=middle class=dp-ax>'+v+'</text>';});
  ca.forEach(function(v,i){var up=v>cp[i];h+='<circle cx='+x(i)+' cy='+y(v)+' r=4 fill="#047857"><title>'+ML[i]+': activities done to date '+v+' (plan '+cp[i]+')</title></circle><text x='+x(i)+' y='+(y(v)+(up?-9:17))+' text-anchor=middle class=dp-vl style="fill:#047857">'+v+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="Activity plan and actual, cumulative">'+h+'</svg>';
}
function acGraph(){
  try{
    var g=$('gc_graphs');if(!g)return;var card=$('ac_graph');
    var body='<div class=gc-no>Activity is loaded for FY 2026-27 only.</div>';
    if(typeof tgFY==='function'&&tgFY()){var d=acCum(),none=ML.filter(function(m,i){return !d.P[i];});
      body=d.n?'<div class=gc-leg><span class=gc-p></span> Activity plan (cumulative) <span class=gc-a></span> Activities done (cumulative)</div>'+acSvg(d)+'<div class=cs>'+(d.total>1?d.n+' of '+d.total+' dealers with activity rows. ':esc(d.name)+'. ')+(none.length?'No activity target entered for '+none.join(', ')+'. ':'')+'Month, district, RTO and DSE filters do not cut this graph.</div>':'<div class=gc-no>No activity rows for the dealers in view.</div>';}
    var out='<div class=chead><div><h3>Activity: plan vs actual (month on month, cumulative)</h3></div></div>'+body;
    if(!card){card=document.createElement('div');card.id='ac_graph';card.className='card';}
    if(card.parentNode!==g)g.appendChild(card);
    if(card._h!==out){card._h=out;card.innerHTML=out;}
  }catch(e){console.error('activity graph',e);}
}
var _acG=gcGraphs;gcGraphs=function(){_acG.apply(this,arguments);acGraph();};
var _acKt=dvKpiTone;dvKpiTone=function(){_acKt.apply(this,arguments);gcActivity();};

var DSM=window.__BMI.DSM;
// ---------- Machines per DSE (state planning sheets + RTO registrations) ----------
var DSE_GOOD=60,msOpen=false;
function msSales(ids){var m=new Map();for(var i=0;i<N;i++){var o=i*F;if(R[o+FY]!==S.fy||!ids.has(R[o+DL]))continue;var a=m.get(R[o+DL]);if(!a){a=new Array(12).fill(0);m.set(R[o+DL],a);}a[R[o+MO]]+=R[o+Q];}return m;}
function msData(){
  var D=S.bsLast||bsBuild(),mo=tgMonths().slice().sort(function(a,b){return a-b;}),list=[],ids=new Set(),hit=[];
  D.rows.forEach(function(r){var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));var sd=bsMatch(r.k,keys);if(!sd)return;var x=DSM[sd[0]+'|'+sd[3].join(',')];if(!x)return;ids.add(r.k);hit.push({k:r.k,n:r.n,x:x,sd:sd});});
  var sales=msSales(ids),Q=0,RT=0,now=0,plan=0,req=0,sh=0;
  hit.forEach(function(h){
    var s=sales.get(h.k)||[],q=0,last=-1,mm=[];
    mo.forEach(function(m){if((+h.x[1][m]||0)>0){q+=s[m]||0;last=m;mm.push(m);}});
    if(!mm.length)return;
    var yr=h.sd[3].reduce(function(a,b){return a+(+b||0);},0),rate=12*q/mm.length;
    var o={k:h.k,n:h.n,q:q,mm:mm,rate:rate,req:msReq(rate),now:+h.x[1][last]||0,plan:+h.x[0][last]||0,need:yr>0?msReq(yr):null,m:last};
    o.short=Math.max(0,o.req-o.now);
    list.push(o);Q+=q;RT+=rate;now+=o.now;plan+=o.plan;req+=o.req;sh+=o.short;
  });
  return {list:list,q:Q,rate:RT,now:now,plan:plan,req:req,short:sh,total:D.rows.length,hit:hit,sales:sales};
}
function msReq(rate){return Math.ceil(rate/DSE_GOOD-1e-9);}
function msSpan(mm){var n=mm.length;if(n===1)return ML[mm[0]];return mm[n-1]-mm[0]===n-1?ML[mm[0]]+'–'+ML[mm[n-1]]:mm.map(function(m){return ML[m];}).join(', ');}
function msMark(short){return short>0?'<b class=ms-red>Short by '+short+'</b>':'<b class=ms-ok>No shortfall</b>';}
function msList(d){
  var box=$('ms_list');
  if(!msOpen||!d){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id='ms_list';box.className='card';var leg=$('dv_kleg')||$('bs_kpi');leg.parentNode.insertBefore(box,leg.nextSibling);}
  var rows=d.list.slice().sort(function(a,b){return b.short-a.short||b.req-a.req;});
  box.innerHTML='<h3>DSE required against DSE in place</h3><div class=cs>Rule: 1 DSE for every '+DSE_GOOD+' machines of industry volume a year. Yearly rate = industry registrations ÷ months counted × 12. DSE required is rounded up. <b class=ms-red>Red = fewer DSE in place than required.</b></div><div class=ms-wrap><table><thead><tr><th>Dealer</th><th class=r>Industry volume</th><th class=r>Yearly rate</th><th class=r>DSE required</th><th class=r>DSE in place</th><th>Status</th><th>How it is worked out</th><th class=r>DSE planned</th><th class=r>DSE required for annual target</th></tr></thead><tbody>'
    +rows.map(function(o){var n=o.mm.length;return '<tr><td>'+esc(o.n)+'</td><td class=r>'+fmt(o.q)+' <small>('+msSpan(o.mm)+')</small></td><td class=r>'+o.rate.toFixed(1)+'</td><td class=r><b>'+o.req+'</b></td><td class=r style="background:color-mix(in srgb,'+mgCol(o.short>0?0:1)+' '+(o.short>0?38:22)+'%,transparent);font-weight:700">'+o.now+' <small>('+ML[o.m]+')</small></td><td>'+msMark(o.short)+'</td><td class=ms-how>'+fmt(o.q)+' ÷ '+n+(n>1?' months':' month')+' × 12 = '+o.rate.toFixed(1)+' a year<br>'+o.rate.toFixed(1)+' ÷ '+DSE_GOOD+' = '+(o.rate/DSE_GOOD).toFixed(2)+', so '+o.req+' DSE</td><td class=r>'+o.plan+'</td><td class=r>'+(o.need==null?'—':o.need)+'</td></tr>';}).join('')+'</tbody></table></div>';
}
function msBox(){
  try{
    var host=$('bs_kpi');if(!host)return;
    var el=host.querySelector('[data-mps]');
    if(!el){host.insertAdjacentHTML('beforeend','<div class=sc-k data-mps=1><i>DSE in place / required</i><b></b><span></span></div>');el=host.querySelector('[data-mps]');
      }
    var ok=typeof tgFY==='function'&&tgFY(),d=ok?msData():null,has=d&&d.list.length;
    el.querySelector('b').textContent=has?fmt(d.now)+' / '+fmt(d.req):'—';
    el.querySelector('span').textContent=!ok?'DSE count is loaded for FY 2026-27 only':!has?'no DSE rows for the dealers in view':(d.short>0?'short by '+fmt(d.short)+' DSE':'no shortfall')+' · 1 DSE per '+DSE_GOOD+' industry machines · industry rate '+fmt(Math.round(d.rate))+' a year'+(d.total>1?' · '+d.list.length+' of '+d.total+' dealer sheets':'')+'';
    dvTone(el,has?(d.short>0?0:1):null);
    msList(has?d:null);
  }catch(e){console.error('DSE required',e);}
}
function msMonths(h,s){
  var cum=0,n=0;
  return availMonths(S.fy).map(function(m){var d=+h.x[1][m]||0,q=s[m]||0;if(!(d>0))return {m:m,d:0,q:q};cum+=q;n++;var rate=12*cum/n;return {m:m,d:d,q:q,cum:cum,rate:rate,req:msReq(rate)};});
}
function msSvg(B){
  var W=900,H=150,l=40,r=20,t=18,b=22,iw=W-l-r,ih=H-t-b;
  var max=Math.max(1,Math.max.apply(null,B.map(function(x){return Math.max(x.d,x.req||0);})))*1.25,y=function(v){return t+ih-v/max*ih;},o='';
  var step=Math.max(1,Math.ceil(max/5));for(var v=0;v<=max;v+=step)o+='<line x1='+l+' x2='+(W-r)+' y1='+y(v)+' y2='+y(v)+' class=dp-grid /><text x='+(l-5)+' y='+(y(v)+3)+' text-anchor=end class=dp-ax>'+v+'</text>';
  var slot=iw/Math.max(1,B.length),bw=Math.min(46,slot*0.5);
  B.forEach(function(x,i){var cx=l+slot*(i+0.5);
    if(x.d>0){o+='<rect x='+(cx-bw/2)+' y='+y(x.d)+' width='+bw+' height='+(t+ih-y(x.d))+' rx=3 fill="'+mgCol(x.d<x.req?0:1)+'"><title>'+ML[x.m]+': '+x.d+' DSE in place, '+x.req+' required</title></rect><text x='+cx+' y='+(t+ih-6)+' text-anchor=middle class=dp-vl style="fill:#fff">'+x.d+'</text>';
      o+='<line x1='+(cx-slot*0.4)+' x2='+(cx+slot*0.4)+' y1='+y(x.req)+' y2='+y(x.req)+' stroke="#0f172a" stroke-width=3 stroke-dasharray="7 4" /><text x='+cx+' y='+(y(x.req)-6)+' text-anchor=middle class=dp-ax style="font-weight:700">need '+x.req+'</text>';}
    else o+='<text x='+cx+' y='+(t+ih-5)+' text-anchor=middle class=dp-ax>no DSE entry</text>';
    o+='<text x='+cx+' y='+(H-7)+' text-anchor=middle class=dp-ax style="font-weight:700">'+ML[x.m]+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DSE in place and required by month">'+o+'</svg>';
}
function msTable(B){
  var row=function(name,f){return '<tr><td>'+name+'</td>'+B.map(function(x){return '<td class=r>'+f(x)+'</td>';}).join('')+'</tr>';},has=function(f){return function(x){return x.d>0?f(x):'—';};};
  return '<table><thead><tr><th>Month</th>'+B.map(function(x){return '<th class=r>'+ML[x.m]+'</th>';}).join('')+'</tr></thead><tbody>'
    +row('Industry volume in the month',function(x){return x.q;})
    +row('Industry volume to date',has(function(x){return x.cum;}))
    +row('Yearly rate',has(function(x){return x.rate.toFixed(0);}))
    +row('DSE required',has(function(x){return '<b>'+x.req+'</b>';}))
    +row('DSE in place',function(x){return x.d>0?x.d:'—';})
    +row('Short',has(function(x){return x.req>x.d?'<b class=ms-red>'+(x.req-x.d)+'</b>':'0';}))+'</tbody></table>';
}
function msGraph(){
  try{
    var g=$('gc_graphs');if(!g)return;var card=$('ms_graph');
    var k=gcDealer(),body='<div class=gc-no>Targets and DSE counts are loaded for FY 2026-27 only.</div>';
    if(typeof tgFY==='function'&&tgFY()){var d=msData(),h=d.hit.filter(function(x){return x.k===k;})[0];
      if(h){var B=msMonths(h,d.sales.get(k)||[]);body='<div class=cs>'+esc(h.n)+' · 1 DSE for every '+DSE_GOOD+' machines of industry volume a year · bar = DSE in place (red if short) · dashed line = DSE required at the yearly rate up to that month</div>'+msSvg(B)+'<div class=ms-tab>'+msTable(B)+'</div>';}
      else body='<div class=gc-no>'+(k!=null?'No DSE rows in the planning sheet for '+esc(dims.dealer[k])+'.':'No dealer in the current selection.')+'</div>';}
    var out='<div class=chead><div><h3>DSE required against DSE in place (month on month)</h3></div></div>'+body;
    if(!card){card=document.createElement('div');card.id='ms_graph';card.className='card';}
    if(card.parentNode!==g||g.firstChild!==card)g.insertBefore(card,g.firstChild);
    if(card._h!==out){card._h=out;card.innerHTML=out;}
  }catch(e){console.error('DSE required graph',e);}
}
var _msG=gcGraphs;gcGraphs=function(){_msG.apply(this,arguments);msGraph();};
var _msA=gcActivity;gcActivity=function(){_msA.apply(this,arguments);msBox();};


// ---------- compact tick / cross availability with name popup ----------
var AV_COLS=[['Outlet available','out'],['AM / TM','mgr'],['DSE available','dse'],['ASP','asp']];
var avSo=null;
function avOutRows(){
  if(avSo)return avSo;var all=GCSO.rows||[],keep=gcC.so;avSo=[];
  all.forEach(function(row){GCSO.rows=[row];gcC.so=null;var x=gcOutIdx()[0];if(x)avSo.push({x:x,row:row});});
  GCSO.rows=all;gcC.so=keep;return avSo;
}
function avMark(yes,label){return '<span class="av '+(yes==null?'u':yes?'y':'n')+'">'+(label?'<i>'+label+'</i>':'')+(yes==null?'–':yes?'✓':'✗')+'</span>';}
function avCell(type,st,di,dl){
  var key=dvKey(st,di),o=dvInfo([key]),t=dvText([key],true),h=dvHtml([key],true);
  if(type==='out'){
    if(GCSO.status!=='ok')return {m:avMark(null),p:'Showroom / outlet sheet not read.'};
    var p=String(key).split('|'),d=gcSq(dl);
    var hit=avOutRows().filter(function(e){var x=e.x;return d&&x.d&&x.di===p[1]&&(!x.st||x.st===p[0])&&(x.d===d||x.d.indexOf(d)===0||d.indexOf(x.d)===0);});
    return {m:avMark(hit.length>0),p:hit.length?hit.map(function(e){var k=e.row.t==='S'?'Showroom':e.row.t==='O'?'Outlet':'Location';return '<div><b>'+k+':</b> '+esc(e.row.d)+'<br><span class=av-sub>'+esc(e.row.a)+'</span></div>';}).join(''):'No showroom or outlet of '+esc(dl)+' in '+esc(di)+'.'};
  }
  if(type==='mgr'){
    var am=dvNames(o.am,dims.sh),tm=dvNames(o.tm,dims.tm);
    return {m:avMark(am.length>0,'AM')+avMark(tm.length>0,'TM'),p:'<div><b>AM:</b> '+(am.length?esc(am.join(', ')):'not available')+'</div><div><b>TM:</b> '+(tm.length?esc(tm.join(', ')):'not available')+'</div>'};
  }
  if(type==='dse'){
    var yes=t[2]!=='None';
    return {m:avMark(yes),p:yes?'<div><b>DSE:</b> '+esc(t[2].split('; ').join(', '))+'</div>':'No DSE listed for '+esc(di)+'.'};
  }
  if(typeof aspN!=='function'||typeof aspCell!=='function')return {m:avMark(null),p:'No ASP data.'};
  return {m:avMark(o.asp>0),p:'<div><b>ASP in '+esc(di)+':</b></div>'+h[3]};
}
var avTip=null,avOn=null;
function avHide(){if(avTip)avTip.style.display='none';avOn=null;}
function avShow(td){
  if(!avTip){avTip=document.createElement('div');avTip.id='av_pop';document.body.appendChild(avTip);}
  avOn=td;avTip.innerHTML='<div class=av-head>'+esc(td._avHead)+'</div>'+td._avPop;avTip.style.display='block';
  var r=td.getBoundingClientRect(),w=avTip.offsetWidth,ht=avTip.offsetHeight;
  var x=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)),y=r.bottom+6;if(y+ht>innerHeight-8)y=Math.max(8,r.top-ht-6);
  avTip.style.left=x+'px';avTip.style.top=y+'px';
}
function avApply(){
  var tb=$('tb_rto2');if(!tb)return;
  var th=[].map.call(tb.querySelectorAll('thead th'),function(t){return t.textContent.replace(/[▲▼\s]+$/,'').trim();});
  var iD=th.indexOf('District'),iS=th.indexOf('State'),iL=th.indexOf('Dealer'),iR=th.indexOf('RTO');if(iD<0||iS<0||iL<0)return;
  tb.querySelectorAll('tbody tr').forEach(function(tr){
    var c=tr.children;if(c.length!==th.length)return;
    AV_COLS.forEach(function(col){
      var i=th.indexOf(col[0]),td=i>=0?c[i]:null;if(!td||td.querySelector('.av'))return;
      try{var x=avCell(col[1],c[iS].textContent.trim(),c[iD].textContent.trim(),c[iL].textContent.trim());
        td.innerHTML=x.m;td._avPop=x.p;td._avHead=col[0]+' · '+(iR>=0?c[iR].textContent.replace(/^\d+\.\s*/,'').trim():'');td.classList.add('av-td');td.tabIndex=0;
        td.onmouseenter=function(){avShow(td);};td.onmouseleave=avHide;td.onfocus=function(){avShow(td);};td.onblur=avHide;
        td.onclick=function(e){e.stopPropagation();avShow(td);};
      }catch(e){console.error('availability mark',e);}
    });
  });
}
var _avT=table;table=function(el,cols,rows,opt){var r=_avT.apply(this,arguments);if(el&&el.id==='tb_rto2')avWatch();return r;};
var avObs=null;
function avWatch(){var tb=$('tb_rto2');if(!tb)return;if(!avObs){avObs=new MutationObserver(function(){avHide();avApply();});avObs.observe(tb,{childList:true,subtree:true});}avApply();}
document.addEventListener('click',avHide);window.addEventListener('scroll',avHide,true);
setTimeout(avWatch,500);


// ---------- colour and light/dark choice under the Theme button ----------
(function(){
  var btn=$('theme');if(!btn)return;var root=document.documentElement,menu=null;
  var COL=[['green','Green Teal','#047857'],['blue','Royal Blue','#1d4ed8']];
  function colour(){return root.getAttribute('data-colour')==='blue'?'blue':'green';}
  function setColour(c){if(c==='blue')root.setAttribute('data-colour','blue');else root.removeAttribute('data-colour');}
  try{setColour(localStorage.getItem('bmi-colour'));}catch(e){}
  function hide(){if(menu){menu.remove();menu=null;btn.setAttribute('aria-expanded','false');}}
  function item(kind,val,label,on,dot){return '<button type=button role=menuitemradio aria-checked='+on+' data-k='+kind+' data-v='+val+'>'+(dot?'<span class=th-dot style="background:'+dot+'"></span>':'')+'<span>'+label+'</span><b>'+(on?'✓':'')+'</b></button>';}
  function show(){
    var dark=root.dataset.theme==='dark';
    menu=document.createElement('div');menu.id='th_menu';menu.setAttribute('role','menu');
    menu.innerHTML='<i>Colour</i>'+COL.map(function(c){return item('colour',c[0],c[1],colour()===c[0],c[2]);}).join('')+'<i>Mode</i>'+item('mode','light','Light',!dark)+item('mode','dark','Dark',dark);
    document.body.appendChild(menu);btn.setAttribute('aria-expanded','true');
    var r=btn.getBoundingClientRect();menu.style.top=(r.bottom+6)+'px';menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,r.left))+'px';
    menu.onclick=function(e){
      e.stopPropagation();var b=e.target.closest('button');if(!b)return;var v=b.getAttribute('data-v');
      if(b.getAttribute('data-k')==='colour'){setColour(v);try{localStorage.setItem('bmi-colour',v);}catch(x){}}
      else{root.dataset.theme=v;try{localStorage.setItem('rto-theme',v);}catch(x){}}
      hide();render();
    };
  }
  btn.title='Choose colour and light or dark';btn.setAttribute('aria-haspopup','menu');
  btn.onclick=function(e){e.stopPropagation();if(menu)hide();else show();};
  document.addEventListener('click',hide);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hide();});
  window.addEventListener('scroll',hide,true);
})();


// ---------- BULL AI insights: 30 / 60 / 90 day RTO action plan ----------
var apState={key:'',d:null,ai:'',busy:false};
function apKey(){var k=gcDealer();return [k,S.fy,[...S.months].join('.'),periodLabel(),JSON.stringify(S.geo)].join('|');}
function apSplit(total,w){var s=w.reduce(function(a,b){return a+b;},0);if(!(s>0)||!(total>0))return w.map(function(){return 0;});var x=w.map(function(v){return total*v/s;}),o=x.map(Math.floor),left=total-o.reduce(function(a,b){return a+b;},0);x.map(function(v,i){return [v-o[i],i];}).sort(function(a,b){return b[0]-a[0];}).slice(0,left).forEach(function(p){o[p[1]]++;});return o;}
function apData(){
  var k=gcDealer();if(k==null)return null;var D=dpAiData(k);if(!D)return null;
  delete D.am;delete D.aam;delete D.tm;
  var P={name:D.dealer,D:D,k:k,tg:null,dse:null,act:null,dp:null,months:[]};
  var rows=(S.bsLast||bsBuild()).rows,r=rows.filter(function(x){return x.k===k;})[0],av=availMonths(S.fy),last=av.length?Math.max.apply(null,av):-1;
  var fyOk=typeof tgFY==='function'&&tgFY(),sd=null;
  if(r&&fyOk){var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));sd=bsMatch(r.k,keys);}
  for(var m=last+1;m<=Math.min(11,last+3);m++)if(last>=0)P.months.push(m);
  if(sd){
    var t=sd[3].map(function(v){return +v||0;}),annual=t.reduce(function(a,b){return a+b;},0),toDate=0,done=0;
    for(var i=0;i<=last;i++)toDate+=t[i];
    for(var j=0;j<N;j++){var o=j*F;if(R[o+FY]===S.fy&&R[o+CO]===BULL&&R[o+DL]===k&&R[o+MO]<=last)done+=R[o+Q];}
    if(annual>0)P.tg={annual:annual,toDate:toDate,done:done,balance:Math.max(0,annual-done),monthsLeft:11-last,next:P.months.map(function(m){return t[m];}),upTo:ML[last]};
    var key=sd[0]+'|'+sd[3].join(',');
    var x=typeof DSM!=='undefined'?DSM[key]:null;
    if(x){var q=0,n=0,now=0;for(var a=0;a<=last;a++)if((+x[1][a]||0)>0){n++;now=+x[1][a];for(var z=0;z<N;z++){var y=z*F;if(R[y+FY]===S.fy&&R[y+CO]===BULL&&R[y+DL]===k&&R[y+MO]===a)q+=R[y+Q];}}
      if(n){var rate=12*q/n;P.dse={required:msReq(rate),inPlace:now,yearlyRate:Math.round(rate)};}}
    var c=typeof ACT!=='undefined'?ACT[key]:null;
    if(c){var ap=0,ad=0;for(var b=0;b<=last;b++)if((+c[0][b]||0)>0){ap+=+c[0][b];ad+=+c[1][b]||0;}if(ap>0)P.act={planned:ap,done:ad,next:P.months.map(function(m){return +c[0][m]||0;})};}
  }
  var dp=typeof dpOf==='function'?dpOf(k):null;
  if(dp&&dp.last&&dp.last[3]!=null)P.dp={score:+dp.last[3],target:DPT,asOn:dpDate(dp.last[0])};
  var states=D.states||[];
  var has=function(type,district){var ok=null;states.forEach(function(st){try{var c=avCell(type,st,district,D.dealer);if(c.m.indexOf('av u')>=0)return;ok=ok||c.m.indexOf('av y')>=0;}catch(e){}});return ok;};
  var avg=D.totals.sharePct;
  P.rtos=D.rtos.filter(function(x){return x.industry>0;}).map(function(x){
    var type=x.whiteSpace?'White space':(x.changePp!=null&&x.changePp<0)?'Losing share':(avg!=null&&x.sharePct<avg)?'Below average':'Strong';
    return {rto:x.rto,district:x.district,industry:x.industry,bull:x.bull,share:x.sharePct,lyShare:x.lastYearSharePct,win:x.unitsToWin,rival:x.mainRival&&x.mainRival!=='—'?x.mainRival:null,type:type,outlet:has('out',x.district),dse:has('dse',x.district)};
  });
  var w=P.rtos.map(function(x){return x.industry;});
  P.split=P.tg?P.tg.next.map(function(v){return apSplit(v,w);}):null;
  return P;
}
function apActions(x){
  var vs=x.rival?' against '+esc(String(x.rival)):'';
  var A={
    'White space':['List contractors, hirers, farmers and financiers who buy backhoe loaders here; visit them and log every enquiry','Demonstrate the machine at busy work sites'+vs+'; hold one financier meet; follow up each enquiry weekly','Close the first orders; ask new owners for referrals; fix a local contact point'],
    'Losing share':['Visit last year’s BULL customers and lost enquiries; record why they chose another make','Give demonstrations'+vs+' to open enquiries; offer finance and exchange follow-up','Review share month by month; escalate pending deals to the area team'],
    'Below average':['Fix a weekly visit plan; refresh the enquiry and hot-prospect list','Demonstrations'+vs+' and financier follow-up for hot prospects','Convert pending enquiries; drop cold ones and add new prospects'],
    'Strong':['Protect the lead: visit existing owners and clear pending service calls','Owner meet and service camp; collect referrals','Follow up referrals and repeat or fleet purchases']
  }[x.type].slice();
  var gap=[];if(x.dse===false)gap.push('name a DSE for this district');if(x.outlet===false&&x.type!=='Strong')gap.push('plan a mobile demo or camp (no showroom or outlet)');
  if(gap.length)A[0]=gap.join('; ').replace(/^./,function(c){return c.toUpperCase();})+'. '+A[0];
  return A;
}
function apStand(P){
  var L=[],t=P.tg;
  if(t)L.push(['Sales target',t.done+' sold against '+t.toDate+' planned up to '+t.upTo+'. Balance '+t.balance+' of '+t.annual+' in '+t.monthsLeft+' months'+(t.monthsLeft>0?' = about '+Math.ceil(t.balance/t.monthsLeft)+' a month':'')+'.',t.done>=t.toDate]);
  if(P.dse)L.push(['DSE',P.dse.inPlace+' in place, '+P.dse.required+' required for the present rate of '+P.dse.yearlyRate+' machines a year.'+(P.dse.inPlace<P.dse.required?' Recruit '+(P.dse.required-P.dse.inPlace)+'.':''),P.dse.inPlace>=P.dse.required]);
  if(P.act)L.push(['Activities',P.act.done+' done against '+P.act.planned+' planned.',P.act.done>=P.act.planned]);
  if(P.dp)L.push(['DPMS',P.dp.score.toFixed(1)+'% against '+P.dp.target+'% target (as on '+P.dp.asOn+').',P.dp.score>=P.dp.target]);
  var ws=P.rtos.filter(function(x){return x.type==='White space';}),ls=P.rtos.filter(function(x){return x.type==='Losing share';});
  L.push(['Territory',ws.length+' RTOs with no BULL sale ('+ws.reduce(function(a,x){return a+x.industry;},0)+' industry units); '+ls.length+' RTOs losing share.',ws.length+ls.length===0]);
  return L;
}
function apTable(P){
  var mn=function(i){return P.months[i]!=null?ML[P.months[i]]:'';},head=['Days 1–30','Days 31–60','Days 61–90'].map(function(h,i){return '<th>'+h+(mn(i)?' ('+mn(i)+')':'')+'</th>';}).join('');
  var top=P.rtos.slice(0,10);
  var body=top.map(function(x,n){var A=apActions(x);return '<tr><td><b>'+(n+1)+'. '+esc(x.rto)+'</b><br><span class="ap-tag ap-'+x.type.charAt(0)+'">'+x.type+'</span><br><small>Industry '+x.industry+' · BULL '+x.bull+' · share '+(x.share==null?'—':x.share+'%')+(x.lyShare!=null?' (LY '+x.lyShare+'%)':'')+'<br>To win '+x.win+(x.rival?' · rival '+esc(String(x.rival)):'')+'</small></td>'
    +A.map(function(a,i){var u=P.split&&P.split[i]?P.split[i][n]:null;return '<td>'+(u!=null?'<b class=ap-u>Target '+u+'</b><br>':'')+a+'</td>';}).join('')+'</tr>';}).join('');
  var tot='';
  if(P.split){var rest=P.split.map(function(s){return s.slice(10).reduce(function(a,b){return a+b;},0);});
    if(P.rtos.length>10)tot+='<tr><td>Other '+(P.rtos.length-10)+' RTOs</td>'+[0,1,2].map(function(i){return '<td>'+(rest[i]!=null?'Target '+rest[i]:'')+'</td>';}).join('')+'</tr>';
    tot+='<tr class=ap-tot><td>Planning-sheet target</td>'+[0,1,2].map(function(i){return '<td>'+(P.tg.next[i]!=null?P.tg.next[i]+' machines':'')+'</td>';}).join('')+'</tr>';}
  return '<div class=ap-wrap><table><thead><tr><th>RTO (largest gap first)</th>'+head+'</tr></thead><tbody>'+body+tot+'</tbody></table></div><div class=cs>'+(P.split?'RTO targets are a suggested split of the monthly planning-sheet target in proportion to RTO industry (an estimate, not an approved target). ':'No planning-sheet target found, so no unit targets are shown. ')+'Actions are suggestions from fixed rules.</div>';
}
function apText(t){return t.split(/\n/).map(function(l){l=l.trim();if(!l)return '';return /:$/.test(l)&&l.length<80?'<h4>'+esc(l.slice(0,-1))+'</h4>':'<p>'+esc(l)+'</p>';}).join('');}
function apDraw(){
  var c=$('ai_plan');if(!c)return;var P=apState.d,k=gcDealer(),name=k!=null?dims.dealer[k]:null;
  var stale=P&&apState.key!==apKey();
  var h='<div class=chead><div><h3>BULL AI insights · what to do next</h3><div class=cs>'+(name?'RTO-wise action plan for '+esc(name)+' for the next 30, 60 and 90 days. Select a dealer in the filter to change.':'No dealer in the current selection.')+'</div></div><div class=tools><button type=button class="btn primary" id=ap_go'+(name&&!apState.busy?'':' disabled')+'>'+(apState.busy?'Preparing…':P&&!stale?'Refresh insights':'Get BULL AI insights')+'</button>'+(P&&!stale?'<button type=button class=btn id=ap_copy>Copy</button>':'')+'</div></div>';
  if(stale)h+='<div class=gc-no>The filters have changed. Click the button for a new plan.</div>';
  else if(P){
    h+='<h4 class=ap-h>Where you stand</h4><div class=ap-stand>'+apStand(P).map(function(s){return '<div class="'+(s[2]?'ok':'bad')+'"><b>'+s[0]+'</b>'+esc(s[1])+'</div>';}).join('')+'</div>';
    h+='<h4 class=ap-h>RTO-wise attack plan</h4>'+apTable(P);
    h+='<h4 class=ap-h>Written plan from BULL AI</h4><div class=ap-ai>'+(apState.busy?'<p>BULL AI is writing the plan. This takes about 30 seconds.</p>':apState.ai)+'</div><div class=cs>AI text can be wrong. Check the figures against the tables above before acting.</div>';
  }
  c.innerHTML=h;
  $('ap_go').onclick=apRun;
  var cp=$('ap_copy');if(cp)cp.onclick=function(){var t=[...c.querySelectorAll('.ap-stand>div,.ap-wrap tr,.ap-ai p,.ap-ai h4')].map(function(e){return e.innerText.replace(/\s*\n\s*/g,' | ');}).join('\n');navigator.clipboard&&navigator.clipboard.writeText(t);cp.textContent='Copied';};
}
function apRun(){
  var P=apData();if(!P)return;var key=apKey();
  apState={key:key,d:P,ai:'',busy:true};apDraw();
  try{if(typeof bmiLog==='function')bmiLog('BULL AI insights',P.name);}catch(e){}
  var D=Object.assign({},P.D,{mode:'plan',rtos:P.rtos.slice(0,15),targets:P.tg,nextMonths:P.months.map(function(m){return ML[m];}),dse:P.dse,activities:P.act,dpms:P.dp,
    definitions:'win = RTO industry units minus BULL units. type: White space = industry but no BULL sale; Losing share = share below last year; Below average = share below dealer average. outlet/dse = whether the dealer has a showroom or outlet / a DSE in that district (null = unknown). targets = planning-sheet sales target; next = target for nextMonths. dse.required = 1 DSE per 30 BULL machines a year.',
    limits:'Registration, planning-sheet and DPMS data only. No price, scheme, stock or enquiry data.'});
  var done=function(t){if(apState.key!==key)return;apState.busy=false;apState.ai=t;apDraw();};
  fetch('/api/page-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(D)}).then(function(r){return r.json();}).then(function(j){done(j&&j.ok&&j.text?apText(j.text):'<p>BULL AI could not write the plan just now. The tables above are complete. Try again after a minute.</p>');}).catch(function(){done('<p>BULL AI could not be reached. The tables above are complete. Try again after a minute.</p>');});
}
function apCard(){
  try{var g=$('gc_graphs');if(!g)return;var c=$('ai_plan');
    if(!c){c=document.createElement('div');c.id='ai_plan';c.className='card';g.parentNode.insertBefore(c,g.nextSibling);}
    var sig=apKey()+'|'+apState.key+'|'+apState.busy;if(c._sig!==sig){c._sig=sig;apDraw();}
  }catch(e){console.error('AI insights',e);}
}
var _apG=gcGraphs;gcGraphs=function(){_apG.apply(this,arguments);apCard();};

var MVD=true;
// ---------- monthly target view, DPMS monthly line, overview graphs for dealers ----------
var mvMode='cum';
function mvAxis(W,H,l,r,t,b,max){var h='',ih=H-t-b;for(var g=0;g<=4;g++){var v=max*g/4,y=t+ih-v/max*ih;h+='<line x1='+l+' x2='+(W-r)+' y1='+y+' y2='+y+' class=dp-grid /><text x='+(l-6)+' y='+(y+3)+' text-anchor=end class=dp-ax>'+Math.round(v)+'</text>';}return h;}
function mvMonthSvg(P){
  var W=900,H=280,l=44,r=16,t=18,b=30,iw=W-l-r,ih=H-t-b,av=availMonths(S.fy),last=av.length?Math.max.apply(null,av):-1;
  var max=Math.max(1,Math.max.apply(null,P.plan),Math.max.apply(null,P.act))*1.18,y=function(v){return t+ih-v/max*ih;},slot=iw/12,bw=slot*0.34,h=mvAxis(W,H,l,r,t,b,max);
  var bar=function(x,v,col,tip){return '<rect x='+x+' y='+y(v)+' width='+bw+' height='+Math.max(1,t+ih-y(v))+' rx=3 fill="'+col+'"><title>'+tip+'</title></rect><text x='+(x+bw/2)+' y='+(y(v)-5)+' text-anchor=middle class=dp-vl style="font-size:11px">'+Math.round(v)+'</text>';};
  for(var m=0;m<12;m++){var c=l+slot*(m+0.5),p=P.plan[m],a=P.act[m],done=m<=last;
    h+=bar(done?c-bw-1:c-bw/2,p,'#94a3b8',ML[m]+': plan '+Math.round(p));
    if(done)h+=bar(c+1,a,a>=p?'#1e8e3e':'#c62828',ML[m]+': actual '+a+' against plan '+Math.round(p));
    h+='<text x='+c+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+ML[m]+'</text>';}
  return '<div class=mv-leg><i style="background:#94a3b8"></i>Plan <i style="background:#1e8e3e"></i>Actual, plan met <i style="background:#c62828"></i>Actual, below plan</div><svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="Target plan and actual by month">'+h+'</svg><div class=cs>Figures for each month by itself. Whole dealer territory; month, district, RTO and DSE filters do not cut this graph.</div>';
}
function mvTarget(card){
  var head=card.querySelector('.chead'),title=head&&head.querySelector('h3');if(!head)return;
  if(title)title.textContent='Dealer target: plan vs actual';
  var ok=typeof tgFY==='function'&&tgFY(),P=ok?gcPlan():null,has=!!(P&&P.names.length);
  var tabs=head.querySelector('.mv-tabs');
  if(!tabs&&has){tabs=document.createElement('div');tabs.className='seg mv-tabs';tabs.innerHTML='<button type=button data-v=cum>Cumulative</button><button type=button data-v=mon>Monthly</button>';head.appendChild(tabs);
    tabs.onclick=function(e){var b=e.target.closest('button');if(!b)return;mvMode=b.dataset.v;mvTarget(card);};}
  var cum=card.querySelector('.mv-cum'),mon=card.querySelector('.mv-mon');
  if(!cum){cum=document.createElement('div');cum.className='mv-cum';while(head.nextSibling)cum.appendChild(head.nextSibling);card.appendChild(cum);mon=document.createElement('div');mon.className='mv-mon';card.appendChild(mon);}
  if(!has){cum.style.display='';mon.style.display='none';return;}
  if(tabs)[...tabs.children].forEach(function(b){b.classList.toggle('on',b.dataset.v===mvMode);});
  cum.style.display=mvMode==='cum'?'':'none';mon.style.display=mvMode==='mon'?'':'none';
  var h=mvMonthSvg(P);if(mon._h!==h){mon._h=h;mon.innerHTML=h;}
}
function mvDpSvg(o){
  var W=900,H=280,l=44,r=30,t=22,b=34,iw=W-l-r,ih=H-t-b,ms=DP.months||[];
  var pts=ms.map(function(m,i){var x=o.m[i]||[];return {m:m,v:x[2],bk:x[0],cl:x[1],cur:false};});
  var D=(o.days||[]).filter(function(d){return d[3]!=null;}),z=D.length?D[D.length-1]:null;
  if(DP.cur)pts.push({m:DP.cur,v:z?z[3]:null,bk:z?z[1]:null,cl:z?z[2]:null,cur:true,d:z?z[0]:null});
  var slot=iw/Math.max(1,pts.length),x=function(i){return l+slot*(i+0.5);},y=function(v){return t+ih-Math.max(0,Math.min(100,v))/100*ih;},h=mvAxis(W,H,l,r,t,b,100);
  h+='<line x1='+l+' x2='+(W-r)+' y1='+y(DPT)+' y2='+y(DPT)+' class=dp-tg /><text x='+(W-r)+' y='+(y(DPT)-5)+' text-anchor=end class=dp-ax>target '+DPT+'%</text>';
  var seg=[],lines='';var flush=function(){if(seg.length>1)lines+='<polyline fill=none stroke="#047857" stroke-width=2.5 points="'+seg.join(' ')+'" />';seg=[];};
  pts.forEach(function(p,i){if(p.v==null)flush();else seg.push(x(i)+','+y(p.v));});flush();h+=lines;
  pts.forEach(function(p,i){
    if(p.v!=null)h+='<circle cx='+x(i)+' cy='+y(p.v)+' r=5 fill='+dpBand(p.v)+'><title>'+dpMon(p.m)+(p.cur?' so far (as on '+dpDate(p.d)+')':' month-end')+': DPMS '+dpFmt(p.v)+(p.bk!=null?' · closed '+(p.cl||0)+' / booked '+p.bk:'')+'</title></circle><text x='+x(i)+' y='+(y(p.v)+19)+' text-anchor=middle class=dp-vl style="font-size:12px">'+Math.round(p.v)+'%</text>';
    else h+='<text x='+x(i)+' y='+(t+ih-6)+' text-anchor=middle class=dp-ax>no calls</text>';
    h+='<text x='+x(i)+' y='+(H-16)+' text-anchor=middle class=dp-ax style="font-weight:700">'+dpMon(p.m)+'</text>'+(p.cur?'<text x='+x(i)+' y='+(H-4)+' text-anchor=middle class=dp-ax>so far</text>':'');});
  return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="DPMS score by month">'+h+'</svg>';
}
function mvDpms(card){
  var k=gcDealer(),o=k!=null&&typeof dpOf==='function'?dpOf(k):null;if(!o)return;
  var head=card.querySelector('.chead');if(!head)return;
  var body=card.querySelector('.mv-dp');
  if(!body){while(head.nextSibling)head.nextSibling.remove();body=document.createElement('div');body.className='mv-dp';card.appendChild(body);}
  var h='<div class=cs>'+esc(dims.dealer[k])+' · monthly score (month-end; current month so far) · target '+DPT+'%</div>'+mvDpSvg(o);
  if(body._h!==h){body._h=h;body.innerHTML=h;}
}
function mvOverview(){
  if(!MVD||$('ov_graphs'))return;var g=$('gc_graphs');if(!g)return;
  var card=function(id){var e=$(id);return e?e.closest('.card'):null;};
  var a=card('c_ov_ms'),b=card('c_tr_share'),c=card('c_tr_idx'),d=card('tb_mx');if(!a||!b||!c||!d)return;
  var box=document.createElement('div');box.id='ov_graphs';var two=document.createElement('div');two.className='grid g2';two.appendChild(b);two.appendChild(c);
  a.id='sh_graph';box.appendChild(a);box.appendChild(two);box.appendChild(d);g.parentNode.insertBefore(box,$('ai_plan')||g.nextSibling);
  var fit=function(){try{Object.values(CH).forEach(function(x){x.resize();});}catch(e){}};setTimeout(fit,80);setTimeout(fit,900);
}
var _mvG=gcGraphs;gcGraphs=function(){_mvG.apply(this,arguments);
  try{var g=$('gc_graphs');if(!g)return;var cards=[...g.children].filter(function(e){return e.classList.contains('card')&&e.id!=='ac_graph'&&e.id!=='ms_graph'&&e.id!=='sh_graph';});
    if(cards[0])mvTarget(cards[0]);if(cards[1])mvDpms(cards[1]);mvOverview();
  }catch(e){console.error('monthly views',e);}
};
// BULL AI insights correction: an RTO with BULL sales last year and none now is 'Lost share', not only white space.
if(typeof apData==='function'){
  var _mvD=apData;apData=function(){var P=_mvD.apply(this,arguments);if(P)P.rtos.forEach(function(x){if(x.type==='White space'&&x.lyShare>0)x.type='Lost share';});return P;};
  var _mvA=apActions;apActions=function(x){if(x.type!=='Lost share')return _mvA(x);
    var vs=x.rival?' against '+esc(String(x.rival)):'';
    var A=['Visit last year’s BULL customers and lost enquiries here; record why there is no BULL sale this year','Give demonstrations'+vs+' to open enquiries; hold one financier meet','Close the first win-back orders; review every pending enquiry with the area team'];
    var gap=[];if(x.dse===false)gap.push('name a DSE for this district');if(x.outlet===false)gap.push('plan a mobile demo or camp (no showroom or outlet)');
    if(gap.length)A[0]=gap.join('; ').replace(/^./,function(c){return c.toUpperCase();})+'. '+A[0];
    return A;};
  var _mvS=apStand;apStand=function(P){var L=_mvS(P);
    var no=P.rtos.filter(function(x){return !(x.bull>0);}),lost=P.rtos.filter(function(x){return x.type==='Lost share';}),dn=lost.length+P.rtos.filter(function(x){return x.type==='Losing share';}).length;
    var t=no.length+' RTOs with no BULL sale ('+no.reduce(function(a,x){return a+x.industry;},0)+' industry units); '+dn+' RTOs lost share against last year'+(lost.length?', of which '+lost.length+' had BULL sales last year and none now ('+lost.slice(0,4).map(function(x){return x.rto;}).join(', ')+(lost.length>4?' and others':'')+')':'')+'.';
    L[L.length-1]=['Territory',t,no.length+dn===0];return L;};
}


// ---------- service boxes in yellow, new box order ----------
var SVO=[/total industry/i,/^sales/i,/lost to comp/i,/deal visib/i,/conversion/i,/market share/i,/^coverage/i,/not covered/i,/activity/i,/^dse/i,/rto coverage/i,/dpms/i,/machine population/i,/service technician/i];
function svBoxes(){
  var host=$('bs_kpi');if(!host||!host.children.length)return;
  var wrap=$('sv_wrap');
  if(!wrap){wrap=document.createElement('div');wrap.id='sv_wrap';wrap.innerHTML='<em>SERVICE</em>';wrap.style.order=12;host.appendChild(wrap);}
  [['sv_pop','BULL machine population'],['sv_tec','Service technicians available']].forEach(function(p){
    if(!$(p[0])){var d=document.createElement('div');d.id=p[0];d.className='sc-k';d.innerHTML='<i>'+p[1]+'</i><b>—</b><span>service sheet not connected yet</span>';wrap.appendChild(d);}});
  [].slice.call(host.children).concat([].slice.call(wrap.children)).forEach(function(c){
    if(c===wrap||c.tagName==='EM')return;
    var h=c.querySelector('i'),t=(h?h.textContent:c.textContent).trim();
    for(var i=0;i<SVO.length;i++)if(SVO[i].test(t)){c.style.order=i+1;if(i>=11&&c.parentNode!==wrap)wrap.appendChild(c);return;}
    c.style.order=40;});
}
var _svH=$('bs_kpi');
if(_svH){new MutationObserver(svBoxes).observe(_svH,{childList:true});}
var _svR=render;render=function(){_svR.apply(this,arguments);svBoxes();};
setTimeout(svBoxes,900);setTimeout(svBoxes,2500);

const SVC=window.__BMI.SVC;
// ---------- service data: boxes and map views ----------
var _svSq=function(s){return String(s||'').toLowerCase().replace(/&/g,' and ').replace(/\bm\s*\/\s*s\.?/g,' ').replace(/[^a-z0-9]+/g,' ').replace(/\b(pvt|private|privtae|ltd|limited|llp|and|the|co|company|firm|unit|bull)\b/g,' ').replace(/\s+/g,'');};
var _svI=null;
function svOf(k){var n=dims.dealer[k];if(n==null)return null;if(!_svI){_svI={};Object.keys(SVC.d).forEach(function(x){_svI[_svSq(x)]=SVC.d[x];});}return SVC.d[n]||_svI[_svSq(n)]||null;}
var SV_PER=30; // one service technician for every 30 BULL machines
function svTone(r){return r>=1?1:Math.max(0,r)*0.45;} // green only when the requirement is met
function svSum(ks){var o={pop:0,tech:0,np:0,nt:0,bp:0,bt:0,req:0,cov:0,short:0,nr:0};ks.forEach(function(k){var v=svOf(k);if(!v)return;if(v.pop!=null){o.pop+=v.pop;o.np++;}if(v.tech!=null){o.tech+=v.tech;o.nt++;}if(v.pop>0&&v.tech!=null){var q=Math.ceil(v.pop/SV_PER);o.nr++;o.bp+=v.pop;o.bt+=v.tech;o.req+=q;o.cov+=Math.min(q,v.tech);o.short+=Math.max(0,q-v.tech);}});return o;}
function svAch(ks){var set={},s=0,t=0;ks.forEach(function(k){set[k]=1;});(S.bsLast||bsBuild()).rows.forEach(function(r){if(set[r.k]&&r.T>0){s+=r.sales;t+=r.T;}});return t>0?{s:s,t:t,a:s/t}:null;}
function svCol(a,m){if(svVal(a,m)==null)return null;var ks=svSet(a),t=null;if(m==='mp'){var g=svAch(ks);if(g)t=g.a;}else{var o=svSum(ks);if(o.req>0)t=svTone(o.cov/o.req);}return t==null?'#8494ab':mgCol(Math.max(0,Math.min(1,t)));}
function svLeg(m){return '<span class=dv-bar></span><span>'+(m==='mp'?'colour: dealer sales against target (red low, green achieved) · number: machine population':'colour: technicians against 1 per '+SV_PER+' machines (green requirement met, orange or red short) · number: technicians')+'</span><span><i style="display:inline-block;width:12px;height:12px;background:#8494ab;margin-right:4px"></i>'+(m==='mp'?'no target in planning sheet':'no population figure')+'</span>';}
function svSet(a){if(a&&a._dl!=null)return [a._dl];var key=a&&a._k;if(!key)return [];var I=dpIdx(),s=(String(key).indexOf('|')>=0?I.d:I.s).get(key);return s?[...s]:[];}
function svVal(a,m){var o=svSum(svSet(a));return m==='mp'?(o.np?o.pop:null):(o.nt?o.tech:null);}
function svFill(){
  var p=$('sv_pop'),t=$('sv_tec');if(!p||!t)return;
  var put=function(el,v,s,tone){var b=el.querySelector('b'),x=el.querySelector('span');if(b.textContent!==v)b.textContent=v;if(x.textContent!==s)x.textContent=s;dvTone(el,tone);};
  if(!SVC.ok){put(p,'—','service sheet not readable',null);put(t,'—','service sheet not readable',null);return;}
  var rows=(S.bsLast||bsBuild()).rows,ks=rows.map(function(r){return r.k;}),o=svSum(ks),g=o.np?svAch(ks.filter(function(k){var v=svOf(k);return v&&v.pop!=null;})):null;
  put(p,o.np?o.pop.toLocaleString('en-IN'):'—',o.np?(g?'target achieved '+Math.round(g.a*100)+'% (sold '+Math.round(g.s)+' of '+Math.round(g.t)+')':'no target in planning sheet')+(rows.length>1?' · '+o.np+' of '+rows.length+' dealers':''):'no population row for the dealers in view',g?Math.max(0,Math.min(1,g.a)):null);
  put(t,o.nt?o.tech.toLocaleString('en-IN'):'—',o.nt?(o.nr?'required '+o.req+' (1 per '+SV_PER+' machines) · '+(o.short?'short by '+o.short:'requirement met'):'no population figure to compare')+(rows.length>1?' · '+o.nt+' of '+rows.length+' dealers':''):'no technician rows for the dealers in view',o.nt&&o.req?svTone(o.cov/o.req):null);
}
var _svHost=$('bs_kpi');if(_svHost)new MutationObserver(svFill).observe(_svHost,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
var _svRn=render;render=function(){_svRn.apply(this,arguments);svFill();};
setTimeout(svFill,1000);setTimeout(svFill,2700);
TGM.mp=1;TGM.st=1;TGM.dp=1;
var _svMV=lkMapVal;lkMapVal=function(a,m){
  if(m==='mp'||m==='st')return svVal(a,m);
  if(m==='dp'&&a&&a._dl!=null){return svDp(a._dl);}
  return _svMV.apply(this,arguments);};
var _svMF=lkMapFmt;lkMapFmt=function(v,m){if(m==='mp'||m==='st')return v==null?'no data':Math.round(v).toLocaleString('en-IN');return _svMF.apply(this,arguments);};
var _svMA=momArrow;momArrow=function(a,m){if(m==='dp'||m==='mp'||m==='st')return 0;return _svMA.apply(this,arguments);};
function svDp(k){var o=dpOf(k);if(!o||!o.last)return null;return o.last[1]>0?o.last[2]/o.last[1]*100:(o.last[3]!=null?+o.last[3]:null);}
var _svTL=tgDealerLeg;tgDealerLeg=function(k,dk,m){if(m==='mp'||m==='st'||m==='dp')return '<span class=flat>· dealer figure, the same for every district of the territory</span>';return _svTL.apply(this,arguments);};
function svTip(key){var o=svSum(svSet({_k:key}));if(!o.np&&!o.nt)return '';var R=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};return '<table style=margin-top:4px>'+(o.np?R('<b>Machine population</b>',o.pop):'')+(o.nt?R('<b>Service technicians</b>',o.tech):'')+'</table><div style=font-size:11px>totals of the dealers serving this area</div>';}
function svRows(x){var o=svSum(svSet(x));var R=function(l,v){return '<tr><td>'+l+'</td><td class=r>'+v+'</td></tr>';};var d=x&&x._dl!=null?svDp(x._dl):null;return (d!=null?R('DPMS (dealer)',d.toFixed(1)+'%'):'')+(o.np?R('Machine population (dealer)',o.pop):'')+(o.nt?R('Service technicians (dealer)',o.tech):'');}


// ---------- dealer-wise BULL score card (staff view) ----------
var dscQ='',dscView='d';
function dscRows(){
  var B=bsBuild();
  var rto={};A.rto.forEach(function(x){if(x.dl==null||!(x.ci>0||x.cb>0))return;var o=rto[x.dl]||(rto[x.dl]={n:0,b:0,w:0});o.n++;if(x.cb>0)o.b++;else if(x.ci>0)o.w++;});
  return B.rows.map(function(r){
    var a=A.dealer.get(r.k)||{ci:0,cb:0,li:0,lb:0},keys=dvKeys(r,false),i=dvInfo(keys),c=dvCtx();
    var out={S:0,O:0,n:0};keys.forEach(function(key){var g=gcOutlets({key:key,dl:r.n});out.S+=g.S;out.O+=g.O;out.n+=g.n;});
    var tr={all:0,yes:0};keys.forEach(function(key){var g=scInfo(key);tr.all+=g.all.length;tr.yes+=g.yes.length;});
    var o=rto[r.k]||{n:0,b:0,w:0},sv=svSum([r.k]);
    return {k:r.k,n:r.n,st:r.st,nd:keys.length,rt:o,ci:r.tiv,cb:r.sales,ms:r.ms,lb:a.lb,dms:a.ci&&a.li?a.cb/a.ci-a.lb/a.li:null,T:r.T,ach:r.ach,vis:r.vis,cov:r.cov,conv:r.conv,out:out,
      am:dvNames(i.am,dims.sh),tm:dvNames(i.tm,dims.tm),dse:covDse(i.dse,c.cv.ds).map(function(x){return x.n;}),tr:tr,asp:i.asp,aspD:i.aspD,dp:svDp(r.k),pop:sv.np?sv.pop:null,tech:sv.nt?sv.tech:null,req:sv.nr?sv.req:null,short:sv.nr?sv.short:null};
  });
}
function dscTick(list,label){var t=list.length?esc(list.join(', ')):'None';return '<span class="sc-tr '+(list.length?'y':'n')+'" title="'+t.replace(/"/g,'&quot;')+'">'+(label||'')+(list.length?'&#10003;':'&#10007;')+'</span>';}
function dscTint(t){return t==null||!isFinite(t)?'':'background:color-mix(in srgb,'+mgCol(Math.max(0,Math.min(1,t)))+' 22%,transparent)';}
function dscDraw(){
  var el=$('tb_dsc');if(!el||dscView!=='d')return;
  var all=dscRows(),q=dscQ.toLowerCase(),rows=q?all.filter(function(r){return (r.n+' '+r.st).toLowerCase().indexOf(q)>=0;}):all;
  var T=A.tot,sum=function(f){return rows.reduce(function(s,r){return s+(f(r)||0);},0);},ci=sum(function(r){return r.ci;}),cb=sum(function(r){return r.cb;});
  var share=function(v,t){return fmt(v)+' <span class=flat>('+pct(t?v/t:null,v&&t&&v/t<0.01?2:1)+')</span>';};
  var mx=0;rows.forEach(function(r){if(r.ms>mx)mx=r.ms;});
  var P=function(v){return v==null?'<span class=flat>—</span>':(v*100).toFixed(1)+'%';};
  var N=function(v){return v==null?'<span class=flat>—</span>':Math.round(v).toLocaleString('en-IN');};
  table(el,[
    {k:'n',h:'Dealer',l:1,csv:function(r){return r.n;},f:function(r,i){return '<span class=flat>'+(i+1)+'.</span> <b>'+esc(r.n)+'</b>';}},
    {k:'st',h:'State',l:1},
    {k:'nd',h:'Districts'},
    {k:'rtc',h:'RTO coverage',sv:function(r){return r.rt.n?r.rt.b/r.rt.n:null;},csv:function(r){return r.rt.b+' of '+r.rt.n;},f:function(r){return r.rt.b+' / '+r.rt.n+' <span class=flat>('+pct(r.rt.n?r.rt.b/r.rt.n:null,0)+')</span>';}},
    {k:'ci',h:'Industry (% of total)',f:function(r){return share(r.ci,T.ci);}},
    {k:'cb',h:'BULL (% of total)',f:function(r){return '<b>'+share(r.cb,T.cb)+'</b>';}},
    {k:'ms',h:'BULL share',f:function(r){return '<b>'+pct(r.ms)+'</b>';},st:function(r){return r.ms==null||!mx?'':'background:linear-gradient(90deg,rgba(42,120,214,.25) '+Math.min(100,r.ms/mx*100).toFixed(0)+'%,transparent 0);';}},
    {k:'lb',h:'BULL LY',f:function(r){return fmt(r.lb);}},
    {k:'dms',h:'Δ share',f:function(r){return ppSpan(r.dms);}},
    {k:'T',h:'Target',f:function(r){return N(r.T);}},
    {k:'ach',h:'Target achieved',f:function(r){return P(r.ach);},st:function(r){return dscTint(r.ach);}},
    {k:'vis',h:'Deal visibility',f:function(r){return N(r.vis);},st:function(r){return r.cov==null?'':dscTint(scT01(r.cov*100,'coverage'));}},
    {k:'cov',h:'Coverage',f:function(r){return P(r.cov);},st:function(r){return r.cov==null?'':dscTint(scT01(r.cov*100,'coverage'));}},
    {k:'conv',h:'Conversion',f:function(r){return P(r.conv);},st:function(r){return r.conv==null?'':dscTint(scT01(r.conv*100,'conversion'));}},
    {k:'outn',h:'Outlet available',l:1,sv:function(r){return r.out.n;},csv:function(r){return r.out.n?'Showroom '+r.out.S+', Outlet '+r.out.O+', Locations '+r.out.n:'None';},f:function(r){if(GCSO.status!=='ok')return '<span class=flat>Sheet not read</span>';if(!r.out.n)return '<span class="sc-tr n">&#10007; None</span>';var t=[];if(r.out.S)t.push('Showroom '+r.out.S);if(r.out.O)t.push('Outlet '+r.out.O);var u=r.out.n-r.out.S-r.out.O;if(u)t.push('Location '+u);return '<span class="sc-tr y">&#10003; '+t.join(', ')+'</span>';}},
    {k:'amtm',h:'AM / TM',l:1,sv:function(r){return r.am.length+r.tm.length;},csv:function(r){return 'AM: '+(r.am.join('; ')||'None')+' / TM: '+(r.tm.join('; ')||'None');},f:function(r){return dscTick(r.am,'AM ')+' '+dscTick(r.tm,'TM ');}},
    {k:'dsen',h:'DSE available',sv:function(r){return r.dse.length;},csv:function(r){return r.dse.join('; ')||'None';},f:function(r){return dscTick(r.dse,r.dse.length?r.dse.length+' ':'');}},
    {k:'trn',h:'DSE trained',l:1,sv:function(r){return r.tr.all?r.tr.yes/r.tr.all:null;},csv:function(r){return SCD.col?r.tr.yes+' of '+r.tr.all:'Not updated';},f:function(r){return !SCD.col?'<span class=flat>Not updated</span>':r.tr.all?r.tr.yes+' of '+r.tr.all:'<span class=flat>No DSE</span>';}},
    {k:'asp',h:'ASP',sv:function(r){return r.asp;},csv:function(r){return r.asp?r.asp+' in '+r.aspD+' of '+r.nd+' districts':'None';},f:function(r){return r.asp?'<span class="sc-tr y" title="'+r.asp+' ASP in '+r.aspD+' of '+r.nd+' districts">&#10003; '+r.aspD+' / '+r.nd+'</span>':'<span class="sc-tr n">&#10007;</span>';}},
    {k:'dp',h:'DPMS',f:function(r){return r.dp==null?'<span class=flat>—</span>':r.dp.toFixed(1)+'%';},st:function(r){return r.dp==null?'':dscTint((r.dp-60)/30);}},
    {k:'pop',h:'BULL machine population',f:function(r){return N(r.pop);}},
    {k:'tech',h:'Technicians / required',sv:function(r){return r.req?r.tech/r.req:null;},csv:function(r){return (r.tech==null?'-':r.tech)+' / '+(r.req==null?'-':r.req);},f:function(r){return r.tech==null?'<span class=flat>—</span>':'<b>'+r.tech+'</b> / '+(r.req==null?'—':r.req)+(r.short?' <span class=flat>(short '+r.short+')</span>':'');},st:function(r){return r.req?dscTint(svTone(Math.min(r.tech,r.req)/r.req)):'';}},
    {k:'ws',h:'Flag',l:1,sv:function(r){return r.rt.w;},csv:function(r){return r.rt.w?r.rt.w+' white space RTO':'';},f:function(r){return r.rt.w?pill('r',r.rt.w+' white space RTO'):'';}}
  ],rows,{sort:'ci',limit:400,click:function(r){openDealer(r.k);},foot:{n:'Total ('+rows.length+' dealers)',ci:fmt(ci),cb:fmt(cb),ms:pct(ci?cb/ci:null)}});
}
function dscSetup(){
  if(document.getElementById('dealer-scope-css'))return;
  var tb=$('tb_rto2');if(!tb)return;var card=tb.closest('.card');if(!card)return;
  if(!$('tb_dsc')){
    var bar=document.createElement('div');bar.id='dsc_bar';
    bar.innerHTML='<div class=seg id=dsc_seg><button data-v=d>Dealer-wise</button><button data-v=r>RTO-wise</button></div><span id=dsc_tools><input class=search id=dsc_q placeholder="Search dealer / state"><button class=btn id=dsc_csv>CSV</button></span>';
    var head=card.querySelector('.chead');head.parentNode.insertBefore(bar,head.nextSibling);
    var d=document.createElement('div');d.id='tb_dsc';tb.parentNode.insertBefore(d,tb);
    bar.querySelectorAll('#dsc_seg button').forEach(function(b){b.onclick=function(){dscView=b.dataset.v;dscShow();};});
    $('dsc_q').oninput=function(e){dscQ=e.target.value;clearTimeout(window._dscT);window._dscT=setTimeout(dscDraw,200);};
    $('dsc_csv').onclick=function(){download('dealer_score_card.csv',$('tb_dsc')._csv());};
  }
  dscShow();
}
function dscShow(){
  var tb=$('tb_rto2'),d=$('tb_dsc');if(!tb||!d)return;var card=tb.closest('.card'),on=dscView==='d';
  card.classList.toggle('dsc-on',on);
  $('dsc_seg').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===dscView);});
  if(on){try{dscDraw();}catch(e){console.error('dealer score card',e);dscView='r';dscShow();}}
}
var _dscR=render;render=function(){_dscR.apply(this,arguments);setTimeout(dscSetup,60);};
setTimeout(dscSetup,1200);setTimeout(dscSetup,3000);

var DOD=window.__BMI.DOD;
// ---------- KPI boxes: default set + more button; DO outstanding > 60 days ----------
var KX_OPEN=false,KX_KEEP=[/^total industry/i,/^sales/i,/^market share/i,/^coverage/i];
var DO_DAYS=30;
function doFmtL(v){return '₹'+(v/1e5).toLocaleString('en-IN',{maximumFractionDigits:1,minimumFractionDigits:1})+' L';}
function doDays(iso){var t=Date.parse(iso);if(!isFinite(t))return null;var n=new Date(),today=Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());return Math.round((today-t)/864e5);}
function doInView(){
  var sq=typeof _svSq==='function'?_svSq:function(x){return String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'');};
  var rows=(S.bsLast||bsBuild()).rows,set={};rows.forEach(function(r){var n=dims.dealer[r.k];if(n!=null)set[sq(n)]=1;});
  return DOD.rows.map(function(r){return {dl:r[0],name:r[1],dt:r[2],amt:r[3],paid:r[4],doc:r[5],inv:r[6],cust:r[7],st:r[8],ah:r[9],rem:r[10],cd:r[11],esc:r[12],bank:r[13],days:doDays(r[2]),out:r[3]-r[4]};})
    .filter(function(x){return x.dl&&set[sq(x.dl)]&&x.days!=null&&x.days>DO_DAYS;});
}
function doBox(){
  var host=$('bs_kpi');if(!host)return;
  var el=$('do_kpi');
  if(!el){el=document.createElement('div');el.id='do_kpi';el.className='sc-k';el.setAttribute('role','button');el.tabIndex=0;el.innerHTML='<i>DO outstanding &gt; 30 days</i><b>—</b><span></span>';host.appendChild(el);
    el.onclick=doPop;el.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();doPop();}};}
  var b=el.querySelector('b'),s=el.querySelector('span'),v,t,tone=null;
  if(!DOD.ok){v='—';t='DO sheet not readable';}
  else{var L=doInView(),sum=L.reduce(function(a,x){return a+x.out;},0),dl={};L.forEach(function(x){dl[x.dl]=1;});var nd=Object.keys(dl).length;
    v=L.length?doFmtL(sum):'₹0';t=L.length?L.length+' DO'+(L.length>1?'s':'')+(nd>1?' · '+nd+' dealers':'')+' · oldest '+Math.max.apply(null,L.map(function(x){return x.days;}))+' days · click for details':'no DO older than 30 days';tone=L.length?0:1;}
  if(b.textContent!==v)b.textContent=v;if(s.textContent!==t)s.textContent=t;
  try{dvTone(el,tone);}catch(e){}
}
function doPop(){
  var L=doInView().sort(function(a,b){return b.days-a.days;}),old=$('do_pop');if(old)old.remove();
  var sum=L.reduce(function(a,x){return a+x.out;},0);
  var R=function(n){return Math.round(n).toLocaleString('en-IN');};
  var d=document.createElement('div');d.id='do_pop';
  d.innerHTML='<div class=do-box role=dialog aria-modal=true aria-label="DO outstanding over 30 days"><div class=do-hd><div><h3>DO outstanding over 30 days</h3><div class=cs>'+L.length+' DO'+(L.length===1?'':'s')+' · outstanding '+doFmtL(sum)+' (amount less payment received) · document date more than 30 days before today · DO sheet as of '+esc(DOD.asOf||'—')+'</div></div><button type=button class=btn id=do_x aria-label=Close>Close ✕</button></div>'
   +(L.length?'<div class=do-wrap><table><thead><tr><th>#</th><th>Dealer</th><th>State</th><th>Area head</th><th>Accounting doc</th><th>Invoice</th><th>Doc date</th><th class=r>Days</th><th class=r>DO amount (₹)</th><th class=r>Received (₹)</th><th class=r>Outstanding (₹)</th><th>Retail customer</th><th>Financier</th><th>Remarks</th><th>Commitment</th><th>Escalation</th></tr></thead><tbody>'
   +L.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(x.dl)+'</td><td>'+esc(x.st)+'</td><td>'+esc(x.ah)+'</td><td>'+esc(x.doc)+'</td><td>'+esc(x.inv)+'</td><td>'+esc(x.dt)+'</td><td class="r '+(x.days>90?'do-red':'do-amb')+'">'+x.days+'</td><td class=r>'+R(x.amt)+'</td><td class=r>'+(x.paid?R(x.paid):'—')+'</td><td class=r><b>'+R(x.out)+'</b></td><td>'+esc(x.cust)+'</td><td>'+esc(x.bank)+'</td><td class=do-rem>'+esc(x.rem||'—')+'</td><td>'+esc(x.cd||'—')+'</td><td>'+esc(x.esc||'—')+'</td></tr>';}).join('')
   +'</tbody><tfoot><tr><td></td><td colspan=7><b>Total</b></td><td class=r>'+R(L.reduce(function(a,x){return a+x.amt;},0))+'</td><td class=r>'+R(L.reduce(function(a,x){return a+x.paid;},0))+'</td><td class=r><b>'+R(sum)+'</b></td><td colspan=5></td></tr></tfoot></table></div>':'<p style="padding:16px">No DO older than 30 days for the dealers in view.</p>')+'</div>';
  document.body.appendChild(d);
  var close=function(){d.remove();document.removeEventListener('keydown',k);},k=function(e){if(e.key==='Escape')close();};
  document.addEventListener('keydown',k);d.addEventListener('click',function(e){if(e.target===d)close();});$('do_x').onclick=close;$('do_x').focus();
}
function kxApply(){
  var host=$('bs_kpi');if(!host||!host.children.length)return;
  doBox();
  var btn=$('kx_btn');
  if(!btn){btn=document.createElement('button');btn.type='button';btn.id='kx_btn';btn.onclick=function(){KX_OPEN=!KX_OPEN;kxApply();};host.appendChild(btn);}
  var hidden=0;
  [].slice.call(host.children).forEach(function(c){
    if(c===btn)return;
    var h=c.querySelector(':scope>i'),t=c.id==='sv_wrap'?'service':(h?h.textContent:'').trim();
    var keep=KX_KEEP.some(function(r){return r.test(t);});
    if(c.id==='do_kpi'&&c.style.order!=='7')c.style.order='7';
    if(!keep)hidden++;
    var want=(!KX_OPEN&&!keep)?'none':'';if(c.style.display!==want)c.style.display=want;});
  var lab=KX_OPEN?'− Show fewer KPIs':'+ '+hidden+' more KPIs';if(btn.textContent!==lab)btn.textContent=lab;
  btn.setAttribute('aria-expanded',KX_OPEN?'true':'false');
  var o=KX_OPEN?'60':'39';if(btn.style.order!==o)btn.style.order=o;
}
var _kxH=$('bs_kpi');if(_kxH)new MutationObserver(function(){kxApply();}).observe(_kxH,{childList:true});
var _kxR=render;render=function(){_kxR.apply(this,arguments);kxApply();};
setTimeout(kxApply,700);setTimeout(kxApply,1300);setTimeout(kxApply,3000);


// ---------- BULL Score Card: RTO / District, compact columns ----------
var SCX_MODE='r';
function scxTrained(r){try{var o=scInfo(r.key);return !!(o&&o.yes&&o.yes.length);}catch(e){return false;}}
function scxPre(el,cols,rows,opt){
  if(!el||el.id!=='tb_rto2')return [cols,rows,opt];
  if(cols._scx){if(el._sort&&el._sort.k&&!cols.some(function(c){return c.k===el._sort.k;}))el._sort.k='ci';return [cols,rows,opt];}
  var dm=SCX_MODE==='d',out=[];
  cols.forEach(function(c){
    if(c.k==='tag'||c.k==='dv1'||c.k==='comp')return;
    if(dm&&c.k==='n')return;
    var d=Object.assign({},c,{h:String(c.h).replace(/\s*\((district|% of total)\)/ig,'')});
    if(c.k==='scTr'){d.f=function(r){return scxTrained(r)?'<span class="av y" title="DSE trained">&#10003;</span>':'<span class="av n" title="No trained DSE recorded">&#10007;</span>';};d.sv=function(r){return scxTrained(r)?1:0;};d.csv=function(r){return scxTrained(r)?'Yes':'No';};d.cls='scx-c';}
    if(dm&&c.k==='di'){d.f=function(r){return '<b>'+esc(r.di)+'</b>';};}
    out.push(d);
    if(dm&&c.k==='dl')out.push({k:'nr',h:'RTOs',f:function(r){return fmt(r.nr);}});
  });
  out._scx=1;
  if(dm){
    var m=new Map();
    rows.forEach(function(r){var key=r.key||(r.st+'|'+r.di),g=m.get(key),a=(A&&A.rto&&A.rto.get(r.k))||{};
      if(!g){g={k:'d:'+key,key:key,n:r.di,di:r.di,st:r.st,ci:0,cb:0,li:0,lb:0,nr:0,_d:{}};m.set(key,g);}
      g.ci+=r.ci||0;g.cb+=r.cb||0;g.li+=a.li||0;g.lb+=(r.lb!=null?r.lb:(a.lb||0));g.nr++;g._d[r.dl]=(g._d[r.dl]||0)+(r.ci||0)+0.001;});
    rows=[...m.values()].map(function(g){g.ms=g.ci>0?g.cb/g.ci:null;var ly=g.li>0?g.lb/g.li:null;g.dms=g.ms!=null&&ly!=null?g.ms-ly:null;
      g.dl=Object.keys(g._d).sort(function(a,b){return g._d[b]-g._d[a];})[0]||'';g.comp='';g.lead=-1;return g;});
    if(opt&&opt.foot&&opt.foot.n!=null){opt=Object.assign({},opt,{foot:Object.assign({},opt.foot,{di:String(opt.foot.n).replace(/RTOs/,'districts')})});}
  }
  if(el._sort&&el._sort.k&&!out.some(function(c){return c.k===el._sort.k;}))el._sort.k='ci';
  return [out,rows,opt];
}
function scxSeg(){
  var old=$('rtomode2');if(!old)return;
  if(typeof S!=='undefined'&&S.rto&&S.rto!=='all')S.rto='all';
  var seg=$('scx_mode');
  if(!seg){seg=document.createElement('div');seg.className='seg';seg.id='scx_mode';seg.setAttribute('role','group');seg.setAttribute('aria-label','Score card rows');
    seg.innerHTML='<button type=button data-v=r>RTO</button><button type=button data-v=d>District</button>';old.parentNode.insertBefore(seg,old);
    seg.querySelectorAll('button').forEach(function(b){b.onclick=function(){if(SCX_MODE===b.dataset.v)return;SCX_MODE=b.dataset.v;scxSeg();try{render();}catch(e){console.error('score card mode',e);}};});}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===SCX_MODE;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var card=old.closest('.card');if(card){var h=card.querySelector('h3');if(h&&/BULL Score Card/i.test(h.textContent)){var cs=h.parentNode.querySelector('.cs');if(cs){var t=SCX_MODE==='d'?'Every district with registrations in the selected period (its RTOs added together) · % = share of total industry or total BULL in view · BULL share = BULL divided by industry':'Every RTO with registrations in the selected period · % = share of total industry or total BULL in view · BULL share = BULL divided by industry in that RTO';if(cs.textContent!==t)cs.textContent=t;}}}
}
var _scxR=render;render=function(){_scxR.apply(this,arguments);scxSeg();};
setTimeout(scxSeg,600);setTimeout(scxSeg,2000);
// ---------- dealer header (name, AM / AAM / TM / DSE / ASP chips, filter button): folded until opened; map stays open ----------
var DH_OPEN=false;
function dhFix(){
  var mb=$('mbox');if(!mb)return;var hd=mb.querySelector('.mhead');if(!hd)return;
  var btn=mb.querySelector('.dh-tg');
  if(!btn){btn=document.createElement('button');btn.type='button';btn.className='btn dh-tg';hd.parentNode.insertBefore(btn,hd);
    btn.onclick=function(e){e.stopPropagation();DH_OPEN=!DH_OPEN;dhFix();};}
  var h2=hd.querySelector('h2'),nm=h2?h2.textContent.trim():'';
  var lab=(DH_OPEN?'− Hide dealer details':'+ Dealer details')+(nm?' · '+nm:'');if(btn.textContent!==lab)btn.textContent=lab;btn.setAttribute('aria-expanded',DH_OPEN?'true':'false');
  if(hd.classList.contains('dh-col')===DH_OPEN)hd.classList.toggle('dh-col',!DH_OPEN);
}
var _dhT=null;new MutationObserver(function(){clearTimeout(_dhT);_dhT=setTimeout(dhFix,120);}).observe(document.body,{childList:true,subtree:true});
setTimeout(dhFix,800);


// ---------- tables under line graphs ----------
function gtN(v,d){if(v==null||!isFinite(v))return '—';return (+v).toLocaleString('en-IN',{maximumFractionDigits:d==null?0:d});}
function gtP(a,b){return b>0?Math.round(a/b*100)+'%':'—';}
function gtTable(heads,rows){
  return '<div class="ms-tab gt-tab"><table><thead><tr><th>'+esc(heads[0])+'</th>'+heads.slice(1).map(function(h){return '<th class=r>'+esc(h)+'</th>';}).join('')+'</tr></thead><tbody>'
    +rows.map(function(r){return '<tr><td>'+r[0]+'</td>'+r.slice(1).map(function(c){return '<td class=r>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';
}
// dealer target: plan, actual, last year actual (same dealers)
if(typeof gcPlan==='function'){
  gcPlan=function(){
    var D=S.bsLast||bsBuild(),plan=new Array(12).fill(0),act=new Array(12).fill(0),ly=new Array(12).fill(0),ids=new Set(),names=[];
    D.rows.forEach(function(r){var keys=new Set((r.ds||[]).map(function(d){return dvKey(d.st,d.n);}));var sd=bsMatch(r.k,keys);if(!sd)return;ids.add(r.k);names.push(r.n);for(var m=0;m<12;m++)plan[m]+=(+sd[3][m]||0);});
    for(var i=0;i<N;i++){var o=i*F;if(R[o+CO]!==BULL||!ids.has(R[o+DL]))continue;if(R[o+FY]===S.fy)act[R[o+MO]]+=R[o+Q];else if(R[o+FY]===S.fy-1)ly[R[o+MO]]+=R[o+Q];}
    return {plan:plan,act:act,ly:ly,hasLY:S.fy>0,names:names,total:D.rows.length};
  };
}
function gtTargetTable(P,last){
  var cp=0,ca=0,cl=0,r1=[],r2=[],r3=[],r4=[],r5=[],r6=[],r7=[];
  for(var m=0;m<12;m++){cp+=P.plan[m];cl+=(P.ly?P.ly[m]:0);var done=m<=last;if(done)ca+=P.act[m];
    r1.push(gtN(P.plan[m]));r2.push(gtN(cp));r3.push(done?gtN(P.act[m]):'—');
    r4.push(done?'<b style="color:'+(ca>=cp?'#1e8e3e':'#c62828')+'">'+gtN(ca)+'</b>':'—');r5.push(done?'<b style="color:'+(ca>=cp?'#1e8e3e':'#c62828')+'">'+gtP(ca,cp)+'</b>':'—');
    r6.push(P.hasLY?gtN(P.ly[m]):'—');r7.push(P.hasLY?gtN(cl):'—');}
  return gtTable(['Month'].concat(ML),[['Plan in the month'].concat(r1),['Plan to date'].concat(r2),['Actual in the month'].concat(r3),['Actual to date'].concat(r4),['Achievement to date'].concat(r5),['Last year actual in the month'].concat(r6),['Last year actual to date'].concat(r7)]);
}
gcPlanSvg=function(P){
  var W=900,H=280,l=44,r=16,t=18,b=30,iw=W-l-r,ih=H-t-b,av=availMonths(S.fy),last=av.length?av[av.length-1]:-1;
  var cp=[],ca=[],cl=[],sp=0,sa=0,sl=0;for(var m=0;m<12;m++){sp+=P.plan[m];cp.push(sp);sl+=(P.ly?P.ly[m]:0);cl.push(sl);if(m<=last){sa+=P.act[m];ca.push(sa);}}
  var hasLY=P.hasLY&&sl>0,max=Math.max(1,sp,sa,hasLY?sl:0)*1.1,x=function(m){return l+iw*(m+0.5)/12;},y=function(v){return t+ih-v/max*ih;},h='';
  for(var g=0;g<=4;g++){var v=max*g/4;h+='<line x1='+l+' x2='+(W-r)+' y1='+y(v)+' y2='+y(v)+' class=dp-grid /><text x='+(l-6)+' y='+(y(v)+3)+' text-anchor=end class=dp-ax>'+Math.round(v)+'</text>';}
  for(var k=0;k<12;k++)h+='<text x='+x(k)+' y='+(H-8)+' text-anchor=middle class=dp-ax>'+ML[k]+'</text>';
  var line=function(a,col,dash,w){return '<polyline fill=none stroke="'+col+'" stroke-width='+(w||2.5)+' '+(dash?'stroke-dasharray="'+dash+'" ':'')+'points="'+a.map(function(v,i){return x(i)+','+y(v);}).join(' ')+'" />';};
  if(hasLY){h+=line(cl,'#111827','2 3',2);cl.forEach(function(v,i){h+='<circle cx='+x(i)+' cy='+y(v)+' r=2.5 fill="#111827"><title>'+ML[i]+': last year actual to date '+Math.round(v)+'</title></circle>';});}
  h+=line(cp,'#2563eb','6 4');
  cp.forEach(function(v,i){h+='<circle cx='+x(i)+' cy='+y(v)+' r=3 fill="#2563eb"><title>'+ML[i]+': plan to date '+Math.round(v)+'</title></circle><text x='+x(i)+' y='+(y(v)-8)+' text-anchor=middle class=dp-ax style="fill:#2563eb">'+Math.round(v)+'</text>';});
  var ok=function(i){return ca[i]>=cp[i];};
  for(var i=1;i<ca.length;i++)h+='<line x1='+x(i-1)+' y1='+y(ca[i-1])+' x2='+x(i)+' y2='+y(ca[i])+' stroke="'+(ok(i)?'#1e8e3e':'#c62828')+'" stroke-width=3 stroke-linecap=round />';
  ca.forEach(function(v,i){var c=ok(i)?'#1e8e3e':'#c62828';h+='<circle cx='+x(i)+' cy='+y(v)+' r=4.5 fill="'+c+'"><title>'+ML[i]+': actual to date '+v+' (plan '+Math.round(cp[i])+(hasLY?', last year '+Math.round(cl[i]):'')+')</title></circle><text x='+x(i)+' y='+(y(v)+17)+' text-anchor=middle class=dp-vl style="fill:'+c+'">'+v+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" class=dp-svg role=img aria-label="Target plan, actual and last year actual, cumulative">'+h+'</svg>'+gtTargetTable(P,last);
};
if(typeof mvMonthSvg==='function'){var _gtMon=mvMonthSvg;mvMonthSvg=function(P){var av=availMonths(S.fy),last=av.length?Math.max.apply(null,av):-1;return _gtMon.apply(this,arguments)+gtTargetTable(P,last);};}
// activity
if(typeof acSvg==='function'){var _gtAc=acSvg;acSvg=function(d){
  var av=availMonths(S.fy),last=av.length?av[av.length-1]:-1,cp=0,ca=0,r1=[],r2=[],r3=[],r4=[],r5=[];
  for(var m=0;m<12;m++){cp+=d.P[m];var done=m<=last;if(done)ca+=d.Q[m];r1.push(gtN(d.P[m]));r2.push(gtN(cp));r3.push(done?gtN(d.Q[m]):'—');r4.push(done?gtN(ca):'—');r5.push(done?'<b style="color:'+(ca>=cp?'#1e8e3e':'#c62828')+'">'+gtP(ca,cp)+'</b>':'—');}
  return _gtAc.apply(this,arguments)+gtTable(['Month'].concat(ML),[['Activity plan in the month'].concat(r1),['Activity plan to date'].concat(r2),['Activities done in the month'].concat(r3),['Activities done to date'].concat(r4),['Achievement to date'].concat(r5)]);};}
// DPMS
if(typeof mvDpSvg==='function'){var _gtDp=mvDpSvg;mvDpSvg=function(o){
  var ms=DP.months||[],cols=[],bk=[],cl=[],sc=[];
  ms.forEach(function(m,i){var x=o.m[i]||[];cols.push(dpMon(m));bk.push(gtN(x[0]));cl.push(gtN(x[1]));sc.push(x[2]==null?'—':'<b>'+Math.round(x[2])+'%</b>');});
  if(DP.cur){var D=(o.days||[]).filter(function(d){return d[3]!=null;}),z=D.length?D[D.length-1]:null;cols.push(dpMon(DP.cur)+' (so far)');bk.push(z?gtN(z[1]):'—');cl.push(z?gtN(z[2]):'—');sc.push(z?'<b>'+Math.round(z[3])+'%</b>':'—');}
  var raw=ms.map(function(m,i){var x=o.m[i]||[];return x;});if(DP.cur){var D2=(o.days||[]).filter(function(d){return d[3]!=null;}),z2=D2.length?D2[D2.length-1]:null;raw.push(z2?[z2[1],z2[2],z2[3]]:[]);}
  var tg=[],gap=[],pend=[];raw.forEach(function(x){tg.push(DPT+'%');gap.push(x[2]==null?'—':'<b style="color:'+(x[2]>=DPT?'#1e8e3e':'#c62828')+'">'+(x[2]>=DPT?'+':'')+(Math.round((x[2]-DPT)*10)/10)+' pp</b>');pend.push(x[0]==null?'—':gtN(Math.max(0,(+x[0]||0)-(+x[1]||0))));});
  return _gtDp.apply(this,arguments)+gtTable(['Month'].concat(cols),[['Calls booked'].concat(bk),['Calls closed'].concat(cl),['Calls not closed'].concat(pend),['DPMS score'].concat(sc),['Target'].concat(tg),['Gap to target'].concat(gap)]);};}
// Chart.js line graphs: table from the chart's own data, values formatted like the y axis
var _gtCh=chart;chart=function(id,cfg){
  var res=_gtCh.apply(this,arguments);
  try{
    if(!cfg||cfg.type!=='line')return res;
    var el=$(id);if(!el)return res;var box=el.parentNode;if(!box)return res;
    var L=(cfg.data&&cfg.data.labels)||[],DS=((cfg.data&&cfg.data.datasets)||[]).filter(function(d){return !d.hidden&&Array.isArray(d.data);});
    var tab=box.nextElementSibling&&box.nextElementSibling.classList.contains('gt-ch')?box.nextElementSibling:null;
    if(!L.length||!DS.length){if(tab)tab.remove();return res;}
    var cb=null;try{cb=cfg.options.scales.y.ticks.callback;}catch(e){}
    var f=function(v){if(v==null||(typeof v==='number'&&!isFinite(v)))return '—';if(typeof v==='object'&&v.y!=null)v=v.y;if(cb){try{var s=cb.call({getLabelForValue:function(x){return x;}},v,0,[]);if(s!=null&&s!=='')return esc(String(s).replace(/^(\d+(\.\d+)?)\.0+%$/,'$1%'));}catch(e){}}return gtN(v,Math.abs(v)<10?1:0);};
    var h=gtTable([''].concat(L.map(String)),DS.map(function(d){var c=typeof d.borderColor==='string'?d.borderColor:'';return [(c?'<i class=gt-sw style="background:'+c+'"></i>':'')+esc(d.label||'')].concat(L.map(function(_,i){return f(d.data[i]);}));}));
    if(!tab){tab=document.createElement('div');tab.className='gt-ch';box.parentNode.insertBefore(tab,box.nextSibling);}
    if(tab._h!==h){tab._h=h;tab.innerHTML=h;}
  }catch(e){console.error('line graph table',e);}
  return res;
};


// ---------- heatmap: dark red -> amber -> dark green ----------
function hmHeat(v,max){
  if(v==null||!max)return '';var t=Math.max(0,Math.min(1,v/max));
  var S0=[153,27,27],S1=[202,138,4],S2=[22,101,52],a,b,u;if(t<0.5){a=S0;b=S1;u=t/0.5;}else{a=S1;b=S2;u=(t-0.5)/0.5;}
  var c=a.map(function(x,i){return Math.round(x+(b[i]-x)*u);});
  return 'background:rgb('+c.join(',')+');color:#fff;font-weight:700';
}
// ---------- KPI boxes: period under the title ----------
function kpToday(){var d=new Date(),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];return ('0'+d.getDate()).slice(-2)+'-'+M[d.getMonth()]+'-'+d.getFullYear();}
function kpPer(){
  var host=$('bs_kpi');if(!host)return;var per='';try{per=periodLabel();}catch(e){}
  host.querySelectorAll('.sc-k').forEach(function(k){
    var i=k.querySelector('i');if(!i)return;var t=i.textContent.trim().toLowerCase(),lab;
    if(/dpms/.test(t))return;
    if(k.id==='do_kpi')lab='as on '+kpToday();
    else if(/machine population|service technician/.test(t))lab='current';
    else lab=per;
    if(!lab)return;
    var s=k.querySelector('small.kp-per');if(!s){s=document.createElement('small');s.className='kp-per';i.parentNode.insertBefore(s,i.nextSibling);}
    if(s.textContent!==lab)s.textContent=lab;
  });
}
var _kpR=render;render=function(){_kpR.apply(this,arguments);kpPer();};
var _kpH=$('bs_kpi');if(_kpH)new MutationObserver(function(){kpPer();}).observe(_kpH,{childList:true});
setTimeout(kpPer,900);setTimeout(kpPer,1600);setTimeout(kpPer,3200);
// ---------- BULL market share by month: Monthly | YTD (cumulative) ----------
var MSY='m',msyLast=null;
function msySeg(){
  var c=$('c_ov_ms');if(!c)return;var card=c.closest('.card');if(!card)return;
  var seg=card.querySelector('#msy_seg');
  if(!seg){seg=document.createElement('div');seg.className='seg';seg.id='msy_seg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Share view');
    seg.innerHTML='<button type=button data-v=m>Monthly</button><button type=button data-v=y>YTD (cumulative)</button>';
    var h=card.querySelector('h3');card.classList.add('msy-card');(h&&h.parentNode===card?card:h.parentNode).insertBefore(seg,h?h.nextSibling:card.firstChild);
    seg.onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.v===MSY)return;MSY=b.dataset.v;msySeg();if(msyLast)chart('c_ov_ms',msyLast);};}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===MSY;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
var _msyCh=chart;chart=function(id,cfg){
  if(id==='c_ov_ms'&&cfg&&cfg.data){
    msyLast=cfg;try{msySeg();}catch(e){}
    if(MSY==='y'&&typeof A!=='undefined'&&A&&A.tot){
      var t=A.tot,av=availMonths(S.fy),ly=fyLabel(S.fy-1);
      var cum=function(b,n,lim){var sb=0,si=0;return [0,1,2,3,4,5,6,7,8,9,10,11].map(function(m){if(lim&&av.indexOf(m)<0)return null;sb+=(b&&b[m])||0;si+=(n&&n[m])||0;return si>0?+(sb/si*100).toFixed(2):null;});};
      cfg=Object.assign({},cfg,{data:{labels:cfg.data.labels,datasets:cfg.data.datasets.map(function(d){var isLY=d.label===ly;return Object.assign({},d,{label:d.label+' YTD',data:isLY?cum(t.lmb,t.lmi,false):cum(t.mb,t.mi,true)});})}});
    }
  }
  return _msyCh.call(this,id,cfg);
};
setTimeout(msySeg,800);

var TDA_AL={"bapatla":["Andhra Pradesh","Guntur"],"marakkapuram":["Andhra Pradesh","Prakasam"],"ntr":["Andhra Pradesh","Krishna"],"palnadu":["Andhra Pradesh","Guntur"],"anakapalli":["Andhra Pradesh","Visakhapatnam"],"kakinada":["Andhra Pradesh","East Godavari"],"alluri sitharama raju":["Andhra Pradesh","Visakhapatnam"],"parvathipuram manyam":["Andhra Pradesh","Vizianagaram"],"dr b r ambedkar konaseema":["Andhra Pradesh","East Godavari"],"eluru":["Andhra Pradesh","West Godavari"],"annamayya":["Andhra Pradesh","Y.S.R. Kadapa"],"sri potti sriramulu nellore":["Andhra Pradesh","S.P.S. Nellore"],"sri sathya sai":["Andhra Pradesh","Anantapur"],"tirupati":["Andhra Pradesh","Chittoor"],"ananthapuramu":["Andhra Pradesh","Anantapur"],"nandyal":["Andhra Pradesh","Kurnool"],"y s r":["Andhra Pradesh","Y.S.R. Kadapa"],"arawal":["Bihar","Arwal"],"purnea":["Bihar","Purnia"],"sahebganj":["Jharkhand","Sahibganj"],"purbi east singhbhum":["Jharkhand","East Singhbhum"],"mahesana":["Gujarat","Mehsana"],"sabar kantha":["Gujarat","Sabarkantha"],"chhotaudepur":["Gujarat","Chhota Udaipur"],"panch mahals":["Gujarat","Panchmahal"],"mumbai suburban":["Maharashtra","Mumbai"],"yawatmal":["Maharashtra","Yavatmal"],"aurangabad chhatrapati sambhaji nagar":["Maharashtra","Aurangabad"],"amrawati":["Maharashtra","Amravati"],"ahmemad nagar ahilya nagar":["Maharashtra","Ahmednagar"],"gangtok":["Sikkim","East Sikkim"],"pakyong":["Sikkim","East Sikkim"],"namchi":["Sikkim","South Sikkim"],"gyalshing":["Sikkim","West Sikkim"],"mangan":["Sikkim","North Sikkim"],"sonepur":["Odisha","Subarnapur"],"keonjhar":["Odisha","Kendujhar"],"balasore baleswar":["Odisha","Balasore"],"sundergarh":["Odisha","Sundargarh"],"raebareli":["Uttar Pradesh","Rae Bareli"],"farrukhab":["Uttar Pradesh","Farrukhabad"],"chitrakoot dham":["Uttar Pradesh","Chitrakoot"],"ambedkar":["Uttar Pradesh","Ambedkar Nagar"],"mahrajganj":["Uttar Pradesh","Maharajganj"],"padrauna kushinagar":["Uttar Pradesh","Kushinagar"],"shravasti":["Uttar Pradesh","Shrawasti"],"allahabad prayagraj":["Uttar Pradesh","Prayagraj"],"bulandshahar":["Uttar Pradesh","Bulandshahr"],"shimoga":["Karnataka","Shivamogga"],"bellary":["Karnataka","Ballari"],"vijayanagara":["Karnataka","Ballari"],"belgaum":["Karnataka","Belagavi"],"bagalkot":["Karnataka","Bagalkote"],"tumkur":["Karnataka","Tumakuru"],"chamarajanagar":["Karnataka","Chamarajanagara"],"davanagiri":["Karnataka","Davanagere"],"bijapur":["Karnataka","Vijayapura"],"tuticorin":["Tamil Nadu","Thoothukkudi"],"kanniyakumari":["Tamil Nadu","Kanyakumari"],"villupuram":["Tamil Nadu","Viluppuram"],"pudhukottai":["Tamil Nadu","Pudukkottai"],"tiruchirapalli":["Tamil Nadu","Tiruchirappalli"],"ramanthapuram":["Tamil Nadu","Ramanathapuram"],"sivagangai":["Tamil Nadu","Sivaganga"],"tiruvarur":["Tamil Nadu","Thiruvarur"],"tiruvallur":["Tamil Nadu","Thiruvallur"],"karaikal":["Puducherry","Karaikal"],"puducherry":["Puducherry","Puducherry"],"kasargode":["Kerala","Kasaragod"],"hoshangabad narmadpuram":["Madhya Pradesh","Hoshangabad"],"badwani":["Madhya Pradesh","Barwani"],"bemetara":["Chhattisgarh","Bametara"],"gourela pendra marwahi":["Chhattisgarh","Bilaspur"],"lohit district":["Arunachal Pradesh","Lohit"],"baska":["Assam","Baksa"],"ri bhoi":["Meghalaya","Ribhoi"],"west garo hills tura":["Meghalaya","West Garo Hills"],"dalai tripura":["Tripura","Dhalai"],"sepahijala tripura":["Tripura","Sipahijala"],"unakoti tripura":["Tripura","Unokoti"],"kekri":["Rajasthan","Ajmer"],"sahapura":["Rajasthan","Bhilwara"],"phalodi":["Rajasthan","Jodhpur"],"balotra":["Rajasthan","Barmer"],"didwana":["Rajasthan","Nagaur"],"sriganganagar":["Rajasthan","Ganganagar"],"dudu":["Rajasthan","Jaipur"],"kotputli":["Rajasthan","Jaipur"],"ropar":["Punjab","Rupnagar"],"shaheed bhagat singh nagar":["Punjab","Shahid Bhagat Singh Nagar"],"sahibzada ajit singh nagar mohali":["Punjab","S.A.S. Nagar"],"malerkotla":["Punjab","Sangrur"],"firozpur":["Punjab","Ferozepur"],"muktsar":["Punjab","Sri Muktsar Sahib"],"kurushetra":["Haryana","Kurukshetra"],"yamuna nagar":["Haryana","Yamunanagar"],"badgam":["Jammu and Kashmir","Budgam"],"poonch":["Jammu and Kashmir","Punch"],"north delhi":["Delhi","Delhi"],"kargil":["Ladakh","Kargil"],"leh":["Ladakh","Leh"],"chandigarh":["Chandigarh","Chandigarh"],"dalai":["Tripura","Dhalai"],"sepahijala":["Tripura","Sipahijala"],"unakoti":["Tripura","Unokoti"]};
function tdaNear(a,b){if(a===b)return true;if(a.length<5||b.length<5||a.slice(0,4)!==b.slice(0,4))return false;var m=a.length,n=b.length;if(Math.abs(m-n)>2)return false;var p=[];for(var j=0;j<=n;j++)p.push(j);for(var i=1;i<=m;i++){var c=[i];for(var jj=1;jj<=n;jj++)c[jj]=Math.min(p[jj]+1,c[jj-1]+1,p[jj-1]+(a[i-1]===b[jj-1]?0:1));p=c;}return p[n]<=2;}
var _tdaI=tgIdx;tgIdx=function(){var I=_tdaI();if(!I||typeof A==='undefined'||!A||I._tdaA===A)return I;I._tdaA=A;
  try{var keys=[...I.d.keys()],al={};Object.keys(TDA_AL).forEach(function(n){var v=TDA_AL[n];al[stKey(v[0])+'|'+n.replace(/[^a-z]/g,'')]=stKey(v[0])+'|'+dKey(v[1]);});
    A.rto.forEach(function(x){var s=[...x.st][0];var k=stKey(dims.state[s])+'|'+dKey(dims.district[x.di]);if(I.d.has(k))return;var t=al[k];
      if(!t||!I.d.has(t)){t=null;var p=k.split('|');for(var i=0;i<keys.length;i++){var q=keys[i].split('|');if(q[0]===p[0]&&tdaNear(p[1],q[1])){t=keys[i];break;}}}
      if(t&&I.d.has(t))I.d.set(k,I.d.get(t));});
  }catch(e){console.error('target district alias',e);}
  return I;};


// ---------- v33: month filter pinned on scroll ----------
(function(){
  var EL=null,AN=null,T=0;
  function band(){var m=document.getElementById('months');if(!m)return null;var el=m;
    for(var i=0;i<4;i++){var p=el.parentElement;if(!p||p===document.body||p.classList.contains('wrap')||/^(SECTION|HEADER|MAIN)$/.test(p.tagName))break;if(p.offsetHeight>el.offsetHeight*1.6+24)break;el=p;}
    return el;}
  function topOff(){var h=document.querySelector('header.top');if(!h)return 0;var p=getComputedStyle(h).position;return (p==='sticky'||p==='fixed')?h.getBoundingClientRect().bottom:0;}
  function unpin(){if(!EL)return;EL.classList.remove('mf-pin');EL.style.left=EL.style.width=EL.style.top='';if(AN)AN.style.height='0px';}
  function upd(){
    if(!EL||!EL.isConnected){unpin();EL=band();if(!EL)return;AN=document.createElement('div');AN.className='mf-anchor';EL.parentNode.insertBefore(AN,EL);}
    if(!EL.offsetParent&&!EL.classList.contains('mf-pin')){return;}
    T=Math.max(0,topOff());var r=AN.getBoundingClientRect();
    if(r.top<T){if(!EL.classList.contains('mf-pin')){AN.style.height=EL.offsetHeight+'px';EL.classList.add('mf-pin');}EL.style.top=T+'px';EL.style.left=r.left+'px';EL.style.width=r.width+'px';}
    else unpin();
  }
  window.addEventListener('scroll',upd,{passive:true});window.addEventListener('resize',function(){unpin();upd();});
  setTimeout(upd,900);setTimeout(upd,2500);
})();
// ---------- v33: DSE required and Month-wise matrix in one row ----------
var MXC=null,MXH=null;
function mxBack(){if(MXC&&MXH&&MXC.parentNode!==MXH)MXH.appendChild(MXC);}
function mxPair(){
  var g=$('gc_graphs');if(!g)return;
  if(!MXC){var t=$('tb_mx');if(!t)return;MXC=t.closest('.card');if(!MXC)return;MXC.id=MXC.id||'mx_card';}
  if(!$('ms_graph')||$('ms_graph').parentNode!==g){mxBack();return;}
  if(MXC.parentNode!==g){MXH=MXC.parentNode;g.appendChild(MXC);MXC.classList.add('mx-pair');try{Object.values(CH).forEach(function(x){x.resize();});}catch(e){}}
}
if(typeof gcGraphs==='function'){var _mxG=gcGraphs;gcGraphs=function(){try{mxBack();}catch(e){}var r=_mxG.apply(this,arguments);try{mxPair();}catch(e){}return r;};}
if(typeof msGraph==='function'){var _mxM=msGraph;msGraph=function(){var r=_mxM.apply(this,arguments);try{mxPair();}catch(e){}return r;};}
setTimeout(mxPair,1000);setTimeout(mxPair,2400);
// ---------- v33: BULL vs industry growth - Monthly | Cumulative ----------
var GRY='m',gryLast=null;
function grySeg(){
  var c=$('c_tr_idx');if(!c)return;var card=c.closest('.card');if(!card)return;
  var seg=card.querySelector('#gry_seg');
  if(!seg){seg=document.createElement('div');seg.className='seg';seg.id='gry_seg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Growth view');
    seg.innerHTML='<button type=button data-v=m>Monthly</button><button type=button data-v=c>Cumulative</button>';
    var h=card.querySelector('h3');card.classList.add('msy-card');(h&&h.parentNode===card?card:h.parentNode).insertBefore(seg,h?h.nextSibling:card.firstChild);
    seg.onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.v===GRY)return;GRY=b.dataset.v;grySeg();if(gryLast)chart('c_tr_idx',gryLast);};}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===GRY;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var cs=card.querySelector('.cs');if(cs)cs.textContent=GRY==='c'?'Running total of volume from the first month shown, indexed to the first month = 100':'Month volume indexed to the first month shown = 100';
}
var _gryCh=chart;chart=function(id,cfg){
  if(id==='c_tr_idx'&&cfg&&cfg.data){
    gryLast=cfg;try{grySeg();}catch(e){}
    if(GRY==='c'){
      var run=function(a){var s=0;return a.map(function(v){if(v==null)return null;s+=v;return +s.toFixed(1);});};
      var o=Object.assign({},cfg.options||{});o.plugins=Object.assign({},o.plugins||{});o.plugins.tooltip={callbacks:{label:function(c){return c.dataset.label+' (cumulative): '+c.parsed.y;}}};
      cfg=Object.assign({},cfg,{options:o,data:{labels:cfg.data.labels,datasets:cfg.data.datasets.map(function(d){return Object.assign({},d,{label:d.label+' cumulative',data:run(d.data||[])});})}});
    }
  }
  return _gryCh.call(this,id,cfg);
};
// ---------- v34: action table without RTO machine targets ----------
if(typeof apTable==='function'){var _apT=apTable;apTable=function(P){return String(_apT(Object.assign({},P,{split:null}))).replace('No planning-sheet target found, so no unit targets are shown. ','');};}
setTimeout(grySeg,800);


// ---------- v35 (4): Month-wise matrix buttons redraw only the matrix ----------
var MX35=false;
(function(){var g=$('mxmode');if(!g)return;g.querySelectorAll('button').forEach(function(b){b.onclick=function(){
  g.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});S.mx=b.dataset.v;
  MX35=true;try{renderTrends();}catch(e){console.error('matrix',e);}finally{MX35=false;}};});})();
// ---------- v35 (1): heatmap, three lines per dealer ----------
function hm35(){
  var el=$('tb_hm');if(!el||typeof dealerRows!=='function')return;
  var av=availMonths(S.fy),sum=function(a){var s=0;av.forEach(function(m){s+=a[m]||0;});return s;};
  var rows=dealerRows().filter(function(r){return r.k!==OPEN&&(r.a.mi.some(function(v){return v>0;})||r.a.mb.some(function(v){return v>0;}));});
  rows.sort(function(x,y){return sum(y.a.mb)-sum(x.a.mb)||sum(y.a.mi)-sum(x.a.mi);});
  var M=[{n:'Industry',v:function(r,m){return r.a.mi[m];},t:function(r){return sum(r.a.mi);},f:function(v){return v?fmt(v):'·';}},
         {n:'BULL volume',v:function(r,m){return r.a.mb[m];},t:function(r){return sum(r.a.mb);},f:function(v){return v?fmt(v):'·';}},
         {n:'BULL share %',v:function(r,m){return r.a.mi[m]>0?r.a.mb[m]/r.a.mi[m]:null;},t:function(r){var i=sum(r.a.mi);return i?sum(r.a.mb)/i:null;},f:function(v){return v==null?'·':pct(v,0);}}];
  M.forEach(function(x,k){var mx=0;rows.forEach(function(r){av.forEach(function(m){var v=x.v(r,m);if(v!=null&&v>mx)mx=v;});});x.mx=x.n==='BULL share %'?Math.min(mx,0.3):mx;});
  var sh=typeof hmHeat==='function'?hmHeat:heat;
  var h='<div class="tw" style="max-height:620px"><table class="hm hm35"><thead><tr><th class="l">Dealer</th><th class="l">Measure</th>'+av.map(function(m){return '<th>'+ML[m]+'</th>';}).join('')+'<th>Total</th></tr></thead><tbody>';
  if(!rows.length)h+='<tr><td colspan="'+(av.length+3)+'" class="empty">No data for the current filters</td></tr>';
  rows.forEach(function(r,i){M.forEach(function(x,k){
    h+='<tr class="hm35-'+k+'">'+(k===0?'<td class="l hm35-d" rowspan="3" data-i="'+i+'" title="'+esc(r.n)+'">'+esc(r.n)+'</td>':'')+'<td class="l hm35-m">'+x.n+'</td>';
    av.forEach(function(m){var v=x.v(r,m);h+='<td class="c" style="'+sh(v,x.mx)+'">'+x.f(v)+'</td>';});
    h+='<td class="c hm35-t"><b>'+x.f(x.t(r))+'</b></td></tr>';});});
  h+='</tbody></table></div>';
  el.innerHTML=h;
  el.querySelectorAll('td.hm35-d').forEach(function(td){td.onclick=function(){var r=rows[+td.dataset.i];if(r&&typeof openDealer==='function')openDealer(r.k);};});
  var cap=$('hms');if(cap)cap.textContent=fyLabel(S.fy)+' · each dealer on three lines: Industry, BULL volume, BULL share % · columns are months · sorted by BULL volume';
}
if(typeof renderDealers==='function'){var _hm35=renderDealers;renderDealers=function(){var r=_hm35.apply(this,arguments);try{hm35();}catch(e){console.error('heatmap 3 lines',e);}return r;};}
// ---------- v35 (2): Market share trend by OEM - Share % | Volume ----------
var OSV='s',osvLast=null;
function osvSeg(){
  var c=$('c_tr_share');if(!c)return;var card=c.closest('.card');if(!card)return;
  var seg=card.querySelector('#osv_seg');
  if(!seg){seg=document.createElement('div');seg.className='seg';seg.id='osv_seg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Share or volume');
    seg.innerHTML='<button type=button data-v=s>Share %</button><button type=button data-v=v>Volume</button>';
    var h=card.querySelector('h3');card.classList.add('msy-card');(h&&h.parentNode===card?card:h.parentNode).insertBefore(seg,h?h.nextSibling:card.firstChild);
    seg.onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.v===OSV)return;OSV=b.dataset.v;osvSeg();if(osvLast)chart('c_tr_share',osvLast);};}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===OSV;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var cs=card.querySelector('.cs');if(cs)cs.textContent=OSV==='v'?'Registrations (units) of each OEM by month. JCB is hidden so the rest stay readable — click a legend item to show or hide an OEM':'JCB (~80% share) is hidden so the rest stay readable — click a legend item to show or hide an OEM';
}
function osvVolume(cfg){
  var pts=timeline(),oems=CO_ORDER.filter(function(c){return pts.some(function(p){return A.tl[p[0]][c][p[1]]>0;});});
  var dsIn=cfg.data.datasets||[],byIdx=oems.length===dsIn.length;
  var ds=dsIn.map(function(d,i){var c=byIdx?oems[i]:COS.indexOf(d.label);if(c==null||c<0)return Object.assign({},d,{data:d.data.map(function(){return null;})});
    return Object.assign({},d,{data:pts.map(function(p){return A.tl[p[0]][c][p[1]];})});});
  var o=Object.assign({},cfg.options||{});o.scales=Object.assign({},o.scales||{});o.scales.y=Object.assign({},o.scales.y||{},{beginAtZero:true,ticks:{callback:function(v){return v;}}});
  o.plugins=Object.assign({},o.plugins||{});o.plugins.tooltip={itemSort:function(a,b){return b.parsed.y-a.parsed.y;},callbacks:{label:function(c){return c.dataset.label+': '+(c.parsed.y==null?'—':fmt(c.parsed.y)+' units');}}};
  return Object.assign({},cfg,{options:o,data:{labels:cfg.data.labels,datasets:ds}});
}
// ---------- v35 (3): BULL vs industry growth - four lines for the territory in view ----------
function gr35Dealer(){
  var c=$('c_tr_idx'),ov=$('ov_graphs');
  if(ov&&c&&ov.contains(c)&&typeof gcDealer==='function'){try{var k=gcDealer();if(k!=null&&k>=0)return k;}catch(e){}}
  return S.geo.dealer>=0?S.geo.dealer:null;
}
function gr35Area(dk){
  if(dk!=null)return dims.dealer[dk]+' territory';
  var on=FILTERS.filter(function(f){return S.geo[f.k]>=0;});
  return on.length?on.map(function(f){return dims[f.k]&&dims[f.k][S.geo[f.k]]!=null?dims[f.k][S.geo[f.k]]:f.label;}).join(' · '):'All India';
}
function gr35Cfg(){
  var fy=S.fy,lfy=fy-1,dk=gr35Dealer(),z=function(){return [0,0,0,0,0,0,0,0,0,0,0,0];};
  var bC=z(),bL=z(),iC=z(),iL=z();
  for(var i=0;i<N;i++){if(!passGeo(i))continue;var o=i*F,f=R[o+FY];if(f!==fy&&f!==lfy)continue;if(dk!=null&&R[o+DL]!==dk)continue;
    var m=R[o+MO],q=R[o+Q],b=R[o+CO]===BULL;if(f===fy){iC[m]+=q;if(b)bC[m]+=q;}else{iL[m]+=q;if(b)bL[m]+=q;}}
  var av=availMonths(fy),cut=function(a){return a.map(function(v,m){return av.indexOf(m)>=0?v:null;});};
  var lyAv=lfy>=0?availMonths(lfy):[],cutL=function(a){return a.map(function(v,m){return lyAv.indexOf(m)>=0?v:null;});};
  var ds=[lineDs('BULL '+fyLabel(fy),cut(bC),'#1d4ed8',{borderWidth:3,yAxisID:'y'})];
  if(lfy>=0)ds.push(lineDs('BULL '+fyLabel(lfy),cutL(bL),'#f59e0b',{borderWidth:2,borderDash:[6,4],yAxisID:'y'}));
  ds.push(lineDs('Industry '+fyLabel(fy),cut(iC),'#16a34a',{borderWidth:2.5,yAxisID:'y1'}));
  if(lfy>=0)ds.push(lineDs('Industry '+fyLabel(lfy),cutL(iL),'#111111',{borderWidth:2,borderDash:[6,4],yAxisID:'y1'}));
  return {area:gr35Area(dk),cfg:{type:'line',_v35:1,data:{labels:ML.slice(),datasets:ds},options:{interaction:{mode:'index',intersect:false},
    scales:{x:{grid:{display:false}},y:{beginAtZero:true,position:'left',title:{display:true,text:'BULL units'}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},title:{display:true,text:'Industry units'}}},
    plugins:{tooltip:{callbacks:{label:function(c){return c.dataset.label+': '+(c.parsed.y==null?'—':fmt(c.parsed.y)+' units');}}}}}}};
}
var gr35Area_='';
function gr35Cap(){
  var c=$('c_tr_idx');if(!c)return;var card=c.closest('.card');if(!card)return;var cs=card.querySelector('.cs');if(!cs)return;
  var cum=typeof GRY!=='undefined'&&GRY==='c';
  cs.textContent=gr35Area_+' · BULL (left axis) and industry (right axis) registrations '+(cum?'to date, cumulative from April':'by month')+' · '+fyLabel(S.fy)+(S.fy>0?' against '+fyLabel(S.fy-1):'');
}
// ---------- v35: one chart wrapper for (2), (3), (4) ----------
var _v35Ch=chart;chart=function(id,cfg){
  if(MX35&&/^c_tr_/.test(id))return CH[id];
  if(id==='c_tr_share'&&cfg&&cfg.data){osvLast=cfg;try{osvSeg();}catch(e){}if(OSV==='v'){try{cfg=osvVolume(cfg);}catch(e){console.error('oem volume',e);}}}
  if(id==='c_tr_idx'&&cfg&&!cfg._v35){
    try{var G=gr35Cfg();gr35Area_=G.area;cfg=G.cfg;}catch(e){console.error('growth 4 lines',e);}
  }
  var res=_v35Ch.call(this,id,cfg);
  if(id==='c_tr_idx'){try{gr35Cap();}catch(e){}}
  return res;
};
setTimeout(osvSeg,800);setTimeout(gr35Cap,900);


// ---------- v37: English | Hindi ----------
var LGN={en:"English",hi:"Hindi",ta:"Tamil",te:"Telugu",kn:"Kannada",ml:"Malayalam",mr:"Marathi",gu:"Gujarati",bn:"Bengali",pa:"Punjabi",or:"Odia"};var LG={lang:'en',map:Object.create(null),orig:[],busy:false,pend:null,names:null};
function lgStore(k,v){try{if(v==null)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}
  try{var o=JSON.parse(window.name||'{}')||{};if(v==null)return o[k]||null;o[k]=v;window.name=JSON.stringify(o);}catch(e){}return null;}
function lgNames(){if(LG.names)return LG.names;var s=new Set();try{Object.keys(dims).forEach(function(k){(dims[k]||[]).forEach(function(v){v=String(v||'').trim();if(v){s.add(v);s.add(v.toUpperCase());}});});}catch(e){}
  try{var u=window.BMI_USER||{};if(u.dealer)s.add(String(u.dealer).trim());if(u.name)s.add(String(u.name).trim());}catch(e){}LG.names=s;return s;}
function lgWant(t){
  var s=t.trim();if(s.length<2||!/[A-Za-z]{2}/.test(s))return false;if(s.length>600)return false;
  if(lgNames().has(s))return false;
  if(/^[A-Z0-9 .,:·\-–—/()%+₹&]+$/.test(s)&&s.length<=8)return false;
  if(/^(BULL|JCB|CATERPILLAR|CASE|DOOSAN|DOSAN|TATA|MANITOU|MAHINDRA|ACE|ESCORTS|SANY|TIV|DSE|RTO|DPMS|YTD|FY|KPI|CSV|ASP|AM|TM|AAM|GM)$/i.test(s))return false;
  return true;
}
function lgSkip(el){for(var e=el;e&&e!==document.body;e=e.parentNode){if(e.nodeType!==1)continue;var t=e.tagName;
  if(t==='SCRIPT'||t==='STYLE'||t==='NOSCRIPT'||t==='TEXTAREA'||t==='CANVAS'||t==='OPTION'||t==='SELECT')return true;
  if(e.classList&&(e.classList.contains('notranslate')||e.classList.contains('lg-no')))return true;if(e.getAttribute&&e.getAttribute('translate')==='no')return true;}return false;}
function lgNodes(root){var out=[],w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,null),n;
  while((n=w.nextNode())){var v=n.nodeValue;if(!v||!lgWant(v))continue;if(n._lgT===v)continue;if(lgSkip(n.parentNode))continue;out.push(n);}return out;}
function lgApplyNode(n){var v=n.nodeValue,k=v.trim(),t=LG.map[k];if(t==null||t===k)return;
  if(!n._lgO){n._lgO=v;LG.orig.push(n);}var lead=v.match(/^\s*/)[0],tail=v.match(/\s*$/)[0];var nv=lead+t+tail;n._lgT=nv;n.nodeValue=nv;}
function lgAttr(){document.querySelectorAll('input[placeholder],[title]').forEach(function(e){if(lgSkip(e))return;['placeholder','title'].forEach(function(a){var v=e.getAttribute(a);if(!v)return;var k=v.trim(),o=e['_lgA'+a];if(o&&v===e['_lgV'+a])return;
  if(!lgWant(k))return;var t=LG.map[k];if(t==null){LG._need.add(k);return;}if(!o){e['_lgA'+a]=v;LG.orig.push({el:e,a:a});}e['_lgV'+a]=t;e.setAttribute(a,t);});});}
function lgToast(on,msg){var t=document.getElementById('lg_toast');if(!on){if(t)t.remove();return;}if(!t){t=document.createElement('div');t.id='lg_toast';t.className='lg-no';document.body.appendChild(t);}t.textContent=msg;}
function lgFetch(list){var M=LG.map,L=LG.lang;
  var batches=[],cur=[],len=0;list.forEach(function(s){var l=s.length+6;if(cur.length&&(len+l>5000||cur.length>=80)){batches.push(cur);cur=[];len=0;}cur.push(s);len+=l;});if(cur.length)batches.push(cur);
  return batches.reduce(function(p,b){return p.then(function(){
    return fetch('/api/page-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'translate',lang:L,texts:b})})
      .then(function(r){return r.json();}).then(function(j){if(j&&j.map)Object.keys(j.map).forEach(function(k){M[k]=j.map[k];});else throw new Error((j&&j.message)||'no answer');});});},Promise.resolve());
}
function lgRun(){
  if(LG.lang==='en')return;if(LG.busy){LG.pend=true;return;}
  var nodes=lgNodes(),need=new Set();LG._need=need;
  nodes.forEach(function(n){var k=n.nodeValue.trim();if(LG.map[k]==null)need.add(k);else lgApplyNode(n);});lgAttr();
  if(!need.size){lgToast(false);return;}
  LG.busy=true;lgToast(true,'Translating to '+(LGN[LG.lang]||LG.lang)+'…');
  lgFetch(Array.from(need)).then(function(){LG.busy=false;lgToast(false);if(LG.lang!=='en'){lgNodes().forEach(lgApplyNode);lgAttr();}if(LG.pend){LG.pend=false;setTimeout(lgRun,50);}})
    .catch(function(e){LG.busy=false;console.error('translate',e);lgToast(true,'Translation is not available right now. Please try again in a minute.');setTimeout(function(){lgToast(false);},5000);});
}
function lgRestore(){LG.orig.forEach(function(x){try{if(x.el){x.el.setAttribute(x.a,x.el['_lgA'+x.a]);x.el['_lgA'+x.a]=null;x.el['_lgV'+x.a]=null;}else if(x._lgO!=null){if(x.nodeValue===x._lgT)x.nodeValue=x._lgO;x._lgO=null;x._lgT=null;}}catch(e){}});LG.orig=[];}
function lgSet(l){if(!LGN[l])l='en';if(LG.lang!==l){lgRestore();LG.maps=LG.maps||{};LG.map=LG.maps[l]||(LG.maps[l]=Object.create(null));}LG.lang=l;lgStore('bmi_lang',l);document.documentElement.lang=l;var s=document.getElementById('lang_sel');if(s&&s.value!==l)s.value=l;
  try{if(typeof bmiLog==='function')bmiLog('Language',l);}catch(e){}
  if(l!=='en')lgRun();else{lgRestore();lgToast(false);}}
(function(){
  function mount(){if(document.getElementById('lang_sel'))return true;var r=document.getElementById('reset');if(!r)return false;
    var w=document.createElement('label');w.className='btn lang-wrap notranslate';w.setAttribute('translate','no');w.title='Language / भाषा';
    w.innerHTML='<span aria-hidden=true>&#127760;</span><select id=lang_sel aria-label="Language"><option value=en>English</option><option value=hi>हिन्दी (Hindi)</option><option value=ta>தமிழ் (Tamil)</option><option value=te>తెలుగు (Telugu)</option><option value=kn>ಕನ್ನಡ (Kannada)</option><option value=ml>മലയാളം (Malayalam)</option><option value=mr>मराठी (Marathi)</option><option value=gu>ગુજરાતી (Gujarati)</option><option value=bn>বাংলা (Bengali)</option><option value=pa>ਪੰਜਾਬੀ (Punjabi)</option><option value=or>ଓଡ଼ିଆ (Odia)</option></select>';
    r.parentNode.insertBefore(w,r);var s=w.querySelector('select');s.value=LG.lang;s.onchange=function(){lgSet(s.value);};return true;}
  if(!mount()){var t=0,iv=setInterval(function(){if(mount()||++t>40)clearInterval(iv);},250);}
  var x;new MutationObserver(function(){if(LG.lang==='en')return;clearTimeout(x);x=setTimeout(lgRun,350);}).observe(document.body,{childList:true,subtree:true,characterData:true});
  var qm=location.search.match(/[?&]lang=([a-z]{2})\b/),sv=lgStore('bmi_lang'),want=(qm&&LGN[qm[1]])?qm[1]:(LGN[sv]?sv:'en');
  if(want!=='en')setTimeout(function(){lgSet(want);},1200);
})();


// ---------- v38: BULL growth % and BULL share % lines under the BULL vs industry growth table ----------
function gr38Rows(){
  var el=$('c_tr_idx');if(!el||!el.parentNode)return;
  var tab=el.parentNode.nextElementSibling;if(!tab||!tab.classList.contains('gt-ch'))return;
  var tb=tab.querySelector('tbody');if(!tb)return;
  tb.querySelectorAll('tr.gr38').forEach(function(r){r.remove();});
  var ch=CH['c_tr_idx'];if(!ch||!ch.data)return;
  var L=ch.data.labels||[],DS=ch.data.datasets||[];
  var fy=S.fy,tC=fyLabel(fy),tL=fy>0?fyLabel(fy-1):null;
  var get=function(lab){for(var i=0;i<DS.length;i++){if(String(DS[i].label||'')===lab)return DS[i].data||[];}return null;};
  var bC=get('BULL '+tC),bL=tL?get('BULL '+tL):null,iC=get('Industry '+tC);
  if(!bC)return;
  var num=function(v){if(v==null)return null;if(typeof v==='object')v=v.y;return (v==null||!isFinite(v))?null:+v;};
  var cum=typeof GRY!=='undefined'&&GRY==='c';
  var row=function(name,cells){var tr=document.createElement('tr');tr.className=tb.querySelector('tr.gr38')?'gr38':'gr38 gr38-f';
    tr.innerHTML='<td>'+name+'</td>'+cells.map(function(c){return '<td class=r>'+c+'</td>';}).join('');tb.appendChild(tr);};
  var tag=cum?' · to date':'';
  if(iC){
    row('<i class=gt-sw style="background:#0891b2"></i>BULL vs Industry (share %'+tag+')',L.map(function(_,i){
      var a=num(bC[i]),b=num(iC[i]);if(a==null||b==null||b<=0)return '—';
      return '<b>'+Math.round(a/b*100)+'%</b>';}));
  }
  if(bL){
    row('<i class=gt-sw style="background:#7c3aed"></i>BULL vs BULL last year (growth %'+tag+')',L.map(function(_,i){
      var a=num(bC[i]),b=num(bL[i]);if(a==null||b==null||b<=0)return '—';
      var g=Math.round((a-b)/b*100);return '<b style="color:'+(g>=0?'#1e8e3e':'#c62828')+'">'+(g>0?'+':'')+g+'%</b>';}));
  }
}
var _v38Ch=chart;chart=function(id,cfg){
  var res=_v38Ch.apply(this,arguments);
  if(id==='c_tr_idx'){try{gr38Rows();}catch(e){console.error('growth table lines',e);}}
  return res;
};
setTimeout(function(){try{gr38Rows();}catch(e){}},1000);

var LPD=window.__BMI.LPD;
// ---------- v42 (1): score card cells - red / green heatmap on the fixed limits, light near the middle, dark further out ----------
// t = 0 at the red limit, 1 at the green limit (e.g. coverage 40% -> 0, 80% -> 1). Middle (60%) = pale yellow.
// Below the middle: pale red -> dark red (darkest at t = -0.5, e.g. 20%). Above: pale green -> dark green (darkest at t = 1.5, e.g. 100%).
function hvMix(a,b,f){return a.map(function(x,i){return Math.round(x+(b[i]-x)*f);});}
function v40Heat(t){
  if(t==null||!isFinite(t))return '';
  var d=t-0.5,u=Math.min(1,Math.abs(d)),Y=[255,244,204],L=d<0?[247,178,168]:[184,228,193],D=d<0?[127,29,29]:[20,83,45];
  var c=u<0.3?hvMix(Y,L,u/0.3):hvMix(L,D,(u-0.3)/0.7);
  return 'background:rgb('+c.join(',')+');color:'+(u>0.55?'#fff':(d<0?'#5f1414':'#0f3d22'))+';font-weight:700';
}
if(typeof gcTint==='function')gcTint=function(v,lim){if(v==null||!isFinite(v))return '';return v40Heat((v*100-lim[0])/(lim[1]-lim[0]));};
if(typeof dscTint==='function')dscTint=function(t){return v40Heat(t);};
// ---------- v40 (3): delinquency (loss pool) box ----------
function lpFmt(v){v=v||0;return Math.abs(v)>=1e7?'₹'+(v/1e7).toLocaleString('en-IN',{maximumFractionDigits:2,minimumFractionDigits:2})+' Cr':'₹'+(v/1e5).toLocaleString('en-IN',{maximumFractionDigits:1,minimumFractionDigits:1})+' L';}
function lpInView(){
  var sq=function(x){return String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'');};
  var rows=(S.bsLast||bsBuild()).rows,set={},sts={};rows.forEach(function(r){var n=dims.dealer[r.k];if(n!=null)set[sq(n)]=1;if(r.st)sts[sq(r.st)]=1;});
  var dlSel=S.geo&&S.geo.dealer>=0,geoOn=FILTERS.some(function(f){return S.geo[f.k]>=0;});
  return LPD.rows.map(function(r){return {dl:r[0],name:r[1],st:r[2],fin:r[3],cust:r[4],loc:r[5],model:r[6],band:r[7],cat:r[8],prin:r[9],sh:r[10],risk:r[11],rem:r[12]};})
    .filter(function(x){if(x.dl)return !!set[sq(x.dl)];if(dlSel)return false;return !geoOn||!!sts[sq(x.st)];});
}
function lpBox(){
  var host=$('bs_kpi');if(!host)return;
  var el=$('lp_kpi');
  if(!el){el=document.createElement('div');el.id='lp_kpi';el.className='sc-k';el.setAttribute('role','button');el.tabIndex=0;el.innerHTML='<i>Delinquency (loss pool)</i><b>—</b><span></span>';host.appendChild(el);
    el.onclick=lpPop;el.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();lpPop();}};}
  var b=el.querySelector('b'),s=el.querySelector('span'),v,t,tone=null;
  if(!LPD.ok){v='—';t='loss pool sheet not readable';}
  else{var L=lpInView(),risk=L.reduce(function(a,x){return a+(x.risk||0);},0),prin=L.reduce(function(a,x){return a+x.prin;},0);
    v=L.length?lpFmt(risk):'₹0';t=L.length?'BULL risk · '+L.length+' account'+(L.length>1?'s':'')+' · principal '+lpFmt(prin)+' · click for dealer list':'no account in the EMI pending list';tone=L.length?0:1;}
  if(b.textContent!==v)b.textContent=v;if(s.textContent!==t)s.textContent=t;
  try{dvTone(el,tone);}catch(e){}
}
var LP_OPEN={};
function lpPop(){
  var L=lpInView(),old=$('lp_pop');if(old)old.remove();
  var R=function(n){return n==null?'—':Math.round(n).toLocaleString('en-IN');};
  var NOT='Dealer not given / not matched';
  var by={};L.forEach(function(x){var k=x.dl||NOT;var o=by[k]||(by[k]={dl:k,st:{},n:0,prin:0,risk:0,old:0,acc:[]});o.n++;o.prin+=x.prin;o.risk+=(x.risk||0);if(/above 180|>180|>365|181|271/i.test(x.cat+' '+x.band))o.old++;if(x.st)o.st[x.st]=1;o.acc.push(x);});
  var G=Object.keys(by).map(function(k){return by[k];}).sort(function(a,b){return (a.dl===NOT)-(b.dl===NOT)||b.risk-a.risk;});
  var tr=L.reduce(function(a,x){return a+(x.risk||0);},0),tp=L.reduce(function(a,x){return a+x.prin;},0);
  var body=G.map(function(o,i){
    var open=!!LP_OPEN[o.dl];
    var h='<tr class=lp-dl data-k="'+esc(o.dl)+'"><td>'+(i+1)+'</td><td><button type=button class=lp-tg aria-expanded='+open+'>'+(open?'−':'+')+'</button> <b>'+esc(o.dl)+'</b></td><td>'+esc(Object.keys(o.st).join(', '))+'</td><td class=r>'+o.n+'</td><td class=r>'+o.old+'</td><td class=r>'+R(o.prin)+'</td><td class=r><b>'+R(o.risk)+'</b></td><td class=r>'+(tr?Math.round(o.risk/tr*100)+'%':'—')+'</td></tr>';
    if(open){h+='<tr class=lp-acc><td></td><td colspan=7><table><thead><tr><th>Customer</th><th>Sheet dealer name</th><th>Location</th><th>Financier</th><th>Model</th><th>Delay</th><th class=r>Principal (₹)</th><th class=r>BULL share</th><th class=r>BULL risk (₹)</th><th>Remarks</th></tr></thead><tbody>'
      +o.acc.sort(function(a,b){return (b.risk||0)-(a.risk||0);}).map(function(x){return '<tr><td>'+esc(x.cust)+'</td><td>'+esc(x.name||'—')+'</td><td>'+esc(x.loc)+'</td><td>'+esc(x.fin)+'</td><td>'+esc(x.model)+'</td><td>'+esc(x.band||x.cat)+'</td><td class=r>'+R(x.prin)+'</td><td class=r>'+(x.sh==null?'—':x.sh+'%')+'</td><td class=r><b>'+R(x.risk)+'</b></td><td class=lp-rem>'+esc(x.rem||'—')+'</td></tr>';}).join('')+'</tbody></table></td></tr>';}
    return h;}).join('');
  var d=document.createElement('div');d.id='lp_pop';
  d.innerHTML='<div class=do-box role=dialog aria-modal=true aria-label="Delinquency loss pool"><div class=do-hd><div><h3>Delinquency (loss pool) · dealer-wise</h3><div class=cs>'+L.length+' account'+(L.length===1?'':'s')+' with EMI pending more than 3 months · '+esc(LPD.month||'')+' list · principal outstanding '+lpFmt(tp)+' · BULL risk '+lpFmt(tr)+' (principal × BULL loss share %) · sheet read '+esc(LPD.asOf||'—')+'</div></div><button type=button class=btn id=lp_x aria-label=Close>Close ✕</button></div>'
   +(L.length?'<div class=do-wrap><table class=lp-main><thead><tr><th>#</th><th>Dealer</th><th>State</th><th class=r>Accounts</th><th class=r>Above 180 days</th><th class=r>Principal outstanding (₹)</th><th class=r>BULL risk (₹)</th><th class=r>Share of risk</th></tr></thead><tbody>'+body
   +'</tbody><tfoot><tr><td></td><td colspan=2><b>Total</b></td><td class=r>'+L.length+'</td><td class=r>'+G.reduce(function(a,o){return a+o.old;},0)+'</td><td class=r>'+R(tp)+'</td><td class=r><b>'+R(tr)+'</b></td><td></td></tr></tfoot></table></div>':'<p style="padding:16px">No account in the EMI pending list for the dealers in view.</p>')+'</div>';
  document.body.appendChild(d);
  var close=function(){d.remove();document.removeEventListener('keydown',k);},k=function(e){if(e.key==='Escape')close();};
  document.addEventListener('keydown',k);
  d.addEventListener('click',function(e){if(e.target===d){close();return;}var row=e.target.closest('tr.lp-dl');if(row){var key=row.getAttribute('data-k');LP_OPEN[key]=!LP_OPEN[key];var sc=d.querySelector('.do-wrap');var top=sc?sc.scrollTop:0;close();lpPop();var s2=$('lp_pop')&&$('lp_pop').querySelector('.do-wrap');if(s2)s2.scrollTop=top;}});
  $('lp_x').onclick=close;$('lp_x').focus();
}
// ---------- v40 (4): RECEIVABLES group (DO + delinquency), red border ----------
function rcGroup(){
  var host=$('bs_kpi');if(!host||!host.children.length)return;
  lpBox();
  var w=$('rc_wrap');
  if(!w){w=document.createElement('div');w.id='rc_wrap';w.innerHTML='<em>RECEIVABLES</em>';host.appendChild(w);}
  ['do_kpi','lp_kpi'].forEach(function(id){var b=$(id);if(b&&b.parentNode!==w)w.appendChild(b);if(b&&b.style.order)b.style.order='';if(b&&b.style.display)b.style.display='';});
  var o=$('do_kpi'),p=$('lp_kpi');if(o&&p&&o.nextSibling!==p)w.insertBefore(o,p);
  if(w.style.order!=='41')w.style.order='41';
  var lp=$('lp_kpi');if(lp){var s=lp.querySelector('small.kp-per');var lab=LPD.month?LPD.month+' list':'';if(s&&lab&&s.textContent!==lab)s.textContent=lab;}
  if(typeof KX_OPEN!=='undefined'){var want=KX_OPEN?'':'none';if(w.style.display!==want)w.style.display=want;}
}
var _rcR=render;render=function(){_rcR.apply(this,arguments);try{rcGroup();}catch(e){console.error('receivables',e);}};
if(typeof kxApply==='function'){var _rcK=kxApply;kxApply=function(){_rcK.apply(this,arguments);try{rcGroup();}catch(e){}};}
var _rcH=$('bs_kpi');if(_rcH)new MutationObserver(function(){try{rcGroup();}catch(e){}}).observe(_rcH,{childList:true});
setTimeout(rcGroup,800);setTimeout(rcGroup,1500);setTimeout(rcGroup,3200);

window.BMI_SCR_URL="/api/bmi-scr";
// ---------- v43: Screen time KPI box ----------
function scrDur(s){s=Math.max(0,Math.round(+s||0));var h=Math.floor(s/3600),m=Math.round(s%3600/60);if(m===60){h++;m=0;}return h?h+'h '+m+'m':m+'m';}
function scrData(){var d=window.BMI_SCR;return d&&Array.isArray(d.rows)?d:null;}
var SCR_KEEP=false;
function scrBox(){
  var host=$('bs_kpi');if(!host||!host.children.length)return;
  var D=scrData(),adm=!!(D&&D.admin);
  if(adm&&!SCR_KEEP&&typeof KX_KEEP!=='undefined'){KX_KEEP.push(/^screen time/i);SCR_KEEP=true;}
  var el=$('scr_kpi');
  if(!el){el=document.createElement('div');el.id='scr_kpi';el.className='sc-k';el.innerHTML='<i>'+(adm?'Working time':'My working time')+'</i><b>—</b><span></span>';host.appendChild(el);
    if(adm){el.setAttribute('role','button');el.tabIndex=0;el.onclick=scrPop;el.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();scrPop();}};}}
  var b=el.querySelector('b'),s=el.querySelector('span'),v='—',t='',tone=null;
  if(!D||!D.at){t='first summary comes at the next update (10 AM / 2 PM / 6 PM)';}
  else if(adm){
    var R=D.rows,seenT=R.filter(function(r){return r.oT>0||r.tT>0;}),seen7=R.filter(function(r){return r.o7>0||r.t7>0;});
    var sT=R.reduce(function(a,r){return a+r.tT;},0),s7=R.reduce(function(a,r){return a+r.t7;},0);
    v=Math.round(sT/60)+' min';t='today · 7 days: '+Math.round(s7/60)+' min';tone=null;
  } else {
    var me=D.rows[0]||{tT:0,t7:0,oT:0,o7:0};
    v=Math.round((me.tT||0)/60)+' min';t='today · 7 days: '+Math.round((me.t7||0)/60)+' min';
  }
  if(b.textContent!==v)b.textContent=v;if(s.textContent!==t)s.textContent=t;
  try{dvTone(el,tone);}catch(e){}
  var p=el.querySelector('small.kp-per'),lab=D&&D.at?'as of '+D.at:'';if(p&&lab&&p.textContent!==lab)p.textContent=lab;
}
var SCR_Q='';
function scrPop(){
  var D=scrData();if(!D)return;var old=$('scr_pop');if(old)old.remove();
  var q=SCR_Q.toLowerCase(),R=D.rows.filter(function(r){return !q||(r.n+' '+r.e+' '+r.r+' '+r.dl).toLowerCase().indexOf(q)>=0;}).sort(function(a,b){return b.tT-a.tT||b.t7-a.t7||(b.last>a.last?1:-1);});
  var st=function(r){return r.oT>0||r.tT>0?['Active today','sg']:r.o7>0||r.t7>0?['Seen this week','sa']:['Not seen 7 days','sr'];};
  var rowH=R.map(function(r,i){var s=st(r);return '<tr><td>'+(i+1)+'</td><td><b>'+esc(r.n||r.e)+'</b><div class=scr-sm>'+esc(r.e)+'</div></td><td>'+esc(r.r||'—')+'</td><td>'+esc(r.dl||'—')+'</td><td class=r><b>'+scrDur(r.tT)+'</b></td><td class=r>'+r.oT+'</td><td class=r>'+scrDur(r.t7)+'</td><td class=r>'+r.o7+'</td><td class=r>'+(r.o7?scrDur(r.t7/r.o7):'—')+'</td><td>'+esc(r.last||'—')+'</td><td><span class="scr-st '+s[1]+'">'+s[0]+'</span></td></tr>';}).join('');
  var d=document.createElement('div');d.id='scr_pop';
  d.innerHTML='<div class=do-box role=dialog aria-modal=true aria-label="Working time"><div class=do-hd><div><h3>Working time · who has seen the dashboard</h3><div class=cs>Active time (tab visible, used in the last 5 minutes) · today and last 7 days · as of '+esc(D.at)+' (updated 10 AM, 2 PM, 6 PM)</div></div><div style="display:flex;gap:8px;align-items:center"><input id=scr_q type=search placeholder="Search name / email / dealer" value="'+esc(SCR_Q)+'" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;min-width:220px"><button type=button class=btn id=scr_csv>CSV</button><button type=button class=btn id=scr_x aria-label=Close>Close ✕</button></div></div>'
    +'<div class=do-wrap><table><thead><tr><th>#</th><th>Person</th><th>Role</th><th>Dealer</th><th class=r>Today</th><th class=r>Opens today</th><th class=r>7 days</th><th class=r>Opens 7 days</th><th class=r>Avg / open</th><th>Last seen</th><th>Status</th></tr></thead><tbody>'
    +(rowH||'<tr><td colspan=11 style="padding:16px">No one matches.</td></tr>')+'</tbody></table></div></div>';
  document.body.appendChild(d);
  var close=function(){d.remove();document.removeEventListener('keydown',k);},k=function(e){if(e.key==='Escape')close();};
  document.addEventListener('keydown',k);d.addEventListener('click',function(e){if(e.target===d)close();});$('scr_x').onclick=close;
  var qi=$('scr_q');qi.oninput=function(){SCR_Q=qi.value;var pos=qi.selectionStart;close();scrPop();var n=$('scr_q');n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}};
  $('scr_csv').onclick=function(){var c=[['Person','Email','Role','Dealer','Today (min)','Opens today','7 days (min)','Opens 7 days','Last seen']].concat(R.map(function(r){return [r.n,r.e,r.r,r.dl,Math.round(r.tT/60),r.oT,Math.round(r.t7/60),r.o7,r.last];}))
    .map(function(a){return a.map(function(x){x=String(x==null?'':x);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;}).join(',');}).join('\n');
    try{download('screen_time.csv',c);}catch(e){console.error(e);}};
  if(!SCR_Q)$('scr_x').focus();
}
var _scrR=render;render=function(){_scrR.apply(this,arguments);try{scrBox();}catch(e){console.error('screen time',e);}};
var _scrH=$('bs_kpi');if(_scrH)new MutationObserver(function(){try{scrBox();}catch(e){}}).observe(_scrH,{childList:true});
setTimeout(scrBox,700);setTimeout(scrBox,1600);setTimeout(scrBox,3300);


// ---------- v45 (1)(2): Loss pool box and dealer list without BULL share, BULL risk and remarks ----------
if(typeof lpInView==='function'){
lpBox=function(){
  var host=$('bs_kpi');if(!host)return;
  var el=$('lp_kpi');
  if(!el){el=document.createElement('div');el.id='lp_kpi';el.className='sc-k';el.setAttribute('role','button');el.tabIndex=0;el.innerHTML='<i>Loss pool</i><b>—</b><span></span>';host.appendChild(el);
    el.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();lpPop();}};}
  el.onclick=function(){lpPop();};
  var ti=el.querySelector('i');if(ti&&ti.textContent!=='Loss pool')ti.textContent='Loss pool';
  var b=el.querySelector('b'),s=el.querySelector('span'),v,t,tone=null;
  if(!LPD.ok){v='—';t='loss pool sheet not readable';}
  else{var L=lpInView(),prin=L.reduce(function(a,x){return a+x.prin;},0);
    v=L.length?lpFmt(prin):'₹0';t=L.length?'principal outstanding · '+L.length+' account'+(L.length>1?'s':'')+' · click for dealer list':'no account in the EMI pending list';tone=L.length?0:1;}
  if(b.textContent!==v)b.textContent=v;if(s.textContent!==t)s.textContent=t;
  try{dvTone(el,tone);}catch(e){}
};
lpPop=function(){
  var L=lpInView(),old=$('lp_pop');if(old)old.remove();
  var R=function(n){return n==null?'—':Math.round(n).toLocaleString('en-IN');};
  var NOT='Dealer not given / not matched';
  var by={};L.forEach(function(x){var k=x.dl||NOT;var o=by[k]||(by[k]={dl:k,st:{},n:0,prin:0,old:0,acc:[]});o.n++;o.prin+=x.prin;if(/above 180|>180|>365|181|271/i.test(x.cat+' '+x.band))o.old++;if(x.st)o.st[x.st]=1;o.acc.push(x);});
  var G=Object.keys(by).map(function(k){return by[k];}).sort(function(a,b){return (a.dl===NOT)-(b.dl===NOT)||b.prin-a.prin;});
  var tp=L.reduce(function(a,x){return a+x.prin;},0);
  var body=G.map(function(o,i){
    var open=!!LP_OPEN[o.dl];
    var h='<tr class=lp-dl data-k="'+esc(o.dl)+'"><td>'+(i+1)+'</td><td><button type=button class=lp-tg aria-expanded='+open+'>'+(open?'−':'+')+'</button> <b>'+esc(o.dl)+'</b></td><td>'+esc(Object.keys(o.st).join(', '))+'</td><td class=r>'+o.n+'</td><td class=r>'+o.old+'</td><td class=r><b>'+R(o.prin)+'</b></td><td class=r>'+(tp?Math.round(o.prin/tp*100)+'%':'—')+'</td></tr>';
    if(open){h+='<tr class=lp-acc><td></td><td colspan=6><table><thead><tr><th>Customer</th><th>Sheet dealer name</th><th>Location</th><th>Financier</th><th>Model</th><th>Delay</th><th class=r>Principal (₹)</th></tr></thead><tbody>'
      +o.acc.sort(function(a,b){return b.prin-a.prin;}).map(function(x){return '<tr><td>'+esc(x.cust)+'</td><td>'+esc(x.name||'—')+'</td><td>'+esc(x.loc)+'</td><td>'+esc(x.fin)+'</td><td>'+esc(x.model)+'</td><td>'+esc(x.band||x.cat)+'</td><td class=r><b>'+R(x.prin)+'</b></td></tr>';}).join('')+'</tbody></table></td></tr>';}
    return h;}).join('');
  var d=document.createElement('div');d.id='lp_pop';
  d.innerHTML='<div class=do-box role=dialog aria-modal=true aria-label="Loss pool"><div class=do-hd><div><h3>Loss pool · dealer-wise</h3><div class=cs>'+L.length+' account'+(L.length===1?'':'s')+' with EMI pending more than 3 months · '+esc(LPD.month||'')+' list · principal outstanding '+lpFmt(tp)+' · sheet read '+esc(LPD.asOf||'—')+'</div></div><button type=button class=btn id=lp_x aria-label=Close>Close ✕</button></div>'
   +(L.length?'<div class=do-wrap><table class=lp-main><thead><tr><th>#</th><th>Dealer</th><th>State</th><th class=r>Accounts</th><th class=r>Above 180 days</th><th class=r>Principal outstanding (₹)</th><th class=r>Share of principal</th></tr></thead><tbody>'+body
   +'</tbody><tfoot><tr><td></td><td colspan=2><b>Total</b></td><td class=r>'+L.length+'</td><td class=r>'+G.reduce(function(a,o){return a+o.old;},0)+'</td><td class=r><b>'+R(tp)+'</b></td><td></td></tr></tfoot></table></div>':'<p style="padding:16px">No account in the EMI pending list for the dealers in view.</p>')+'</div>';
  document.body.appendChild(d);
  var close=function(){d.remove();document.removeEventListener('keydown',k);},k=function(e){if(e.key==='Escape')close();};
  document.addEventListener('keydown',k);
  d.addEventListener('click',function(e){if(e.target===d){close();return;}var row=e.target.closest('tr.lp-dl');if(row){var key=row.getAttribute('data-k');LP_OPEN[key]=!LP_OPEN[key];var sc=d.querySelector('.do-wrap');var top=sc?sc.scrollTop:0;close();lpPop();var s2=$('lp_pop')&&$('lp_pop').querySelector('.do-wrap');if(s2)s2.scrollTop=top;}});
  $('lp_x').onclick=close;$('lp_x').focus();
};
}
// ---------- v45 (3): BULL vs industry growth - Share % tab, open by default ----------
if(typeof GRY!=='undefined')GRY='p';
function gr45Seg(){
  var seg=$('gry_seg');if(!seg)return;
  if(!seg.querySelector('button[data-v=p]')){var b=document.createElement('button');b.type='button';b.dataset.v='p';b.textContent='Share %';seg.insertBefore(b,seg.firstChild);}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===GRY;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
function gr45Cfg(){
  var G=gr35Cfg(),DS=G.cfg.data.datasets,fy=S.fy;
  var get=function(lab){for(var i=0;i<DS.length;i++)if(DS[i].label===lab)return DS[i].data;return null;};
  var sh=function(b,n){return (b||[]).map(function(v,m){var x=n?n[m]:null;return v==null||x==null||x<=0?null:Math.round(v/x*1000)/10;});};
  var ds=[lineDs('BULL share '+fyLabel(fy),sh(get('BULL '+fyLabel(fy)),get('Industry '+fyLabel(fy))),'#1d4ed8',{borderWidth:3})];
  if(fy>0)ds.push(lineDs('BULL share '+fyLabel(fy-1),sh(get('BULL '+fyLabel(fy-1)),get('Industry '+fyLabel(fy-1))),'#f59e0b',{borderWidth:2,borderDash:[6,4]}));
  return {area:G.area,cfg:{type:'line',_v35:1,_v45:1,data:{labels:ML.slice(),datasets:ds},options:{interaction:{mode:'index',intersect:false},
    scales:{x:{grid:{display:false}},y:{beginAtZero:true,title:{display:true,text:'BULL share of industry (%)'},ticks:{callback:function(v){return v+'%';}}}},
    plugins:{tooltip:{callbacks:{label:function(c){return c.dataset.label+': '+(c.parsed.y==null?'—':c.parsed.y+'%');}}}}}}};
}
var _v45Ch=chart;chart=function(id,cfg){
  if(id==='c_tr_idx'&&cfg&&typeof GRY!=='undefined'){
    if(GRY==='p'){try{var G=gr45Cfg();cfg=G.cfg;gr35Area_=G.area;}catch(e){console.error('growth share %',e);}}
    else if(cfg._v45){try{var H=gr35Cfg();cfg=H.cfg;gr35Area_=H.area;}catch(e){}}
  }
  var res=_v45Ch.apply(this,[id,cfg]);
  if(id==='c_tr_idx'){try{gr45Seg();if(GRY==='p'){var card=$('c_tr_idx').closest('.card'),cs=card&&card.querySelector('.cs');
    if(cs)cs.textContent=gr35Area_+' · BULL share of industry registrations by month (BULL ÷ industry) · '+fyLabel(S.fy)+(S.fy>0?' against '+fyLabel(S.fy-1):'');}}catch(e){}}
  return res;
};
setTimeout(gr45Seg,900);


// ---------- v46 (2): BULL vs industry growth - Growth % tab (v47: open by default) ----------
if(typeof GRY!=='undefined')GRY='g';
function gr46Seg(){
  var seg=$('gry_seg');if(!seg)return;
  if(!seg.querySelector('button[data-v=g]')){var b=document.createElement('button');b.type='button';b.dataset.v='g';b.textContent='Growth %';
    var p=seg.querySelector('button[data-v=p]');seg.insertBefore(b,p?p.nextSibling:seg.firstChild);}
  seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.v===GRY;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
function gr46Cfg(){
  var G=gr35Cfg(),DS=G.cfg.data.datasets,fy=S.fy;
  var get=function(lab){for(var i=0;i<DS.length;i++)if(DS[i].label===lab)return DS[i].data;return null;};
  var gr=function(c,l){return (c||[]).map(function(v,m){var x=l?l[m]:null;return v==null||x==null||x<=0?null:Math.round((v-x)/x*100);});};
  var ds=[];
  if(fy>0){
    ds.push(lineDs('BULL growth vs '+fyLabel(fy-1),gr(get('BULL '+fyLabel(fy)),get('BULL '+fyLabel(fy-1))),'#7c3aed',{borderWidth:3}));
    ds.push(lineDs('Industry growth vs '+fyLabel(fy-1),gr(get('Industry '+fyLabel(fy)),get('Industry '+fyLabel(fy-1))),'#111111',{borderWidth:2,borderDash:[6,4]}));
  }
  return {area:G.area,cfg:{type:'line',_v35:1,_v46:1,data:{labels:ML.slice(),datasets:ds},options:{interaction:{mode:'index',intersect:false},
    scales:{x:{grid:{display:false}},y:{title:{display:true,text:'Growth against same month last year (%)'},ticks:{callback:function(v){return (v>0?'+':'')+v+'%';}},
      grid:{color:function(c){return c.tick&&c.tick.value===0?'#64748b':'rgba(100,116,139,.15)';},lineWidth:function(c){return c.tick&&c.tick.value===0?1.5:1;}}}},
    plugins:{tooltip:{callbacks:{label:function(c){var v=c.parsed.y;return c.dataset.label+': '+(v==null?'—':(v>0?'+':'')+v+'%');}}}}}}};
}
var _v46Ch=chart;chart=function(id,cfg){
  if(id==='c_tr_idx'&&cfg&&typeof GRY!=='undefined'){
    if(GRY==='g'){try{var G=gr46Cfg();cfg=G.cfg;gr35Area_=G.area;}catch(e){console.error('growth %',e);}}
    else if(cfg._v46){try{var H=gr35Cfg();cfg=H.cfg;gr35Area_=H.area;}catch(e){}}
  }
  var res=_v46Ch.apply(this,[id,cfg]);
  if(id==='c_tr_idx'){try{gr46Seg();gr46Cap();}catch(e){}}
  return res;
};
function gr46Cap(){
  if(typeof GRY==='undefined'||(GRY!=='g'&&GRY!=='p'))return;
  var c=$('c_tr_idx'),card=c&&c.closest('.card'),cs=card&&card.querySelector('.cs');if(!cs)return;
  var tail=' · '+fyLabel(S.fy)+(S.fy>0?' against '+fyLabel(S.fy-1):' · no last year to compare');
  cs.textContent=gr35Area_+(GRY==='g'?' · BULL and industry growth against the same month last year (%)':' · BULL share of industry registrations by month (BULL ÷ industry)')+tail;
}
setTimeout(gr46Seg,950);setTimeout(gr46Cap,1100);setTimeout(gr46Cap,2500);

$('stamp').textContent = 'Data refreshed ' + D.updated + ' · ' + fmt(D.rowCount) + ' rows';
buildFilters();
render();
})();
