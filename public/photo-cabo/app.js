const $ = id => document.getElementById(id);
const STORAGE_KEY = 'photo-cabo-seat';
const socket = window.io('/photo-cabo');
let state = null;
let table = null;
let session = readSaved();
let busy = false;
let operationId = 0;
let connected = false;
let sound = false;
let audio;
let selectionKey = '';
let selected = new Set();
let swapOwn = null;
let swapOther = null;
let announcedResult = '';
let confirmAction = null;
const photoSources = new Map();

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved && typeof saved.code === 'string' && typeof saved.token === 'string' ? saved : null;
  } catch { return null; }
}

function saveSeat(value) {
  session = value;
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    if (value) notice('Keep this tab open: this browser is not saving your reconnect details.');
  }
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, onClick, kind = 'primary', disabled = false, key = '') {
  const node = element('button', text, `button ${kind}`);
  node.type = 'button';
  node.disabled = disabled;
  if (key) { node.dataset.action = key; node.dataset.focus = key; }
  node.addEventListener('click', onClick);
  return node;
}

function notice(text = '') {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

function request(event, payload = {}) {
  if (!socket.connected) return Promise.reject(new Error('Still reconnecting. Your cards are safe.'));
  return new Promise((resolve, reject) => {
    socket.timeout(10000).emit(event, payload, (error, result) => {
      if (error) return reject(new Error('That took a little too long. Please try again.'));
      if (!result?.ok) {
        const failure = new Error(result?.error || 'That move could not be completed.');
        failure.definitive = true;
        reject(failure);
      } else resolve(result);
    });
  });
}

async function run(operation) {
  if (busy) return;
  const id = ++operationId;
  busy = true;
  notice();
  render();
  try { await operation(); } catch (error) { if (id === operationId) notice(error.message); }
  finally { if (id === operationId) { busy = false; render(); } }
}

function playTone(result = false) {
  if (!sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    void audio.resume();
    for (const [index, frequency] of (result ? [523.25, 659.25, 783.99] : [659.25]).entries()) {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      const at = audio.currentTime + index * .09;
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(.035, at + .015);
      gain.gain.exponentialRampToValueAtTime(.001, at + .13);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(at); oscillator.stop(at + .15);
    }
  } catch { /* Audio is optional on browsers that keep it locked. */ }
}

function celebrate() {
  $('celebration').replaceChildren();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 16; i++) {
    const heart = element('span', '\u2665');
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.animationDelay = `${Math.random() * .5}s`;
    heart.style.fontSize = `${12 + Math.random() * 13}px`;
    $('celebration').append(heart);
  }
  setTimeout(() => $('celebration').replaceChildren(), 3100);
}

function retainPhotos(urls) {
  const keep = new Set(urls);
  for (const [url, entry] of photoSources) {
    if (keep.has(url)) continue;
    entry.controller.abort();
    if (entry.source) URL.revokeObjectURL(entry.source);
    photoSources.delete(url);
  }
}

function cardPhoto(url) {
  const image = element('img');
  image.alt = '';
  image.decoding = 'async';
  let entry = photoSources.get(url);
  if (!entry) {
    entry = { controller: new AbortController(), source: null };
    entry.promise = fetch(url, { cache: 'force-cache', signal: entry.controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Photo unavailable');
        return response.blob();
      })
      .then(blob => {
        if (entry.controller.signal.aborted) throw new Error('Photo cancelled');
        entry.source = URL.createObjectURL(blob);
        return entry.source;
      })
      .catch(error => {
        if (photoSources.get(url) === entry) photoSources.delete(url);
        throw error;
      });
    photoSources.set(url, entry);
  }
  entry.promise.then(source => {
    if (image.isConnected) image.src = source;
  }).catch(() => {
    if (image.isConnected && !entry.controller.signal.aborted) image.src = url;
  });
  return image;
}

