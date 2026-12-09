(function(){if(typeof bmiLog!=='function')return;var U=window.BMI_USER||{};if(!U.signedIn)return;
var K='bmiQ:'+(U.email||'x'),KT='bmiQt:'+(U.email||'x'),GAP=7200000,mem=[],ls=true;
function rd(){try{return JSON.parse(localStorage.getItem(K)||'[]')||[];}catch(e){ls=false;return mem;}}
function wr(q){q=q.slice(-500);try{localStorage.setItem(K,JSON.stringify(q));}catch(e){ls=false;mem=q;}}
function last(){try{return +localStorage.getItem(KT)||0;}catch(e){return 0;}}
function ist(){var d=new Date(Date.now()+330*60000);return d.getUTCHours();}
window.bmiLog=bmiLog=function(a,d){var q=rd();q.push([String(a||'').slice(0,40),String(d==null?'':d).slice(0,160),Date.now()]);wr(q);};
function send(force){var q=rd();if(!q.length)return;var h=ist();if(!force&&(h<10||h>=20||Date.now()-last()<GAP))return;
try{localStorage.setItem(KT,String(Date.now()));}catch(e){}wr([]);
try{fetch('/api/bmi-log',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'batch',items:q.slice(0,500),tok:U.tok||''})}).catch(function(){});}catch(e){}}
bmiLog('Opened dashboard','');var rf=document.getElementById('refresh');if(rf)rf.addEventListener('click',function(){bmiLog('Refreshed data','');});
function chk(){send(!ls);}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')setTimeout(chk,0);});window.addEventListener('pagehide',chk);setInterval(chk,60000);setTimeout(chk,5000);})();