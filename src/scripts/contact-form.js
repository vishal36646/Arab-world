// Contact and travel enquiry forms: validation, demo mode (no endpoint set) and optional POST to a form service.
const forms = document.querySelectorAll('form[data-plain-form]');
const params = new URLSearchParams(location.search);

forms.forEach((form) => {
  const status = form.querySelector('[data-status]');
  const need = form.querySelector('select[name="need"]');
  const wanted = params.get('need');
  if (need && wanted) {
    const opt = [...need.options].find((o) => o.value.toLowerCase() === wanted.toLowerCase());
    if (opt) need.value = opt.value;
  }

  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Please enter your name.' : ''),
    phone: (v) => { const d = v.replace(/\D/g, ''); return d.length < 7 || d.length > 15 || /[^\d+\s\-()]/.test(v) ? 'Please enter a valid phone number, including the country code.' : ''; },
    email: (v) => (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Please enter a valid email address.' : ''),
    need: (v, el) => (el.required && !v ? 'Please choose one.' : ''),
  };

  const setError = (el, msg) => {
    const field = el.closest('.field');
    field.querySelector('.error')?.remove();
    el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby');
    if (msg) {
      const p = document.createElement('span');
      p.className = 'error'; p.id = `${el.id}-e`; p.setAttribute('role', 'alert'); p.textContent = msg;
      field.appendChild(p);
      el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id);
    }
    return !msg;
  };
  const check = (el) => (rules[el.name] ? setError(el, rules[el.name](el.value, el)) : true);

  form.addEventListener('blur', (e) => { if (rules[e.target.name] && e.target.value) check(e.target); }, true);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = [...form.elements].filter((el) => el.name && !check(el));
    if (bad.length) {
      show('error', 'Please fix the highlighted fields and try again.');
      bad[0].focus();
      return;
    }
    const endpoint = form.dataset.endpoint;
    const btn = form.querySelector('button[type="submit"]');
    if (!endpoint) {
      show('ok', 'Demo mode: the form is checked and ready, but no form service is connected yet, so nothing was sent. Please use WhatsApp for now.');
      return;
    }
    btn.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      if (form.dataset.key) data.access_key = form.dataset.key;
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('bad status');
      form.reset();
      show('ok', 'Thank you. Your enquiry has been sent and the team will be in touch.');
    } catch {
      show('error', 'Sorry, the enquiry could not be sent. Please try WhatsApp or email instead.');
    }
    btn.disabled = false;
  });

  function show(kind, text) {
    status.hidden = false; status.dataset.state = kind; status.textContent = text;
  }
});
