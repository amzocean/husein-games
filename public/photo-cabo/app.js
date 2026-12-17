import { createCamera } from './camera.js';
import { createPhotoCache } from './photo-cache.js';
import { createActionEffects } from './action-effects.js';

const $ = id => document.getElementById(id);
const STORAGE_KEY = 'photo-cabo-seat';
const MOTION_KEY = 'photo-cabo-motion';
const DEFAULT_TITLE = document.title || 'Photo Cabo';
const socket = window.io('/photo-cabo');
const camera = createCamera(socket);
let state = null;
let table = null;
let session = readSaved();
let busy = false;
let operationId = 0;
let connected = false;
let sound = false;
let motionPreference = readMotionPreference();
let audio;
let selectionKey = '';
let selected = new Set();
let swapOwn = null;
let swapOther = null;
let announcedResult = '';
let romanticResult = '';
let romanticTimer = null;
let anniversaryNoteRound = null;
let confirmAction = null;
let feedbackRound = '';
let seenMove = 0;
let lastTableMove = null;
let lastHandMove = null;
let announcedCabo = '';
let caboNoticeTimer = null;
let moveNoticeTimer = null;
let nextMotionAt = 0;
let turnCueKey = '';
let turnCueTimer = null;
const motionTimers = new Set();
const flyingCards = new Set();
const photos = createPhotoCache();
const actionEffects = createActionEffects($('action-effects'), { reducedMotion });

function readMotionPreference() {
  try {
    const saved = localStorage.getItem(MOTION_KEY);
    if (saved === 'on' || saved === 'off') return saved;
  } catch {}
  return 'on';
}

function reducedMotion() {
  return motionPreference === 'off';
}

function updateMotionPreference() {
  const quiet = reducedMotion();
  document.documentElement.dataset.motion = quiet ? 'off' : 'on';
  $('motion').textContent = quiet ? 'Motion off' : 'Motion on';
  $('motion').setAttribute('aria-pressed', String(!quiet));
  $('motion').setAttribute('aria-label', quiet ? 'Turn animations on' : 'Turn animations off');
  $('motion').title = 'Animations for this game only. Your device settings are unchanged.';
  if (quiet) clearTableMotion();
}

function toggleMotion() {
  motionPreference = reducedMotion() ? 'on' : 'off';
  try { localStorage.setItem(MOTION_KEY, motionPreference); } catch {}
  updateMotionPreference();
}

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

