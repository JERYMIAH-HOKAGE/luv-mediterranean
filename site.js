(() => {
  const EMAIL = 'luvmediterranean@gmail.com';
  const PHONE = '+16304017553';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu
  const burger = $('.burger'), menu = $('#mobile-nav');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    menu.inert = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  matchMedia('(min-width: 800px)').addEventListener('change', () => setMenu(false));

  // Home hero slideshow
  const slides = $('[data-slides]');
  if (slides) {
    const imgs = $$('img', slides), toggle = $('.slide-toggle');
    let at = 0, timer;
    const next = () => {
      let to = at;
      do { to = (to + 1) % imgs.length; } while (to !== at && !(imgs[to].complete && imgs[to].naturalWidth)); // skip photos still loading
      imgs[at].classList.remove('on');
      imgs[at = to].classList.add('on');
    };
    const play = on => {
      clearInterval(timer);
      if (on) timer = setInterval(() => document.hidden || next(), 5500);
      toggle.classList.toggle('paused', !on);
      toggle.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
    };
    const load = () => imgs.forEach(i => { if (i.dataset.src) i.src = i.dataset.src; });
    document.readyState === 'complete' ? load() : addEventListener('load', load);
    toggle.addEventListener('click', () => play(toggle.classList.contains('paused')));
    toggle.hidden = false;
    play(!still);
  }

  // Highlight the next market day, using Florida time
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const today = names.indexOf(parts.find(p => p.type === 'weekday').value);
  const hour = +parts.find(p => p.type === 'hour').value;
  $$('[data-schedule]').forEach(list => {
    const next = $$('li', list)
      .map(li => ({ li, away: (+li.dataset.day - today + 7) % 7 }))
      .map(m => (m.away === 0 && hour >= 13 ? { ...m, away: 7 } : m)) // markets close at 1 pm
      .sort((a, b) => a.away - b.away)[0];
    next.li.classList.add('is-next');
    const tag = $('.next', next.li);
    tag.textContent = next.away === 0 ? 'Today' : next.away === 1 ? 'Tomorrow' : 'Next market';
    tag.hidden = false;
  });

  // Reveal sections once
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => seen.observe(el));

  // Tagline: words light up in reading order, the pan turns as you scroll
  const line = $('[data-words]'), pan = $('[data-pan]');
  if (line && !still) {
    const words = $$('.w', line);
    let queued = false;
    const draw = () => {
      queued = false;
      const r = line.getBoundingClientRect(), vh = innerHeight;
      const t = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.45)));
      words.forEach((w, i) => { if (t * words.length > i) w.classList.add('on'); });
      const p = pan.getBoundingClientRect();
      if (p.bottom > -100 && p.top < vh + 100) pan.style.transform = `rotate(${((p.top + p.height / 2 - vh / 2) / vh * -40).toFixed(2)}deg)`;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    draw();
  }

  // Contact form: fills in an email or a text for the visitor to send
  const form = $('#inquiry');
  if (!form) return;
  const kind = () => form.elements.kind.value;
  const sync = () => $$('[data-hide]', form).forEach(f => { f.hidden = f.dataset.hide.split(',').includes(kind()); });
  if (new URLSearchParams(location.search).get('for') === 'desserts') form.elements.kind.value = 'Dessert order';
  sync();
  $$('[name=kind]', form).forEach(r => r.addEventListener('change', sync));
  const now = new Date();
  form.elements.date.min = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');

  const check = {
    name: v => v ? '' : 'Add your name so we know who to reply to.',
    reach: v => !v ? 'Add a phone number or email so we can reply.'
      : /^\S+@\S+\.\S+$/.test(v) || (!v.includes('@') && v.replace(/\D/g, '').length >= 10) ? '' : 'Enter a full email address or a 10 digit phone number.',
    date: (v, el) => el.validity.badInput ? 'Enter a full date.' : v && v < el.min ? 'Choose a date from today onward.' : '',
    guests: (v, el) => el.validity.badInput || (v && +v < 1) ? 'Enter the number of guests, such as 40.' : '',
    message: v => v ? '' : 'Tell us a little about what you need.',
  };
  const test = id => {
    const el = form.elements[id];
    const msg = el.closest('[hidden]') ? '' : check[id](el.value.trim(), el);
    $(`#${id}-e`).textContent = msg;
    msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    return !msg;
  };
  Object.keys(check).forEach(id => form.elements[id].addEventListener('input', () => form.elements[id].hasAttribute('aria-invalid') && test(id)));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const status = $('.status', form);
    status.textContent = '';
    const bad = Object.keys(check).filter(id => !test(id));
    if (bad.length) { form.elements[bad[0]].focus(); return; }
    const val = id => form.elements[id].closest('[hidden]') ? '' : form.elements[id].value.trim();
    const date = val('date') && new Date(val('date') + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const body = [
      `Request: ${kind()}`, `Name: ${val('name')}`, `Contact: ${val('reach')}`,
      date && `Date needed: ${date}`, val('guests') && `Guests: ${val('guests')}`, '', val('message'),
    ].filter(l => l === '' || l).join('\n');
    const text = e.submitter?.value === 'text';
    location.href = text
      ? `sms:${PHONE}?&body=${encodeURIComponent(body)}`
      : `mailto:${EMAIL}?subject=${encodeURIComponent(`${kind()} from ${val('name')}`)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your ${text ? 'messages' : 'email'} app should now be open with your details filled in. Press send there to reach us. If nothing opened, call 630.401.7553.`;
  });
})();
