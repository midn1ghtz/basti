/* ==========================================================================
   midn1ght — main script (no dependencies)
   Header · mobile menu · fit text · reveal · 3D video ring · tilt
   · video overlay · statement highlight · 404 moon · contact form
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  /* ---------- Year ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Header: hide on scroll down, show on scroll up ---------- */
  const header = $('[data-header]');
  let lastY = window.scrollY;
  const onHeaderScroll = () => {
    if (!header) return;
    const y = window.scrollY;
    if (!document.body.classList.contains('menu-open')) {
      if (y > lastY + 4 && y > 480) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 480) header.classList.remove('is-hidden');
    }
    lastY = y;
  };

  /* ---------- Mobile menu ---------- */
  const toggle = $('.menu-toggle');
  const menu = $('#mobile-menu');
  const setMenu = (open) => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.body.classList.toggle('menu-open', open);
    root.style.overflow = open ? 'hidden' : '';
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu && $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.matchMedia('(min-width: 961px)').addEventListener?.('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Active nav link ---------- */
  const navLinks = $$('.nav a[href*="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(navLinks.map((a) => [a.getAttribute('href').split('#')[1], a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove('is-active'));
        map.get(en.target.id)?.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); s && io.observe(s); });
  }

  /* ---------- Performance guard ----------
     Watches the frame rate. If it stays below ~40 fps for two seconds in a row, the page switches to a lighter
     mode (.perf-lite: no live blur, fewer particles), so slower devices never stutter. */
  if (!reduceMotion) {
    let samples = [], last = 0, bad = 0;
    const watch = (now) => {
      const dt = now - last; last = now;
      if (dt > 0 && dt < 250) samples.push(dt);              // ignore pauses (tab switch etc.)
      if (samples.length >= 60) {
        samples.sort((a, b) => a - b);
        bad = samples[30] > 24 ? bad + 1 : 0;
        samples = [];
        if (bad >= 2) {
          document.documentElement.classList.add('perf-lite');
          window.dispatchEvent(new Event('perf-lite'));
          return;                                            // done, stop watching
        }
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }

  /* ---------- Start screen: glowing blue particles floating in 3D space with bokeh ----------
     Each particle has a depth. Seen through a "lens" focused at mid depth: particles near the focus are small
     sharp glowing points, the ones in front of or behind it become large soft bokeh discs.
     The cloud turns slowly and drifts upwards; only the particles right around the cursor get nudged aside.
     Every point has a soft glow and flickers slightly. A sparse starry sky, dark mode only.
     Sprites are drawn once up front, so a frame is just ~110 drawImage calls; paused while the hero is off screen. */
  const ptHost = $('.showcase__sticky');
  if (ptHost) {
    const cv = document.createElement('canvas');
    cv.className = 'hero-particles'; cv.setAttribute('aria-hidden', 'true');
    ptHost.prepend(cv);
    const ctx = cv.getContext('2d');
    const COLORS = [[40, 110, 255], [25, 175, 255], [30, 140, 255], [95, 70, 255]];   // blue, cyan, mid blue, a touch of violet
    const LEVELS = 5;                                                   // 0 = in focus … 4 = strongest bokeh
    const S = 128;
    // sprite: in focus = bright core + glow; out of focus = flat disc with a slightly brighter rim and soft edge
    const sprite = ([r, g, b], lvl, light) => {
      const c = document.createElement('canvas'); c.width = c.height = S;
      const x = c.getContext('2d'), m = S / 2, d = lvl / (LEVELS - 1);
      const gr = x.createRadialGradient(m, m, 0, m, m, m);
      const rgba = (a) => `rgba(${r},${g},${b},${a})`;
      if (d === 0 && light) {
        // pure blue: solid colour core fading into a wide soft glow
        gr.addColorStop(0, rgba(1));
        gr.addColorStop(0.1, rgba(0.95));
        gr.addColorStop(0.2, rgba(0.5));
        gr.addColorStop(0.4, rgba(0.18));
        gr.addColorStop(0.7, rgba(0.05));
        gr.addColorStop(1, rgba(0));
      } else if (d === 0) {
        // small hot core, then a long soft glow
        gr.addColorStop(0, 'rgba(235,245,255,1)');
        gr.addColorStop(0.05, rgba(1));
        gr.addColorStop(0.14, rgba(0.75));
        gr.addColorStop(0.3, rgba(0.28));
        gr.addColorStop(0.6, rgba(0.08));
        gr.addColorStop(1, rgba(0));
      } else {
        const edge = 0.94 - d * 0.22;          // softer edge the more out of focus
        gr.addColorStop(0, rgba(0.42 - d * 0.1));
        gr.addColorStop(edge * 0.6, rgba(0.38 - d * 0.1));
        gr.addColorStop(edge * 0.9, rgba(0.3 - d * 0.08));     // soft small bokeh, faint rim
        gr.addColorStop(edge, rgba(0.12));
        gr.addColorStop(1, rgba(0));
      }
      x.fillStyle = gr; x.fillRect(0, 0, S, S);
      return c;
    };
    const sprites = COLORS.map((col) => Array.from({ length: LEVELS }, (_, l) => sprite(col, l, false)));

    const rnd = (a, b) => a + Math.random() * (b - a);
    const N = window.innerWidth < 700 ? 70 : 130;     // sparse, like stars
    const FOCUS = 2.2;
    const parts = Array.from({ length: N }, () => ({
      x: rnd(-2.6, 2.6), y: -1.6 + 3.3 * Math.pow(Math.random(), 0.55), z: rnd(0.6, 5.2),   // denser towards the bottom
      vy: rnd(-0.045, -0.012), ph: rnd(0, Math.PI * 2), sz: Math.random() < 0.85 ? rnd(0.2, 0.5) : rnd(0.5, 0.85), c: Math.floor(rnd(0, COLORS.length)),   // mostly tiny stars, a few brighter ones
      tw: rnd(0.6, 1.6), fr: rnd(7, 15), ox: 0, oy: 0,
    }));
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, last = 0, t = 0;
    const mouse = { x: 0, y: 0, on: false };
    const size = () => {
      const r = ptHost.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (dt) => {
      t += dt;
      const dark = document.documentElement.dataset.theme === 'dark';
      ctx.clearRect(0, 0, W, H);
      if (!dark) return;                                     // stars only in dark mode
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      const F = Math.min(W, H * 1.4) * 0.55;                 // focal length in px (sizes)
      const Fx = W * 0.47, Fy = H * 0.55;                    // spread fills the screen on wide and tall screens
      const rot = t * 0.035, cr = Math.cos(rot), sr = Math.sin(rot);
      const list = [];
      for (const p of parts) {
        // drift upwards with a gentle sway, wrap around
        p.y += p.vy * dt;
        if (p.y < -1.8) { p.y = 1.75; p.x = rnd(-2.6, 2.6); }
        const sway = Math.sin(t * 0.4 + p.ph) * 0.08;
        // slow turn of the whole cloud around the vertical axis (centre at depth 2.6)
        const lx = p.x + sway, lz = p.z - 2.6;
        const x = lx * cr - lz * sr, z = lx * sr + lz * cr + 2.6;
        if (z < 0.35) continue;
        let sx = W / 2 + (x / z) * Fx;
        let sy = H / 2 + (p.y / z) * Fy;
        // cursor: only particles within ~120px get pushed aside, then ease back
        let tx = 0, ty = 0;
        if (mouse.on) {
          const dx = sx - mouse.x, dy = sy - mouse.y, d2 = dx * dx + dy * dy, R = 120;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1, f = (1 - d / R);
            tx = (dx / d) * f * f * 70; ty = (dy / d) * f * f * 70;
          }
        }
        const k = Math.min(1, dt * (tx || ty ? 7 : 1.8));
        p.ox += (tx - p.ox) * k; p.oy += (ty - p.oy) * k;
        sx += p.ox; sy += p.oy;
        const defocus = Math.min(1, Math.max(0, Math.abs(z - FOCUS) - 0.7) / 2);   // a wide sharp zone, soft only in front / far behind
        const lvl = Math.round(defocus * (LEVELS - 1));
        const base = (p.sz * F * 0.024) / z;                  // perspective size
        const r = Math.max(3.5, Math.min(H * 0.045, lvl === 0 ? base * 4.6 : base * (1.3 + defocus * 1.4)));   // never smaller than a visible star   // sprite has a long glow, so draw it bigger   // sharp points glow, out-of-focus ones become small soft dots
        if (sx < -r || sx > W + r || sy < -r || sy > H + r) continue;
        // slow breathing + a light, irregular flicker
        const twinkle = (0.78 + 0.22 * Math.sin(t * p.tw * 2 + p.ph)) *
          (0.88 + 0.12 * Math.sin(t * p.fr + p.ph * 3) * Math.sin(t * p.fr * 1.73 + p.ph));
        const a = Math.min(1, 1.3 * twinkle * (1 - defocus * 0.55) * Math.min(1, (z - 0.35) * 2) * Math.min(1, 1.6 / z + 0.35));   // farther = dimmer
        list.push({ z, sx, sy, r, a, img: sprites[p.c][lvl] });
      }
      list.sort((A, B) => B.z - A.z);                         // far first
      for (const q of list) {
        ctx.globalAlpha = q.a;
        ctx.drawImage(q.img, q.sx - q.r, q.sy - q.r, q.r * 2, q.r * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      draw(dt);
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (reduceMotion) { draw(0); return; } if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) start(); }).observe(ptHost);
    document.addEventListener('visibilitychange', start);
    window.addEventListener('resize', () => { size(); if (reduceMotion) draw(0); });
    ptHost.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    });
    ptHost.addEventListener('pointerleave', () => { mouse.on = false; });
    window.addEventListener('perf-lite', () => { parts.length = Math.ceil(parts.length / 2); });
    size();
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Showcase: 3D ring turns slowly on its own ---------- */
  const showcase = $('[data-showcase]');
  const ring = $('[data-ring]');
  // Ring angle comes from one shared clock, so the title ticker can follow it even when the ring is off screen.
  // The ring is the core of the page, so it keeps turning even with reduced-motion settings
  // (Android battery saver turns those on) — just more slowly.
  const RING_SPEED = reduceMotion ? 2 : 4; // degrees per second
  let ringAngle = -30, pausedMs = 0, pauseStart = 0;
  const setRingPaused = (p) => {
    if (p && !pauseStart) pauseStart = performance.now();
    else if (!p && pauseStart) { pausedMs += performance.now() - pauseStart; pauseStart = 0; }
  };
  const ringClockStart = performance.now();
  let ringSpin = 0; // extra degrees from swiping the ring on touch screens
  const ringAngleNow = () => {
    const now = pauseStart || performance.now();
    return -30 + ringSpin - ((now - ringClockStart - pausedMs) / 1000) * RING_SPEED;
  };
  let openVideo = null;
  /* ---------- Thumbnails breathe softly, each on its own rhythm ---------- */
  if (!reduceMotion) {
    $$('.tilt').forEach((t, i) => {
      // golden-ratio spread so neighbours never pulse in sync
      const f = (i * 0.618034) % 1;
      t.style.setProperty('--pdur', (4.2 + f * 2.6).toFixed(2) + 's');
      t.style.setProperty('--pd', (-f * 7).toFixed(2) + 's');
    });
  }

  if (ring) {
    const cards = $$('.showcase__card', ring);
    const step = 360 / cards.length;
    ring.style.setProperty('--step', step + 'deg');
    // The gallery below holds the same videos for keyboard users; keep the ring out of the tab order.
    cards.forEach((c) => c.setAttribute('tabindex', '-1'));

    // Two layers of the same ring (back half / front half), so a centre element could sit between them.
    const stage = ring.closest('.showcase__stage');
    const backStage = stage.cloneNode(true);
    backStage.classList.add('showcase__stage--back');
    backStage.setAttribute('aria-hidden', 'true');
    backStage.querySelectorAll('[data-video]').forEach((c) => { c.removeAttribute('data-video'); c.setAttribute('tabindex', '-1'); });
    const backRing = $('[data-ring]', backStage);
    backRing.removeAttribute('data-ring');
    const backCards = $$('.showcase__card', backRing);
    stage.before(backStage);
    let lastFront = '';
    const dofCache = [];
    const setRot = (deg) => {
      const v = deg.toFixed(2) + 'deg';
      ring.style.setProperty('--rot', v);
      backRing.style.setProperty('--rot', v);
      let sig = '';
      cards.forEach((c, i) => {
        const front = Math.cos(((deg + i * step) * Math.PI) / 180) > 0;
        sig += front ? '1' : '0';
        // turn each card most of the way back towards the viewer (angle wrapped to -180…180)
        const a = ((((deg + i * step + 180) % 360) + 360) % 360) - 180;
        const face = (-a).toFixed(2) + 'deg'; // fully undo the ring turn: every card faces the viewer
        c.style.setProperty('--face', face);
        backCards[i].style.setProperty('--face', face);
        // depth of field: cards further back get softer (0 px at the front … 6 px at the back)
        const depth = (1 - Math.cos((a * Math.PI) / 180)) / 2;
        const dof = Math.round(depth * depth * 24) / 4;
        if (dofCache[i] !== dof) {
          dofCache[i] = dof;
          c.style.setProperty('--dof', dof + 'px');
          backCards[i].style.setProperty('--dof', dof + 'px');
        }
      });
      if (sig === lastFront) return; // only touch the DOM when a card changes layer
      lastFront = sig;
      cards.forEach((c, i) => {
        const front = sig[i] === '1';
        c.style.visibility = front ? '' : 'hidden';
        backCards[i].style.visibility = front ? 'hidden' : '';
      });
    };

    {
      let raf = 0;
      const tick = () => {
        ringAngle = ringAngleNow();
        setRot(ringAngle);
        raf = requestAnimationFrame(tick);
      };
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !raf) { raf = requestAnimationFrame(tick); }
        else if (!en.isIntersecting) { cancelAnimationFrame(raf); raf = 0; }
      }).observe(showcase);
    }
  }

  /* ---------- Phones: swipe sideways over the hero to spin the ring (with inertia) ---------- */
  const heroSticky = $('.showcase__sticky');
  if (heroSticky && ring) {
    let lastX = 0, startX = 0, startY = 0, vel = 0, dragging = false, moved = false, inertia = 0;
    const DEG_PER_PX = 0.3;
    const glide = () => {
      vel *= 0.92;
      ringSpin += vel;
      inertia = Math.abs(vel) > 0.02 ? requestAnimationFrame(glide) : 0;
    };
    heroSticky.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      dragging = true; moved = false;
      startX = lastX = e.clientX; startY = e.clientY; vel = 0;
      cancelAnimationFrame(inertia); inertia = 0;
    });
    heroSticky.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerType !== 'touch') return;
      const dx = e.clientX - lastX;
      if (!moved && Math.abs(e.clientX - startX) > 8 && Math.abs(e.clientX - startX) > Math.abs(e.clientY - startY)) moved = true;
      if (!moved) return;
      ringSpin += dx * DEG_PER_PX;
      vel = dx * DEG_PER_PX;
      lastX = e.clientX;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      if (moved && !inertia) inertia = requestAnimationFrame(glide);
    };
    heroSticky.addEventListener('pointerup', end);
    heroSticky.addEventListener('pointercancel', end);
    // a swipe should not also open a video
    heroSticky.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
  }

  /* ---------- Phones: tilt the headline and the ring cards with the phone (gyroscope) ---------- */
  if (!finePointer && !reduceMotion && 'DeviceOrientationEvent' in window) {
    const mark = $('.showcase__wordmark');
    const tiltEls = $$('[data-ring] .tilt');
    const cur = { x: 0, y: 0 }, tgt = { x: 0, y: 0 };
    let base = null, raf = 0;
    const onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      tgt.y = clamp((e.gamma - base.g) / 25, -1, 1);   // left / right
      tgt.x = clamp((e.beta - base.b) / 25, -1, 1);    // towards / away
      if (!raf) raf = requestAnimationFrame(step);
    };
    const step = () => {
      cur.x += (tgt.x - cur.x) * 0.12; cur.y += (tgt.y - cur.y) * 0.12;
      if (mark) {
        mark.style.setProperty('--rx', (-cur.x * 12).toFixed(2) + 'deg');
        mark.style.setProperty('--ry', (cur.y * 14).toFixed(2) + 'deg');
      }
      tiltEls.forEach((el) => {
        el.style.setProperty('--rx', (-cur.x * 10).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (cur.y * 10).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (50 + cur.y * 40).toFixed(1) + '%');
        el.style.setProperty('--gy', (50 + cur.x * 40).toFixed(1) + '%');
        el.style.setProperty('--lift', Math.min(1, Math.hypot(cur.x, cur.y)).toFixed(2));
      });
      raf = Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const listen = () => window.addEventListener('deviceorientation', onOrient, { passive: true });
    // iOS asks for permission, and only after a tap
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const ask = () => {
        DeviceOrientationEvent.requestPermission().then((s) => { if (s === 'granted') listen(); }).catch(() => {});
        window.removeEventListener('touchend', ask);
      };
      window.addEventListener('touchend', ask, { once: true });
    } else {
      listen();
    }
    // re-centre when the phone is put down / picked up again
    document.addEventListener('visibilitychange', () => { base = null; });
  }

  /* ---------- Headline: watery warp of the whole word + 3D tilt towards the cursor ---------- */
  const warpWrap = $('[data-warp]');
  const warpMark = warpWrap && $('.showcase__wordmark', warpWrap);
  const warpDisp = document.getElementById('warp-disp');
  if (warpWrap && warpMark && warpDisp && finePointer && !reduceMotion) {
    const MAX_TILT = 10, MAX_WARP = 9;
    const cur = { rx: 0, ry: 0, w: 0 }, tgt = { rx: 0, ry: 0, w: 0 };
    let raf = 0, t0 = 0;
    const step = (now) => {
      cur.rx += (tgt.rx - cur.rx) * 0.1; cur.ry += (tgt.ry - cur.ry) * 0.1; cur.w += (tgt.w - cur.w) * 0.06;
      warpMark.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg');
      warpMark.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg');
      const t = (now - t0) / 1000;
      warpDisp.setAttribute('scale', (cur.w * (0.75 + 0.25 * Math.cos(t * 2.4))).toFixed(2)); // calm, breathing wobble
      const still = Math.abs(cur.rx) + Math.abs(cur.ry) < 0.02 && cur.w < 0.05;
      if (still && tgt.w === 0) {
        warpMark.style.removeProperty('--warp'); warpMark.style.removeProperty('--rx'); warpMark.style.removeProperty('--ry');
        warpDisp.setAttribute('scale', '0'); raf = 0; return;
      }
      raf = requestAnimationFrame(step);
    };
    const kick = () => { warpMark.style.setProperty('--warp', 'url(#warp)'); if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(step); } };
    warpWrap.addEventListener('pointermove', (e) => {
      const r = warpWrap.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width), py = clamp((e.clientY - r.top) / r.height);
      tgt.ry = (px - 0.5) * 2 * MAX_TILT;
      tgt.rx = -(py - 0.5) * 2 * MAX_TILT;
      tgt.w = MAX_WARP;
      kick();
    });
    warpWrap.addEventListener('pointerleave', () => { tgt.rx = 0; tgt.ry = 0; tgt.w = 0; kick(); });
  }

  /* ---------- Title ticker: follows the ring, so the title in the middle is always the video at the front.
                Titles blur smoothly towards the edges. Never pauses. ---------- */
  const tickerTrack = $('[data-ticker]');
  if (tickerTrack) {
    const ticker = tickerTrack.parentElement;
    const spans = $$('span', tickerTrack);
    const N = spans.length / 3;                // three identical copies; we steer by the middle one
    const items = spans.map((el) => ({ el, b: -1 }));
    let centres = [], period = 0;
    const measure = () => {
      centres = [];
      for (let i = 0; i <= N; i++) { const el = spans[N + i]; centres.push(el.offsetLeft + el.offsetWidth / 2); }
      period = spans[2 * N].offsetLeft - spans[N].offsetLeft;
    };
    const smooth = (x) => x * x * (3 - 2 * x); // smoothstep
    const step = 360 / N;
    let lastX = null;
    const update = () => {
      // which card is at the front: card i faces the viewer when angle + i * step = 0 (mod 360)
      let f = (-ringAngleNow() / step) % N;
      if (f < 0) f += N;
      const i0 = Math.floor(f), t = f - i0;
      // hold the current title, then glide to the next one around the moment the front card changes (t = 0.5)
      const u = smooth(clamp((t - 0.28) / 0.44));
      const pos = centres[i0] + (centres[i0 + 1] - centres[i0]) * u;
      const x = ticker.clientWidth / 2 - pos;
      if (x !== lastX) { tickerTrack.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`; lastX = x; }
      if (reduceMotion) return;
      const half = ticker.clientWidth / 2;
      items.forEach((it) => {
        const l = it.el.offsetLeft + x, r = l + it.el.offsetWidth;
        if (r < -80 || l > ticker.clientWidth + 80) return; // off screen
        const dx = r < half ? half - r : l > half ? l - half : 0; // distance to nearest edge
        const k = smooth(clamp((dx / half - 0.03) / 0.55));
        const blur = Math.round(k * 90) / 10;
        if (blur === it.b) return;
        it.b = blur;
        it.el.style.setProperty('--blur', blur + 'px');
        it.el.style.setProperty('--fade', (1 - k * 0.45).toFixed(2));
      });
    };
    measure();
    document.fonts?.ready.then(() => { measure(); update(); });
    window.addEventListener('resize', () => { measure(); update(); });
    let raf = 0;
    const loop = () => { update(); raf = requestAnimationFrame(loop); };
    if (reduceMotion) update();
    else new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !raf) raf = requestAnimationFrame(loop);
      else if (!en.isIntersecting) { cancelAnimationFrame(raf); raf = 0; }
    }).observe(ticker);
  }

  /* ---------- Hero: hand-drawn blue marker lines link the ring cards and move with them ---------- */
  const heroStage = $('.showcase__sticky');
  if (heroStage && ring) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.classList.add('hero-scribbles');
    svg.setAttribute('aria-hidden', 'true');
    heroStage.appendChild(svg);
    const cards = $$('.showcase__card .tilt', ring);
    const strokes = ['hero-scribbles__main', 'hero-scribbles__pass', 'hero-scribbles__hair'];
    const links = cards.map((_, i) => {
      // lines further back fade out (no SVG blur filter: that was re-rendered every frame and cost the most)
      const g = document.createElementNS(NS, 'g');
      const paths = strokes.map((cls) => { const p = document.createElementNS(NS, 'path'); p.classList.add(cls); g.appendChild(p); return p; });
      svg.appendChild(g);
      return { i, paths, g, side: i % 2 ? 1 : -1, b: -1 };
    });
    const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    let boil = 0, lastBoil = 0, raf = 0;
    const line = (A, B, L, pass) => {
      const dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist, ny = dx / dist;
      const bend = dist * 0.12 * L.side;
      const N = 22, amp = pass === 0 ? 2.6 : pass === 1 ? 5 : 7;
      const off = (pass - 1) * 3.6; // the passes sit slightly apart, like a marker drawn over twice
      let d = '';
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const s = L.i * 31 + k * 3.7 + pass * 11 + boil * 5.3;
        const x = A.x + dx * t + nx * (Math.sin(Math.PI * t) * bend + off) + (rnd(s) - 0.5) * amp;
        const y = A.y + dy * t + ny * (Math.sin(Math.PI * t) * bend + off) + (rnd(s + 1.9) - 0.5) * amp;
        d += (k ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      return d;
    };
    const draw = (now) => {
      if (now - lastBoil > 160 && !reduceMotion) { boil = (boil + 1) % 7; lastBoil = now; }
      const s = heroStage.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${s.width.toFixed(0)} ${s.height.toFixed(0)}`);
      const c = cards.map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 }; });
      const ang = ringAngleNow(), stepDeg = 360 / c.length;
      const depthOf = (i) => (1 - Math.cos(((ang + i * stepDeg) * Math.PI) / 180)) / 2;
      links.forEach((L) => {
        const A = c[L.i], B = c[(L.i + 1) % c.length];
        L.paths.forEach((p, pass) => p.setAttribute('d', line(A, B, L, pass)));
        const depth = (depthOf(L.i) + depthOf((L.i + 1) % c.length)) / 2;
        const b = Math.round(depth * 40) / 40;
        if (b !== L.b) { L.b = b; L.g.style.opacity = (1 - depth * depth * 0.6).toFixed(3); }
      });
      raf = requestAnimationFrame(draw);
    };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !raf) raf = requestAnimationFrame(draw);
      else if (!en.isIntersecting) { cancelAnimationFrame(raf); raf = 0; }
    }).observe(heroStage);
  }

  /* ---------- 02 About: video timeline, the playhead follows the scroll through the section ---------- */
  const timeline = $('[data-timeline]');
  if (timeline) {
    const section = timeline.closest('section') || timeline;
    const tcEl = $('[data-tc]', timeline);
    const clips = $$('.tl-clip', timeline).map((c) => ({ el: c, s: +c.dataset.s, e: +c.dataset.e }));
    const dur = +timeline.dataset.duration || 30, FPS = 24;
    const pad = (n) => String(n).padStart(2, '0');
    let tlRaf = 0;
    const update = () => {
      tlRaf = 0;
      const r = section.getBoundingClientRect(), vh = window.innerHeight;
      // 0 when the section enters at the bottom, 1 when its end reaches the middle of the screen
      const p = clamp((vh - r.top) / (r.height + vh * 0.5));
      timeline.style.setProperty('--p', p.toFixed(4));
      const frames = Math.min(Math.round(p * dur * FPS), dur * FPS - 1);
      if (tcEl) tcEl.textContent = `00:00:${pad(Math.floor(frames / FPS))}:${pad(frames % FPS)}`;
      clips.forEach((c) => c.el.classList.toggle('is-live', p >= c.s && p < c.e));
    };
    const req = () => { if (!tlRaf) tlRaf = requestAnimationFrame(update); };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    update();
  }

  /* ---------- Photo wall: click a photo, it flies forward into a lightbox (‹ › and arrow keys browse, Esc / click closes) ---------- */
  const gal = $('[data-gallery]');
  if (gal) {
    const cards = $$('.gal__card', gal);
    const n = cards.length;
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo');
    const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    lb.innerHTML = '<div class="lb__veil"></div><img class="lb__img" alt="">'
      + `<button class="lb__btn lb__close" type="button" aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>`
      + `<button class="lb__btn lb__prev" type="button" aria-label="Previous photo">${icon('M15 5l-7 7 7 7')}</button>`
      + `<button class="lb__btn lb__next" type="button" aria-label="Next photo">${icon('M9 5l7 7-7 7')}</button>`
      + '<p class="lb__count" aria-live="polite"></p>';
    document.body.appendChild(lb);
    const big = $('.lb__img', lb), count = $('.lb__count', lb), closeBtn = $('.lb__close', lb);
    let cur = -1, box = null, closing = 0;

    // where the photo sits when it is "forward": as large as fits, centred
    const target = (img) => {
      const ar = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 9;
      const vw = window.innerWidth, vh = window.innerHeight;
      const w = Math.min(vw * (vw < 700 ? 0.92 : 0.8), vh * 0.78 * ar), h = w / ar;
      return { left: (vw - w) / 2, top: (vh - h) / 2, width: w, height: h };
    };
    const place = (b) => { Object.assign(big.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' }); };
    // transform that makes the big photo cover the card's spot
    const fromCard = (card) => {
      const r = $('img', card).getBoundingClientRect();
      return `translate(${r.left - box.left}px, ${r.top - box.top}px) scale(${r.width / box.width}, ${r.height / box.height})`;
    };
    const show = (i) => {
      cur = (i + n) % n;
      const img = $('img', cards[cur]);
      big.src = img.currentSrc || img.src; big.alt = img.alt;
      box = target(img); place(box);
      cards.forEach((c, k) => c.classList.toggle('is-lifted', k === cur));
      count.textContent = `${cur + 1} / ${n}`;
    };
    const open = (i) => {
      clearTimeout(closing);
      lb.hidden = false;
      show(i);
      big.style.transition = 'none';
      big.style.transform = reduceMotion ? 'none' : fromCard(cards[cur]);
      void big.offsetWidth;
      big.style.transition = '';
      big.style.transform = 'none';
      lb.classList.add('is-open');
      closeBtn.focus({ preventScroll: true });
    };
    const close = () => {
      if (cur < 0) return;
      const card = cards[cur];
      lb.classList.remove('is-open');
      const r = card.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < window.innerHeight;
      if (onScreen && !reduceMotion) big.style.transform = fromCard(card);
      else big.style.opacity = '0';
      closing = setTimeout(() => {
        lb.hidden = true; big.style.opacity = ''; big.style.transform = '';
        card.classList.remove('is-lifted');
        card.focus({ preventScroll: true });
        cur = -1;
      }, onScreen && !reduceMotion ? 600 : 250);
    };
    const step = (d) => {
      if (cur < 0) return;
      big.style.opacity = '0';
      setTimeout(() => { show(cur + d); big.style.transform = 'none'; big.style.opacity = ''; }, 180);
    };
    cards.forEach((c, i) => c.addEventListener('click', () => open(i)));
    $('.lb__veil', lb).addEventListener('click', close);
    big.addEventListener('click', close);
    closeBtn.addEventListener('click', close);
    $('.lb__prev', lb).addEventListener('click', () => step(-1));
    $('.lb__next', lb).addEventListener('click', () => step(1));
    document.addEventListener('keydown', (e) => {
      if (lb.hidden || !lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
    // the page does not scroll behind the open photo; a wheel turn puts it back instead
    lb.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 30) close(); }, { passive: false });
    lb.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    window.addEventListener('resize', () => { if (cur >= 0) { box = target($('img', cards[cur])); place(box); } });
  }

  /* ---------- 02 About: SECRET 3D layer ----------
     Normally the photo is flat (with the usual hover tilt). Click it once and it turns into a 3D layer:
     rotate gizmo (hover), drag a ring = rotate around that axis, drag the picture = free rotation,
     double-click = reset, slow auto-rotation, the surface bends while it turns, black back with the logo.
     Esc or a click outside lays it flat again. */
  const layer = $('[data-layer3d]');
  if (layer && window.DOMMatrix) {
    const stage = $('.layer3d__stage', layer);
    const plane = $('.layer3d__plane', layer);
    const svg = $('.layer3d__gizmo', layer);
    const NS = 'http://www.w3.org/2000/svg';
    const R = 64, L = 84, SEG = 72;
    const AX = { x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, 1] };   // screen y points down, so "up" is -1
    const make = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); svg.appendChild(e); return e; };
    const home = () => new DOMMatrix().rotateAxisAngleSelf(0, 1, 0, 26).rotateAxisAngleSelf(1, 0, 0, 10).rotateAxisAngleSelf(0, 0, 1, 2);  // tilted to the right
    let active = false, tween = null;
    let M = new DOMMatrix();            // flat while the secret is off
    let spin = 0;                       // auto-rotation (deg) around the vertical screen axis
    const F = () => new DOMMatrix().rotateAxisAngleSelf(0, 1, 0, spin).multiply(M);
    let Fm = F();

    // ---- quaternions, for smooth turns between two orientations
    const toQ = (m) => {
      const r00 = m.m11, r10 = m.m12, r20 = m.m13, r01 = m.m21, r11 = m.m22, r21 = m.m23, r02 = m.m31, r12 = m.m32, r22 = m.m33;
      const tr = r00 + r11 + r22;
      let w, x, y, z;
      if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (r21 - r12) / s; y = (r02 - r20) / s; z = (r10 - r01) / s; }
      else if (r00 > r11 && r00 > r22) { const s = Math.sqrt(1 + r00 - r11 - r22) * 2; w = (r21 - r12) / s; x = s / 4; y = (r01 + r10) / s; z = (r02 + r20) / s; }
      else if (r11 > r22) { const s = Math.sqrt(1 + r11 - r00 - r22) * 2; w = (r02 - r20) / s; x = (r01 + r10) / s; y = s / 4; z = (r12 + r21) / s; }
      else { const s = Math.sqrt(1 + r22 - r00 - r11) * 2; w = (r10 - r01) / s; x = (r02 + r20) / s; y = (r12 + r21) / s; z = s / 4; }
      return [w, x, y, z];
    };
    const fromQ = ([w, x, y, z]) => {
      const a = 2 * Math.acos(clamp(w, -1, 1)), s = Math.sqrt(Math.max(0, 1 - w * w));
      return s < 1e-6 ? new DOMMatrix() : new DOMMatrix().rotateAxisAngleSelf(x / s, y / s, z / s, a * 180 / Math.PI);
    };
    const slerp = (a, b, t) => {
      let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
      if (d < 0) { b = b.map((v) => -v); d = -d; }
      if (d > 0.9995) { const r = a.map((v, i) => v + (b[i] - v) * t), n = Math.hypot(...r); return r.map((v) => v / n); }
      const th = Math.acos(d), s = Math.sin(th);
      return a.map((v, i) => (Math.sin((1 - t) * th) * v + Math.sin(t * th) * b[i]) / s);
    };

    // ---- gizmo elements
    const rings = {}, hits = {}, axes = {}, tips = {}, backs = {};
    ['x', 'y', 'z'].forEach((k) => { backs[k] = make('path', `gz-ring gz-ring--${k} is-back`); });
    ['x', 'y', 'z'].forEach((k) => { rings[k] = make('path', `gz-ring gz-ring--${k}`); });
    ['x', 'y', 'z'].forEach((k) => { axes[k] = make('line', `gz-axis gz-axis--${k}`); tips[k] = make('circle', `gz-tip gz-tip--${k}`); tips[k].setAttribute('r', 4.5); });
    make('circle', 'gz-center').setAttribute('r', 5);
    ['x', 'y', 'z'].forEach((k) => { hits[k] = make('path', 'gz-hit'); hits[k].dataset.axis = k; });
    svg.setAttribute('viewBox', '-100 -100 200 200');
    const ringPts = (k) => Array.from({ length: SEG + 1 }, (_, i) => {
      const t = (i / SEG) * Math.PI * 2, c = Math.cos(t) * R, s = Math.sin(t) * R;
      return k === 'x' ? [0, c, s] : k === 'y' ? [c, 0, s] : [c, s, 0];
    });
    const RING = { x: ringPts('x'), y: ringPts('y'), z: ringPts('z') };
    const tp = (p) => { const q = Fm.transformPoint(new DOMPoint(p[0], p[1], p[2])); return [q.x, q.y, q.z]; };
    const proj = {};
    const drawAll = () => {
      Fm = F();
      plane.style.transform = Fm.isIdentity ? '' : Fm.toString();
      ['x', 'y', 'z'].forEach((k) => {
        const pts = RING[k].map(tp);
        proj[k] = pts;
        let front = '', back = '';
        for (let i = 0; i < SEG; i++) {
          const a = pts[i], b = pts[i + 1], seg = `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
          if ((a[2] + b[2]) / 2 >= -2) front += seg; else back += seg;
        }
        rings[k].setAttribute('d', front); hits[k].setAttribute('d', front); backs[k].setAttribute('d', back);
        const e = tp(AX[k].map((v) => v * L));
        axes[k].setAttribute('x1', 0); axes[k].setAttribute('y1', 0);
        axes[k].setAttribute('x2', e[0].toFixed(1)); axes[k].setAttribute('y2', e[1].toFixed(1));
        axes[k].style.opacity = e[2] < -8 ? .4 : 1;
        tips[k].setAttribute('cx', e[0].toFixed(1)); tips[k].setAttribute('cy', e[1].toFixed(1));
      });
    };

    // ---- bendable surface: photo (front) + logo side (back) cut into vertical strips on an arc
    const N = 12;
    const bend = document.createElement('div');
    bend.className = 'bend';
    bend.setAttribute('aria-hidden', 'true');
    const strips = Array.from({ length: N }, (_, i) => {
      const s = document.createElement('span');
      s.className = 'bend__s' + (i === 0 ? ' is-first' : '') + (i === N - 1 ? ' is-last' : '');
      s.innerHTML = '<span class="bend__f"></span><span class="bend__b"></span>';
      bend.appendChild(s);
      return s;
    });
    plane.insertBefore(bend, plane.firstChild);
    let W = 0, H = 0, k = 0, kv = 0, moved = 0;
    const sizeBend = () => {
      W = plane.offsetWidth; H = plane.offsetHeight;
      const sw = W / N;
      bend.style.setProperty('--W', W + 'px');
      bend.style.setProperty('--H', H + 'px');
      bend.style.setProperty('--sw', (sw + 1) + 'px');
      strips.forEach((s, i) => {
        s.style.setProperty('--fx', (-i * sw) + 'px');
        s.style.setProperty('--bx', (-(N - 1 - i) * sw) + 'px');
      });
    };
    const applyBend = () => {
      const sw = W / N;
      strips.forEach((s, i) => {
        const arc = ((i + 0.5) / N - 0.5) * W;
        let x = arc, z = 0, phi = 0;
        if (Math.abs(k) > 1e-4) { const r = W / k; phi = arc / r; x = r * Math.sin(phi); z = r * (Math.cos(phi) - 1); }
        s.style.transform = `translate3d(${(W / 2 + x - sw / 2 - 0.5).toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${phi.toFixed(4)}rad)`;
      });
    };
    sizeBend(); applyBend(); drawAll();
    if (window.ResizeObserver) new ResizeObserver(() => { sizeBend(); applyBend(); }).observe(plane);

    // ---- smooth turn to a target orientation
    const turnTo = (target, dur, done) => {
      M = F(); spin = 0;
      const q0 = toQ(M), q1 = toQ(target), t0 = performance.now();
      let prev = q0;
      tween = (now) => {
        const t = clamp((now - t0) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const q = slerp(q0, q1, e);
        const dot = Math.abs(q[0] * prev[0] + q[1] * prev[1] + q[2] * prev[2] + q[3] * prev[3]);
        moved += 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;   // lets the surface bend while it turns
        prev = q;
        M = t >= 1 ? target : fromQ(q);
        drawAll();
        if (t >= 1) { tween = null; done?.(); }
      };
      run();
    };
    const activate = () => {
      if (active) return;
      active = true;
      layer.classList.remove('is-returning');
      layer.classList.add('is-active');
      requestAnimationFrame(() => { sizeBend(); applyBend(); turnTo(home(), 900); });
    };
    const deactivate = () => {
      if (!active) return;
      active = false; drag = null; hover = false;
      layer.classList.remove('is-active');
      layer.classList.add('is-returning');
      turnTo(new DOMMatrix(), 700, () => { layer.classList.remove('is-returning'); plane.style.transform = ''; k = kv = 0; applyBend(); });
    };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') deactivate(); });
    document.addEventListener('pointerdown', (e) => { if (active && !stage.contains(e.target)) deactivate(); });

    // ---- dragging (only while the secret is on); a click without moving switches it on
    const toLocal = (e) => {
      const r = svg.getBoundingClientRect(), sc = 200 / r.width;
      return [(e.clientX - r.left) * sc - 100, (e.clientY - r.top) * sc - 100, sc];
    };
    let drag = null, press = null;
    const start = (e, axis) => {
      if (tween) return;
      M = F(); spin = 0;
      const [x, y, sc] = toLocal(e);
      drag = { axis, x, y, sc, px: e.clientX, py: e.clientY };
      if (axis) {
        let best = 0, bd = Infinity;
        proj[axis].forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = i; } });
        const a = proj[axis][best], b = proj[axis][(best + 1) % SEG];
        const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
        drag.tx = tx / tl; drag.ty = ty / tl;
        rings[axis].classList.add('is-hot');
      }
      stage.classList.add('is-dragging');
      stage.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    };
    ['x', 'y', 'z'].forEach((key) => hits[key].addEventListener('pointerdown', (e) => { if (!active) return; e.stopPropagation(); start(e, key); }));
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (!active) { press = { x: e.clientX, y: e.clientY }; return; }
      start(e, null);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      drag.px = e.clientX; drag.py = e.clientY;
      if (drag.axis) {
        const along = (dx * drag.tx + dy * drag.ty) * drag.sc;
        const deg = (along / R) * (180 / Math.PI);
        const a = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[drag.axis];
        M = M.multiply(new DOMMatrix().rotateAxisAngleSelf(a[0], a[1], a[2], deg));
        moved += drag.axis === 'y' ? deg : deg * 0.5;
      } else {
        M = new DOMMatrix().rotateAxisAngleSelf(0, 1, 0, dx * 0.45).rotateAxisAngleSelf(1, 0, 0, -dy * 0.45).multiply(M);
        moved += dx * 0.45;
      }
      drawAll();
    });
    const end = (e) => {
      if (press && e && e.type === 'pointerup' && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) activate();
      press = null;
      if (!drag) return;
      if (drag.axis) rings[drag.axis].classList.remove('is-hot');
      drag = null; stage.classList.remove('is-dragging');
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('dblclick', () => { if (active && !tween) turnTo(home(), 600); });

    // ---- one loop: tweens, slow auto-rotation (about 12°/s, paused on hover / drag) and the bend spring
    let hover = false, visible = false, last = 0, loopRaf = 0;
    const frame = (now) => {
      loopRaf = 0;
      if (!visible) return;
      const dt = last ? Math.min(now - last, 64) / 1000 : 0;
      last = now;
      if (tween) tween(now);
      else if (active && !reduceMotion && !hover && !drag && dt > 0) { const d = dt * 12; spin = (spin + d) % 360; moved += d; drawAll(); }
      if (dt > 0) {
        const vel = moved / dt; moved = 0;
        const target = reduceMotion || !(active || tween) ? 0 : clamp(vel * 0.012, -1.1, 1.1);
        kv += (110 * (target - k) - 13 * kv) * dt;
        k += kv * dt;
        if (active || tween || Math.abs(k) > 1e-3) applyBend();
      }
      loopRaf = requestAnimationFrame(frame);
    };
    function run() { if (!loopRaf && visible) { last = 0; loopRaf = requestAnimationFrame(frame); } }
    stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    stage.addEventListener('pointerleave', () => { hover = false; });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); }).observe(stage);
  }

  /* ---------- Dark mode toggle (button in the header bar, choice is remembered) ---------- */
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const setThemeUi = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtns.forEach((b) => { b.setAttribute('aria-pressed', String(dark)); b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); });
  };
  themeBtns.forEach((b) => b.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('midn1ght-theme', next); } catch { /* ignore */ }
    setThemeUi();
  }));
  setThemeUi();

  /* ---------- Background music: off by default, toggled by the button in the header ---------- */
  const soundBtn = $('[data-sound]');
  const music = $('[data-music]');
  if (soundBtn && music) {
    let fadeRaf = 0, wantPlay = false;
    let TARGET = 0.55;
    const range = $('[data-volume-range]');
    if (range) {
      try { const saved = localStorage.getItem('midn1ght-volume'); if (saved !== null) range.value = saved; } catch { /* ignore */ }
      const apply = () => {
        TARGET = range.value / 100;
        range.style.setProperty('--v', range.value + '%');
        if (!music.paused) { cancelAnimationFrame(fadeRaf); music.volume = TARGET; }
        try { localStorage.setItem('midn1ght-volume', range.value); } catch { /* ignore */ }
      };
      range.addEventListener('input', apply);
      apply();
    }
    const fadeTo = (v, then) => {
      cancelAnimationFrame(fadeRaf);
      const from = music.volume, t0 = performance.now(), dur = 700;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        music.volume = from + (v - from) * k;
        if (k < 1) fadeRaf = requestAnimationFrame(step); else then && then();
      };
      fadeRaf = requestAnimationFrame(step);
    };
    const setUi = (on) => {
      soundBtn.classList.toggle('is-playing', on);
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    };
    const play = () => { music.volume = 0; music.play().then(() => { setUi(true); fadeTo(TARGET); }).catch(() => setUi(false)); };
    const pause = (keepWish) => { setUi(false); fadeTo(0, () => music.pause()); if (!keepWish) wantPlay = false; };
    soundBtn.addEventListener('click', () => {
      wantPlay = music.paused || !soundBtn.classList.contains('is-playing');
      wantPlay ? play() : pause();
    });
    // a video gets the stage: music pauses, and comes back afterwards
    document.addEventListener('video:open', () => { if (!music.paused) pause(true); });
    document.addEventListener('video:close', () => { if (wantPlay) play(); });
  }

  /* ---------- Statement: words light up while scrolling ---------- */
  const statement = $('[data-statement]');
  let words = [];
  if (statement && !reduceMotion) {
    statement.innerHTML = statement.textContent.trim().split(/\s+/)
      .map((w) => `<span class="w${/midn1ght/i.test(w) ? ' is-brand' : ''}">${w}</span>`).join(' ');
    words = $$('.w', statement);
  }
  const updateStatement = () => {
    if (!words.length) return;
    const r = statement.getBoundingClientRect();
    const p = clamp((window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => {
      w.classList.toggle('is-on', i < n);
      w.classList.toggle('is-hl', i < n && w.classList.contains('is-key'));
    });
  };

  /* ---------- Scroll loop (rAF-throttled) ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      onHeaderScroll();
      updateStatement();
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(onScroll, 120);
  });
  onScroll();

  /* ======================================================================
     3D tilt — follows the pointer with perspective, eases back on leave
     ====================================================================== */
  /* ---------- Gear + collab cards: turn towards the cursor + glossy shine (glare spot and a sheen sweeping across) ---------- */
  if (finePointer && !reduceMotion) {
    $$('.gear__card, .collab__card').forEach((card) => {
      const MAX = card.classList.contains('collab__card') ? 6 : 11; // degrees
      const cur = { rx: 0, ry: 0, gx: 50, gy: 50, lift: 0 };
      const tgt = { ...cur };
      let raf = 0;
      const step = () => {
        let moving = false;
        for (const k in cur) {
          cur[k] += (tgt[k] - cur[k]) * 0.14;
          if (Math.abs(tgt[k] - cur[k]) > 0.01) moving = true;
        }
        const s = card.style;
        s.setProperty('--rx', cur.rx.toFixed(2) + 'deg');
        s.setProperty('--ry', cur.ry.toFixed(2) + 'deg');
        s.setProperty('--px', (cur.ry / MAX).toFixed(3));
        s.setProperty('--py', (-cur.rx / MAX).toFixed(3));
        s.setProperty('--gx', cur.gx.toFixed(1) + '%');
        s.setProperty('--gy', cur.gy.toFixed(1) + '%');
        s.setProperty('--lift', cur.lift.toFixed(3));
        raf = moving ? requestAnimationFrame(step) : 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
      card.addEventListener('pointermove', (e) => {
        if (card.classList.contains('is-in')) card.classList.add('is-tilt');
        const r = card.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width), py = clamp((e.clientY - r.top) / r.height);
        tgt.ry = (px - 0.5) * 2 * MAX; tgt.rx = -(py - 0.5) * 2 * MAX;
        tgt.gx = px * 100; tgt.gy = py * 100; tgt.lift = 1;
        kick();
      });
      card.addEventListener('pointerleave', () => {
        Object.assign(tgt, { rx: 0, ry: 0, gx: 50, gy: 50, lift: 0 });
        kick();
      });
    });
  }

  /* ======================================================================
     Consent: the site sets no cookies itself. YouTube only loads after
     consent. The choice is kept in localStorage (strictly necessary,
     § 25 (2) No. 2 TDDDG) and can be changed via "Cookie-Einstellungen".
     ====================================================================== */
  const CONSENT_KEY = 'midn1ght-consent-v1';
  const consent = {
    read() { try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null'); } catch { return null; } },
    write(v) { try { localStorage.setItem(CONSENT_KEY, JSON.stringify(v)); } catch { /* storage blocked: ask again next time */ } },
    has(k) { return !!this.read()?.[k]; },
    set(k) { this.write({ ...(this.read() || {}), [k]: true, date: new Date().toISOString() }); },
  };
  const privacyHref = (document.querySelector('a[href$="privacy.html"]')?.getAttribute('href')) || 'privacy.html';
  const banner = document.createElement('div');
  banner.className = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Cookie-Einstellungen');
  banner.hidden = true;
  banner.innerHTML = `
    <p class="cookie-banner__title">Cookies &amp; externe Medien</p>
    <p class="cookie-banner__text">Diese Website setzt selbst keine Cookies und nutzt kein Tracking. Die Videos werden von YouTube (Google) bereitgestellt. Erst wenn du zustimmst, wird YouTube geladen. Dabei können Daten in die USA übertragen und Cookies gesetzt werden. Du kannst deine Wahl jederzeit unter „Cookie-Einstellungen“ ändern. <a href="${privacyHref}">Datenschutzerklärung</a></p>
    <div class="cookie-banner__actions">
      <button class="btn btn--light btn--sm" type="button" data-consent="necessary">Nur notwendige</button>
      <button class="btn btn--light btn--sm" type="button" data-consent="youtube">YouTube erlauben</button>
    </div>`;
  document.body.appendChild(banner);
  const showBanner = (show) => {
    banner.hidden = !show;
    requestAnimationFrame(() => banner.classList.toggle('is-in', show));
  };
  $$('[data-consent]', banner).forEach((b) => b.addEventListener('click', () => {
    consent.write({ youtube: b.dataset.consent === 'youtube', date: new Date().toISOString() });
    showBanner(false);
  }));
  $$('[data-consent-settings]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); showBanner(true); }));
  if (!consent.read()) setTimeout(() => showBanner(true), 900);

  const tilts = new WeakMap();
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach((el) => {
      const host = el.closest('button, a') || el;
      const inRing = !!el.closest('.showcase__card');
      const max = inRing ? 9 : 8; // degrees
      const cur = { rx: 0, ry: 0, gx: 50, gy: 50, lift: 0 };
      const tgt = { rx: 0, ry: 0, gx: 50, gy: 50, lift: 0 };
      let raf = 0;
      const step = () => {
        let moving = false;
        for (const k in cur) {
          const k2 = k === 'lift' ? 0.1 : 0.12;
          cur[k] += (tgt[k] - cur[k]) * k2;
          if (Math.abs(tgt[k] - cur[k]) > 0.01) moving = true;
        }
        el.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg');
        el.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg');
        el.style.setProperty('--gx', cur.gx.toFixed(1) + '%');
        el.style.setProperty('--gy', cur.gy.toFixed(1) + '%');
        el.style.setProperty('--lift', cur.lift.toFixed(3));
        raf = moving ? requestAnimationFrame(step) : 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
      const ctrl = {
        move(e) {
          const r = host.getBoundingClientRect();
          const px = clamp((e.clientX - r.left) / r.width);
          const py = clamp((e.clientY - r.top) / r.height);
          tgt.ry = (px - 0.5) * 2 * max;
          tgt.rx = -(py - 0.5) * 2 * max;
          tgt.gx = px * 100; tgt.gy = py * 100; tgt.lift = 1;
          kick();
        },
        leave() {
          tgt.rx = 0; tgt.ry = 0; tgt.lift = 0; tgt.gx = 50; tgt.gy = 50;
          kick();
        },
      };
      tilts.set(host, ctrl);
      if (!inRing) {
        host.addEventListener('pointermove', ctrl.move);
        host.addEventListener('pointerleave', ctrl.leave);
      }
    });
  }

  /* ---------- Ring hit-testing: pick the front-most card under the pointer ---------- */
  const ringSticky = $('.showcase__sticky');
  const ringCardAt = (x, y) => {
    if (!ring) return null;
    const cards = $$('.showcase__card', ring);
    const step = 360 / cards.length;
    let best = null, bestFacing = -2; // front cards win, back cards are clickable too
    cards.forEach((c, i) => {
      const facing = Math.cos(((ringAngle + i * step) * Math.PI) / 180);
      if (facing <= bestFacing) return;
      const r = $('.tilt', c).getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { best = c; bestFacing = facing; }
    });
    return best;
  };
  if (ringSticky && ring) {
    let hovered = null;
    ringSticky.addEventListener('pointermove', (e) => {
      const c = e.target.closest('a, button:not(.showcase__card)') ? null : ringCardAt(e.clientX, e.clientY);
      if (c !== hovered) { hovered && tilts.get(hovered)?.leave(); hovered = c; }
      c && tilts.get(c)?.move(e);
      ringSticky.classList.toggle('is-pointing', !!c);
    });
    ringSticky.addEventListener('pointerleave', () => { hovered && tilts.get(hovered)?.leave(); hovered = null; ringSticky.classList.remove('is-pointing'); });
    ringSticky.addEventListener('click', (e) => {
      if (e.target.closest('a, button:not(.showcase__card)')) return;
      const c = ringCardAt(e.clientX, e.clientY);
      if (c) { hovered && tilts.get(hovered)?.leave(); hovered = null; openVideo?.(c); }
    });
  }

  /* ======================================================================
     Video overlay — the thumbnail grows into the player (FLIP), YouTube
     (privacy-enhanced, no cookies) only loads after a click.
     ====================================================================== */
  const player = $('[data-player]');
  if (player) {
    const frame = $('[data-player-frame]', player);
    const dialog = $('.player__dialog', player);
    const backdrop = $('.player__backdrop', player);
    const titleEl = $('[data-player-title]', player);
    const ask = $('[data-player-ask]', player);
    const closeBtn = $('.player__close', player);
    const EASE_OPEN = 'cubic-bezier(.16, 1, .3, 1)';
    const EASE_CLOSE = 'cubic-bezier(.5, 0, .2, 1)';
    let source = null, current = null, busy = false;

    const sourceRect = () => {
      const el = source && ($('.tilt', source) || source);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const onScreen = r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
      return onScreen ? r : null;
    };
    const flip = (from, to) => {
      const sx = from.width / to.width, sy = from.height / to.height;
      return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${sx}, ${sy})`;
    };

    const open = (btn) => {
      if (busy || !player.hidden) return;
      busy = true;
      source = btn;
      current = { id: btn.dataset.video, title: btn.dataset.title };
      const thumb = $('img', btn)?.getAttribute('src') || '';
      frame.innerHTML = `<img src="${thumb}" alt="">`;
      titleEl.textContent = current.title;
      player.hidden = false;
      player.classList.add('is-anim');
      root.classList.add('player-open');
      setRingPaused(true);
      document.dispatchEvent(new Event('video:open'));

      const loadVideo = () => {
        // No YouTube connection without consent (TDDDG § 25 / GDPR): ask inside the player first
        if (!consent.has('youtube')) {
          const gate = document.createElement('div');
          gate.className = 'player__consent';
          gate.innerHTML = `
            <p><strong>Externes Video von YouTube</strong>Beim Abspielen wird eine Verbindung zu YouTube (Google) aufgebaut. Dabei können personenbezogene Daten, z.&nbsp;B. deine IP-Adresse, in die USA übertragen und Cookies gesetzt werden. Mehr in der <a href="privacy.html#youtube">Datenschutzerklärung</a>.</p>
            <div class="player__consent-actions">
              <button class="btn btn--accent btn--sm" type="button" data-yt-once>Video laden <span class="btn__icon"><svg width="14" height="14"><use href="#i-play"/></svg></span></button>
              <button class="btn btn--light btn--sm" type="button" data-yt-always>YouTube immer erlauben</button>
            </div>`;
          frame.appendChild(gate);
          $('[data-yt-once]', gate).addEventListener('click', () => { gate.remove(); embed(); });
          $('[data-yt-always]', gate).addEventListener('click', () => { consent.set('youtube'); gate.remove(); embed(); });
          player.classList.remove('is-anim');
          busy = false;
          $('[data-yt-once]', gate).focus({ preventScroll: true });
          return;
        }
        embed();
        player.classList.remove('is-anim');
        busy = false;
        closeBtn.focus({ preventScroll: true });
      };
      const embed = () => {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(current.id)}?autoplay=1&rel=0&playsinline=1`;
        f.title = current.title;
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        f.addEventListener('load', () => f.classList.add('is-ready'), { once: true });
        frame.appendChild(f);
      };

      const from = sourceRect();
      if (reduceMotion || !from || !frame.animate) { loadVideo(); return; }
      const to = frame.getBoundingClientRect();
      const tiltEl = $('.tilt', source);
      if (tiltEl) tiltEl.style.visibility = 'hidden';
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
      frame.animate(
        [{ transform: flip(from, to), boxShadow: '0 0 0 rgba(0,0,0,0)' }, { transform: 'none' }],
        { duration: 760, easing: EASE_OPEN }
      ).finished.then(loadVideo);
    };

    const close = () => {
      if (busy || player.hidden) return Promise.resolve();
      busy = true;
      const iframe = $('iframe', frame);
      iframe && iframe.remove(); // stops playback immediately
      player.classList.add('is-anim');
      const done = () => {
        player.hidden = true;
        player.classList.remove('is-anim');
        frame.innerHTML = '';
        root.classList.remove('player-open');
        setRingPaused(false);
        document.dispatchEvent(new Event('video:close'));
        const tiltEl = source && $('.tilt', source);
        if (tiltEl) tiltEl.style.visibility = '';
        const focusTo = source && source.getAttribute('tabindex') !== '-1' ? source : null;
        focusTo?.focus({ preventScroll: true });
        busy = false;
      };
      if (reduceMotion || !frame.animate) { done(); return Promise.resolve(); }
      const to = frame.getBoundingClientRect();
      const from = sourceRect();
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'forwards' });
      const anim = from
        ? frame.animate([{ transform: 'none' }, { transform: flip(from, to) }], { duration: 560, easing: EASE_CLOSE, fill: 'forwards' })
        : dialog.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }], { duration: 360, easing: EASE_CLOSE, fill: 'forwards' });
      return anim.finished.then(() => {
        done();
        frame.getAnimations().forEach((a) => a.cancel());
        dialog.getAnimations().forEach((a) => a.cancel());
        backdrop.getAnimations().forEach((a) => a.cancel());
      });
    };

    openVideo = open;
    $$('[data-video]:not(.showcase__card)').forEach((btn) => btn.addEventListener('click', () => open(btn)));
    $$('[data-player-close]', player).forEach((el) => el.addEventListener('click', close));
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!player.hidden) close(); else setMenu(false);
    });
    // Keep keyboard focus inside the dialog while it is open
    document.addEventListener('focusin', (e) => {
      if (!player.hidden && !player.contains(e.target)) closeBtn.focus({ preventScroll: true });
    });
    ask?.addEventListener('click', (e) => {
      e.preventDefault();
      const title = current?.title;
      close().then(() => {
        prefill('Buy or license a video', title);
        document.getElementById('contact')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  } else {
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Prefill the contact form from "collaborate" links ---------- */
  function prefill(request, video) {
    const f = $('[data-form]');
    if (!f) return;
    const req = $('select[name="request"]', f);
    const vid = $('select[name="video"]', f);
    if (req && request) req.value = request;
    if (vid && video !== undefined) vid.value = video || '';
  }
  $$('[data-request]').forEach((a) => a.addEventListener('click', () => prefill(a.dataset.request)));

  /* ======================================================================
     Canvas helpers
     ====================================================================== */
  const hash3 = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise3 = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const l = (a, b, t) => a + (b - a) * t;
    const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
    return l(
      l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
      l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
      w
    );
  };

  /** Runs `draw(t)` in a rAF loop only while the canvas is on screen. */
  const animate = (canvas, draw, layout) => {
    let raf = 0, visible = false, last = 0;
    const t0 = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / 45) return; // ~45 fps is plenty for dots
      last = now;
      draw((now - t0) / 1000);
    };
    const start = () => { if (!raf && visible && !document.hidden && !reduceMotion) raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    layout();
    draw(reduceMotion ? 4 : 0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(canvas);
    } else { visible = true; start(); }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { layout(); draw(reduceMotion ? 4 : (performance.now() - t0) / 1000); }, 150);
    });
  };

  /* ---------- Dot-matrix moon ---------- */
  const initMoon = (canvas) => {
    const ctx = canvas.getContext('2d');
    const mode = canvas.dataset.moon || 'hero';
    const DOT = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#0b0e17';
    const ACC = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#174dff';
    let w = 0, h = 0, dpr = 1, sp = 9, R = 100, cx = 0, cy = 0;
    let disk = [], halo = [], stars = [];
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

    const layout = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      sp = w < 600 ? 7 : 9;
      if (mode === 'center') { R = Math.min(w, h) * 0.3; cx = w / 2; cy = h / 2; }
      else if (w < 961) { R = Math.min(w * 0.36, h * 0.17); cx = w * 0.5; cy = 72 + R * 1.25; }
      else { R = Math.min(h * 0.35, w * 0.22); cx = w * 0.26; cy = h * 0.44; }

      disk = []; halo = []; stars = [];
      const ext = R * 1.8;
      const x0 = Math.floor((cx - ext) / sp) * sp + sp / 2;
      const y0 = Math.floor((cy - ext) / sp) * sp + sp / 2;
      for (let y = y0; y < cy + ext; y += sp) {
        for (let x = x0; x < cx + ext; x += sp) {
          const dx = (x - cx) / R, dy = (y - cy) / R, d2 = dx * dx + dy * dy;
          if (d2 <= 1) {
            const nz = Math.sqrt(1 - d2);
            const maria = noise3(dx * 1.7 + 11, dy * 1.7 + 7, nz * 1.7 + 3);
            const detail = noise3(dx * 7 + 1, dy * 7 + 2, nz * 7 + 5);
            let tex = 0.8 + 0.2 * detail;
            if (maria < 0.48) tex *= 0.5 + 0.5 * (maria / 0.48);
            disk.push(x, y, dx, dy, nz, tex);
          } else if (d2 < 3.24) {
            halo.push(x, y, dx, dy, Math.sqrt(d2));
          }
        }
      }
      const count = Math.round((w * h) / 14000);
      for (let i = 0; i < count; i++) {
        stars.push(Math.round(Math.random() * w / sp) * sp + sp / 2, Math.round(Math.random() * h / sp) * sp + sp / 2, Math.random() * 6.28, 0.4 + Math.random() * 0.6);
      }
    };

    const draw = (t) => {
      if (!w || !h) return;
      mouse.sx += (mouse.x - mouse.sx) * 0.05;
      mouse.sy += (mouse.y - mouse.sy) * 0.05;
      const scrollShift = mode === 'hero' ? Math.min(window.scrollY, h) * 0.18 : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // stars
      ctx.fillStyle = DOT;
      for (let i = 0; i < stars.length; i += 4) {
        const a = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.2 * stars[i + 3] + stars[i + 2]));
        ctx.globalAlpha = a;
        ctx.fillRect(stars[i] - 0.75, stars[i + 1] - 0.75 - scrollShift * 0.3, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;

      ctx.setTransform(dpr, 0, 0, dpr, mouse.sx * 14 * dpr, (mouse.sy * 10 - scrollShift) * dpr);

      // light direction: slowly sweeping phase + mouse
      const az = 0.95 + Math.sin(t * 0.16) * 0.42 + mouse.sx * 0.35;
      const el = 0.32 - mouse.sy * 0.25;
      let Lx = Math.sin(az) * Math.cos(el), Ly = -Math.sin(el), Lz = Math.cos(az) * Math.cos(el);
      const half = sp * 0.5;

      ctx.beginPath();
      const accent = [];
      for (let i = 0; i < disk.length; i += 6) {
        const nx = disk[i + 2], ny = disk[i + 3], nz = disk[i + 4], tex = disk[i + 5];
        const lam = nx * Lx + ny * Ly + nz * Lz;
        let v = lam > 0 ? Math.pow(lam, 0.7) * tex : 0;
        v = Math.max(v, 0.06 * tex) + Math.pow(1 - nz, 4) * 0.25;
        if (lam > -0.06 && lam < 0.05 && tex > 0.55) accent.push(disk[i], disk[i + 1]);
        const r = half * Math.min(1, v) * 1.02;
        if (r < 0.35) continue;
        ctx.moveTo(disk[i] + r, disk[i + 1]);
        ctx.arc(disk[i], disk[i + 1], r, 0, 6.2832);
      }
      for (let i = 0; i < halo.length; i += 5) {
        const dx = halo[i + 2], dy = halo[i + 3], d = halo[i + 4];
        const side = 0.55 + 0.45 * Math.max(0, (dx * Lx + dy * Ly) / d);
        const v = 0.2 * Math.pow(Math.max(0, 1 - (d - 1) / 0.8), 2.4) * side;
        const r = half * v;
        if (r < 0.3) continue;
        ctx.moveTo(halo[i] + r, halo[i + 1]);
        ctx.arc(halo[i], halo[i + 1], r, 0, 6.2832);
      }
      ctx.fillStyle = DOT;
      ctx.fill();

      if (accent.length) {
        ctx.beginPath();
        const r = half * 0.42;
        for (let i = 0; i < accent.length; i += 2) {
          ctx.moveTo(accent[i] + r, accent[i + 1]);
          ctx.arc(accent[i], accent[i + 1], r, 0, 6.2832);
        }
        ctx.fillStyle = ACC;
        ctx.fill();
      }
    };

    window.addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    animate(canvas, draw, layout);
  };

  $$('canvas[data-moon]').forEach(initMoon);

  /* ======================================================================
     Contact form
     data-endpoint=""            → mailto fallback (opens email app)
     data-endpoint="contact.php" → PHP mailer (see contact.php)
     data-endpoint="https://…"   → Formspree or any JSON form service
     ====================================================================== */
  $$('[data-form]').forEach((f) => {
    const status = $('[data-status]', f);
    const submit = $('button[type="submit"]', f);
    const setStatus = (msg, type) => {
      if (!status) return;
      status.innerHTML = msg;
      status.className = 'form__status' + (type ? ` is-${type}` : '');
    };

    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!f.checkValidity()) {
        f.reportValidity();
        setStatus('Please fill in the required fields.', 'error');
        return;
      }
      const hp = $('input[name="company_url"]', f);
      if (hp && hp.value) return; // bot

      const data = new FormData(f);
      const endpoint = (f.dataset.endpoint || '').trim();
      const mailto = f.dataset.mailto || 'hirschmeierb@gmail.com';

      if (!endpoint) {
        const lines = [
          `Name: ${data.get('name') || ''}`,
          `Email: ${data.get('email') || ''}`,
          '',
          `${data.get('message') || ''}`,
        ];
        const subject = `Message from ${data.get('name') || ''} — midn1ght.com`;
        window.location.href = `mailto:${mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
        setStatus(`Your email app should open now. Nothing happening? Write to <a href="mailto:${mailto}">${mailto}</a>.`, 'ok');
        return;
      }

      submit && (submit.disabled = true);
      setStatus('Sending…');
      try {
        const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
        f.reset();
        setStatus('Thank you! I’ll get back to you soon.', 'ok');
      } catch (err) {
        setStatus(`Something went wrong. Please email <a href="mailto:${mailto}">${mailto}</a>.`, 'error');
      } finally {
        submit && (submit.disabled = false);
      }
    });
  });
})();