function card(face, options = {}) {
  const node = element('button', undefined, `card ${face ? 'face' : 'back'}`);
  node.type = 'button';
  node.disabled = !options.onClick || options.disabled;
  const label = face
    ? `${face.value}${face.ability ? `, ${face.ability}` : ''}`
    : 'Face-down card';
  node.setAttribute('aria-label', options.label || label);
  if (face) {
    node.append(cardPhoto(state.game.album[face.value]));
    node.append(element('b', String(face.value), 'number'), element('b', String(face.value), 'number bottom'));
    if (face.ability) node.append(element('span', face.ability.toUpperCase(), 'ability'));
  } else {
    const mark = element('span', 'h\u2665f', 'monogram');
    mark.append(element('small', 'little memories'));
    node.append(mark);
  }
  if (options.onClick) { node.classList.add('pickable'); node.addEventListener('click', options.onClick); }
  if (options.selected) node.classList.add('selected');
  if (options.key) { node.dataset.focus = options.key; node.dataset.action = options.key; }
  node.setAttribute('aria-pressed', String(Boolean(options.selected)));
  return node;
}

function available() {
  return connected && !busy && state?.room.players.every(player => player?.connected);
}

function act(action) {
  if (!available() || !state.game) return;
  return run(async () => {
    const game = state.game;
    const id = window.crypto.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    await request('action', { id, roundId: game.roundId, turnNumber: game.turnNumber, action });
    playTone();
  });
}

function chooseCard(owner, slot) {
  if (!available()) return;
  const { game, room } = state;
  const me = room.you;
  if (game.phase === 'peek') return act({ type: 'initial-peek', slot });
  if (game.phase === 'drawn') {
    if (selected.has(slot)) selected.delete(slot); else selected.add(slot);
  } else if (game.power === 'swap') {
    if (owner === me) swapOwn = swapOwn === slot ? null : slot;
    else swapOther = swapOther === slot ? null : slot;
  } else return act({ type: 'reveal', slot });
  render();
}

function canChoose(owner, slot) {
  const { game, room } = state;
  const me = room.you;
  if (!available()) return false;
  if (game.phase === 'peek') return owner === me && !game.ready[me] &&
    game.initialPeeks.length < 2 && !game.initialPeeks.includes(slot.id);
  if (game.turn !== me) return false;
  if (game.phase === 'drawn') return owner === me;
  if (game.phase !== 'power' || game.hasReveal) return false;
  return game.power === 'swap' || owner === (game.power === 'peek' ? me : 1 - me);
}

function renderHand(owner, container, label) {
  const { game, room } = state;
  const mine = owner === room.you;
  const name = room.players[owner].name;
  const count = game.hands[owner].length;
  label.replaceChildren(element('strong', mine ? 'Your cards' : `${name}'s cards`),
    element('span', `${count} card${count === 1 ? '' : 's'}`));
  container.replaceChildren();
  game.hands[owner].forEach((slot, index) => {
    const wrapper = element('div', undefined, 'slot');
    const choose = canChoose(owner, slot);
    const picked = selected.has(slot.id) || swapOwn === slot.id || swapOther === slot.id ||
      (mine && game.phase === 'peek' && !game.ready[owner] && game.initialPeeks.includes(slot.id));
    const image = card(slot.face, {
      onClick: choose ? () => chooseCard(owner, slot.id) : null,
      selected: picked, key: `slot-${owner}-${slot.id}`,
      label: `${mine ? 'Your' : name + "'s"} card ${index + 1}: ${slot.face ? slot.face.value : 'face down'}${slot.public ? ', public' : ''}`,
    });
    image.dataset.slot = slot.id;
    image.dataset.owner = String(owner);
    wrapper.append(image, element('div', `${index + 1}${slot.public ? ' \u00b7 face up' : ''}`, 'position'));
    container.append(wrapper);
  });
}

