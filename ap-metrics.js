(() => {
  const key = 'ap_ph_choice_1';
  const box = document.createElement('aside');
  box.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:9999;max-width:min(390px,90vw);background:#fff;color:#676769;padding:15px;border:1px solid #676769;border-radius:14px;font:16px/1.45 system-ui';
  const note = document.createElement('div');
  const yes = document.createElement('button'), no = document.createElement('button');
  for (const button of [yes,no]) {
    button.type = 'button';
    button.style.cssText = 'cursor:pointer;font:inherit;color:#676769;background:#fff;border:1px solid #676769;border-radius:8px;margin:10px 8px 0 0;padding:8px';
  }
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.style.cssText = 'cursor:pointer;text-decoration:underline;font:inherit;color:inherit;background:none;border:none';
  box.append(note, yes, no);
  document.body.append(box);
  (document.querySelector('.site-foot') || document.body).append(settings);
  function translate() {
    const ru = document.documentElement.lang.startsWith('ru');
    note.textContent = ru ? 'Разрешить аналитику? Постхог (США) получит источник визита, просмотры, этапы проверки и клики по ссылкам на бота. Выбор действует в этой вкладке и меняется внизу страницы.' : 'Allow analytics? PostHog (US) receives the traffic source, page views, audit steps and bot link clicks. Change your choice for this tab in the footer.';
    yes.textContent = ru ? 'Разрешить' : 'Allow';
    no.textContent = ru ? 'Отказаться' : 'Decline';
    settings.textContent = ru ? 'Настройки аналитики' : 'Analytics settings';
  }
  translate();
  new MutationObserver(translate).observe(document.documentElement,{attributeFilter:['lang']});
  let visit, viewed = false;
  try { visit = JSON.parse(sessionStorage.getItem(key)); } catch {}
  const sources = ['instagram','linkedin','reddit','x','twitter','telegram','tiktok','youtube','news'];
  const params = new URLSearchParams(location.search);
  const tag = (params.get('utm_source') || params.get('from') || '').toLowerCase();
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch {}
  const source = sources.includes(tag) ? tag : host === 't.co' ? 'x' : host === 't.me' ? 'telegram' :
    sources.find(s => host === s+'.com' || host.endsWith('.'+s+'.com')) || 'other';
  const events = new Set(['view','prep_view','prep_click','code_ok','start','report','bot_free_click','bot_paid_click','bot_contact_click']);
  function send(event) {
    if (!visit?.allowed || !events.has(event) || location.origin !== 'https://agentproof.arsysai.com') return;
    if (!/^[a-f0-9-]{36}$/.test(visit.id) || ![...sources,'other'].includes(visit.source)) return;
    const properties = {source:visit.source, $process_person_profile:false, $geoip_disable:true};
    fetch('https://us.i.posthog.com/i/v0/e/', {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({api_key:'phc_t4KfnEzxmhwYpPPvHU2Qr5Xjzk5dawW326uxWd467Yr7',distinct_id:visit.id,event,properties})
    }).catch(()=>{});
  }
  function view() {
    if (!visit?.allowed || viewed) return;
    viewed = true;
    send(location.pathname.endsWith('paket.html') ? 'prep_view' : 'view');
  }
  function choose(allowed) {
    if (!allowed) viewed = false;
    visit = allowed ? (visit?.allowed ? visit : {allowed,id:crypto.randomUUID(),source}) : {allowed:false};
    try { sessionStorage.setItem(key,JSON.stringify(visit)); } catch {}
    box.hidden = true;
    view();
  }
  yes.onclick = () => choose(true);
  no.onclick = () => choose(false);
  settings.onclick = () => { box.hidden = false; yes.focus(); };
  box.hidden = typeof visit?.allowed === 'boolean';
  view();
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { visit = JSON.parse(sessionStorage.getItem(key)); } catch { visit = null; }
    box.hidden = typeof visit?.allowed === 'boolean';
  });
  document.addEventListener('ap:metric', e => send(e.detail));
  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || e.defaultPrevented || link.classList.contains('is-off')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== 'https://t.me' || url.pathname !== '/arsysai_bot') return;
    const action = url.searchParams.get('start');
    send(action === 'ap_free' ? 'bot_free_click' : action === 'ap_buy' ? 'bot_paid_click' : 'bot_contact_click');
  });
})();