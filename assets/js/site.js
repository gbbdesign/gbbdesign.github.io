(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const params = new URLSearchParams(location.search);
  const SHOT = params.has('shot');               // capture mode for the promo video

  /* ---------------- language ---------------- */
  const PDF = { en: 'assets/pdf/Gorkem_Berberoglu_Portfolio_EN.pdf', tr: 'assets/pdf/Gorkem_Berberoglu_Portfolyo_TR.pdf' };
  const textEls = $$('[data-tr]');
  textEls.forEach(el => { el.dataset.en = el.innerHTML; });
  const altEls = $$('[data-tr-alt]');
  altEls.forEach(el => { el.dataset.enAlt = el.getAttribute('alt') || ''; });
  const lblEls = $$('[data-tr-label]');
  lblEls.forEach(el => { el.dataset.enLabel = el.getAttribute('aria-label') || ''; });
  const srcEls = $$('[data-tr-src]');
  srcEls.forEach(el => { el.dataset.enSrc = el.getAttribute('src'); });

  function setLang(l) {
    const tr = l === 'tr';
    doc.lang = l;
    textEls.forEach(el => { el.innerHTML = tr ? el.dataset.tr : el.dataset.en; });
    altEls.forEach(el => el.setAttribute('alt', tr ? el.dataset.trAlt : el.dataset.enAlt));
    lblEls.forEach(el => el.setAttribute('aria-label', tr ? el.dataset.trLabel : el.dataset.enLabel));
    srcEls.forEach(el => el.setAttribute('src', tr ? el.dataset.trSrc : el.dataset.enSrc));
    $$('[data-pdf]').forEach(a => a.setAttribute('href', PDF[l]));
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    document.title = tr ? 'Görkem Berberoğlu · Endüstriyel Tasarımcı' : 'Görkem Berberoğlu · Industrial Designer';
    try { localStorage.setItem('gb-lang', l); } catch (e) {}
    updateTracker(true);
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* ---------------- hall ---------------- */
  const hall = $('.hall');
  $$('.hall__index li').forEach((li, i) => li.style.setProperty('--i', i));
  const light = () => hall.classList.add('is-lit');
  if (reduce || SHOT) light(); else setTimeout(light, 250);

  /* ---------------- bar + tracker ---------------- */
  const bar = $('.bar');
  const rooms = $$('.room');
  const roomLinks = $$('.bar__rooms a');
  const tracker = $('.tracker');
  let current = -1;
  function updateTracker(force) {
    const y = innerHeight * 0.45;
    let idx = -1;
    rooms.forEach((r, i) => { const b = r.getBoundingClientRect(); if (b.top < y && b.bottom > y) idx = i; });
    if (idx === current && !force) return;
    current = idx;
    roomLinks.forEach((a, i) => a.classList.toggle('is-here', i === idx));
    tracker.classList.toggle('is-on', idx >= 0);
    if (idx >= 0) {
      tracker.querySelector('.tracker__no').textContent = String(idx + 1).padStart(2, '0');
      tracker.querySelector('.tracker__name').textContent = rooms[idx].querySelector('.room__title').textContent;
    }
  }

  /* ---------------- in-view ---------------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in', 'is-lit'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  // photo windows take the proportions of their picture (set from the img width/height attributes)
  $$('.window').forEach(w => { const i = w.querySelector('img'); if (i && +i.getAttribute('width') && +i.getAttribute('height')) w.style.setProperty('--ar', (i.getAttribute('width') / i.getAttribute('height')).toFixed(4)); });
  $$('.window, .draw, [data-reveal], .swatch, .moist, .scrub, .lamp').forEach(el => io.observe(el));
  $$('.room__head, .room__text, .gallery__label, .flip__text, .lamp__text, .zones figure, .cv__block, .about__lead').forEach(el => { el.setAttribute('data-reveal', ''); io.observe(el); });
  // fallback: reveal anything on screen even if the observer never fires (no click/scroll needed)
  const revealSel = '.window, .draw, [data-reveal], .swatch, .moist, .scrub, .lamp';
  const sweep = () => $$(revealSel).forEach(el => {
    if (el.classList.contains('is-in')) return;
    const b = el.getBoundingClientRect();
    if (b.top < innerHeight * 0.95 && b.bottom > 0) el.classList.add('is-in', 'is-lit');
  });
  setInterval(sweep, 250); addEventListener('scroll', sweep, { passive: true }); addEventListener('load', sweep); sweep();

  // run while visible
  function whileVisible(el, start, stop) {
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: 0.35 }).observe(el);
  }

  /* ---------------- exploded views ---------------- */
  $$('[data-explode]').forEach(el => {
    const w = +el.dataset.w, h = +el.dataset.h, src = el.dataset.src;
    const cuts = el.dataset.cuts.split(',').map(Number);
    el.style.setProperty('--ar', (w / h).toFixed(4));
    el._layers = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const L = document.createElement('div');
      L.className = 'explode__layer';
      // "{i}" in the src means one pre-separated image per layer (parts are not sliced);
      // otherwise one image is clipped into horizontal bands
      if (src.includes('{i}')) {
        L.style.backgroundImage = `url("${src.replace('{i}', i)}")`;
      } else {
        L.style.backgroundImage = `url("${src}")`;
        L.style.clipPath = `inset(${cuts[i]}% 0 ${100 - cuts[i + 1]}% 0)`;
      }
      L._c = (cuts[i] + cuts[i + 1]) / 2;
      el.appendChild(L); el._layers.push(L);
    }
  });
  function explode(el, p) {
    const e = ease(clamp((p - 0.08) / 0.6));
    el._layers.forEach(L => {
      const d = 50 - L._c;
      const y = d * 0.7 * (1 - e) - d * 0.1 * e;
      L.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0)`;
    });
  }

  /* ---------------- scrub stages ---------------- */
  const scrubs = $$('[data-scrub]').map(el => {
    const stage = $('.scrub__stage', el);
    const barEl = document.createElement('div'); barEl.className = 'scrub__bar'; barEl.innerHTML = '<i></i>';
    stage.appendChild(barEl);
    return { el, type: el.dataset.scrub, stage, bar: barEl,
      notes: $$('.note', el), items: $$('.morph__item, .recline img', el), ex: $$('[data-explode]', el) };
  });
  // The stages play on their own once on screen (no scrolling needed):
  // build up over PLAY ms, hold, then run back (exploded views) or restart (sequences).
  const PLAY = 7000, HOLD = 1800, BACK = 1600;
  function autoP(s, now) {
    const t = (now - s.t0) % (PLAY + HOLD + BACK);
    if (t < PLAY) return t / PLAY;
    if (t < PLAY + HOLD) return 1;
    return s.type === 'explode' ? 1 - ease((t - PLAY - HOLD) / BACK) : 1;
  }
  scrubs.forEach(s => {
    s.p = reduce ? 1 : 0;
    if (reduce) return;
    let raf = null, tm = null;
    const loop = () => { s.p = autoP(s, performance.now()); runScrub(s); };
    const tickRaf = () => { loop(); raf = requestAnimationFrame(tickRaf); };
    whileVisible(s.el, () => {
      if (raf || tm) return;
      s.t0 = performance.now();
      raf = requestAnimationFrame(tickRaf);
      tm = setInterval(loop, 100);                     // keeps going where rAF is paused
    }, () => { cancelAnimationFrame(raf); clearInterval(tm); raf = tm = null; });
  });
  function runScrub(s) {
    const p = s.p;
    s.bar.style.setProperty('--p', p.toFixed(3));
    let on = 0;
    s.notes.forEach((n, i) => { if (p >= +n.dataset.at - 0.04) on = i; });
    s.notes.forEach((n, i) => n.classList.toggle('is-on', reduce || i === on));
    if (s.type === 'explode') s.ex.forEach(x => explode(x, p));
    if (s.items.length) {
      const k = Math.min(s.items.length - 1, Math.floor(p * s.items.length * 1.08));
      s.items.forEach((it, i) => it.classList.toggle('is-on', i === k));
    }
  }

  /* ---------------- parallax ---------------- */
  const pars = $$('[data-parallax]');
  function runParallax() {
    if (reduce) return;
    pars.forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const img = f.firstElementChild;
      const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;  // -1..1
      // image is 110% tall: travel stays inside the 10% overscan so the picture is never scaled up
      const py = clamp(-t * 0.05 - 0.05, -0.1, 0) * r.height;
      img.style.setProperty('--py', `${py.toFixed(1)}px`);
    });
  }

  let ticking = false;
  function frame() {
    ticking = false;
    bar.classList.toggle('is-solid', scrollY > 40);
    scrubs.forEach(runScrub);
    runParallax();
    updateTracker();
  }
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { if (ticking) frame(); });
    setTimeout(() => { if (ticking) frame(); }, 120);   // background tabs pause rAF
  }, { passive: true });
  window.__gbFrame = frame;
  addEventListener('resize', frame);

  /* ---------------- scenario slideshow ---------------- */
  $$('[data-story]').forEach(st => {
    const frames = $$('.story__frame', st), dots = $$('.story__dots i', st);
    let i = 0, t = null;
    const show = k => {
      i = k;
      frames.forEach((f, j) => f.classList.toggle('is-on', j === k));
      dots.forEach((d, j) => { d.classList.toggle('is-done', j < k); d.classList.remove('is-on'); });
      void dots[k].offsetWidth; dots[k].classList.add('is-on');
    };
    show(0);
    if (reduce) return;
    whileVisible(st, () => { if (!t) t = setInterval(() => show((i + 1) % frames.length), 4500); }, () => { clearInterval(t); t = null; });
  });

  /* ---------------- flip-book steps ---------------- */
  $$('[data-flip]').forEach(fl => {
    const imgs = $$('.flip__stage img', fl), steps = $$('.flip__steps li', fl);
    let i = 0, t = null;
    const map = k => Math.min(imgs.length - 1, Math.round(k * (imgs.length - 1) / Math.max(1, steps.length - 1)));
    const show = k => { i = k; steps.forEach((s, j) => s.classList.toggle('is-on', j === k)); const m = map(k); imgs.forEach((im, j) => im.classList.toggle('is-on', j === m)); };
    show(0);
    steps.forEach((s, k) => s.addEventListener('click', () => { show(k); clearInterval(t); t = null; }));
    if (reduce) return;
    whileVisible(fl, () => { if (!t) t = setInterval(() => show((i + 1) % steps.length), 1800); }, () => { clearInterval(t); t = null; });
  });

  /* ---------------- colourways ---------------- */
  $$('[data-swatch]').forEach(sw => {
    const items = $$('.swatch__item', sw), btns = $$('.swatch__ctl button', sw);
    let i = 0, t = null;
    const show = k => { i = k; items.forEach((it, j) => it.classList.toggle('is-on', j === k)); btns.forEach((b, j) => { b.classList.toggle('is-on', j === k); b.setAttribute('aria-pressed', String(j === k)); }); };
    btns.forEach((b, k) => b.addEventListener('click', () => { show(k); clearInterval(t); t = null; }));
    show(0);
    if (reduce) return;
    whileVisible(sw, () => { if (!t) t = setInterval(() => show((i + 1) % items.length), 2600); }, () => { clearInterval(t); t = null; });
  });

  /* ---------------- lamp modes ---------------- */
  // one real render per light colour (teal, warm, white), crossfaded; glow follows the light
  const MODES = ['175 70% 60%', '36 95% 62%', '45 35% 88%'];
  $$('[data-lamp]').forEach(lp => {
    const st = $('.lamp__stage', lp), bodies = $$('.lamp__body', lp); let i = 0, t = null;
    const show = k => { i = k; bodies.forEach((b, j) => b.classList.toggle('is-on', j === k)); st.style.setProperty('--glow', MODES[k]); };
    $('[data-lamp-mode]', lp).addEventListener('click', () => { show((i + 1) % MODES.length); clearInterval(t); t = null; });
    show(0);
    if (reduce) return;
    whileVisible(lp, () => { if (!t) t = setInterval(() => show((i + 1) % MODES.length), 2200); }, () => { clearInterval(t); t = null; });
  });

  /* ---------------- soil moisture ---------------- */
  $$('[data-moist]').forEach(m => {
    const input = $('input', m), out = $('.moist__out b', m);
    const items = $$('.moist__item', m), labels = $$('.moist__out span', m);
    const stage = $('.moist__stage', m);
    const RING = { green: 'rgb(120 210 120 / .30)', yellow: 'rgb(235 220 110 / .30)', red: 'rgb(235 100 90 / .32)' };
    const set = v => {
      const k = v >= 60 ? 'green' : v >= 30 ? 'yellow' : 'red';
      out.textContent = v + '%';
      items.forEach(it => it.classList.toggle('is-on', it.dataset.k === k));
      labels.forEach(l => l.classList.toggle('is-on', l.dataset.k === k));
      stage.style.setProperty('--ring', RING[k]);
    };
    let touched = false, raf = null;
    input.addEventListener('input', () => { touched = true; cancelAnimationFrame(raf); set(+input.value); });
    set(+input.value);
    if (reduce) return;
    whileVisible(m, () => {
      if (touched || raf) return;
      const t0 = performance.now();
      const step = now => {
        const k = ((now - t0) / 9000) % 1;               // 80 -> 10 -> 80 loop
        const v = Math.round(80 - 70 * Math.sin(k * Math.PI));
        input.value = v; set(v);
        if (!touched) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, () => { cancelAnimationFrame(raf); raf = null; });
  });

  /* ---------------- embers over the fire ---------------- */
  $$('.window--fire').forEach(win => {
    const cv = $('canvas', win), img = $('img', win), ctx = cv.getContext('2d');
    const SRC = [[0.555, 0.64, 1], [0.882, 0.79, 1.4]];   // grill, campfire (fractions of the image)
    let P = [], run = false, dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { const r = win.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; };
    const spawn = () => {
      const wr = win.getBoundingClientRect(), ir = img.getBoundingClientRect();
      const s = SRC[Math.random() < 0.55 ? 0 : 1];
      P.push({ x: (ir.left - wr.left + s[0] * ir.width) * dpr + (Math.random() - .5) * 26 * dpr * s[2],
               y: (ir.top - wr.top + s[1] * ir.height) * dpr,
               vx: (Math.random() - .5) * .5 * dpr, vy: -(0.6 + Math.random() * 1.3) * dpr * s[2],
               life: 0, max: 60 + Math.random() * 90, r: (0.7 + Math.random() * 1.6) * dpr });
    };
    const tick = () => {
      if (!run) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let n = 0; n < 3; n++) spawn();
      ctx.globalCompositeOperation = 'lighter';
      P = P.filter(p => {
        p.life++; p.x += p.vx + Math.sin((p.life + p.y) * 0.05) * 0.4 * dpr; p.y += p.vy; p.vy *= 0.995;
        const a = 1 - p.life / p.max; if (a <= 0) return false;
        ctx.fillStyle = `rgba(255,${150 + 80 * a | 0},${60 * a | 0},${a * 0.9})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 7); ctx.fill();
        return true;
      });
      requestAnimationFrame(tick);
    };
    size(); addEventListener('resize', size);
    if (reduce) return;
    whileVisible(win, () => { if (!run) { run = true; size(); tick(); } }, () => { run = false; });
  });

  /* ---------------- start ---------------- */
  let lang = 'en';
  try { lang = localStorage.getItem('gb-lang') || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en'); } catch (e) {}
  if (params.get('lang')) lang = params.get('lang');
  setLang(lang);
  frame();

  // capture mode: jump to a scroll position and settle every animation
  if (SHOT) {
    doc.classList.add('shot');
    $$('img[loading="lazy"]').forEach(i => i.loading = 'eager');
    $$('.window, .draw, .scrub, .swatch, .moist, .lamp, [data-reveal]').forEach(el => el.classList.add('is-in', 'is-lit'));
    window.__gbShot = y => { window.scrollTo(0, y); frame(); };
    const at = params.get('at');
    if (at) {
      const [sel, f] = at.split('|');
      doc.style.scrollBehavior = 'auto';
      const go = () => { const el = $(sel); if (!el) return; window.scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * (+f || 0)); frame(); };
      go(); addEventListener('load', go); setTimeout(go, 300);
    }
  }
})();