function renderPiles() {
  const { game, room } = state;
  const draw = game.phase === 'turn' && game.turn === room.you && available();
  $('piles').replaceChildren();
  for (const source of ['deck', 'discard']) {
    const wrapper = element('div', undefined, 'pile');
    wrapper.append(element('small', source === 'deck' ? 'Mystery pile' : 'Discard'));
    const face = source === 'deck' ? null : game.discard;
    const image = card(face, {
      onClick: draw && (source === 'deck' ? game.deckCount > 0 : Boolean(face))
        ? () => act({ type: 'draw', source }) : null,
      label: source === 'deck' ? `Draw a mystery card, ${game.deckCount} left`
        : face ? `Take discard ${face.value}` : 'Discard pile is empty',
      key: `draw-${source}`,
    });
    if (source === 'discard' && !face) {
      image.className = 'card empty'; image.replaceChildren(element('span', 'Empty'));
    }
    wrapper.append(image, element('div', source === 'deck' ? `${game.deckCount} left` : 'Face up', 'count'));
    $('piles').append(wrapper);
  }
  if (game.hasDrawn) {
    const wrapper = element('div', undefined, 'pile drawn');
    wrapper.append(element('small', game.turn === room.you ? 'Your draw' : 'Their draw'),
      card(game.drawn, { label: game.turn === room.you ? `Your drawn card: ${game.drawn.value}` : 'Your partner\'s drawn card' }),
      element('div', game.drawSource === 'deck' ? 'Mystery draw' : 'From discard', 'count'));
    $('piles').append(wrapper);
  }
}

function confirm(title, copy, yes, callback) {
  $('confirm-title').textContent = title;
  $('confirm-copy').textContent = copy;
  $('confirm-yes').textContent = yes;
  confirmAction = callback;
  $('confirm').showModal();
}

function renderMove() {
  const { game, room } = state;
  const me = room.you, mine = game.turn === me, partner = room.players[1 - me].name;
  const actions = $('actions'), prompt = $('prompt');
  actions.replaceChildren();
  let title = '', copy = '';
  const add = (text, action, kind, disabled, key) =>
    actions.append(button(text, () => act(action), kind, !available() || disabled, key));
  if (!room.players.every(player => player?.connected)) {
    title = 'A little pause.';
    copy = 'Your partner is reconnecting. The table and your cards are staying right here.';
  } else if (game.phase === 'peek') {
    title = game.ready[me] ? 'Cards tucked. Keep them guessing.' : `A little look: ${game.initialPeeks.length} of 2`;
    copy = game.ready[me] ? `Waiting for ${partner} to remember their two cards.` :
      'Tap any two of your own cards. Remember their photos and numbers, then tuck them away.';
    if (!game.ready[me]) add('Tuck them away \u2665', { type: 'ready' }, 'primary', game.initialPeeks.length !== 2, 'ready');
  } else if (game.phase === 'round-end' || game.phase === 'finished') {
    title = 'The big reveal!';
    copy = 'Both hands are face up. Take a look before the next deal.';
  } else if (!mine) {
    title = `${partner} is thinking...`;
    copy = game.caller === me ? 'You called Cabo. This is their final turn. Fingers crossed!' :
      'Keep them guessing. Their private draws and peeks are theirs alone.';
  } else if (game.phase === 'turn') {
    title = game.caller !== null ? 'One last little trick.' : 'Your turn. Make it a good one.';
    copy = 'Tap the mystery pile to draw, or take the visible discard.';
    if (game.caller === null) {
      actions.append(button('Call Cabo', () => confirm('Feeling quietly confident?',
        `${partner} gets one final turn. If your hand is lowest or tied lowest, you score zero. Otherwise, your hand scores 10 extra points.`,
        'Call Cabo!', () => act({ type: 'cabo' })), 'secondary', !available(), 'cabo'));
    }
  } else if (game.phase === 'drawn') {
    title = `A ${game.drawn.value}. Keep it or get clever?`;
    copy = game.drawSource === 'discard' ? 'This one must enter your hand face up. Tap the card or matching group to replace.' :
      'Tap one of your cards to replace it, choose a matching group, or discard your draw.';
    add(selected.size > 1 ? `Trade ${selected.size} matching cards` : selected.size ? 'Replace this card' : 'Tap your cards to replace',
      { type: 'exchange', slots: [...selected] }, 'primary', selected.size === 0, 'exchange');
    if (game.drawSource === 'deck') {
      if (game.drawn.ability) {
        const names = { peek: 'Peek at yours', spy: 'Spy on theirs', swap: 'Use blind swap' };
        add(names[game.drawn.ability], { type: 'power' }, 'lilac', false, 'power');
      }
      add('Discard', { type: 'discard' }, 'secondary', false, 'discard');
    }
    if (selected.size > 1) actions.append(element('p',
      'A group must share one number. A miss grows your hand; trying 3+ adds an extra penalty card.', 'hint'));
  } else if (game.power === 'swap') {
    title = 'A little switcheroo.';
    copy = 'Choose one of your cards and one of theirs. They trade places without a peek.';
    add('Swap these two', { type: 'swap', own: swapOwn, other: swapOther }, 'primary', !swapOwn || !swapOther, 'swap');
    add('Skip power', { type: 'done' }, 'secondary', false, 'done');
  } else {
    title = game.hasReveal ? 'Remember that little face.' : game.power === 'peek' ? 'Just one little peek.' : 'A tiny bit of snooping.';
    copy = game.hasReveal ? 'Only you can see this card. Tuck it away when you are ready.' :
      game.power === 'peek' ? 'Tap one of your own cards to look at it.' : `Tap one of ${partner}'s cards. They will not see its number.`;
    add(game.hasReveal ? 'Remembered \u00b7 end turn' : 'Skip power', { type: 'done' },
      game.hasReveal ? 'primary' : 'secondary', false, 'done');
  }
  prompt.replaceChildren(element('h2', title), element('p', copy));
}

