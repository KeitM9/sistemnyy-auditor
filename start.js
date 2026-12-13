/* «Подготовка»: чек-лист и согласия открывают бесплатную заявку и сценарий покупки в Telegram. */
(function(){
var TX={ru:{h:'Ваш проект готов <mark>к аудиту</mark>',sub:'Отметьте три пункта о проекте и три согласия, после этого откроются кнопки.<br>Ознакомьтесь с условиями аудита: в них правила оплаты, возврата и хранения данных.',
  ph:'Проект готов',p:['Описание собрано промптом с этой страницы','Это тот проект, который нужно проверить','Ключи, пароли и личные данные заменены на [СЕКРЕТ] и [ПДн]'],
  ch:'Согласия',cnote:'Ознакомьтесь с условиями аудита: в них правила оплаты, возврата и хранения данных.',
  c:[['Принимаю <a href="https://legal.arsysai.com/privacy" target="_blank" rel="noopener">политику конфиденциальности</a>'],['Даю <a href="https://legal.arsysai.com/consent-agentproof" target="_blank" rel="noopener">согласие на обработку персональных данных</a>'],['Прочитал(а) и принимаю <a href="terms.html" target="_blank" rel="noopener">условия аудита</a>, включая правила оплаты и возврата']],
  free:'Получить код бесплатно',pay:'Узнать условия полного аудита',wait:'Отметьте все пункты, чтобы продолжить',
  note:'Личный код выдаёт @arsysai_bot. В этом же боте можно узнать, доступна ли покупка полного аудита.<br>Отчёт готов в течение 30 минут после загрузки.',
  have:'Уже есть код',up:'Загрузить описание'},
 en:{h:'Your project is ready <mark>for the audit</mark>',sub:'Tick three points about the project and three consents, then the buttons open.<br>Read the audit terms: they cover payment, refunds and data storage.',
  ph:'Project ready',p:['The description was built with the prompt on this page','This is the project that needs the check','Keys, passwords and personal data are replaced with [SECRET] and [PII]'],
  ch:'Consents',cnote:'Read the audit terms: they cover payment, refunds and data storage.',
  c:[['I accept the <a href="https://legal.arsysai.com/en#policy" target="_blank" rel="noopener">privacy policy</a>'],['I consent to <a href="https://legal.arsysai.com/en#consents" target="_blank" rel="noopener">personal data processing</a>'],['I have read and accept the <a href="terms.html?lang=en" target="_blank" rel="noopener">audit terms</a>, including payment and refunds']],
  free:'Get a free code',pay:'See full audit purchase options',wait:'Tick all points to continue',
  note:'Your personal code comes from @arsysai_bot. The bot also shows whether the full audit is available for purchase.<br>The report is ready within 30 minutes after upload.',
  have:'Already have a code',up:'Upload the description'}};
var ARW='<span class="arw"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
function L(){return document.documentElement.lang==='en'?'en':'ru'}
var box=document.getElementById('apStart');if(!box)return;var st={};
function hit(ev){
  fetch('https://agentproof-engine.vercel.app/api/audit',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'hit',ev}),keepalive:true
  }).catch(()=>{});
}
function paint(){var T=TX[L()],en=L()==='en';
 box.innerHTML='<h2>'+T.h+'</h2><p class="aps-sub">'+T.sub+'</p>'+
  '<div class="aps-grid"><h3 class="aps-hp">'+T.ph+'</h3><h3 class="aps-hc">'+T.ch+'</h3>'+[0,1,2].map(function(i){return row('p'+i,T.p[i],'aps-p')+row('c'+i,T.c[i][0],'aps-c')}).join('')+'</div>'+
  '<div class="aps-go"><a class="btn pri" data-aps="free" href="https://t.me/arsysai_bot?start=ap_free" target="_blank" rel="noopener"><span>'+T.free+'</span> '+ARW+'</a>'+
  '<a class="btn pri" data-aps href="https://t.me/arsysai_bot?start=ap_buy" target="_blank" rel="noopener"><span>'+T.pay+'</span> '+ARW+'</a></div>'+
  '<p class="aps-wait">'+T.wait+'</p><p class="aps-note">'+T.note+'</p><p class="aps-note">'+T.have+': <a href="index.html'+(en?'?lang=en':'')+'#new">'+T.up+'</a></p>';
 upd();}
function row(k,html,cl){return '<label class="aps-row '+(cl||'')+'"><input type="checkbox" data-k="'+k+'"'+(st[k]?' checked':'')+'><span>'+html+'</span></label>'}
function upd(){var all=[].every.call(box.querySelectorAll('[data-k]'),function(c){return c.checked});
 box.querySelectorAll('[data-aps]').forEach(function(a){a.classList.toggle('is-off',!all);a.setAttribute('aria-disabled',all?'false':'true')});
 var w=box.querySelector('.aps-wait');if(w)w.style.visibility=all?'hidden':'visible';}
box.addEventListener('change',function(e){var c=e.target.closest('[data-k]');if(c){st[c.dataset.k]=c.checked;upd();}});
box.addEventListener('click',function(e){
 var a=e.target.closest('[data-aps]');if(!a)return;
 if(a.classList.contains('is-off')){
   e.preventDefault();var w=box.querySelector('.aps-wait');
   if(w){w.classList.remove('aps-shake');void w.offsetWidth;w.classList.add('aps-shake')}
   return;
 }
 if(a.dataset.aps==='free')hit('free_code_click');
});
new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
paint();
hit('prep_view');
if(location.hash==='#start'){var go=function(){window.scrollTo({top:box.getBoundingClientRect().top+window.scrollY-80,behavior:'instant'})};window.addEventListener('load',function(){setTimeout(go,300);setTimeout(go,1200)})}
})();
