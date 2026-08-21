/* Mosswood Retreat — the smallest amount of JavaScript the page can get away with.
 *
 * Four jobs, nothing else:
 *   1. Sections arrive slowly instead of snapping in.
 *   2. The hero photograph closes in and dissolves as you scroll past it.
 *   3. Photographs drift a little slower than the page, so the scroll reads as walking.
 *   4. Disclosure + sheet plumbing that has to be JS to stay accessible.
 *
 * Every motion path is gated on prefers-reduced-motion and only ever touches
 * `transform` and `opacity`.
 */

(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ── 1 · missing photography degrades to a dark plate, never a broken icon ── */

  function markMissing(img) {
    var host = img.closest('figure') || img.closest('.hero__plate');
    if (!host) return;
    var name = (img.getAttribute('src') || '').split('/').pop();
    host.setAttribute('data-missing', name);
  }

  Array.prototype.forEach.call(document.images, function (img) {
    // the viewer's own <img> starts empty on purpose — it is not a missing plate
    if (!img.getAttribute('src') || img.closest('[data-viewer]')) return;
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    img.addEventListener('error', function () { markMissing(img); });
  });

  /* ── 2 · reveal, once, slowly ── */

  var reveals = document.querySelectorAll('[data-reveal]');

  if (!('IntersectionObserver' in window) || calm.matches) {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        seen.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(reveals, function (el) { seen.observe(el); });
  }

  /* ── 3 · scroll drift: the hero closes in, the photographs lag ── */

  var hero = document.querySelector('[data-hero]');
  var heroImg = document.querySelector('[data-hero-img]');
  var heroPlate = document.querySelector('.hero__plate');
  var heroBodies = document.querySelectorAll('[data-hero-body]');
  var drifters = document.querySelectorAll('[data-parallax]');
  var topbar = document.querySelector('[data-nav]');
  var groveL = document.querySelector('[data-grove-l]');
  var groveR = document.querySelector('[data-grove-r]');
  var DRIFT = 46;   // px of lag, top of viewport to bottom
  var ticking = false;
  var vh = window.innerHeight;
  var lastY = window.scrollY;

  function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }

  /* The header lives on the hero photograph. Past the hero it would sit on the
     writing, so it steps out of the way going down and comes back going up. */
  function nav(y) {
    if (!topbar) return;
    var threshold = (hero ? hero.offsetHeight : vh) * 0.92;
    var away = y > threshold && y > lastY + 4;
    if (away) topbar.classList.add('is-away');
    else if (y < lastY - 4 || y < threshold) topbar.classList.remove('is-away');
  }

  function frame() {
    ticking = false;
    var y = window.scrollY;
    nav(y);

    if (calm.matches) { lastY = y; return; }

    if (hero && heroImg) {
      var h = hero.offsetHeight || vh;
      var p = clamp01(window.scrollY / h);
      // slow push in, then dissolve into the dark
      heroImg.style.transform = 'translate3d(0,' + (p * 3.5) + '%,0) scale(' + (1 + p * 0.11) + ')';
      // the whole plate dissolves together, so the fog goes down with the picture
      if (heroPlate) heroPlate.style.opacity = String(1 - p * 0.92);
      for (var b = 0; b < heroBodies.length; b++) {
        heroBodies[b].style.opacity = String(clamp01(1 - p * 1.9));
        heroBodies[b].style.transform = 'translate3d(0,' + (p * -26) + 'px,0)';
      }
    }

    for (var i = 0; i < drifters.length; i++) {
      var fig = drifters[i];
      var img = fig.tagName === 'IMG' ? fig : fig.querySelector('img');
      if (!img) continue;
      var box = fig.getBoundingClientRect();
      if (box.bottom < -200 || box.top > vh + 200) continue;
      // -0.5 above the fold … +0.5 below it
      var t = (box.top + box.height / 2 - vh / 2) / (vh + box.height);
      img.style.transform = 'translate3d(0,' + (t * DRIFT).toFixed(2) + 'px,0) scale(1.09)';
    }

    // the treeline drifts on a long sine rather than a straight offset, so it
    // never runs out over a page this tall — you just keep passing trunks
    if (groveL) {
      groveL.style.setProperty('--gy-l', (Math.sin(y / 2100) * 34).toFixed(1) + 'px');
      groveR.style.setProperty('--gy-r', (Math.sin(y / 1600 + 2.1) * 26).toFixed(1) + 'px');
    }

    lastY = y;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(frame);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; onScroll(); }, { passive: true });
  frame();

  function clearDrift() {
    if (heroImg) { heroImg.style.transform = ''; }
    if (heroPlate) { heroPlate.style.opacity = ''; }
    for (var b = 0; b < heroBodies.length; b++) {
      heroBodies[b].style.opacity = '';
      heroBodies[b].style.transform = '';
    }
    for (var i = 0; i < drifters.length; i++) {
      var img = drifters[i].querySelector('img');
      if (img) img.style.transform = '';
    }
  }

  calm.addEventListener('change', function (e) { if (e.matches) clearDrift(); else onScroll(); });

  /* ── 3b · the fog follows your hand through it, late ──
     One lerp, one masked layer. It never arrives where the cursor actually is,
     which is the point — but it catches up quickly enough that you can push a
     hole in the weather and read what is underneath. */

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var tx = 50, ty = 45, px = 50, py = 45;
  var fogRunning = false, fogIdle = 0;

  // Publishing a new mask position forces the browser to re-raster the whole
  // fog plate. Quantising to half a percent, and writing only when that number
  // actually moves, cuts the number of re-rasters by roughly half without any
  // visible difference — the layer is a soft cloud, not a cursor.
  var lastPx = -1, lastPy = -1, lastWrite = 0;
  var MASK_HZ = 50;   // ms between mask writes — 20 per second

  function fogFrame(now) {
    px += (tx - px) * 0.075;
    py += (ty - py) * 0.075;

    // The lerp runs every frame; the mask is only rewritten twenty times a
    // second. On a layer this soft and this slow you cannot see the difference,
    // and it is two thirds fewer full re-rasters of a viewport-sized plate.
    if ((now || 0) - lastWrite >= MASK_HZ) {
      lastWrite = now || 0;
      var qx = Math.round(px * 2) / 2;
      var qy = Math.round(py * 2) / 2;
      if (qx !== lastPx) { root.style.setProperty('--px', qx + '%'); lastPx = qx; }
      if (qy !== lastPy) { root.style.setProperty('--py', qy + '%'); lastPy = qy; }
    }

    var settled = Math.abs(tx - px) < 0.3 && Math.abs(ty - py) < 0.3;
    if (settled && ++fogIdle > 20) { fogRunning = false; return; }
    if (!settled) fogIdle = 0;
    window.requestAnimationFrame(fogFrame);
  }

  function onPointer(e) {
    if (calm.matches) return;
    tx = (e.clientX / window.innerWidth) * 100;
    ty = (e.clientY / window.innerHeight) * 100;
    if (!fogRunning) { fogRunning = true; fogIdle = 0; window.requestAnimationFrame(fogFrame); }
  }

  if (fine.matches) window.addEventListener('pointermove', onPointer, { passive: true });

  /* ── 6 · the viewer ──
     Every plate on the page opens at the size it was scanned. The page shows
     you crops; this is where the photographs are actually legible. */

  var plates = Array.prototype.slice.call(document.querySelectorAll('[data-plate]'));
  var viewer = document.querySelector('[data-viewer]');

  if (viewer && plates.length && typeof viewer.showModal === 'function') {
    var vImg = viewer.querySelector('[data-viewer-img]');
    var vNote = viewer.querySelector('[data-viewer-note]');
    var vCount = viewer.querySelector('[data-viewer-count]');
    var vPrev = viewer.querySelector('[data-viewer-prev]');
    var vNext = viewer.querySelector('[data-viewer-next]');
    var vClose = viewer.querySelector('[data-viewer-close]');
    var index = 0, opener = null;

    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    var show = function (i) {
      index = (i + plates.length) % plates.length;
      var img = plates[index].querySelector('img');
      if (!img) return;
      viewer.classList.remove('is-ready');
      vImg.alt = img.alt || '';
      vImg.src = img.currentSrc || img.src;
      vNote.textContent = plates[index].getAttribute('data-note') || '';
      vCount.textContent = pad(index + 1) + ' / ' + pad(plates.length);
      if (vImg.complete) viewer.classList.add('is-ready');
    };

    vImg.addEventListener('load', function () { viewer.classList.add('is-ready'); });

    var open = function (i, from) {
      opener = from || null;
      show(i);
      viewer.showModal();
      // land on Close, not on the arrow that happens to be first in the DOM
      vClose.focus({ preventScroll: true });
    };

    plates.forEach(function (fig, i) {
      fig.setAttribute('role', 'button');
      fig.setAttribute('tabindex', '0');
      var img = fig.querySelector('img');
      fig.setAttribute('aria-label', 'Open photograph' + (img && img.alt ? ': ' + img.alt : ''));

      fig.addEventListener('click', function () { open(i, fig); });
      fig.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        open(i, fig);
      });
    });

    vPrev.addEventListener('click', function () { show(index - 1); });
    vNext.addEventListener('click', function () { show(index + 1); });
    vClose.addEventListener('click', function () { viewer.close(); });

    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    });

    // clicking the ground around the photograph puts it back
    viewer.addEventListener('click', function (e) {
      if (e.target === viewer) viewer.close();
    });

    viewer.addEventListener('close', function () {
      viewer.classList.remove('is-ready');
      vImg.removeAttribute('src');
      if (opener) opener.focus({ preventScroll: true });
    });
  }

  /* ── 4 · stories ── */

  Array.prototype.forEach.call(document.querySelectorAll('.story__toggle'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.classList.toggle('is-open', !open);
    });
  });

  /* ── 5 · the mobile sheet ── */

  var toggle = document.querySelector('[data-sheet-toggle]');
  var sheet = document.querySelector('[data-sheet]');
  var label = document.querySelector('[data-sheet-label]');

  if (toggle && sheet) {
    var openSheet = function () {
      sheet.hidden = false;
      // next frame, so the opacity transition has a starting value to run from
      window.requestAnimationFrame(function () { sheet.classList.add('is-open'); });
      toggle.setAttribute('aria-expanded', 'true');
      if (label) label.textContent = 'Close';
      root.style.overflowY = 'hidden';
      var first = sheet.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    };

    var closeSheet = function (refocus) {
      sheet.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (label) label.textContent = 'Menu';
      root.style.overflowY = '';
      window.setTimeout(function () {
        if (toggle.getAttribute('aria-expanded') === 'false') sheet.hidden = true;
      }, 480);
      if (refocus) toggle.focus({ preventScroll: true });
    };

    toggle.addEventListener('click', function () {
      toggle.getAttribute('aria-expanded') === 'true' ? closeSheet(true) : openSheet();
    });

    sheet.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeSheet(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') closeSheet(true);
    });

    window.matchMedia('(min-width: 60rem)').addEventListener('change', function (e) {
      if (e.matches && toggle.getAttribute('aria-expanded') === 'true') closeSheet(false);
    });
  }

  /* ── 7 · the cursor ──
     A ring a beat behind the hand, a dot exactly on it. The ring is the mood;
     the dot is the precision, so nothing gets harder to click. */

  var cursorEl = document.querySelector('[data-cursor]');

  if (cursorEl && fine.matches && !calm.matches) {
    root.classList.add('has-cursor');
    var ring = cursorEl.querySelector('.cursor__ring');
    var dot = cursorEl.querySelector('.cursor__dot');
    var word = cursorEl.querySelector('[data-cursor-word]');
    var cx = -100, cy = -100, rx = -100, ry = -100, curRunning = false, state = '';

    var setState = function (el) {
      // pointer events can land on the document itself; only elements have closest()
      if (!el || typeof el.closest !== 'function') return;
      var next = '';
      var label = '';
      if (el.closest('[data-plate]')) { next = 'is-open'; label = 'Open'; }
      else if (el.closest('input:not([type="radio"]):not([type="checkbox"]), textarea')) next = 'is-text';
      else if (el.closest('a, button, label, summary, .mark')) next = 'is-tap';
      if (next === state) return;
      cursorEl.classList.remove('is-open', 'is-tap', 'is-text');
      if (next) cursorEl.classList.add(next);
      if (label) word.textContent = label;
      state = next;
    };

    var curFrame = function () {
      rx += (cx - rx) * 0.19;
      ry += (cy - ry) * 0.19;
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      word.style.transform = 'translate3d(' + (rx - 64).toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      dot.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      if (Math.abs(cx - rx) < 0.2 && Math.abs(cy - ry) < 0.2) { curRunning = false; return; }
      window.requestAnimationFrame(curFrame);
    };

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY;
      if (!cursorEl.classList.contains('is-live')) cursorEl.classList.add('is-live');
      setState(e.target);
      if (!curRunning) { curRunning = true; window.requestAnimationFrame(curFrame); }
    }, { passive: true });

    document.addEventListener('pointerdown', function () { cursorEl.classList.add('is-down'); }, { passive: true });
    document.addEventListener('pointerup', function () { cursorEl.classList.remove('is-down'); }, { passive: true });
    document.addEventListener('mouseleave', function () { cursorEl.classList.remove('is-live'); });
    document.addEventListener('mouseenter', function () { cursorEl.classList.add('is-live'); });
  }

  /* ── 8 · the bed ──
     Nothing is downloaded and nothing autoplays. Four layers built from noise
     and three low oscillators: wind in the canopy, water, a drone underneath
     it all, and — every minute or so — one piece of timber moving somewhere
     off to the side. The mix follows the scroll, so the river comes up when
     you are standing at the river. */

  var soundBtn = document.querySelector('[data-sound]');
  var soundLabel = document.querySelector('[data-sound-label]');
  var Ctx = window.AudioContext || window.webkitAudioContext;

  if (soundBtn && Ctx) {
    var A = null, creakTimer = null;

    var noiseBuffer = function (ctx) {
      var len = ctx.sampleRate * 6;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
        b6 = w * 0.115926;
      }
      return buf;
    };

    var lfo = function (ctx, rate, depth, target, base) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = rate;
      g.gain.value = depth;
      o.connect(g).connect(target);
      target.value = base;
      o.start();
      return o;
    };

    var build = function () {
      var ctx = new Ctx();
      var master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      var buf = noiseBuffer(ctx);
      var layer = function (type, freq, q, vol) {
        var src = ctx.createBufferSource();
        src.buffer = buf; src.loop = true;
        var f = ctx.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        var g = ctx.createGain(); g.gain.value = vol;
        src.connect(f).connect(g).connect(master);
        src.start();
        return { src: src, filter: f, gain: g };
      };

      // wind through the canopy — a wide band that breathes
      var wind = layer('bandpass', 440, 0.55, 0.5);
      lfo(ctx, 0.031, 190, wind.filter.frequency, 440);
      lfo(ctx, 0.047, 0.16, wind.gain.gain, 0.34);

      // water — narrower, brighter, steadier
      var water = layer('highpass', 1150, 0.7, 0.0);
      lfo(ctx, 0.09, 0.05, water.gain.gain, 0.12);

      // the drone: three low voices, slightly out with each other
      var drone = ctx.createGain(); drone.gain.value = 0.16;
      var dlp = ctx.createBiquadFilter();
      dlp.type = 'lowpass'; dlp.frequency.value = 240; dlp.Q.value = 0.4;
      dlp.connect(drone).connect(master);
      [55, 82.4, 110.2, 146.8].forEach(function (hz, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = i % 2 ? 'sine' : 'triangle';
        o.frequency.value = hz;
        o.detune.value = (i - 1.5) * 5;
        g.gain.value = 0.22 / (i + 1);
        o.connect(g).connect(dlp);
        o.start();
        lfo(ctx, 0.013 + i * 0.007, 0.1 / (i + 1), g.gain, 0.22 / (i + 1));
      });
      lfo(ctx, 0.021, 90, dlp.frequency, 260);

      // one piece of timber, somewhere off to the side
      var creak = function () {
        var t = ctx.currentTime;
        var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 14;
        var g = ctx.createGain(); g.gain.value = 0;
        var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        f.frequency.setValueAtTime(180 + Math.random() * 120, t);
        f.frequency.exponentialRampToValueAtTime(90 + Math.random() * 60, t + 1.6);
        g.gain.linearRampToValueAtTime(0.5, t + 0.5);
        g.gain.linearRampToValueAtTime(0, t + 2.2);
        if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; s.connect(f).connect(g).connect(pan).connect(master); }
        else s.connect(f).connect(g).connect(master);
        s.start(t); s.stop(t + 2.4);
        creakTimer = window.setTimeout(creak, 34000 + Math.random() * 46000);
      };
      creakTimer = window.setTimeout(creak, 22000 + Math.random() * 20000);

      return { ctx: ctx, master: master, wind: wind.gain.gain, water: water.gain.gain, drone: drone.gain };
    };

    // the mix follows where you are standing
    var mix = function () {
      if (!A) return;
      var y = window.scrollY + window.innerHeight * 0.5;
      var at = function (sel) {
        var el = document.querySelector(sel);
        if (!el) return 0;
        var r = el.getBoundingClientRect();
        var mid = r.top + window.scrollY + r.height / 2;
        var d = Math.abs(y - mid) / (r.height + window.innerHeight * 0.6);
        return Math.max(0, 1 - d);
      };
      var t = A.ctx.currentTime, ramp = 1.6;
      A.water.setTargetAtTime(0.04 + at('.moment--b') * 0.3 + at('.cabin--c') * 0.18, t, ramp);
      A.drone.setTargetAtTime(0.1 + at('.night') * 0.26 + at('.folklore') * 0.16 + at('.close') * 0.12, t, ramp);
    };

    var setOn = function (on) {
      soundBtn.classList.toggle('is-on', on);
      soundBtn.setAttribute('aria-pressed', String(on));
      var name = on ? 'Sound on' : 'Sound off';
      if (soundLabel) soundLabel.textContent = name;
      soundBtn.setAttribute('aria-label', name);
      try { window.localStorage.setItem('mosswood.sound', on ? '1' : '0'); } catch (err) {}
    };

    var start = function () {
      if (!A) A = build();
      if (A.ctx.state === 'suspended') A.ctx.resume();
      A.master.gain.cancelScheduledValues(A.ctx.currentTime);
      A.master.gain.setTargetAtTime(0.5, A.ctx.currentTime, 2.2);
      mix();
      window.addEventListener('scroll', mix, { passive: true });
      setOn(true);
    };

    var stop = function () {
      if (A) {
        A.master.gain.cancelScheduledValues(A.ctx.currentTime);
        A.master.gain.setTargetAtTime(0, A.ctx.currentTime, 1.1);
      }
      window.removeEventListener('scroll', mix);
      setOn(false);
    };

    soundBtn.addEventListener('click', function () {
      soundBtn.classList.contains('is-on') ? stop() : start();
    });

    // a stored preference cannot autoplay — it waits for the first gesture
    var wanted = false;
    try { wanted = window.localStorage.getItem('mosswood.sound') === '1'; } catch (err) {}
    if (wanted) {
      var wake = function () {
        document.removeEventListener('pointerdown', wake);
        document.removeEventListener('keydown', wake);
        start();
      };
      document.addEventListener('pointerdown', wake, { once: true });
      document.addEventListener('keydown', wake, { once: true });
    }
  }

  /* ── 9 · holding a date ──
     Client-side only: this composes a request and hands it to the guest's own
     mail client. Nothing is charged and nothing is stored. Point the submit at
     a real endpoint when there is one. */

  var form = document.querySelector('[data-book]');

  if (form) {
    var CAP = { 'The Pines': 2, 'The Ridge': 4, 'The Creek House': 2 };
    var q = function (s) { return form.querySelector(s) || document.querySelector(s); };
    var elFrom = q('[data-from]'), elTo = q('[data-to]'), elGuests = q('[data-guests]');
    var elName = q('[data-name]'), elMail = q('[data-email]'), elNotes = q('[data-notes]');
    var done = document.querySelector('[data-done]');
    var doneBody = document.querySelector('[data-done-body]');
    var doneMail = document.querySelector('[data-done-mail]');
    var doneEdit = document.querySelector('[data-done-edit]');

    // local calendar date, not UTC — toISOString() shifts a whole day west of Greenwich
    var iso = function (d) {
      return d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
    };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var tomorrow = new Date(today.getTime() + 864e5);
    elFrom.min = iso(today);
    elTo.min = iso(tomorrow);

    var cabin = function () {
      var r = form.querySelector('input[name="cabin"]:checked');
      return r ? { name: r.value, rate: +r.getAttribute('data-rate') } : { name: '', rate: 0 };
    };

    var nights = function () {
      if (!elFrom.value || !elTo.value) return 0;
      var a = new Date(elFrom.value), b = new Date(elTo.value);
      return Math.round((b - a) / 864e5);
    };

    var pretty = function (v) {
      if (!v) return '';
      var d = new Date(v + 'T00:00:00');
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    var slip = function () {
      var c = cabin(), n = nights();
      document.querySelector('[data-slip-cabin]').textContent = c.name || '—';
      document.querySelector('[data-slip-nights]').textContent = n > 0 ? n + (n === 1 ? ' night' : ' nights') : '—';
      document.querySelector('[data-slip-dates]').textContent =
        elFrom.value && elTo.value ? pretty(elFrom.value) + ' → ' + pretty(elTo.value) : 'Not chosen yet';
      document.querySelector('[data-slip-total]').textContent =
        n > 0 && c.rate ? '$' + (n * c.rate).toLocaleString('en-US') : '—';
      // a cabin cannot sleep more than it sleeps
      var cap = CAP[c.name] || 4;
      elGuests.max = String(cap);
      if (+elGuests.value > cap) elGuests.value = String(cap);
    };

    var say = function (el, key, msg) {
      var help = document.querySelector('[data-help-' + key + ']');
      if (help) { help.textContent = msg || ''; help.classList.toggle('is-bad', !!msg); }
      if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };

    var check = function () {
      var ok = [];
      var n = nights();
      ok.push(say(elFrom, 'from', !elFrom.value ? 'Pick a date.' : (elFrom.value < iso(today) ? 'That day has gone.' : '')));
      ok.push(say(elTo, 'to', !elTo.value ? 'Pick a date.' : (n <= 0 ? 'Has to be after you arrive.' : (n < 2 ? 'Two nights is the minimum.' : ''))));
      ok.push(say(elGuests, 'guests', (+elGuests.value >= 1 && +elGuests.value <= (CAP[cabin().name] || 4)) ? '' : 'That cabin sleeps ' + (CAP[cabin().name] || 4) + '.'));
      ok.push(say(elName, 'name', elName.value.trim() ? '' : 'We need a name for the book.'));
      ok.push(say(elMail, 'email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(elMail.value.trim()) ? '' : 'We reply by email, so this has to work.'));
      return ok.every(Boolean);
    };

    form.addEventListener('input', function (e) {
      slip();
      if (e.target.getAttribute('aria-invalid') === 'true') check();
    });
    form.addEventListener('change', slip);
    slip();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check()) {
        var bad = form.querySelector('[aria-invalid="true"]');
        if (bad) bad.focus({ preventScroll: false });
        return;
      }
      var c = cabin(), n = nights();
      var lines = [
        c.name + ', ' + n + (n === 1 ? ' night' : ' nights'),
        pretty(elFrom.value) + ' → ' + pretty(elTo.value),
        elGuests.value + (+elGuests.value === 1 ? ' guest' : ' guests'),
        'Estimate $' + (n * c.rate).toLocaleString('en-US'),
        '',
        elName.value.trim() + ' · ' + elMail.value.trim(),
        elNotes.value.trim()
      ].filter(function (l) { return l !== undefined; }).join('\n').trim();

      doneBody.textContent = lines;
      doneMail.href = 'mailto:stay@mosswood.example'
        + '?subject=' + encodeURIComponent('Dates — ' + c.name + ', ' + pretty(elFrom.value))
        + '&body=' + encodeURIComponent(lines + '\n\n—\nSent from mosswood');
      form.hidden = true;
      done.hidden = false;
      done.setAttribute('tabindex', '-1');
      done.focus({ preventScroll: false });
    });

    if (doneEdit) doneEdit.addEventListener('click', function () {
      done.hidden = true;
      form.hidden = false;
      elFrom.focus({ preventScroll: false });
    });

    // "Check dates" on a cabin carries that cabin into the form
    Array.prototype.forEach.call(document.querySelectorAll('[data-pick-cabin]'), function (a) {
      a.addEventListener('click', function () {
        var name = a.closest('[data-cabin]') && a.closest('[data-cabin]').getAttribute('data-cabin');
        if (!name) return;
        var r = form.querySelector('input[name="cabin"][value="' + name + '"]');
        if (r) { r.checked = true; slip(); }
      });
    });
  }
})();
