const controls = document.querySelector('[data-analytics-id]');
const id = controls?.dataset.analyticsId;
const key = 'confort4-analytics-choice';
const campaignKey = 'confort4-analytics-campaign';
const campaignFields = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
let active = false;

function start() {
  if (active) return;
  active = true;
  window[`ga-disable-${id}`] = false;
  window.dataLayer ||= [];
  function tag() { window.dataLayer.push(arguments); }
  window.confort4Track = (name, details = {}) => tag('event', name, {...details, page_path: location.pathname});
  tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  tag('js', new Date());
  tag('config', id, {allow_google_signals:false, allow_ad_personalization_signals:false, send_page_view:false});
  const url = new URL(location.pathname, location.origin);
  const query = new URLSearchParams(location.search);
  for (const field of campaignFields) {
    const value = query.get(field);
    if (value && /^[a-z0-9 _.-]{1,100}$/i.test(value)) url.searchParams.set(field, value);
  }
  if(url.search) {
    try { sessionStorage.setItem(campaignKey, JSON.stringify(Object.fromEntries(url.searchParams))); } catch {}
  }
  tag('set', {page_location:url.href, page_referrer:document.referrer.split(/[?#]/)[0]});
  tag('event','page_view');
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);
}

if (id && !new URLSearchParams(location.search).has('preview')) {
  const notice = controls.querySelector('[data-analytics-notice]');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  notice.hidden = ['allow','deny'].includes(choice);
  if (choice === 'allow') start();
  controls.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.analyticsChoice;
    if (action === 'settings') { notice.hidden = !notice.hidden; return; }
    if (action !== 'allow' && action !== 'deny') return;
    try { localStorage.setItem(key, action); } catch {}
    notice.hidden = true;
    if (action === 'allow') start();
    else {
      window[`ga-disable-${id}`] = true;
      delete window.confort4Track;
      try { sessionStorage.removeItem(campaignKey); } catch {}
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (name === '_ga' || name === `_ga_${id.slice(2)}`) {
          document.cookie = `${name}=; Max-Age=0; Path=/`;
          document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}`;
        }
      }
      if (active) location.reload();
    }
  });
}