function resultWinners(game) {
  if (game.phase === 'finished') return game.winners;
  const lowest = Math.min(...game.result.points);
  return [0, 1].filter(seat => game.result.points[seat] === lowest);
}

function presentResult(game) {
  requestAnimationFrame(() => {
    if (state?.game?.roundId !== game.roundId || !state.game.result) return;
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      dialog.addEventListener('close', () => presentResult(game), { once: true });
      return;
    }
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    $('results-title').focus({ preventScroll: true });
  });
}

function renderResults() {
  const { game, room } = state, me = room.you;
  const container = $('results');
  container.hidden = !game.result;
  container.replaceChildren();
  if (!game.result) return;
  const result = game.result;
  const winners = resultWinners(game), finished = game.phase === 'finished';
  const title = winners.length === 2 ? finished ? 'A perfectly tied match!' : 'A tied round!'
    : `${room.players[winners[0]].name} ${finished ? 'wins the match!' : 'wins the round!'}`;
  const mark = element('span', '\u2665', 'result-mark');
  mark.setAttribute('aria-hidden', 'true');
  const heading = element('h2', title);
  heading.id = 'results-title';
  heading.tabIndex = -1;
  container.append(mark, element('p', finished ? 'The final result' : `Round ${game.round} complete`, 'eyebrow'),
    heading, element('p', game.event));
  const scores = element('div', undefined, 'round-score');
  for (const seat of [me, 1 - me]) {
    const box = element('div');
    box.append(element('b', room.players[seat].name + (seat === me ? ' (you)' : ''), 'result-player'),
      element('span', 'Card total', 'total-label'), element('strong', String(result.sums[seat])),
      element('small', `+${result.points[seat]} round points \u00b7 ${result.totals[seat]} match total`));
    if (result.caller === seat && result.reason !== 'moonshot') {
      box.append(element('small', result.successfulCall ? 'Lowest Cabo call: zero points!' : 'Cabo missed: +10 penalty'));
    }
    if (result.reset[seat]) box.append(element('small', 'Exactly 100! A once-only reset to 50.'));
    if (winners.includes(seat)) {
      box.className = 'winner';
      box.append(element('span', winners.length === 2 ? 'Joint winner' : finished ? 'Match winner' : 'Round winner', 'winner-label'));
    }
    scores.append(box);
  }
  container.append(scores);
  const history = element('details');
  history.append(element('summary', 'Our round-by-round scrapbook'));
  const scroll = element('div', undefined, 'score-history'), table = element('table'), head = element('tr');
  for (const text of ['Round', ...room.players.map(player => player.name)]) head.append(element('th', text));
  const thead = element('thead'); thead.append(head); table.append(thead);
  const tbody = element('tbody');
  for (const row of game.history) {
    const tr = element('tr'); tr.append(element('td', String(row.round)));
    for (const seat of [0, 1]) tr.append(element('td', `+${row.points[seat]} \u00b7 ${row.totals[seat]} total`));
    tbody.append(tr);
  }
  table.append(tbody); scroll.append(table); history.append(scroll);
  const waiting = game.nextReady[me];
  container.append(button(waiting ? 'Ready \u2665 Waiting for your partner...' : game.phase === 'finished' ? 'Another little match?' : 'Ready for our next round?',
    () => act({ type: 'next' }), 'primary', !available() || waiting, 'next'));
  container.append(element('p', finished ? 'A rematch chooses a fresh photo album and resets both scores.' : 'Both hands are revealed below. Ready when you are.'), history);
}

