// Counts visits, and asks for a name, email and phone number before parts marked data-members open.
// data-members is the heading of the form, data-invite (optional) is the line under it, and data-button (optional) is the button.
// Load config.js, then this file, in <head>, so the locked part never flashes up.
{
  const C = window.SITE_DATA, on = !!(C && C.projectId), page = document.documentElement.dataset.page;
  const get = (box, key) => { try { return box.getItem(key) } catch (e) { return null } };
  const set = (box, key, value) => { try { box.setItem(key, value) } catch (e) {} };

  // Where the visitor came from: ?from=instagram in the link, or the site that sent them
  const SITES = { 'instagram.com': 'instagram', 'facebook.com': 'facebook', 'google.': 'google', 'bing.com': 'bing', 'linkedin.com': 'linkedin', 'wa.me': 'whatsapp', 'whatsapp.com': 'whatsapp' };
  const from = () => {
    const tag = (new URLSearchParams(location.search).get('from') || '').toLowerCase();
    if (/^[a-z0-9-]{1,20}$/.test(tag)) return tag;
    const saved = get(sessionStorage, 'from');
    if (saved) return saved;
    let host = ''; try { host = new URL(document.referrer).hostname } catch (e) {}
    if (!host || host === location.hostname) return 'direct';
    return Object.entries(SITES).find(([k]) => host.includes(k))?.[1] || 'other';
  };

  const save = async (list, data) => {
    const fields = {};
    for (const [k, v] of Object.entries(data)) fields[k] = typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v };
    const id = [...crypto.getRandomValues(new Uint8Array(15))].map(b => b.toString(16).padStart(2, '0')).join('');
    const root = `projects/${C.projectId}/databases/(default)/documents`;
    const r = await fetch(`${C.api || 'https://firestore.googleapis.com'}/v1/${root}:commit?key=${C.apiKey}`, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ update: { name: `${root}/${list}/${id}`, fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }),
    });
    if (!r.ok) throw new Error(`Not saved: ${r.status}`);
  };

  // The contact form on the home page. Without a database this stays undefined and the form opens an email instead.
  if (on) window.saveRequest = data => save('requests', { ...data, from: from() });

  if (on) {
    set(sessionStorage, 'from', from());
    // One visit for each page in each browser tab. The owner's browser is left out (see stats/index.html).
    if (page && !get(sessionStorage, 'seen-' + page) && !get(localStorage, 'owner')) {
      set(sessionStorage, 'seen-' + page, '1');
      save('visits', { page, from: from() }).catch(() => {});
    }
  }

  const CONSENT = 'Yes, EXP Realty of Canada, Inc. and Karthikeyan Baskaran may send me emails and texts about homes, programs and their services. I can stop these at any time by replying or by emailing karthik@hfxsold.com.';
  if (on && !get(localStorage, 'guide-open')) {
    document.documentElement.classList.add('locked');
    document.addEventListener('DOMContentLoaded', () => {
      const parts = document.querySelectorAll('[data-members]');
      if (!parts.length) return;
      const OPEN = parts[0].dataset.button || (page === 'slides' ? 'Open the slides' : 'Open the guide');
      const box = document.createElement('section');
      box.className = 'signup'; box.id = 'signup';
      box.innerHTML = `<div class="w"><div class="say"><h2>${parts[0].dataset.members}</h2><p>${parts[0].dataset.invite || "Tell me who you are and it opens right away. It's free, and there is no password to remember."}</p></div>
<form><label>Full name<input name="name" autocomplete="name" maxlength="100" required></label>
<label>Email<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
<label>Phone number<input name="phone" type="tel" autocomplete="tel" maxlength="30" required></label>
<label class="tick"><input name="marketing" type="checkbox"><span></span></label>
<button class="btn">${OPEN}</button><p class="error" role="alert"></p>
<p class="note">Karthikeyan Baskaran of EXP Realty of Canada, Inc. uses these details to see who is using the guide and to help you if you ask. They are stored by Google in Montreal and are not sold. The box above is optional. Email <a href="mailto:karthik@hfxsold.com">karthik@hfxsold.com</a> to see, correct or delete your details.</p></form></div>`;
      box.querySelector('.tick span').textContent = CONSENT;
      parts[0].before(box);
      const form = box.querySelector('form'), error = box.querySelector('.error'), button = box.querySelector('button');
      const phone = form.elements.phone;
      phone.addEventListener('input', () => phone.setCustomValidity(''));
      button.addEventListener('click', () => { const n = phone.value.replace(/\D/g, '').length; phone.setCustomValidity(phone.value && (n < 10 || n > 15) ? 'Enter a phone number with its area code.' : '') });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const v = k => form.elements[k].value.trim(), yes = form.elements.marketing.checked;
        button.disabled = true; button.textContent = 'Opening'; error.textContent = '';
        try {
          await save('signups', { name: v('name'), email: v('email').toLowerCase(), phone: v('phone'), marketing: yes, consent: yes ? CONSENT : '', page, from: from() });
          set(localStorage, 'guide-open', '1');
          document.documentElement.classList.remove('locked');
          box.remove();
          parts[0].tabIndex = -1; parts[0].focus({ preventScroll: true }); parts[0].scrollIntoView();
        } catch (err) {
          console.error(err);
          error.textContent = "That didn't save. Check your connection and try again, or email karthik@hfxsold.com.";
          button.disabled = false; button.textContent = OPEN;
        }
      });
      // Links to a locked step lead to the form
      const toForm = () => { if (document.body.contains(box) && location.hash && [...parts].some(p => p.querySelector(CSS.escape ? '#' + CSS.escape(location.hash.slice(1)) : location.hash))) box.scrollIntoView() };
      addEventListener('hashchange', toForm); toForm();
      document.addEventListener('click', e => { const a = e.target.closest('a[href^="#step-"]'); if (a && document.body.contains(box)) { e.preventDefault(); box.scrollIntoView(); form.elements.name.focus({ preventScroll: true }) } });
    });
  }
}
