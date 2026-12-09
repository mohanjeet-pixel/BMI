(function(){
if(window.__bmiClean)return;window.__bmiClean=1;
function $(i){return document.getElementById(i);}
function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function tx(e){return ((e&&e.textContent)||'').replace(/\s+/g,' ').trim().toLowerCase();}
function moveFilters(){try{var f=document.querySelector('.filters'),hd=document.querySelector('header.top');if(!f||!hd)return;var w=$('bmiFbar');if(!w){w=document.createElement('div');w.id='bmiFbar';hd.appendChild(w);}if(f.parentNode!==w)w.appendChild(f);}catch(e){console.error('bmi filters',e);}}
function hideBlocks(){try{var t=$('t-dl');if(!t)return;
qa('.mg-sec',t).forEach(function(e){if(tx(e).indexOf('dealer performance')===0)e.style.display='none';});
var dk=$('dkpis');if(dk)dk.style.display='none';
qa('.card',t).forEach(function(c){var h=tx(c.querySelector('.chead,h3'));if(h.indexOf('oem share by state')===0||(h.indexOf('india')===0&&h.indexOf('state map')>0))c.style.display='none';});
qa('.grid',t).forEach(function(g){var s=tx(g);if(g.children.length===2&&s.indexOf('bull share by state')>=0&&s.indexOf('white-space rtos')>=0)g.style.display='none';});
var ht=t.querySelector('.sc-ht'),gh=t.querySelector('.sc-gh');if(ht&&gh&&ht.parentNode!==gh)gh.appendChild(ht);
}catch(e){console.error('bmi hide',e);}}
function run(){moveFilters();hideBlocks();}
run();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);
setTimeout(run,300);setTimeout(run,1500);
})();