function renderLobby() {
  const { room } = state, container = $('lobby');
  const together = room.players.every(player => player?.connected);
  container.replaceChildren(element('p', 'A little table, just for two', 'eyebrow'),
    element('h1', 'Pull up a chair.'),
    element('p', together ? 'You are both here. Let the little mischief begin.' : room.players[1]
      ? 'Your little table is saved while your partner reconnects.'
      : 'Your partner can open Photo Cabo and tap Join. No invite needed.'));
  const seats = element('div', undefined, 'seats');
  room.players.forEach((player, seat) => {
    const box = element('div', player?.name || 'Your favourite opponent', 'seat');
    box.append(element('small', player ? player.connected ? `${seat === room.you ? 'You' : 'Here'} \u2665` : 'Reconnecting...' : 'A chair is waiting'));
    seats.append(box);
  });
  container.append(seats, element('p', 'Four cards each. Two private peeks. Plenty of friendly mischief.'));
  if (room.host) container.append(button('Deal our little memories', () => run(() => request('start')), 'primary',
    !available(), 'start'));
  else container.append(element('p', 'Your host will deal when you are both here.'));
  container.append(button('Leave table', leave, 'text-button', busy, 'leave'));
  container.append(element('p', '15 minutes without a move resets the table.', 'idle-note'));
}

function render() {
  const focus = document.activeElement?.dataset.focus;
  document.body.classList.toggle('playing', Boolean(state?.game));
  $('welcome').hidden = Boolean(state);
  $('lobby').hidden = !state || Boolean(state.game);
  $('game').hidden = !state?.game;
  const open = table?.status === 'empty' || table?.status === 'waiting';
  $('seat-form').hidden = !open;
  $('name').disabled = !open;
  $('create').hidden = table?.status !== 'empty';
  $('join').hidden = table?.status !== 'waiting';
  $('create').disabled = !connected || busy || table?.status !== 'empty';
  $('join').disabled = !connected || busy || table?.status !== 'waiting';
  $('table-status').textContent = !table ? 'Finding your little table...' :
    table.status === 'empty' ? 'No game yet. Make a table for the two of you.' :
    table.status === 'waiting' ? `${table.host} made a table. Your chair is waiting.` :
    table.status === 'full' ? 'Both seats are taken. A little match is about to begin.' :
    'A game is already in progress. Come back when the table is free.';
  $('resume').hidden = !session || Boolean(state);
  $('resume').disabled = busy || !connected;
  $('connection').classList.toggle('offline', !connected);
  $('connection').textContent = !connected ? 'Reconnecting... Your little table is staying put.' :
    state ? 'Our little table \u00b7 just the two of you' : 'One little table, just for two.';
  if (state && !state.game) renderLobby();
  if (state?.game) {
    const { game, room } = state, me = room.you;
    $('game-meta').replaceChildren(element('span', `Round ${game.round} \u00b7 lowest total wins`));
    if (game.caller !== null && !game.result) $('game-meta').append(element('span', 'Last turn!', 'final-turn'));
    $('scores').replaceChildren();
    for (const seat of [me, 1 - me]) {
      const box = element('div', undefined, `score${game.turn === seat && !game.result ? ' active' : ''}`);
      box.append(element('strong', `${room.players[seat].name}${seat === me ? ' (you)' : ''}`),
        element('small', game.resetUsed[seat] ? '100 reset used' : 'Total points'),
        element('b', String(game.scores[seat])));
      $('scores').append(box);
    }
    $('last-event').textContent = game.event;
    $('last-event').hidden = Boolean(game.result);
    renderHand(1 - me, $('opponent-hand'), $('opponent-label'));
    renderPiles();
    renderHand(me, $('own-hand'), $('own-label'));
    renderMove();
    renderResults();
  }
  if (focus) {
    const target = document.querySelector(`[data-focus="${CSS.escape(focus)}"]`);
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }
}

