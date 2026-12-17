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
  css.href = '/anniversary/anniversary.css?v=1';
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
    const glyphs = ['💗', '💖', '💕', '❤️', '✨', '🌹'];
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
    card.append(el('div', 'anniv-note-seal', '💌'), el('div', 'anniv-note-kicker', note.kicker), el('h2', null, note.title), el('p', null, note.body));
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
    const toast = el('div', 'anniv-toast', 'Happy 4th Anniversary 💞');
    toast.append(el('small', null, `${daysTogether.toLocaleString()} days of us`));
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 500);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 700); }, 5000);
    if (reducedMotion) return;
    const glyphs = ['💗', '🌹', '💕', '✨'];
    setInterval(() => {
      if (document.hidden) return;
      const h = el('span', 'anniv-drift', glyphs[Math.floor(Math.random() * glyphs.length)]);
      const edge = Math.random() < 0.5 ? Math.random() * 14 : 86 + Math.random() * 14;
      h.style.left = `${edge}vw`;
      h.style.setProperty('--size', `${11 + Math.random() * 9}px`);
      h.style.setProperty('--dur', `${8 + Math.random() * 5}s`);
      h.style.setProperty('--sway', `${Math.random() * 60 - 30}px`);
      h.style.setProperty('--spin', `${Math.random() * 80 - 40}deg`);
      document.body.appendChild(h);
      h.addEventListener('animationend', () => h.remove());
    }, 2600);
  }

  // ── Landing page launch ──
  function launch() {
    const body = document.body;
    body.classList.add('anniv-landing', 'anniv-locked');
    const h1 = document.querySelector('header h1');
    const sub = document.querySelector('header p');
    if (h1) h1.textContent = 'Husein & Fatema · Four Years';
    if (sub) sub.textContent = 'our little ritual, dressed up for our anniversary 💞';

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

    const music = new Audio('/valentines/music.mp3');
    music.loop = true;
    music.volume = 0.45;
    const musicBtn = el('button', 'anniv-launch-music', '♫ Music');
    musicBtn.type = 'button';
    musicBtn.hidden = true;
    const syncMusic = () => { musicBtn.textContent = music.paused ? '♫ Play music' : '❚❚ Pause music'; };
    musicBtn.addEventListener('click', () => { music.paused ? music.play().catch(() => {}) : music.pause(); });
    music.addEventListener('play', syncMusic);
    music.addEventListener('pause', syncMusic);
    root.append(musicBtn);

    // Scene 1 — sealed envelope
    const cover = el('section', 'anniv-scene active');
    cover.append(el('div', 'anniv-kicker', 'Four years of us'), el('h1', null, 'Something special is waiting'));
    cover.append(el('p', 'anniv-lede', 'For the one I play with every single day.'));
    const seal = el('button', 'anniv-seal-btn', '💌');
    seal.type = 'button';
    seal.setAttribute('aria-label', 'Open your anniversary surprise');
    cover.append(seal, el('div', 'anniv-seal-label', 'Tap to open'));

    // Scene 2 — four years
    const years = el('section', 'anniv-scene');
    years.append(el('div', 'anniv-kicker', 'Happy 4th Anniversary'), el('h1', null, 'Fatema, my love'));
    const counter = el('div', 'anniv-counter', '0');
    years.append(counter, el('div', 'anniv-counter-label', 'days of us'));
    const polaroids = el('div', 'anniv-polaroids');
    [['wish1.jpg', '-12deg', '-62px', '0.4s'], ['wish3.jpg', '11deg', '62px', '0.7s'], ['wish2.jpg', '-1deg', '0px', '1s']].forEach(([src, rot, off, delay]) => {
      const p = el('div', 'anniv-polaroid');
      p.style.setProperty('--rot', rot);
      p.style.setProperty('--off', off);
      p.style.setProperty('--delay', delay);
      const img = el('img');
      img.src = `/birthday-wishes/${src}`;
      img.alt = '';
      p.append(img);
      polaroids.append(p);
    });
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

    const reopen = el('button', 'anniv-reopen', '💞 Our Anniversary');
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
      music.play().catch(() => {});
      syncMusic();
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
