/* Horus Mediterranean Grocery · concept preview by Local Form. Front end only: nothing is sent anywhere. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);

  /* Reveal on scroll (house standard) */
  (() => {
    const els = $$('[data-reveal]');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-visible')); return; }
    const n = new Map();
    els.forEach(e => { const p = e.parentElement, i = n.get(p) || 0; e.style.setProperty('--d', i * .08 + 's'); n.set(p, i + 1); });
    const show = (es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); o.unobserve(e.target); } });
    const io = new IntersectionObserver(show, { threshold: .01, rootMargin: '0px 0px -8% 0px' });
    // the blue counter menu starts its fade before it scrolls in, so it never shows as an empty blue band
    const early = new IntersectionObserver(show, { threshold: 0, rootMargin: '0px 0px 35% 0px' });
    els.forEach(e => (e.closest('.menu-sec') ? early : io).observe(e));
    setTimeout(() => els.forEach(e => { if (e.getBoundingClientRect().top < innerHeight) e.classList.add('is-visible'); }), 1500);
  })();

  /* Sticky bar: the mini sign appears once the big sign has scrolled away */
  const bar = $('#bar'), sign = $('.sign');
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => bar.classList.toggle('scrolled', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' }).observe(sign);
  else bar.classList.add('scrolled');

  /* Back to top (logo + footer button) */
  const h1 = $('.sign-name'); h1.tabIndex = -1;
  $$('[data-top]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    h1.focus({ preventScroll: true });
  }));

  /* The switch: Made here / From home */
  const sec = $('#shelf'), here = $('#panelHere'), home = $('#panelHome'), rHere = $('#sideHere'), rHome = $('#sideHome');
  const setSide = side => {
    sec.dataset.side = side;
    (side === 'home' ? rHome : rHere).checked = true;
    here.inert = side === 'home'; home.inert = side !== 'home';
    here.setAttribute('aria-hidden', side === 'home'); home.setAttribute('aria-hidden', side !== 'home');
  };
  [rHere, rHome].forEach(r => r.addEventListener('change', () => r.checked && setSide(r.value)));
  // phones: 4 cards per side first, "See all 8" opens the rest (both sides)
  const more = $('#shelfMore');
  more.addEventListener('click', () => {
    const all = sec.classList.toggle('all');
    more.setAttribute('aria-expanded', String(all)); more.textContent = all ? 'Show 4' : 'See all 8';
    if (!all) sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  setSide(params.get('side') === 'home' ? 'home' : 'here');
  // swipe the shelf sideways on touch screens
  let sx = null, sy = 0;
  const view = $('#shelfView');
  view.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  view.addEventListener('touchend', e => {
    if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setSide(dx < 0 ? 'home' : 'here');
  }, { passive: true });

  /* Hours: Google says Mon–Sat 10–7, Sun 10–5; their counter menu says Mon–Sat 10–8, Sun 10–7.
     "Open" lights only when both agree. ?now=2026-12-05T14:00 pins the clock for testing. */
  const G = d => d === 0 ? [10, 17] : [10, 19], S = d => d === 0 ? [10, 19] : [10, 20];
  const nyNow = () => {
    const pin = params.get('now'); if (pin && !isNaN(Date.parse(pin))) { const p = new Date(pin); return { d: p.getDay(), h: p.getHours() + p.getMinutes() / 60 }; }
    const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => f.find(x => x.type === t).value;
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), h: +g('hour') + +g('minute') / 60 };
  };
  const fmt = h => (h > 12 ? h - 12 : h) + (h >= 12 ? ' PM' : ' AM');
  const paintHours = () => {
    const { d, h } = nyNow(), g = G(d), s = S(d), signEl = $('#openSign'), line = $('#hoursNow');
    let state = 'closed', text;
    if (h >= g[0] && h < g[1]) { state = 'open'; text = `Open now · till ${fmt(g[1])} by Google`; }
    else if (h >= s[0] && h < s[1]) { state = 'maybe'; text = `Maybe open till ${fmt(s[1])}: call (973) 474-1583`; }
    else { const tomorrow = h >= s[1]; const nd = tomorrow ? (d + 1) % 7 : d; text = `Closed now · opens 10 AM${tomorrow ? (nd === 0 ? ' Sunday' : ' tomorrow') : ''}`; }
    signEl.dataset.state = state;
    signEl.querySelector('span').textContent = state === 'open' ? 'OPEN' : state === 'maybe' ? 'CALL' : 'CLOSED';
    line.textContent = text;
    $$('#hoursTable tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === d));
  };
  paintHours(); setInterval(paintHours, 60000);

  /* Counter menu prices count in once */
  const prices = $$('[data-price]');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = 900;
      const tick = t => { const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
        prices.forEach(b => b.textContent = '$' + (parseFloat(b.dataset.price) * ease).toFixed(2));
        if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: .25 });
    io.observe($('.laminate'));
  }

  /* The map is a cross-origin frame: show its focus ring from out here */
  const mapf = $('.map iframe');
  mapf.addEventListener('focus', () => mapf.parentElement.classList.add('has-focus'));
  mapf.addEventListener('blur', () => mapf.parentElement.classList.remove('has-focus'));
  const mapSync = () => setTimeout(() => mapf.parentElement.classList.toggle('has-focus', document.activeElement === mapf), 0);
  addEventListener('blur', mapSync); addEventListener('focus', mapSync); document.addEventListener('focusin', mapSync);

  /* Party order */
  const form = $('#partyForm'), done = $('#done'), guests = $('#fGuests'), date = $('#fDate'), slip = $('#slipLine');
  const today = new Date(); const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  date.min = iso(today);
  const picks = () => $$('input[name=pick]:checked', form).map(i => i.value);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const nice = v => { if (!v) return ''; const d = new Date(v + 'T12:00'); return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };
  const pickup = () => { const v = $('#fPickup').value; return v === 'fresh' ? 'when Nabil says it’s freshest' : 'at ' + v; };
  const count = () => Math.max(1, Math.min(500, parseInt(guests.value, 10) || 1));
  const paintSlip = () => {
    const p = picks(), n = count();
    slip.textContent = `For ${n} ${n === 1 ? 'guest' : 'guests'}${date.value ? ' · ' + nice(date.value) : ''} · ${p.length ? list(p.map(x => x.toLowerCase().replace(/^greek/, 'Greek'))) : 'pick from the trays above'} · pickup ${pickup()}`;
  };
  form.addEventListener('input', paintSlip); form.addEventListener('change', paintSlip);
  $$('.step', form).forEach(b => b.addEventListener('click', () => { guests.value = Math.max(1, Math.min(500, count() + +b.dataset.step)); paintSlip(); }));
  guests.addEventListener('blur', () => { guests.value = count(); paintSlip(); });
  paintSlip();

  const fields = [
    { el: $('#fName'), err: $('#eName'), ok: v => v.trim().length > 0 },
    { el: $('#fPhone'), err: $('#ePhone'), ok: v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length === 10 },
  ];
  const check = f => { const good = f.ok(f.el.value); f.el.setAttribute('aria-invalid', String(!good)); f.err.hidden = good; return good; };
  fields.forEach(f => f.el.addEventListener('blur', () => { if (f.el.value) check(f); }));
  fields.forEach(f => f.el.addEventListener('input', () => { if (f.el.getAttribute('aria-invalid') === 'true') check(f); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = fields.filter(f => !check(f));
    if (bad.length) { bad[0].el.focus(); return; }
    const p = picks(), n = count(), name = $('#fName').value.trim().split(/\s+/)[0];
    $('#doneText').textContent = `Party order for ${n} ${n === 1 ? 'guest' : 'guests'}${date.value ? ' on ' + nice(date.value) : ''}: ${p.length ? list(p.map(x => x.toLowerCase().replace(/^greek/, 'Greek'))) : 'to talk over with Nabil'}. Pickup ${pickup()}. For ${name}.`;
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });
  $('#again').addEventListener('click', () => {
    form.reset(); fields.forEach(f => { f.el.removeAttribute('aria-invalid'); f.err.hidden = true; });
    done.hidden = true; form.hidden = false; paintSlip(); $('input[name=pick]', form).focus();
  });
})();
