// Multi-step cost estimator UI. Runs entirely in the browser using the local rules-based engine.
// Steps: services → details → analysing → results → enquiry → summary.
// Every figure comes from src/data/estimator.js and is a synthetic demonstration figure.
import {
  estimatorServices, estimatorServiceById, defaultsFor, visibleQuestions, validate,
  estimateAll, describeAnswers, recommendations, recommendPackage, analyse, toPlainText,
  fmtAED, fmtRange, DISCLAIMER, DEMO_LABEL,
} from '../data/estimator.js';
import { iconSvg } from '../data/icons.js';
import { prefersReducedMotion } from './design.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function init(host) {
  const cfg = {
    endpoint: host.dataset.endpoint || '',
    key: host.dataset.key || '',
    wa: host.dataset.wa || '',
    contactEmail: host.dataset.email || '',
  };
  const mount = host.querySelector('[data-est-mount]');
  const live = host.querySelector('[data-est-live]');
  const STEPS = ['Services', 'Details', 'Analysis', 'Results', 'Enquiry'];
  const state = {
    step: 'services', // services | details | analysing | results | enquiry | summary
    selected: [],
    answers: {},
    qIndex: 0,
    errors: {},
    contact: { name: '', email: '', phone: '', company: '', notes: '' },
    contactErrors: {},
    submitted: null, // null | 'sent' | 'demo' | 'error'
    submitting: false,
  };
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const announce = (msg) => { if (live) { live.textContent = ''; setTimeout(() => (live.textContent = msg), 40); } };

  // ── Start (optionally from ?service=id) ──
  const params = new URLSearchParams(location.search);
  const pre = (params.get('service') || '').split(',').map((s) => s.trim()).filter((s) => estimatorServiceById(s));
  if (pre.length) {
    state.selected = [...new Set(pre)];
    state.selected.forEach((id) => (state.answers[id] = defaultsFor(id)));
    state.step = 'details';
  }

  // ── Helpers ──
  const stepNumber = () => ({ services: 1, details: 2, analysing: 3, results: 4, enquiry: 5, summary: 5 }[state.step]);
  const result = () => estimateAll(state.selected, state.answers);
  const totalText = (r) => (r.total.hi === 0 && r.hasCustom ? 'To be confirmed' : fmtRange(r.total.lo, r.total.hi));
  const currentService = () => state.selected[state.qIndex];

  function go(step, focusSelector) {
    clearTimers();
    state.step = step;
    render();
    const target = mount.querySelector(focusSelector || '[data-focus-heading]');
    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    const top = host.getBoundingClientRect().top;
    if (top < 0 || top > 160) host.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  // ── Rendering ──
  function progress() {
    const n = stepNumber();
    return `<ol class="est__steps" aria-label="Progress">${STEPS.map((s, i) => `<li ${i + 1 === n ? 'aria-current="step"' : ''} class="${i + 1 < n ? 'is-done' : ''}"><span class="est__stepno">${i + 1 < n ? iconSvg('check', 14) : i + 1}</span><span class="est__steplabel">${s}</span></li>`).join('')}</ol>`;
  }

  function renderServices() {
    return `
      <h2 class="est__title" data-focus-heading>Which services are you interested in?</h2>
      <p class="est__help">Select one or more. You can change your choices at any point before the results.</p>
      <div class="est__cards" role="group" aria-label="Services">
        ${estimatorServices.map((s) => {
          const on = state.selected.includes(s.id);
          return `<label class="est__card ${on ? 'is-on' : ''}"><input type="checkbox" name="svc" value="${s.id}" ${on ? 'checked' : ''}><span class="est__cardicon">${iconSvg(s.icon, 26)}</span><span class="est__cardtext"><strong>${esc(s.short)}</strong><small>${esc(s.text)}</small></span><span class="est__tick">${iconSvg('check', 16)}</span></label>`;
        }).join('')}
      </div>
      ${state.errors.services ? `<p class="error" role="alert">${esc(state.errors.services)}</p>` : ''}
      <div class="est__actions"><span class="est__count">${state.selected.length} selected</span><button type="button" class="btn btn--gold" data-act="to-details">Continue ${iconSvg('arrow', 18).replace('<svg', '<svg class="arrow"')}</button></div>`;
  }

  function questionHtml(serviceId, q) {
    const a = state.answers[serviceId];
    const name = `${serviceId}__${q.id}`;
    const err = state.errors[name];
    const hid = `${name}-h`;
    let body = '';
    if (q.type === 'choice' || q.type === 'multi') {
      const multi = q.type === 'multi';
      body = `<div class="est__opts" role="group" aria-labelledby="${hid}">${q.options.map((o) => {
        const on = multi ? (a[q.id] || []).includes(o.value) : a[q.id] === o.value;
        return `<label class="est__opt ${on ? 'is-on' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${esc(o.value)}" data-q="${q.id}" ${on ? 'checked' : ''}><span>${esc(o.label)}</span></label>`;
      }).join('')}</div>`;
    } else if (q.type === 'number') {
      body = `<div class="est__stepper"><button type="button" data-step="-1" data-q="${q.id}" aria-label="Decrease">${iconSvg('minus', 18)}</button><input id="${name}" type="number" inputmode="numeric" name="${name}" data-q="${q.id}" min="${q.min}" max="${q.max}" value="${esc(a[q.id])}" aria-labelledby="${hid}"><button type="button" data-step="1" data-q="${q.id}" aria-label="Increase">${iconSvg('plus', 18)}</button><span class="est__unit">${esc(q.unit || '')}</span></div>`;
    } else {
      body = `<textarea id="${name}" name="${name}" data-q="${q.id}" rows="4" placeholder="${esc(q.placeholder || '')}" aria-labelledby="${hid}">${esc(a[q.id] || '')}</textarea>`;
    }
    return `<fieldset class="est__q" ${err ? 'data-invalid="true"' : ''}><legend id="${hid}">${esc(q.label)}</legend>${q.help ? `<p class="est__help">${esc(q.help)}</p>` : ''}${body}${err ? `<p class="error" role="alert">${esc(err)}</p>` : ''}</fieldset>`;
  }

  function renderDetails() {
    const id = currentService();
    const svc = estimatorServiceById(id);
    const qs = visibleQuestions(id, state.answers[id]);
    const last = state.qIndex === state.selected.length - 1;
    return `
      <p class="est__kicker">Service ${state.qIndex + 1} of ${state.selected.length}</p>
      <h2 class="est__title" data-focus-heading>${iconSvg(svc.icon, 28)} ${esc(svc.name)}</h2>
      <p class="est__help">A few quick questions. Defaults are filled in so you can adjust only what matters.</p>
      <div class="est__qs" data-qs>${qs.map((q) => questionHtml(id, q)).join('')}</div>
      <div class="est__actions">
        <button type="button" class="btn btn--ghost" data-act="back-details">Back</button>
        <button type="button" class="btn btn--gold" data-act="next-details">${last ? 'Analyse my estimate' : 'Next service'} ${iconSvg('arrow', 18).replace('<svg', '<svg class="arrow"')}</button>
      </div>`;
  }

  function renderAnalysing() {
    const items = ['Reading your answers', 'Applying cost rules for each service', 'Checking assumptions and exclusions', 'Preparing recommendations'];
    return `
      <div class="est__analysing" role="status">
        <div class="est__orb" aria-hidden="true"><span></span><span></span><span></span></div>
        <h2 class="est__title" data-focus-heading>Analysing your requirements</h2>
        <ul class="est__checks">${items.map((t, i) => `<li data-i="${i}">${iconSvg('check', 16)}<span>${t}</span></li>`).join('')}</ul>
        <p class="est__help">Calculated locally in your browser. Nothing is sent anywhere.</p>
      </div>`;
  }

  const accentNow = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#d5a75a';

  function donut(groups) {
    const total = groups.reduce((s, g) => s + (g.lo + g.hi) / 2, 0);
    if (!total) return '';
    const COLORS = [accentNow(), '#1d3150', '#2d6b92', '#8a95b0', '#07b6d5', '#e7c98e', '#51627f'];
    const R = 54, C = 2 * Math.PI * R;
    let off = 0;
    const arcs = groups.map((g, i) => {
      const frac = (g.lo + g.hi) / 2 / total;
      const len = frac * C;
      const el = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="20" stroke-dasharray="${Math.max(0, len - 1.5)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${esc(g.name)}: ${Math.round(frac * 100)}%</title></circle>`;
      off += len;
      return el;
    }).join('');
    const legend = groups.map((g, i) => `<li><i style="background:${COLORS[i % COLORS.length]}"></i><span>${esc(g.name)}</span><b>${Math.round(((g.lo + g.hi) / 2 / total) * 100)}%</b></li>`).join('');
    return `<div class="est__donut"><svg viewBox="0 0 140 140" role="img" aria-label="Share of estimated cost by category">${arcs}</svg><ul>${legend}</ul></div>`;
  }

  function renderResults() {
    const r = result();
    const pkg = recommendPackage(state.selected);
    const paras = analyse(state.selected, state.answers, r);
    const maxMid = Math.max(1, ...r.services.map((s) => (s.lo + s.hi) / 2));
    const noFigure = r.total.hi === 0;
    return `
      <p class="est__demo" role="note">${esc(DEMO_LABEL)}</p>
      <h2 class="est__title" data-focus-heading>Your estimate</h2>
      <div class="est__dash">
        <div class="est__total">
          <span class="est__kicker">Estimated range (AED)</span>
          ${noFigure ? '<strong class="est__big">To be confirmed</strong><p class="est__help">Your request needs a manual review.</p>' : `<strong class="est__big"><span data-num="${r.total.lo}">${fmtAED(0)}</span> <em>to</em> <span data-num="${r.total.hi}">${fmtAED(0)}</span></strong>`}
          <p class="est__help">Illustrative only. Figures exclude items listed under “not included”.</p>
        </div>
        ${r.groups.length ? donut(r.groups) : ''}
      </div>
      ${r.services.filter((s) => !s.custom).length > 1 ? `<div class="est__bars" aria-label="Range by service">${r.services.filter((s) => !s.custom).map((s) => `<div class="est__bar"><span>${esc(s.name)}</span><div class="est__track" aria-hidden="true"><i style="--w:${Math.round(((s.lo + s.hi) / 2 / maxMid) * 100)}%"></i></div><b>${fmtRange(s.lo, s.hi)}</b></div>`).join('')}</div>` : ''}

      <div class="est__breakdown">
        <h3>Breakdown</h3>
        ${r.services.map((s, i) => {
          const sv = estimatorServiceById(s.id);
          return `<details ${i === 0 ? 'open' : ''}><summary><span>${iconSvg(sv.icon, 20)} ${esc(sv.name)}</span><b>${s.custom ? 'Manual review' : fmtRange(s.lo, s.hi)}</b></summary>
            <div class="est__detailbody">
              ${s.lines.length ? `<table><thead><tr><th scope="col">Component</th><th scope="col">Estimate</th></tr></thead><tbody>${s.lines.map((l) => `<tr><td>${esc(l.label)}<small>${esc(l.note || '')}</small></td><td>${fmtRange(l.lo, l.hi)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Subtotal</th><td>${fmtRange(s.lo, s.hi)}</td></tr></tfoot></table>` : ''}
              <h4>Assumptions</h4><ul>${s.assumptions.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
              ${s.extras.length ? `<h4>Not included</h4><ul>${s.extras.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
              <h4>Your answers <button type="button" class="est__linkbtn" data-act="edit" data-i="${i}">Edit</button></h4>
              <dl>${describeAnswers(s.id, state.answers[s.id]).map((d) => `<dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd>`).join('')}</dl>
            </div></details>`;
        }).join('')}
      </div>

      <div class="est__analysis">
        <h3>${iconSvg('compass', 20)} Analysis</h3>
        ${paras.map((p, i) => `<p data-line style="--i:${i}">${esc(p)}</p>`).join('')}
      </div>

      <div class="est__recs">
        <div><h3>Recommended next steps</h3><ul>${r.services.flatMap((s) => recommendations(s.id, state.answers[s.id] || {}).slice(0, 2).map((t) => `<li>${esc(t)}</li>`)).join('')}</ul></div>
        <div class="est__pkg"><span class="est__kicker">Suggested engagement (illustrative)</span><strong>${esc(pkg.name)}</strong><p>${esc(pkg.blurb)}</p></div>
      </div>

      <p class="est__disclaimer">${esc(DISCLAIMER)}</p>
      <div class="est__actions">
        <button type="button" class="btn btn--ghost" data-act="edit" data-i="0">${iconSvg('sliders', 18)} Edit my answers</button>
        <button type="button" class="btn btn--gold" data-act="to-enquiry">Get a confirmed quotation ${iconSvg('arrow', 18).replace('<svg', '<svg class="arrow"')}</button>
      </div>`;
  }

  const fld = (id, label, type, extra = {}) => {
    const err = state.contactErrors[id];
    return `<div class="field"><label for="c-${id}">${label}${extra.optional ? ' <span class="optional">(optional)</span>' : ''}</label>${type === 'textarea'
      ? `<textarea id="c-${id}" name="${id}" rows="3" ${err ? 'aria-invalid="true"' : ''}>${esc(state.contact[id])}</textarea>`
      : `<input id="c-${id}" name="${id}" type="${type}" autocomplete="${extra.ac || 'off'}" value="${esc(state.contact[id])}" ${extra.req ? 'required aria-required="true"' : ''} ${err ? `aria-invalid="true" aria-describedby="c-${id}-e"` : ''}>`}${err ? `<span class="error" id="c-${id}-e" role="alert">${esc(err)}</span>` : ''}</div>`;
  };

  function renderEnquiry() {
    const r = result();
    return `
      <h2 class="est__title" data-focus-heading>Where should we send your confirmed quotation?</h2>
      <p class="est__help">Your estimate is ready. Share your details so the team can follow up. Estimate total: <strong>${esc(totalText(r))}</strong></p>
      <form class="est__form" novalidate data-form>
        ${fld('name', 'Full name', 'text', { req: true, ac: 'name' })}
        ${fld('email', 'Business email', 'email', { req: true, ac: 'email' })}
        ${fld('phone', 'Phone number', 'tel', { req: true, ac: 'tel' })}
        ${fld('company', 'Company', 'text', { optional: true, ac: 'organization' })}
        ${fld('notes', 'Notes', 'textarea', { optional: true })}
        <div class="est__actions"><button type="button" class="btn btn--ghost" data-act="to-results">Back to results</button><button type="submit" class="btn btn--gold">Review summary ${iconSvg('arrow', 18).replace('<svg', '<svg class="arrow"')}</button></div>
      </form>`;
  }

  function renderSummary() {
    const r = result();
    const c = state.contact;
    const msgs = {
      sent: ['Your enquiry has been sent. The team will get back to you.', 'ok'],
      demo: ['Demo mode: no form service is connected yet, so nothing was sent. Use WhatsApp or copy the estimate below.', 'demo'],
      error: ['We could not send the enquiry just now. Please use WhatsApp or email instead.', 'error'],
    };
    const m = state.submitted && msgs[state.submitted];
    return `
      <p class="est__demo" role="note">${esc(DEMO_LABEL)}</p>
      <h2 class="est__title" data-focus-heading>Summary of your enquiry</h2>
      ${m ? `<div class="status" data-state="${m[1] === 'error' ? 'error' : 'ok'}" role="status">${esc(m[0])}</div>` : ''}
      <div class="est__summary">
        <dl>
          <dt>Name</dt><dd>${esc(c.name)}</dd><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Phone</dt><dd>${esc(c.phone)}</dd>
          ${c.company ? `<dt>Company</dt><dd>${esc(c.company)}</dd>` : ''}${c.notes ? `<dt>Notes</dt><dd>${esc(c.notes)}</dd>` : ''}
          <dt>Services</dt><dd>${esc(r.services.map((s) => estimatorServiceById(s.id).short).join(', '))}</dd>
          <dt>Estimated range</dt><dd><strong>${esc(totalText(r))}</strong></dd>
        </dl>
        <p class="est__disclaimer">${esc(DISCLAIMER)}</p>
      </div>
      <div class="est__final">
        <a class="btn btn--wa" href="${esc(waLink())}" target="_blank" rel="noopener">${iconSvg('chat', 18)} Send on WhatsApp</a>
        <button type="button" class="btn btn--gold" data-act="submit" ${state.submitting || state.submitted === 'sent' ? 'disabled' : ''}>${state.submitting ? 'Sending…' : state.submitted === 'sent' ? 'Enquiry sent' : 'Submit enquiry'}</button>
        <button type="button" class="btn btn--ghost" data-act="copy">${iconSvg('copy', 18)} Copy estimate</button>
        <button type="button" class="btn btn--ghost" data-act="download">${iconSvg('download', 18)} Download estimate</button>
        <button type="button" class="btn btn--ghost" data-act="restart">${iconSvg('refresh', 18)} Start again</button>
      </div>
      <p class="est__help" data-copy-note aria-live="polite"></p>
      <button type="button" class="est__linkbtn" data-act="to-enquiry">Edit my details</button>`;
  }

  function render() {
    const body = { services: renderServices, details: renderDetails, analysing: renderAnalysing, results: renderResults, enquiry: renderEnquiry, summary: renderSummary }[state.step]();
    mount.innerHTML = `${progress()}<div class="est__panel" data-step-name="${state.step}">${body}</div>`;
    host.dataset.stage = state.step;
    if (state.step === 'analysing') runAnalysis();
    if (state.step === 'results') animateResults();
  }

  // ── Step behaviours ──
  function runAnalysis() {
    const items = [...mount.querySelectorAll('.est__checks li')];
    const reduced = prefersReducedMotion();
    items.forEach((li, i) => later(() => li.classList.add('is-on'), reduced ? 0 : 450 * (i + 1)));
    later(() => go('results'), reduced ? 50 : 450 * items.length + 600);
    announce('Analysing your requirements');
  }

  function animateResults() {
    announce('Your estimate is ready');
    const nums = [...mount.querySelectorAll('[data-num]')];
    const reduced = prefersReducedMotion();
    nums.forEach((el) => {
      const target = Number(el.dataset.num);
      if (reduced) { el.textContent = fmtAED(target); return; }
      const t0 = performance.now(), dur = 1200;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = fmtAED(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1 && el.isConnected) requestAnimationFrame(tick);
      };
      el.textContent = fmtAED(target) ; // final value first so it is never wrong if frames are throttled
      requestAnimationFrame((n) => { el.textContent = fmtAED(0); tick(n); });
    });
    mount.querySelectorAll('.est__bar .est__track i').forEach((i) => i.classList.add('is-in'));
  }

  function waLink() {
    const r = result();
    const c = state.contact;
    const lines = [
      'Hello Arab World Bizz, I tried your demo cost estimator and would like a confirmed quotation.',
      `Services: ${r.services.map((s) => estimatorServiceById(s.id).short).join(', ')}`,
      `Demo estimate: ${totalText(r)}`,
    ];
    if (c.name) lines.push(`Name: ${c.name}`);
    if (c.phone) lines.push(`Phone: ${c.phone}`);
    if (c.company) lines.push(`Company: ${c.company}`);
    return `https://wa.me/${cfg.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  const planText = () => toPlainText(state.selected, state.answers, result(), state.contact);

  function validateContact() {
    const c = state.contact, e = {};
    if (c.name.trim().length < 2) e.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = 'Please enter a valid email address, for example name@company.com.';
    const digits = c.phone.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15 || /[^\d+\s\-()]/.test(c.phone)) e.phone = 'Please enter a valid phone number, including the country code.';
    return e;
  }

  async function submit() {
    if (!cfg.endpoint) { state.submitted = 'demo'; render(); focusHeading(); return; }
    state.submitting = true; render();
    try {
      const body = { access_key: cfg.key, subject: 'Estimator enquiry (demo estimate)', ...state.contact, services: state.selected.join(', '), estimate: planText() };
      const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      state.submitted = res.ok ? 'sent' : 'error';
    } catch { state.submitted = 'error'; }
    state.submitting = false; render(); focusHeading();
  }

  const focusHeading = () => { const h = mount.querySelector('[data-focus-heading]'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } };

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove(); return ok;
  }

  // ── Events (delegated) ──
  mount.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'svc') {
      state.selected = [...mount.querySelectorAll('input[name="svc"]:checked')].map((i) => i.value);
      state.selected.forEach((id) => { if (!state.answers[id]) state.answers[id] = defaultsFor(id); });
      state.errors = {};
      t.closest('.est__card').classList.toggle('is-on', t.checked);
      mount.querySelector('.est__count').textContent = `${state.selected.length} selected`;
      mount.querySelector('.error')?.remove();
      return;
    }
    if (t.dataset.q && state.step === 'details') {
      const id = currentService(), qid = t.dataset.q;
      const q = visibleQuestions(id, state.answers[id]).find((x) => x.id === qid);
      if (!q) return;
      if (q.type === 'choice') state.answers[id][qid] = t.value;
      else if (q.type === 'multi') state.answers[id][qid] = [...mount.querySelectorAll(`input[name="${t.name}"]:checked`)].map((i) => i.value);
      else if (q.type === 'number') { const v = Math.min(q.max, Math.max(q.min, Math.round(Number(t.value)))); state.answers[id][qid] = Number.isFinite(v) ? v : q.min; t.value = state.answers[id][qid]; }
      delete state.errors[`${id}__${qid}`];
      refreshQuestions(t.name, t.value);
    }
  });

  mount.addEventListener('input', (e) => {
    const t = e.target;
    if (state.step === 'details' && t.tagName === 'TEXTAREA' && t.dataset.q) state.answers[currentService()][t.dataset.q] = t.value;
    if (state.step === 'enquiry' && t.name && t.name in state.contact) state.contact[t.name] = t.value;
  });

  // Re-render only the question list so conditional questions appear, keeping focus where it was.
  function refreshQuestions(name, value) {
    const id = currentService();
    const box = mount.querySelector('[data-qs]');
    const scroll = window.scrollY;
    box.innerHTML = visibleQuestions(id, state.answers[id]).map((q) => questionHtml(id, q)).join('');
    const again = [...box.querySelectorAll(`[name="${name}"]`)].find((el) => el.type === 'number' || el.value === value) || box.querySelector(`[name="${name}"]`);
    again?.focus({ preventScroll: true });
    window.scrollTo({ top: scroll });
  }

  mount.addEventListener('click', async (e) => {
    const stepBtn = e.target.closest('[data-step]');
    if (stepBtn && state.step === 'details') {
      const id = currentService(), qid = stepBtn.dataset.q;
      const q = visibleQuestions(id, state.answers[id]).find((x) => x.id === qid);
      const next = Math.min(q.max, Math.max(q.min, Number(state.answers[id][qid] || 0) + Number(stepBtn.dataset.step)));
      state.answers[id][qid] = next;
      const input = mount.querySelector(`input[name="${id}__${qid}"]`);
      input.value = next;
      refreshQuestions(`${id}__${qid}`, String(next));
      return;
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'to-details') {
      if (!state.selected.length) { state.errors.services = 'Select at least one service to continue.'; render(); mount.querySelector('.est__cards')?.scrollIntoView({ block: 'center' }); return; }
      state.qIndex = 0; state.errors = {}; go('details');
    } else if (act === 'back-details') {
      state.errors = {};
      if (state.qIndex > 0) { state.qIndex -= 1; go('details'); } else go('services');
    } else if (act === 'next-details') {
      const id = currentService();
      const problems = validate(id, state.answers[id]);
      if (problems.length) {
        state.errors = Object.fromEntries(problems.map((p) => [`${id}__${p.id}`, p.message]));
        render();
        const bad = mount.querySelector('[data-invalid="true"]');
        bad?.scrollIntoView({ block: 'center', behavior: 'auto' });
        bad?.querySelector('input, textarea')?.focus({ preventScroll: true });
        return;
      }
      state.errors = {};
      if (state.qIndex < state.selected.length - 1) { state.qIndex += 1; go('details'); } else go('analysing');
    } else if (act === 'edit') {
      state.qIndex = Number(btn.dataset.i) || 0; go('details');
    } else if (act === 'to-enquiry') go('enquiry');
    else if (act === 'to-results') go('results');
    else if (act === 'submit') submit();
    else if (act === 'copy') {
      const ok = await copyText(planText());
      const note = mount.querySelector('[data-copy-note]');
      if (note) note.textContent = ok ? 'Estimate copied to the clipboard.' : 'Copying was blocked by the browser. Use Download instead.';
    } else if (act === 'download') {
      const blob = new Blob([planText()], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'arab-world-biz-demo-estimate.txt';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      const note = mount.querySelector('[data-copy-note]');
      if (note) note.textContent = 'Estimate downloaded.';
    } else if (act === 'restart') {
      state.selected = []; state.answers = {}; state.qIndex = 0; state.errors = {};
      state.contact = { name: '', email: '', phone: '', company: '', notes: '' }; state.contactErrors = {}; state.submitted = null;
      history.replaceState(null, '', location.pathname);
      go('services');
    }
  });

  mount.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    new FormData(form).forEach((v, k) => { if (k in state.contact) state.contact[k] = String(v); });
    state.contactErrors = validateContact();
    const keys = Object.keys(state.contactErrors);
    if (keys.length) {
      render();
      mount.querySelector(`#c-${keys[0]}`)?.focus();
      announce('Please correct the highlighted fields.');
      return;
    }
    state.submitted = null;
    go('summary');
  });

  render();
  // When arriving with ?service=, bring the estimator into view and focus its first heading.
  if (pre.length) later(() => { host.scrollIntoView({ block: 'start' }); }, 50);
  host.dataset.ready = 'true';
}

const root = document.querySelector('[data-estimator]');
if (root) init(root);
