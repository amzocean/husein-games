// 4th Anniversary layer — active only on ANNIVERSARY_DAY (device-local calendar date).
// Pages opt in by loading this script; games call window.Anniversary?.complete('<game>').
// Preview on any day with ?anniversary=preview (sticky for the tab); ?anniversary=off clears it.
(() => {
  const ANNIVERSARY_DAY = '2026-12-18';
  const TOGETHER_SINCE = '2022-12-18';
  const PREVIEW_KEY = 'anniversary-preview-v1';
  const PROGRESS_KEY = `anniversary-ritual-${ANNIVERSARY_DAY}`;

  const RITUAL = [
    { id: 'tiles', href: '/tiles/', name: 'Photo Tiles', hint: 'Every piece leads back to us' },
    { id: 'words', href: '/love-in-one/', name: 'Better Half', hint: 'Three words, one heart' },
    { id: 'cabo', href: '/photo-cabo/', name: 'Photo Cabo', hint: 'Same table, four years later' },
  ];

  const NOTES = {
    tiles: {
      kicker: 'Game one · Photo Tiles',
      title: 'Every piece led back to you',
      body: 'Four years of little moments, and somehow they always fit together into the same picture: us.',
    },
    words: {
      kicker: 'Game two · Better Half',
      title: 'You will always be my better half',
      body: 'Three words today. But if I had only one word for these four years, it would be your name.',
    },
    cabo: {
      kicker: 'Game three · Photo Cabo',
      title: 'Happy 4th anniversary, my love',
      body: 'Win or lose, my favourite part of every day is the seat across from you. Here’s to year five, and every evening after.',
    },
  };

  const params = new URLSearchParams(location.search);
  try {
    if (params.get('anniversary') === 'preview') sessionStorage.setItem(PREVIEW_KEY, '1');
    if (params.get('anniversary') === 'off') sessionStorage.removeItem(PREVIEW_KEY);
  } catch { /* storage unavailable */ }

  const now = new Date();
  const localDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let preview = false;
  try { preview = sessionStorage.getItem(PREVIEW_KEY) === '1'; } catch { /* ignore */ }
  const active = localDay === ANNIVERSARY_DAY || preview;

  const noop = () => {};
  if (!active) {
    window.Anniversary = { active: false, complete: noop, hearts: noop, markDone: noop };
    return;
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const daysTogether = Math.round((Date.parse(`${ANNIVERSARY_DAY}T00:00:00Z`) - Date.parse(`${TOGETHER_SINCE}T00:00:00Z`)) / 86400000);

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/anniversary/anniversary.css?v=3';
  document.head.appendChild(css);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch { return {}; }
  }
  function markDone(id) {
    const progress = loadProgress();
    progress[id] = true;
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* ignore */ }
    return progress;
  }

  function hearts(x = innerWidth / 2, y = innerHeight / 2, count = 26) {
    if (reducedMotion) return;
    const glyphs = ['🤍', '✨', '❄️', '💫', '💙', '🤍'];
    for (let i = 0; i < count; i++) {
      const h = el('span', 'anniv-burst', glyphs[i % glyphs.length]);
      const angle = Math.random() * Math.PI * 2;
      const dist = 90 + Math.random() * Math.min(innerWidth, innerHeight) * 0.45;
      h.style.left = `${x}px`;
      h.style.top = `${y}px`;
      h.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      h.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      h.style.setProperty('--size', `${14 + Math.random() * 16}px`);
      h.style.setProperty('--spin', `${Math.random() * 120 - 60}deg`);
      h.style.setProperty('--dur', `${1.3 + Math.random() * 0.9}s`);
      document.body.appendChild(h);
      h.addEventListener('animationend', () => h.remove());
    }
  }

  function showNote(id, progress) {
    const note = NOTES[id];
    if (!note) return;
    document.querySelector('.anniv-note')?.remove();
    const overlay = el('div', 'anniv-note');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', note.title);
    const card = el('div', 'anniv-note-card');
    card.append(el('div', 'anniv-note-seal'), el('div', 'anniv-note-kicker', note.kicker), el('h2', null, note.title), el('p', null, note.body));
    card.append(el('div', 'anniv-note-sign', '— Husein'));
    const steps = el('div', 'anniv-note-progress');
    RITUAL.forEach((game, i) => steps.append(el('span', progress[game.id] ? 'done' : '', `${progress[game.id] ? '✓' : i + 1} ${game.name}`)));
    card.append(steps);

    const next = RITUAL.find(game => !progress[game.id]);
    const close = () => {
      overlay.classList.remove('show');
      setTimeout(() => overlay.remove(), 400);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const stay = el('button', 'anniv-btn ghost', 'Stay here');
    stay.type = 'button';
    stay.addEventListener('click', close);
    const actions = el('div', 'anniv-actions');
    if (next) {
      const go = el('a', 'anniv-btn', `Next: ${next.name} →`);
      go.href = next.href;
      actions.append(go, stay);
    } else {
      const home = el('a', 'anniv-btn', 'Back to our Game Room');
      home.href = '/';
      actions.append(home, stay);
    }
    card.append(actions);
    overlay.append(card);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('show'));
    (actions.querySelector('a') || stay).focus({ preventScroll: true });
    hearts(innerWidth / 2, innerHeight * 0.4, next ? 26 : 48);
  }

  function complete(id) {
    showNote(id, markDone(id));
  }

  function ambient() {
    document.body.appendChild(el('div', 'anniv-glow'));
    const toast = el('div', 'anniv-toast', 'Happy 4th Anniversary 🌙');
    toast.append(el('small', null, `${daysTogether.toLocaleString()} days of us`));
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 500);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 700); }, 5000);
    if (reducedMotion) return;
    const glyphs = ['❄', '❅', '❆', '❄', '❅', '🤍'];
    setInterval(() => {
      if (document.hidden) return;
      const h = el('span', 'anniv-snow', glyphs[Math.floor(Math.random() * glyphs.length)]);
      h.style.left = `${Math.random() * 100}vw`;
      h.style.setProperty('--size', `${9 + Math.random() * 9}px`);
      h.style.setProperty('--dur', `${9 + Math.random() * 6}s`);
      h.style.setProperty('--sway', `${Math.random() * 80 - 40}px`);
      h.style.setProperty('--spin', `${Math.random() * 360 - 180}deg`);
      document.body.appendChild(h);
      h.addEventListener('animationend', () => h.remove());
    }, 1400);
  }

  // ── Music: an original music-box waltz synthesised live (no audio file needed).
  // If public/anniversary/music.mp3 exists, that recording is played instead.
  function createMusic() {
    let audio = null;
    let ctx = null;
    let timer = null;
    let playing = false;
    const listeners = [];
    const notify = () => listeners.forEach(fn => fn(playing));
    const fileCheck = fetch('/anniversary/music.mp3', { method: 'HEAD' }).then(r => r.ok).catch(() => false);
    let hasFile = false;
    fileCheck.then(ok => { hasFile = ok; });

    // G major waltz, 3/4. Each bar: [chord root (midi), chord tones, melody [[midi, beats], ...]].
    const BARS = [
      [43, [55, 59, 62], [[71, 1], [74, 1], [79, 1]]],
      [40, [52, 55, 59], [[78, 2], [76, 1]]],
      [36, [48, 52, 55], [[76, 1], [72, 1], [76, 1]]],
      [38, [50, 54, 57], [[74, 3]]],
      [43, [55, 59, 62], [[71, 1], [74, 1], [79, 1]]],
      [47, [59, 62, 66], [[81, 2], [78, 1]]],
      [36, [48, 52, 55], [[79, 1], [76, 1], [72, 1]]],
      [38, [50, 54, 57], [[74, 2], [78, 1]]],
      [40, [52, 55, 59], [[79, 1.5], [78, 0.5], [76, 1]]],
      [36, [48, 52, 55], [[76, 1], [79, 1], [84, 1]]],
      [38, [50, 54, 57], [[83, 2], [81, 1]]],
      [43, [55, 59, 62], [[79, 3]]],
    ];
    const BEAT = 60 / 76;
    const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let bus = null;
    let bar = 0;
    let nextBarTime = 0;

    function chime(m, t, gain, decay) {
      const f = freq(m);
      [[1, gain], [2.01, gain * 0.18], [4.2, gain * 0.06]].forEach(([mult, g]) => {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f * mult;
        amp.gain.setValueAtTime(0, t);
        amp.gain.linearRampToValueAtTime(g, t + 0.006);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + decay / mult);
        osc.connect(amp).connect(bus);
        osc.start(t);
        osc.stop(t + decay / mult + 0.05);
      });
    }

    function scheduleBar(t) {
      const [root, tones, melody] = BARS[bar];
      chime(root, t, 0.16, 2.6);
      const arp = [tones[0], tones[1], tones[2], tones[1] + 12, tones[2], tones[1]];
      arp.forEach((m, i) => chime(m, t + i * BEAT / 2, 0.05, 1.2));
      let beat = 0;
      melody.forEach(([m, len]) => { chime(m, t + beat * BEAT, 0.2, 2.2); beat += len; });
      bar = (bar + 1) % BARS.length;
    }

    function startSynth() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const master = ctx.createGain();
        master.gain.value = 0.55;
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 5200;
        const delay = ctx.createDelay();
        delay.delayTime.value = BEAT * 0.75;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.28;
        bus = ctx.createGain();
        bus.connect(tone).connect(master).connect(ctx.destination);
        tone.connect(delay).connect(feedback).connect(delay);
        feedback.connect(master);
        nextBarTime = ctx.currentTime + 0.1;
      }
      ctx.resume();
      if (nextBarTime < ctx.currentTime) nextBarTime = ctx.currentTime + 0.1;
      timer = setInterval(() => {
        while (nextBarTime < ctx.currentTime + 0.6) {
          scheduleBar(nextBarTime);
          nextBarTime += BEAT * 3;
        }
      }, 120);
    }

    return {
      get playing() { return playing; },
      onChange(fn) { listeners.push(fn); },
      // Synchronous so playback starts inside the tap gesture (required on iOS).
      play() {
        if (playing) return;
        playing = true;
        notify();
        if (hasFile) {
          audio = audio || Object.assign(new Audio('/anniversary/music.mp3'), { loop: true, volume: 0.5 });
          audio.play().catch(() => { playing = false; notify(); });
        } else {
          startSynth();
        }
      },
      pause() {
        playing = false;
        notify();
        if (audio) audio.pause();
        clearInterval(timer);
        if (ctx) ctx.suspend();
      },
    };
  }

  // ── Landing page launch ──
  function launch() {
    const body = document.body;
    body.classList.add('anniv-landing', 'anniv-locked');
    const h1 = document.querySelector('header h1');
    const sub = document.querySelector('header p');
    if (h1) h1.textContent = 'Husein & Fatema · Four Years';
    if (sub) sub.textContent = 'our little ritual, on a moonlit anniversary night 🌙';

    const progress = loadProgress();
    RITUAL.forEach((game, i) => {
      const card = document.querySelector(`.game-card[href="${game.href}"]`);
      if (!card) return;
      card.classList.add('anniv-ritual-card');
      card.querySelector('.anniv-card-tag')?.remove();
      card.append(el('span', 'anniv-card-tag', progress[game.id] ? `✓ Ritual ${i + 1}` : `Ritual · ${i + 1}`));
    });
    const games = document.querySelector('.games');
    const ritualCards = RITUAL.map(game => document.querySelector(`.game-card[href="${game.href}"]`)).filter(Boolean);
    if (games) ritualCards.reverse().forEach(card => games.prepend(card));

    const root = el('div', 'anniv-launch');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Happy 4th anniversary');
    for (let i = 0; i < 70; i++) {
      const star = el('span', 'anniv-star');
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 70}%`;
      star.style.setProperty('--tw', `${2 + Math.random() * 3}s`);
      star.style.setProperty('--td', `${Math.random() * 3}s`);
      root.append(star);
    }
    root.append(el('div', 'anniv-sky-moon'));
    for (let i = 0; i < 45; i++) {
      const flake = el('span', 'anniv-flake');
      const near = Math.random() < 0.3;
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.setProperty('--s', `${near ? 4 + Math.random() * 3 : 2 + Math.random() * 2}px`);
      flake.style.setProperty('--o', `${near ? 0.85 : 0.45 + Math.random() * 0.3}`);
      flake.style.setProperty('--b', near ? '0.6px' : '0px');
      flake.style.setProperty('--dur', `${(near ? 8 : 12) + Math.random() * 8}s`);
      flake.style.setProperty('--delay', `${-Math.random() * 20}s`);
      flake.style.setProperty('--sway', `${Math.random() * 60 - 30}px`);
      root.append(flake);
    }

    const music = createMusic();
    const musicBtn = el('button', 'anniv-launch-music', '♫ Music');
    musicBtn.type = 'button';
    musicBtn.hidden = true;
    const syncMusic = () => { musicBtn.textContent = music.playing ? '❚❚ Pause music' : '♫ Play music'; };
    musicBtn.addEventListener('click', () => { music.playing ? music.pause() : music.play(); });
    music.onChange(syncMusic);
    root.append(musicBtn);

    // Scene 1 — the moon
    const cover = el('section', 'anniv-scene active');
    cover.append(el('div', 'anniv-kicker', 'December 18 · Four years of us'), el('h1', null, 'Under the same moon, four winters later'));
    cover.append(el('p', 'anniv-lede', 'For the one I play with every single day.'));
    const seal = el('button', 'anniv-moon-btn', '4');
    seal.type = 'button';
    seal.setAttribute('aria-label', 'Open your anniversary surprise');
    cover.append(seal, el('div', 'anniv-seal-label', 'Tap the moon'));

    // Scene 2 — four years, four keepsakes
    const years = el('section', 'anniv-scene');
    years.append(el('div', 'anniv-kicker', 'Happy 4th Anniversary'), el('h1', null, 'Fatema, my love'));
    const counter = el('div', 'anniv-counter', '0');
    years.append(counter, el('div', 'anniv-counter-label', 'days of us'));
    const polaroids = el('div', 'anniv-string');
    const slots = [['1%', '-7deg', '14px'], ['26%', '4deg', '30px'], ['51%', '-3deg', '30px'], ['76%', '6deg', '14px']];
    const keepsakeImgs = slots.map(([left, rot, top], i) => {
      const k = el('div', 'anniv-keepsake');
      k.style.setProperty('--left', left);
      k.style.setProperty('--rot', rot);
      k.style.setProperty('--top', top);
      k.style.setProperty('--delay', `${0.4 + i * 0.25}s`);
      const img = el('img');
      img.alt = '';
      k.append(img, el('span', null, ['Year one', 'Year two', 'Year three', 'Year four'][i]));
      polaroids.append(k);
      return img;
    });
    // Four different photos from our shared album each time.
    fetch('/photo-cabo/photos/manifest.json').then(r => r.json()).then(manifest => {
      const files = Object.values(manifest);
      for (let i = files.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [files[i], files[j]] = [files[j], files[i]];
      }
      keepsakeImgs.forEach((img, i) => { if (files[i]) img.src = `/photo-cabo/photos/${files[i]}`; });
    }).catch(() => {});
    years.append(polaroids);
    years.append(el('p', 'anniv-lede', 'Four years of choosing each other, every single day. You are still my favourite person to come home to.'));
    const toRitual = el('button', 'anniv-btn', 'Our little ritual →');
    toRitual.type = 'button';
    years.append(toRitual);

    // Scene 3 — the daily ritual
    const ritual = el('section', 'anniv-scene');
    ritual.append(el('div', 'anniv-kicker', 'Every day, together'), el('h1', null, 'Our little ritual'));
    ritual.append(el('p', 'anniv-lede', 'Same three games, same order. Today each one hides a little love note for you.'));
    const list = el('div', 'anniv-ritual');
    RITUAL.forEach((game, i) => {
      const a = el('a', progress[game.id] ? 'done' : '');
      a.href = game.href;
      a.style.setProperty('--delay', `${0.2 + i * 0.2}s`);
      const text = el('div');
      text.append(el('strong', null, game.name), el('small', null, progress[game.id] ? 'Love note found ✓' : game.hint));
      a.append(el('span', 'anniv-ritual-num', progress[game.id] ? '✓' : String(i + 1)), text);
      list.append(a);
    });
    ritual.append(list);
    const actions = el('div', 'anniv-actions');
    const next = RITUAL.find(game => !progress[game.id]) || RITUAL[0];
    const start = el('a', 'anniv-btn', `Start with ${next.name}`);
    start.href = next.href;
    const enter = el('button', 'anniv-btn ghost', 'Enter the Game Room');
    enter.type = 'button';
    const replay = el('button', 'anniv-btn ghost', 'Replay');
    replay.type = 'button';
    actions.append(start, enter, replay);
    ritual.append(actions);

    root.append(cover, years, ritual);
    body.append(root);

    const reopen = el('button', 'anniv-reopen', '🌙 Our Anniversary');
    reopen.type = 'button';
    reopen.hidden = true;
    body.append(reopen);

    const scenes = [cover, years, ritual];
    function show(index) {
      scenes.forEach((scene, i) => scene.classList.toggle('active', i === index));
      if (index === 1) countUp();
    }
    function countUp() {
      if (reducedMotion) { counter.textContent = daysTogether.toLocaleString(); return; }
      const startTime = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - startTime) / 2200);
        counter.textContent = Math.round(daysTogether * (1 - Math.pow(1 - k, 3))).toLocaleString();
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    seal.addEventListener('click', () => {
      const r = seal.getBoundingClientRect();
      hearts(r.left + r.width / 2, r.top + r.height / 2, 60);
      musicBtn.hidden = false;
      music.play();
      setTimeout(() => show(1), 450);
    });
    toRitual.addEventListener('click', () => { show(2); hearts(innerWidth / 2, innerHeight * 0.3, 24); });
    replay.addEventListener('click', () => show(0));
    enter.addEventListener('click', () => {
      root.classList.add('closed');
      body.classList.remove('anniv-locked');
      reopen.hidden = false;
    });
    reopen.addEventListener('click', () => {
      reopen.hidden = true;
      root.classList.remove('closed');
      body.classList.add('anniv-locked');
      show(2);
    });
    let seen = false;
    try { seen = sessionStorage.getItem('anniversary-launch-seen-v1') === '1'; } catch { /* ignore */ }
    try { sessionStorage.setItem('anniversary-launch-seen-v1', '1'); } catch { /* ignore */ }
    if (seen && params.get('anniversary') !== 'preview') {
      // Returning from a game: go straight to the Game Room, with the launch one tap away.
      root.classList.add('closed');
      body.classList.remove('anniv-locked');
      reopen.hidden = false;
      return;
    }
    seal.focus({ preventScroll: true });
  }

  window.Anniversary = { active: true, complete, hearts, markDone };

  const script = document.currentScript;
  const start = () => (script?.dataset.launch === 'true' ? launch() : ambient());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
