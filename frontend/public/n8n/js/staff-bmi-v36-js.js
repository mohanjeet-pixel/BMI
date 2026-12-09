(function(){
var KEY='bmi_ai_hidden';
function hidden(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){}try{return (JSON.parse(window.name||'{}')||{})[KEY]||{};}catch(e){return {};}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}try{var w=JSON.parse(window.name||'{}')||{};w[KEY]=o;window.name=JSON.stringify(w);}catch(e){}}
function cardKey(c){return c._aiK||c.id||(c.querySelector('h3')||{}).textContent||'ai';}
function isAi(c){if(c._isAi)return true;var h=c.querySelector(':scope>.chead h3, :scope>h3, :scope .chead h3');if(!h)return false;if(/AI insights|BULL Insights/i.test(h.textContent)){c._isAi=true;c._aiK=c.id||h.textContent;return true;}return false;}
function apply(c){var on=!!hidden()[cardKey(c)];c.classList.toggle('ai-hid',on);var b=c.querySelector('.ai-hide');if(b&&b._st!==on){b._st=on;b.textContent=on?'Show':'Hide';b.setAttribute('aria-expanded',on?'false':'true');b.title=on?'Show this AI insights section':'Hide this AI insights section';}}
function scan(){
  document.querySelectorAll('.card').forEach(function(c){
    if(!isAi(c))return;var head=c.querySelector('.chead')||c.querySelector('h3').parentNode;if(!head)return;
    if(!head.querySelector('.ai-hide')){var b=document.createElement('button');b.type='button';b.className='btn ai-hide';
      b.onclick=function(e){e.stopPropagation();var o=hidden(),k=cardKey(c);if(o[k])delete o[k];else o[k]=1;save(o);apply(c);};
      var tools=head.querySelector('.tools');if(tools)tools.appendChild(b);else head.appendChild(b);}
    apply(c);
  });
}
var x;new MutationObserver(function(){clearTimeout(x);x=setTimeout(scan,150);}).observe(document.body,{childList:true,subtree:true});
setTimeout(scan,700);setTimeout(scan,2000);
})();