function playTone(kind = 'action') {
  if (!sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    void audio.resume();
    const notes = kind === 'result' ? [523.25, 659.25, 783.99] : kind === 'turn' ? [523.25, 783.99] : [659.25];
    for (const [index, frequency] of notes.entries()) {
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
  if (reducedMotion()) return;
  for (let i = 0; i < 16; i++) {
    const heart = element('span', '\u2665');
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.animationDelay = `${Math.random() * .5}s`;
    heart.style.fontSize = `${12 + Math.random() * 13}px`;
    $('celebration').append(heart);
  }
  setTimeout(() => $('celebration').replaceChildren(), 3100);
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
    node.append(photos.image(state.game.album[face.value]));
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

function clearSelection() {
  selected = new Set();
  swapOwn = swapOther = null;
  render();
  document.querySelector('#own-hand .card:not(:disabled)')?.focus?.({ preventScroll: true });
}

function chooseCard(owner, slot) {
  if (!available()) return;
  const { game, room } = state;
  const me = room.you;
  if (game.phase === 'peek') return act({ type: 'initial-peek', slot });
  if (game.phase === 'drawn') {
    if (selected.has(slot)) selected.delete(slot); else selected.add(slot);
  } else if (game.power === 'swap') {
    if (owner === me) {
      swapOwn = swapOwn === slot ? null : slot;
      if (!swapOwn) swapOther = null;
    } else if (swapOwn) swapOther = swapOther === slot ? null : slot;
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
  return game.power === 'swap' ? owner === me || Boolean(swapOwn) : owner === (game.power === 'peek' ? me : 1 - me);
}

function renderHand(owner, container, label) {
  const { game, room } = state;
  const mine = owner === room.you;
  const name = room.players[owner].name;
  const count = game.hands[owner].length;
  label.replaceChildren(element('strong', mine ? 'Your cards' : `${name}'s cards`),
    element('span', `${count} card${count === 1 ? '' : 's'}`));
  const swapping = available() && game.phase === 'power' && game.power === 'swap' && game.turn === room.you;
  const target = swapping && (swapOwn ? !mine && !swapOther : mine);
  container.classList.toggle('swap-target', Boolean(target));
  if (target) label.append(element('span', 'Choose here', 'hand-step'));
  container.replaceChildren();
  const slots = new Map(game.hands[owner].map((slot, index) => [slot.position || index + 1, slot]));
  const spotCount = Math.max(4, ...slots.keys());
  container.dataset.columns = String(Math.min(6, spotCount));
  const destination = game.phase === 'drawn' && mine
    ? game.hands[owner].find(slot => selected.has(slot.id))?.id : null;
  for (let position = 1; position <= spotCount; position++) {
    const slot = slots.get(position);
    const wrapper = element('div', undefined, 'slot');
    wrapper.dataset.tableSlot = `${owner}:${position}`;
    if (!slot) {
      const empty = element('div', 'Empty', 'card empty');
      empty.setAttribute('aria-hidden', 'true');
      wrapper.setAttribute('aria-label', `Empty slot ${position}`);
      wrapper.append(empty, element('div', `Slot ${position}`, 'position'));
      if (lastHandMove?.kind === 'exchange' && lastHandMove.outcome === 'match' &&
          lastHandMove.outgoing.some(point => point.seat === owner && point.position === position)) {
        wrapper.classList.add('last-cleared');
        wrapper.append(element('span', 'To discard', 'slot-note'));
      }
      container.append(wrapper);
      continue;
    }
    const choose = canChoose(owner, slot);
    const picked = selected.has(slot.id) || swapOwn === slot.id || swapOther === slot.id ||
      (mine && game.phase === 'peek' && !game.ready[owner] && game.initialPeeks.includes(slot.id));
    const image = card(slot.face, {
      onClick: choose ? () => chooseCard(owner, slot.id) : null,
      selected: picked, key: `slot-${owner}-${slot.id}`,
      label: `${mine ? 'Your' : name + "'s"} slot ${position}: ${slot.face ? slot.face.value : 'face down'}${slot.public ? ', public' : ''}`,
    });
    image.dataset.slot = slot.id;
    image.dataset.owner = String(owner);
    wrapper.append(image, element('div', `Slot ${position}${slot.public ? ' \u00b7 face up' : ''}`, 'position'));
    const opening = (game.phase === 'peek' || lastHandMove?.kind === 'inspect' && lastHandMove.power === 'opening') &&
      game.openingPeeks?.[owner]?.some(point => point.id === slot.id);
    const inspection = lastHandMove?.kind === 'inspect' && lastHandMove.power !== 'opening' &&
      lastHandMove.target.seat === owner && lastHandMove.target.id === slot.id ? lastHandMove : null;
    if (opening || inspection) {
      wrapper.classList.add('inspected');
      const eye = element('span', undefined, 'inspection-eye');
      eye.setAttribute('aria-hidden', 'true');
      image.append(eye);
      const inspector = inspection ? room.players[inspection.seat].name : name;
      wrapper.append(element('span', opening ? 'Opening peek' :
        `${inspector} ${inspection.power === 'spy' ? 'spied' : 'peeked'}`, 'slot-note inspection-note'));
    }
    if (slot.id === destination) {
      wrapper.classList.add('destination');
      wrapper.append(element('span', selected.size > 1 ? 'New here if matched' : 'New card here', 'slot-note'));
    } else if (game.phase === 'drawn' && selected.has(slot.id)) {
      wrapper.append(element('span', 'To discard if matched', 'slot-note'));
    } else {
      const arrival = lastHandMove?.arrivals?.find(point => point.seat === owner && point.id === slot.id);
      const swapped = lastHandMove?.cards?.find(change => change.to.seat === owner && change.to.id === slot.id);
      const missed = lastHandMove?.outcome === 'miss' &&
        lastHandMove.outgoing.some(point => point.seat === owner && point.id === slot.id);
      if (arrival || swapped) {
        wrapper.classList.add('last-arrival');
        wrapper.append(element('span', swapped ? `Swapped with ${room.players[swapped.from.seat].name}'s slot ${swapped.from.position}` : arrival.penalty ? 'Penalty card' :
          arrival.source === 'deck' ? 'From mystery pile' : 'From discard', 'slot-note'));
      } else if (missed) {
        wrapper.classList.add('last-revealed');
        wrapper.append(element('span', 'No match: face up', 'slot-note'));
      }
    }
    container.append(wrapper);
  }
}

function renderPiles() {
  const { game, room } = state;
  const draw = game.phase === 'turn' && game.turn === room.you && available();
  $('piles').replaceChildren();
  for (const source of ['deck', 'discard']) {
    const wrapper = element('div', undefined, 'pile');
    wrapper.dataset.pile = source;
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
    wrapper.dataset.pile = 'drawn';
    wrapper.append(element('small', game.turn === room.you ? 'Your draw' : 'Their draw'),
      card(game.drawn, { label: game.turn === room.you ? `Your drawn card: ${game.drawn.value}` : 'Your partner\'s drawn card' }),
      element('div', game.drawSource === 'deck' ? 'Mystery draw' : 'From discard', 'count'));
    $('piles').append(wrapper);
  }
}

function pileName(source) {
  return source === 'deck' ? 'Mystery pile' : 'Discard';
}

function moveDescription(move) {
  const name = state.room.players[move.seat].name;
  if (move.kind === 'cabo') return `${name} called CABO. One final turn!`;
  if (move.kind === 'draw') return `${name} drew from ${pileName(move.source)}.`;
  if (move.kind === 'discard') return `${name}: Mystery draw \u2192 Discard${move.power ? ` \u00b7 ${move.power.toUpperCase()}` : ''}.`;
  if (move.kind === 'inspect') {
    const owner = state.room.players[move.target.seat].name;
    return move.power === 'opening' ? `${name}: opening peek at slot ${move.target.position}. Number stays private.` :
      `${name} ${move.power === 'spy' ? 'spied on' : 'peeked at'} ${owner}'s slot ${move.target.position}. Only ${name} sees the number.`;
  }
  if (move.kind === 'swap') {
    const [change] = move.cards;
    return `${name} swapped ${state.room.players[change.from.seat].name}'s slot ${change.from.position} and ${state.room.players[change.to.seat].name}'s slot ${change.to.position}.`;
  }
  const incoming = move.arrivals.map(point =>
    `${point.penalty ? 'Penalty' : pileName(point.source)} \u2192 slot ${point.position}`).join('; ');
  const positions = move.outgoing.map(point => point.position).join(', ');
  return move.outcome === 'match'
    ? `${name}: slots ${positions} \u2192 Discard. New card: ${incoming}.`
    : `${name}: no match. Slots ${positions} stay face up. ${incoming}.`;
}

function clearFlyingCards() {
  for (const { node, animation } of flyingCards) { animation.cancel(); node.remove(); }
  flyingCards.clear();
}

function clearTableMotion() {
  for (const timer of motionTimers) clearTimeout(timer);
  motionTimers.clear();
  clearFlyingCards();
  actionEffects.clear();
  clearTurnCue();
  nextMotionAt = 0;
}

function clearTableFeedback() {
  clearTableMotion();
  if (caboNoticeTimer !== null) clearTimeout(caboNoticeTimer);
  if (moveNoticeTimer !== null) clearTimeout(moveNoticeTimer);
  caboNoticeTimer = moveNoticeTimer = null;
  feedbackRound = announcedCabo = '';
  turnCueKey = '';
  seenMove = 0;
  lastTableMove = lastHandMove = null;
  for (const id of ['cabo-announcement', 'move-announcement', 'cabo-status', 'table-feedback']) {
    $(id).hidden = true;
    $(id).textContent = '';
  }
}

function prepareTableFeedback(next) {
  const game = next.game;
  const round = game?.roundId || '';
  const freshRound = feedbackRound !== round;
  if (freshRound) clearTableFeedback();
  feedbackRound = round;
  if (!game) return [];
  const history = game.tableMoves || [];
  const moves = freshRound ? [] : history.filter(move => move.id > seenMove);
  if (history.length) {
    seenMove = history.at(-1).id;
    lastTableMove = history.at(-1);
    lastHandMove = history.findLast(move => ['exchange', 'swap', 'inspect'].includes(move.kind)) || lastHandMove;
  }
  return moves;
}

function caboCopy() {
  const { game, room } = state;
  return game.caller === room.you
    ? `${room.players[1 - room.you].name} has one final turn. Then both hands reveal.`
    : game.phase === 'turn' ? 'Your FINAL turn. Draw, finish your move, then reveal.' :
      'Your FINAL turn. Finish this move, then both hands reveal.';
}

function renderTableStatus() {
  const { game, room } = state;
  const called = (game.caller === 0 || game.caller === 1) && !game.result;
  $('cabo-status').hidden = !called;
  $('cabo-status').replaceChildren();
  if (called) $('cabo-status').append(
    element('strong', `${game.caller === room.you ? 'You' : room.players[game.caller].name} called CABO!`),
    element('span', game.caller === room.you ? `${room.players[1 - room.you].name}'s final turn.` : 'Your FINAL turn.'));
  $('table-feedback').hidden = !lastTableMove || Boolean(game.result) || called;
  $('table-feedback').textContent = lastTableMove ? moveDescription(lastTableMove) : '';
}

function clearTurnCue() {
  if (turnCueTimer !== null) clearTimeout(turnCueTimer);
  turnCueTimer = null;
  $('own-hand').classList.remove('turn-arrived');
}

function updateTurnTitle() {
  const game = state?.game, room = state?.room;
  if (!game) { document.title = DEFAULT_TITLE; return; }
  const title = !connected || !room.players.every(player => player?.connected) ? 'Reconnecting' :
    game.result ? 'Round over' : game.phase === 'peek' ? 'Peek at two' :
      game.turn === room.you ? 'Your turn!' : "Partner's turn";
  document.title = `${title} \u00b7 Photo Cabo`;
}

function presentTurnCue(previous) {
  const game = state?.game, room = state?.room;
  const key = game && ['turn', 'drawn', 'power'].includes(game.phase)
    ? `${game.roundId}:${game.turnNumber}:${game.turn}` : '';
  const changed = key && key !== turnCueKey;
  turnCueKey = key;
  const mine = connected && game && !game.result && game.turn === room.you &&
    room.players.every(player => player?.connected);
  if (!mine) clearTurnCue();
  if (!changed || !mine || game.phase !== 'turn' || previous?.game?.roundId !== game.roundId) return;
  if (sound && game.caller === null) playTone('turn');
  if (reducedMotion() || document.hidden) return;
  clearTurnCue();
  $('own-hand').classList.add('turn-arrived');
  turnCueTimer = setTimeout(clearTurnCue, 1100);
}

function tableLayout() {
  const slots = new Map(), piles = {};
  for (const node of document.querySelectorAll('[data-table-slot] .card')) {
    slots.set(node.parentElement.dataset.tableSlot, node.getBoundingClientRect());
  }
  for (const source of ['deck', 'discard', 'drawn']) {
    piles[source] = document.querySelector(`[data-pile="${source}"] .card`)?.getBoundingClientRect?.();
  }
  return { slots, piles };
}

function flyCard(face, from, to, delay, label, frames) {
  if (!from?.width || !to?.width || reducedMotion() || document.hidden) return;
  const node = card(face);
  if (typeof node.animate !== 'function') return;
  node.classList.add('flying-card');
  node.setAttribute('aria-hidden', 'true');
  node.tabIndex = -1;
  node.style.left = `${from.left}px`;
  node.style.top = `${from.top}px`;
  node.style.width = `${from.width}px`;
  node.style.height = `${from.height}px`;
  node.append(element('span', label, 'flight-label'));
  $('table-motion').append(node);
  const animation = node.animate(frames || [
    { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0 },
    { transform: 'translate(0,-7px) scale(1.05)', opacity: 1, offset: .24 },
    { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width})`, opacity: .9, offset: 1 },
  ], { duration: 700, delay, easing: 'ease-in-out', fill: 'both' });
  const flight = { node, animation };
  flyingCards.add(flight);
  const done = () => { flyingCards.delete(flight); node.remove(); };
  animation.finished.then(done, done);
}

function animateTableMove(move, before, after) {
  const spot = (layout, point) => layout.slots.get(`${point.seat}:${point.position}`);
  if (move.kind === 'draw') {
    flyCard(move.face, before.piles[move.source], after.piles.drawn, 0, pileName(move.source));
  } else if (move.kind === 'discard') {
    flyCard(move.face, before.piles.drawn, after.piles.discard, 0, 'To discard');
  } else if (move.kind === 'exchange') {
    if (move.outcome === 'match') move.outgoing.forEach((point, index) =>
      flyCard(point.face, spot(before, point), after.piles.discard, index * 100, 'To discard'));
    move.arrivals.forEach((point, index) => flyCard(point.face,
      index === 0 ? before.piles.drawn || before.piles[point.source] : before.piles.deck,
      spot(after, point), 700 + index * 120, point.penalty ? 'Penalty' : pileName(point.source)));
  } else if (move.kind === 'swap') {
    const paths = actionEffects.swap(move.cards.map(change => ({
      from: spot(before, change.from), to: spot(after, change.to),
    })));
    move.cards.forEach((change, index) => flyCard(change.face, spot(before, change.from), spot(after, change.to), 0,
      `To ${state.room.players[change.to.seat].name} \u00b7 slot ${change.to.position}`, paths[index]));
  } else if (move.kind === 'inspect') {
    const target = spot(after, move.target);
    actionEffects.inspect(move.power, target);
    if (target) flyCard(null, spot(before, move.target) || target,
      { left: target.left, top: target.top - 18, width: target.width, height: target.height }, 0,
      move.power === 'spy' ? 'Spy' : 'Private peek');
  }
}

function presentTableFeedback(moves, before) {
  const game = state?.game;
  if (!game) return;
  const called = game.caller === 0 || game.caller === 1;
  const newCabo = called && !game.result && moves.some(move => move.kind === 'cabo');
  if (newCabo) {
    clearTableMotion();
    if (moveNoticeTimer !== null) clearTimeout(moveNoticeTimer);
    moveNoticeTimer = null;
    $('move-announcement').hidden = true;
  }
  if (called && !game.result) {
    const key = `${game.roundId}:${game.caller}`;
    if (announcedCabo !== key) {
      announcedCabo = key;
      const announce = () => {
        if (!connected || state?.game?.roundId !== game.roundId || state.game.result) return;
        const dialog = document.querySelector('dialog[open]');
        if (dialog) { dialog.addEventListener('close', announce, { once: true }); return; }
        $('cabo-announcement').replaceChildren(
          element('strong', `${state.room.players[game.caller].name} called CABO!`),
          element('span', caboCopy()));
        $('cabo-announcement').hidden = false;
        if (newCabo) actionEffects.cabo($('cabo-announcement'));
        playTone();
        caboNoticeTimer = setTimeout(() => { $('cabo-announcement').hidden = true; caboNoticeTimer = null; }, 6500);
      };
      announce();
    }
  } else {
    $('cabo-announcement').hidden = true;
    if (caboNoticeTimer !== null) clearTimeout(caboNoticeTimer);
    caboNoticeTimer = null;
  }
  const after = tableLayout();
  const quiet = reducedMotion() || document.hidden;
  const visibleMoves = newCabo ? [] : moves.filter(move => move.kind !== 'cabo');
  const behind = visibleMoves.length > 3 || nextMotionAt - Date.now() > 3200;
  if (behind) clearTableMotion();
  for (const move of quiet || behind ? visibleMoves.slice(-1) : visibleMoves) {
    const show = () => {
      if (state?.game?.roundId !== game.roundId) return;
      $('move-announcement').textContent = moveDescription(move);
      $('move-announcement').hidden = false;
      if (moveNoticeTimer !== null) clearTimeout(moveNoticeTimer);
      moveNoticeTimer = setTimeout(() => { $('move-announcement').hidden = true; moveNoticeTimer = null; }, 4200);
      animateTableMove(move, before, after);
    };
    const delay = quiet ? 0 : Math.max(0, nextMotionAt - Date.now());
    if (delay === 0) show();
    else {
      const timer = setTimeout(() => { motionTimers.delete(timer); show(); }, delay);
      motionTimers.add(timer);
    }
    nextMotionAt = quiet ? 0 : Date.now() + delay + 1600;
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
  let title = '';
  const add = (text, action, kind, disabled, key) =>
    actions.append(button(text, () => act(action), kind, !available() || disabled, key));
  if (!room.players.every(player => player?.connected)) {
    title = `${partner} is reconnecting`;
  } else if (game.phase === 'peek') {
    title = game.ready[me] ? `Waiting for ${partner}` : `Peek \u00b7 ${game.initialPeeks.length}/2 selected`;
    if (!game.ready[me]) add('Ready', { type: 'ready' }, 'primary', game.initialPeeks.length !== 2, 'ready');
  } else if (game.phase === 'round-end' || game.phase === 'finished') {
    title = 'Round complete';
  } else if (!mine) {
    title = `${partner}'s ${game.caller === me ? 'final ' : ''}turn`;
    if (game.phase === 'power' && game.hasReveal && lastHandMove?.kind === 'inspect') {
      title = `${partner} ${game.power === 'spy' ? 'spied' : 'peeked'} \u00b7 slot ${lastHandMove.target.position}`;
    } else if (game.phase === 'power' && game.power === 'swap') {
      title = `${partner} is swapping`;
    }
  } else if (game.phase === 'turn') {
    title = game.caller !== null ? 'Final turn \u00b7 draw' : 'Your turn \u00b7 draw';
    if (game.caller === null) {
      actions.append(button('Cabo', () => confirm('Feeling quietly confident?',
        `${partner} gets one final turn. If your hand is lowest or tied lowest, you score zero. Otherwise, your hand scores 10 extra points.`,
        'Call Cabo!', () => act({ type: 'cabo' })), 'secondary', !available(), 'cabo'));
    }
  } else if (game.phase === 'drawn') {
    const chosen = game.hands[me].filter(slot => selected.has(slot.id));
    const positions = chosen.map(slot => slot.position || game.hands[me].indexOf(slot) + 1);
    const position = positions[0];
    title = chosen.length ? `${game.drawn.value} \u2192 slot ${position}${chosen.length > 1 ? ' if matched' : ''}` :
      `Drawn ${game.drawn.value} \u00b7 select cards`;
    add(selected.size > 1 ? `Trade ${selected.size}` : 'Replace',
      { type: 'exchange', slots: [...selected] }, 'primary', selected.size === 0, 'exchange');
    if (game.drawSource === 'deck') {
      if (game.drawn.ability) {
        const names = { peek: 'Discard & Peek', spy: 'Discard & Spy', swap: 'Discard & Swap' };
        add(names[game.drawn.ability], { type: 'power' }, 'lilac', false, 'power');
      }
      add('Discard', { type: 'discard' }, 'secondary', false, 'discard');
    }
    if (selected.size > 1) {
      const added = selected.size >= 3 && game.deckCount > 0 ? 2 : 1;
      actions.append(element('p', `Mismatch: +${added} card${added === 1 ? '' : 's'}; picks turn face up.`, 'hint'));
    }
  } else if (game.power === 'swap') {
    const own = game.hands[me].find(slot => slot.id === swapOwn);
    const other = game.hands[1 - me].find(slot => slot.id === swapOther);
    title = !own ? 'Swap 1/2 \u00b7 pick yours' : !other
      ? `Swap 2/2 \u00b7 pick ${partner}'s`
      : `Your ${own.position} \u2194 ${partner}'s ${other.position}`;
    add('Swap', { type: 'swap', own: swapOwn, other: swapOther }, 'primary', !swapOwn || !swapOther, 'swap');
    add('Skip', { type: 'done' }, 'secondary', false, 'done');
  } else {
    title = game.hasReveal ? 'Remember it?' :
      game.power === 'peek' ? 'Peek \u00b7 pick yours' : `Spy \u00b7 pick ${partner}'s`;
    add(game.hasReveal ? 'Done' : 'Skip', { type: 'done' },
      game.hasReveal ? 'primary' : 'secondary', false, 'done');
  }
  const canClear = mine && (game.phase === 'drawn' && selected.size ||
    game.phase === 'power' && game.power === 'swap' && (swapOwn || swapOther));
  if (canClear) {
    const clear = button('Clear', clearSelection, 'text-button', !available(), 'clear-selection');
    clear.setAttribute('aria-label', 'Clear selection');
    actions.append(clear);
  }
  prompt.replaceChildren(element('h2', title));
  if (game.phase === 'peek') prompt.append(readiness(game.ready, 'peeking', 'peek-readiness'));
  actions.hidden = !actions.children.length;
}

function readiness(ready, waiting, id) {
  const row = element('div', undefined, 'readiness');
  row.id = id;
  row.setAttribute('role', 'status');
  for (const seat of [state.room.you, 1 - state.room.you]) {
    const player = state.room.players[seat];
    const status = !player.connected ? 'reconnecting' : ready[seat] ? 'ready' : waiting;
    row.append(element('span', `${seat === state.room.you ? 'You' : player.name}: ${status}`,
      ready[seat] && player.connected ? 'is-ready' : ''));
  }
  return row;
}

function resultWinners(game) {
  if (game.phase === 'finished') return game.winners;
  const lowest = Math.min(...game.result.points);
  return [0, 1].filter(seat => game.result.points[seat] === lowest);
}

function hideRomanticResult() {
  clearTimeout(romanticTimer);
  romanticTimer = null;
  $('romantic-result').hidden = true;
  $('romantic-result').replaceChildren();
}

function presentRomanticResult(game) {
  if (!connected) return;
  const names = state.room.players.map(player => player.name.trim().toLowerCase());
  if (!names.includes('husein') || !names.includes('fatema')) return;
  const winners = resultWinners(game);
  const key = `${game.roundId}-${game.phase}`;
  if (winners.length !== 1 || romanticResult === key) return;
  romanticResult = key;
  hideRomanticResult();
  const won = winners[0] === names.indexOf('fatema');
  const emoji = element('span', won ? '\uD83D\uDE0D \uD83D\uDE0D \uD83D\uDE0D' : '\uD83D\uDE18', 'romantic-emoji');
  if (won) {
    emoji.setAttribute('role', 'img');
    emoji.setAttribute('aria-label', 'Heart eyes');
  } else emoji.setAttribute('aria-hidden', 'true');
  $('romantic-result').append(emoji);
  if (!won) $('romantic-result').append(element('strong', 'Sorry baby'));
  if (window.Anniversary?.active) $('romantic-result').append(element('small', 'Happy 4th anniversary 💞', 'romantic-anniversary'));
  $('romantic-result').hidden = false;
  romanticTimer = setTimeout(hideRomanticResult, 4500);
}

function presentResult(game) {
  requestAnimationFrame(() => {
    if (state?.game?.roundId !== game.roundId || !state.game.result) return;
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      dialog.addEventListener('close', () => presentResult(game), { once: true });
      return;
    }
    $('results').scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' });
    $('results-title').focus({ preventScroll: true });
    presentRomanticResult(game);
    if (game.phase === 'finished' && window.Anniversary?.active && anniversaryNoteRound !== game.roundId) {
      anniversaryNoteRound = game.roundId;
      setTimeout(() => window.Anniversary.complete('cabo'), 4800);
    }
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
  if (game.match) container.append(element('p', game.match.label, 'match-label'));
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
  container.append(readiness(game.nextReady, 'deciding', 'round-readiness'));
  container.append(button(waiting ? 'Ready \u2665 Waiting for your partner...' : game.phase === 'finished' ? 'Another little match?' : 'Ready for our next round?',
    () => act({ type: 'next' }), 'primary', !available() || waiting, 'next'));
  container.append(element('p', finished
    ? `A rematch keeps ${game.match?.label || 'the same format'}, chooses a fresh photo album and resets both scores.`
    : 'Both hands are revealed below. Ready when you are.'), history);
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
  const match = room.matchOptions?.find(option => option.mode === room.matchMode);
  if (match) {
    const setup = element('div', undefined, 'match-setup');
    if (room.host) {
      const label = element('label', 'Choose our match');
      label.htmlFor = 'match-mode';
      const select = element('select');
      select.id = 'match-mode';
      select.dataset.focus = 'match-mode';
      select.setAttribute('aria-describedby', 'match-description');
      select.disabled = busy || !connected;
      for (const option of room.matchOptions) {
        const choice = element('option', option.label);
        choice.value = option.mode;
        select.append(choice);
      }
      select.value = room.matchMode;
      select.addEventListener('change', () => {
        void run(() => request('configure', { matchMode: select.value }));
      });
      setup.append(label, select);
    } else setup.append(element('strong', `Our match: ${match.label}`));
    const description = element('p', match.description);
    description.id = 'match-description';
    setup.append(description);
    container.append(setup);
  }
  if (room.host) container.append(button('Deal our little memories', () => run(() => request('start')), 'primary',
    !available(), 'start'));
  else container.append(element('p', 'Your host will deal when you are both here.'));
  container.append(button('Leave table', leave, 'text-button', busy, 'leave'));
  container.append(element('p', '15 minutes without a move resets the table.', 'idle-note'));
}

function render() {
  camera.update(state, connected);
  updateTurnTitle();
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
    const progress = game.match?.roundLimit ? `${game.round}/${game.match.roundLimit}` : String(game.round);
    $('game-meta').replaceChildren(element('span',
      `Round ${progress} \u00b7 ${game.match?.label || 'lowest total wins'}`));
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
    $('last-event').hidden = Boolean(game.result || lastTableMove);
    renderTableStatus();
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
  hideRomanticResult();
  romanticResult = '';
  camera.stop();
  clearTableFeedback();
  $('confirm').close();
  confirmAction = null;
  saveSeat(null);
  state = null;
  photos.retain([]);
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
$('motion').addEventListener('click', toggleMotion);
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
  hideRomanticResult();
  clearTableMotion();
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
  const previous = state;
  const layout = tableLayout();
  const moves = prepareTableFeedback(next);
  const game = next.game;
  if (!game?.result || game.roundId !== state?.game?.roundId) hideRomanticResult();
  const key = game ? `${game.roundId}-${game.turnNumber}-${game.phase}-${game.power}` : '';
  if (key !== selectionKey) { selected = new Set(); swapOwn = swapOther = null; selectionKey = key; }
  state = next;
  photos.retain([...(game?.album || next.album || []), ...(game?.nextAlbum || [])]);
  render();
  presentTableFeedback(moves, layout);
  presentTurnCue(previous);
  const resultKey = game?.result ? `${game.roundId}-${game.phase}` : '';
  if (resultKey && announcedResult !== resultKey) {
    announcedResult = resultKey;
    presentResult(game);
    if (resultWinners(game).includes(next.room.you)) {
      celebrate(); playTone('result');
    }
  }
});
socket.on('room-closed', payload => { resetSeat(); notice(payload.message); });
socket.on('session-replaced', payload => {
  hideRomanticResult();
  camera.stop(false);
  clearTableFeedback();
  session = null; state = null; photos.retain([]); connected = false;
  socket.disconnect(); render();
  notice(`${payload.message} Refresh this page if you want to bring it back here.`);
});

try { $('name').value = session?.name || localStorage.getItem('photo-cabo-name') || ''; } catch {}
history.replaceState(null, '', location.pathname);
document.addEventListener?.('visibilitychange', () => { if (document.hidden) clearTableMotion(); });
window.addEventListener?.('pagehide', clearTableMotion);
updateMotionPreference();
render();