function leave() {
  confirm('Leave our little table?', state?.game
    ? 'This closes the match for both players. Refreshing or briefly switching tabs is safe instead; the table stays until 15 minutes pass without a move.'
    : 'You can always make another table together.', 'Leave table', () => run(async () => {
    await request('leave');
    resetSeat();
  }));
}

function resetSeat() {
  $('confirm').close();
  confirmAction = null;
  saveSeat(null);
  state = null;
  retainPhotos([]);
  history.replaceState(null, '', location.pathname);
  render();
}

async function resume() {
  if (!session) return;
  try {
    const response = await request('resume', session);
    saveSeat({ code: response.code, token: response.token, name: response.name });
  } catch (error) {
    if (error.definitive) resetSeat();
    throw error;
  }
}

$('room-form').addEventListener('submit', event => {
  event.preventDefault();
  const mode = event.submitter?.value || (table?.status === 'waiting' ? 'join' : 'create');
  if (mode === 'create' ? table?.status !== 'empty' : table?.status !== 'waiting') return;
  void run(async () => {
    const response = await request(mode, { name: $('name').value });
    saveSeat({ code: response.code, token: response.token, name: response.name });
    try { localStorage.setItem('photo-cabo-name', response.name); } catch {}
    history.replaceState(null, '', location.pathname);
  });
});
$('resume').addEventListener('click', () => run(resume));
$('help').addEventListener('click', () => $('rules').showModal());
$('sound').addEventListener('click', () => {
  sound = !sound;
  $('sound').textContent = sound ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', String(sound));
  $('sound').setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on');
  playTone();
});
$('leave-game').addEventListener('click', leave);
$('confirm-no').addEventListener('click', () => $('confirm').close());
$('confirm-yes').addEventListener('click', () => {
  $('confirm').close();
  const action = confirmAction;
  confirmAction = null;
  action?.();
});
document.querySelectorAll('[data-close]').forEach(node => node.addEventListener('click', () => $(node.dataset.close).close()));

socket.on('connect', () => {
  connected = true;
  render();
  if (session) void run(resume);
});
socket.on('disconnect', () => {
  operationId++;
  busy = false;
  connected = false;
  table = null;
  render();
});
socket.on('connect_error', () => {
  connected = false;
  $('connection').textContent = 'The server is waking up. We will keep trying...';
  $('connection').classList.add('offline');
});
socket.on('table', next => { table = next; render(); });
socket.on('state', next => {
  const game = next.game;
  const key = game ? `${game.roundId}-${game.turnNumber}-${game.phase}-${game.power}` : '';
  if (key !== selectionKey) { selected = new Set(); swapOwn = swapOther = null; selectionKey = key; }
  state = next;
  retainPhotos(game?.album || []);
  render();
  const resultKey = game?.result ? `${game.roundId}-${game.phase}` : '';
  if (resultKey && announcedResult !== resultKey) {
    announcedResult = resultKey;
    presentResult(game);
    if (resultWinners(game).includes(next.room.you)) {
      celebrate(); playTone(true);
    }
  }
});
socket.on('room-closed', payload => { resetSeat(); notice(payload.message); });
socket.on('session-replaced', payload => {
  session = null; state = null; retainPhotos([]); connected = false;
  socket.disconnect(); render();
  notice(`${payload.message} Refresh this page if you want to bring it back here.`);
});

try { $('name').value = session?.name || localStorage.getItem('photo-cabo-name') || ''; } catch {}
history.replaceState(null, '', location.pathname);
render();
