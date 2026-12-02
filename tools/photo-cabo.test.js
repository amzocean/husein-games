'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { CaboGame, makeDeck } = require('../lib/photoCabo/game');
const { attach } = require('../lib/photoCabo/rooms');

const photos = Array.from({ length: 20 }, (_, i) => `photo-${i + 1}.jpg`);
const fresh = () => new CaboGame(['H', 'F'], photos, { random: max => max - 1 });
function ready(game) {
  for (const seat of [0, 1]) {
    for (const slot of game.hands[seat].slice(0, 2)) game.act(seat, { type: 'initial-peek', slot: slot.id });
    game.act(seat, { type: 'ready' });
  }
  game.turn = 0;
  return game;
}
function hand(game, seat, values) {
  game.hands[seat] = values.map(value => game.slot({ value, faceUp: false }));
}
function draw(game, value, source = 'deck') {
  const pile = source === 'deck' ? game.deck : game.discard;
  pile.push({ value, faceUp: source === 'discard' });
  game.act(game.turn, { type: 'draw', source });
}

test('a standard 52-card deck deals without losing cards and initial peeks stay private', () => {
  const game = fresh();
  const deck = makeDeck();
  assert.equal(deck.length, 52);
  for (let value = 0; value <= 13; value++) {
    assert.equal(deck.filter(card => card.value === value).length, value === 0 || value === 13 ? 2 : 4);
  }
  assert.equal(game.deck.length + game.discard.length + game.hands.flat().length, 52);
  game.act(0, { type: 'initial-peek', slot: game.hands[0][0].id });
  game.act(0, { type: 'initial-peek', slot: game.hands[0][1].id });
  assert.equal(game.view(0).hands[0].filter(slot => slot.face).length, 2);
  assert.equal(game.view(1).hands[0].filter(slot => slot.face).length, 0);
  assert.throws(() => game.act(0, { type: 'initial-peek', slot: game.hands[0][2].id }));
  game.act(0, { type: 'ready' });
  assert.ok(game.view(0).hands[0].every(slot => slot.face === null));
  assert.equal(game.phase, 'peek');
  assert.throws(() => game.act(1, { type: 'ready' }));
});

test('deck draws are private, discard draws stay public, and discard cards cannot use powers', () => {
  const game = ready(fresh());
  draw(game, 8);
  assert.equal(game.view(0).drawn.value, 8);
  assert.equal(game.view(1).drawn, null);
  const slot = game.hands[0][0].id;
  game.act(0, { type: 'exchange', slots: [slot] });
  assert.equal(game.view(1).hands[0][0].face, null);
  draw(game, 11, 'discard');
  assert.equal(game.view(0).drawn.value, 11);
  const snapshot = JSON.stringify(game);
  assert.throws(() => game.act(1, { type: 'power' }));
  assert.throws(() => game.act(1, { type: 'discard' }));
  assert.equal(JSON.stringify(game), snapshot);
  game.act(1, { type: 'exchange', slots: [game.hands[1][0].id] });
  assert.equal(game.view(0).hands[1][0].face.value, 11);
});

test('matching multi-card exchanges shrink a hand and failed ones expose cards with the correct penalties', () => {
  for (const values of [[5, 5], [5, 6], [5, 5, 6], [5, 6, 7, 8]]) {
    const game = ready(fresh());
    hand(game, 0, values);
    draw(game, 2);
    game.act(0, { type: 'exchange', slots: game.hands[0].map(slot => slot.id) });
    if (values.every(value => value === 5)) {
      assert.equal(game.hands[0].length, 1);
      assert.equal(game.hands[0][0].card.value, 2);
    } else {
      assert.equal(game.hands[0].length, values.length + 1 + (values.length >= 3 ? 1 : 0));
      assert.ok(game.hands[0].slice(0, values.length).every(slot => slot.card.faceUp));
      assert.equal(game.hands[0][values.length].card.faceUp, false);
    }
    assert.equal(game.turn, 1);
  }
});

test('Peek and Spy reveal only one permitted card, then hide it when the turn ends', () => {
  for (const [value, target] of [[7, 0], [8, 0], [9, 1], [10, 1]]) {
    const game = ready(fresh());
    draw(game, value);
    game.act(0, { type: 'power' });
    game.act(0, { type: 'reveal', slot: game.hands[target][0].id });
    assert.equal(game.view(0).hands[target][0].face.value, game.hands[target][0].card.value);
    assert.equal(game.view(1).hands[target][0].face, null);
    assert.equal(game.view(1).reveal, null);
    assert.throws(() => game.act(0, { type: 'reveal', slot: game.hands[target][1].id }));
    game.act(0, { type: 'done' });
    assert.equal(game.view(0).hands[target][0].face, null);
    assert.equal(game.turn, 1);
  }
});

test('Swap changes card contents without leaking hidden values or changing table slot identities', () => {
  const game = ready(fresh());
  hand(game, 0, [1, 2]);
  hand(game, 1, [12, 13]);
  const own = game.hands[0][0].id, other = game.hands[1][1].id;
  draw(game, 12);
  game.act(0, { type: 'power' });
  game.act(0, { type: 'swap', own, other });
  assert.equal(game.hands[0][0].id, own);
  assert.equal(game.hands[1][1].id, other);
  assert.equal(game.hands[0][0].card.value, 13);
  assert.equal(game.hands[1][1].card.value, 1);
  assert.equal(game.view(0).hands[0][0].face, null);
  assert.equal(game.view(1).hands[1][1].face, null);
});

test('Cabo allows exactly one final opponent turn and applies tied-lowest and failed-call scoring', () => {
  for (const [mine, theirs, expected] of [[3, 5, 0], [3, 3, 0], [5, 3, 15]]) {
    const game = ready(fresh());
    hand(game, 0, [mine]); hand(game, 1, [theirs]);
    game.act(0, { type: 'cabo' });
    assert.equal(game.phase, 'turn');
    assert.equal(game.turn, 1);
    assert.throws(() => game.act(1, { type: 'cabo' }));
    draw(game, 6);
    game.act(1, { type: 'discard' });
    assert.equal(game.phase, 'round-end');
    assert.deepEqual(game.result.points, [expected, theirs]);
    assert.ok(game.view(0).hands.flat().every(slot => slot.face));
    assert.ok(game.view(1).hands.flat().every(slot => slot.face));
  }
});

test('drawing the last deck card finishes the current action before ending the round', () => {
  const game = ready(fresh());
  game.deck = [{ value: 9, faceUp: false }];
  game.act(0, { type: 'draw', source: 'deck' });
  game.act(0, { type: 'power' });
  assert.equal(game.phase, 'power');
  game.act(0, { type: 'reveal', slot: game.hands[1][0].id });
  game.act(0, { type: 'done' });
  assert.equal(game.phase, 'round-end');
  assert.equal(game.result.reason, 'deck');
  assert.deepEqual(game.result.points, game.result.sums);
});

test('moonshot overrides ordinary scores, exact 100 resets once, and match ties use last-round points', () => {
  const game = ready(fresh());
  hand(game, 0, [12, 13, 12, 13]); hand(game, 1, [1]);
  game.scores = [50, 50];
  game.endRound('deck');
  assert.deepEqual(game.result.points, [0, 50]);
  assert.deepEqual(game.scores, [50, 50]);
  assert.equal(game.resetUsed[1], true);
  game.endRound('deck');
  assert.deepEqual(game.scores, [50, 100]);
  game.endRound('deck');
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, [0]);

  const tie = ready(fresh());
  hand(tie, 0, [1]); hand(tie, 1, [2]);
  tie.scores = [101, 100];
  tie.endRound('deck');
  assert.deepEqual(tie.scores, [102, 102]);
  assert.deepEqual(tie.winners, [0]);
});

test('both players must agree to a new round or rematch; the album stays stable within a match', () => {
  const game = ready(fresh());
  hand(game, 0, [2]); hand(game, 1, [8]);
  game.endRound('deck');
  const oldRound = game.roundId, album = game.album.slice();
  game.act(0, { type: 'next' });
  assert.equal(game.phase, 'round-end');
  game.act(1, { type: 'next' });
  assert.equal(game.phase, 'peek');
  assert.equal(game.round, 2);
  assert.notEqual(game.roundId, oldRound);
  assert.equal(game.starter, 0);
  assert.deepEqual(game.album, album);
  game.phase = 'finished';
  game.scores = [120, 35];
  game.act(0, { type: 'next' }); game.act(1, { type: 'next' });
  assert.equal(game.round, 1);
  assert.deepEqual(game.scores, [0, 0]);
});

test('invalid actions cannot mutate the table or expose deck contents', () => {
  const game = ready(fresh());
  let snapshot = JSON.stringify(game);
  assert.throws(() => game.act(1, { type: 'draw', source: 'deck' }));
  assert.equal(JSON.stringify(game), snapshot);
  draw(game, 4);
  snapshot = JSON.stringify(game);
  const id = game.hands[0][0].id;
  for (const slots of [[id, id], [game.hands[1][0].id], [], ['invented']]) {
    assert.throws(() => game.act(0, { type: 'exchange', slots }));
    assert.equal(JSON.stringify(game), snapshot);
  }
  assert.equal('deck' in game.view(0), false);
  assert.equal('deck' in game.view(1), false);
});

function fakeNamespace() {
  const namespace = {
    sockets: new Map(),
    on(event, handler) { this[event] = handler; },
    emit(event, payload) { for (const socket of this.sockets.values()) socket.emit(event, payload); },
    to(id) { return { emit: (event, payload) => namespace.sockets.get(id)?.emit(event, payload) }; },
    connect(id) {
      const socket = {
        id, data: {}, handlers: {}, messages: [],
        on(event, handler) { this.handlers[event] = handler; },
        emit(event, payload) { this.messages.push({ event, payload }); },
        request(event, payload = {}) {
          let result;
          this.handlers[event](payload, reply => { result = reply; });
          return result;
        },
        disconnect() { namespace.sockets.delete(id); this.handlers.disconnect?.(); },
        state() { return this.messages.filter(message => message.event === 'state').at(-1)?.payload; },
        table() { return this.messages.filter(message => message.event === 'table').at(-1)?.payload; },
      };
      namespace.sockets.set(id, socket);
      namespace.connection(socket);
      return socket;
    },
  };
  return namespace;
}

test('one discoverable table supports code-free joining, rejects extra games/spectators, and keeps moves private', t => {
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), outsider = namespace.connect('c');
  assert.deepEqual(outsider.table(), { status: 'empty', host: null });
  assert.equal(b.request('join', { name: 'F' }).ok, false);
  const host = a.request('create', { name: 'H' });
  assert.deepEqual(outsider.table(), { status: 'waiting', host: 'H' });
  assert.equal(outsider.request('create', { name: 'Elsewhere' }).ok, false);
  assert.equal(service.rooms.size, 1);
  const guest = b.request('join', { name: 'F' });
  assert.equal(guest.ok, true);
  assert.deepEqual(outsider.table(), { status: 'full', host: 'H' });
  assert.equal(outsider.request('join', { name: 'C' }).ok, false);
  assert.equal(b.request('start').ok, false);
  assert.equal(a.request('start').ok, true);
  assert.deepEqual(outsider.table(), { status: 'playing', host: 'H' });
  assert.deepEqual(namespace.connect('late').table(), outsider.table());
  assert.ok(!JSON.stringify(a.state()).includes(guest.token));
  assert.ok(!JSON.stringify(b.state()).includes(host.token));
  assert.ok(a.state().game.hands.flat().every(slot => slot.face === null));
  const game = service.rooms.get(host.code).game;
  const request = {
    id: 'one-peek', roundId: game.roundId, turnNumber: 0,
    action: { type: 'initial-peek', slot: game.hands[0][0].id },
  };
  assert.equal(a.request('action', request).ok, true);
  assert.equal(a.request('action', request).ok, true);
  assert.equal(game.initialPeeks[0].length, 1);
  assert.equal(b.state().game.hands[0][0].face, null);
  assert.equal(outsider.request('action', request).ok, false);
  assert.equal(a.request('action', { ...request, id: 'stale', turnNumber: 100 }).ok, false);
  assert.equal(outsider.request('create', { name: 'Elsewhere' }).ok, false);
  assert.equal(outsider.state(), undefined);
  assert.ok(outsider.messages.every(message => message.event === 'table'));
  assert.ok(!JSON.stringify(outsider.messages).includes(host.token));
  assert.ok(!JSON.stringify(outsider.messages).includes(host.code));
  assert.equal(a.request('leave').ok, true);
  assert.deepEqual(outsider.table(), { status: 'empty', host: null });
  assert.equal(outsider.request('create', { name: 'Next host' }).ok, true);
  assert.equal(service.rooms.size, 1);
});

test('leaving the lobby frees the guest chair, but disconnecting reserves it and prevents starting', t => {
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), c = namespace.connect('c');
  a.request('create', { name: 'H' });
  assert.equal(a.request('start').ok, false);
  b.request('join', { name: 'F' });
  assert.equal(b.request('leave').ok, true);
  assert.equal(c.table().status, 'waiting');
  assert.equal(a.state().room.players[1], null);
  const guest = c.request('join', { name: 'F' });
  c.disconnect();
  assert.equal(b.table().status, 'full');
  assert.equal(b.request('join', { name: 'Intruder' }).ok, false);
  assert.equal(a.request('start').ok, false);
  const replacement = namespace.connect('c2');
  assert.equal(replacement.request('resume', guest).ok, true);
  assert.equal(a.request('start').ok, true);
});

test('15-minute idle policy resets connected tables; only real accepted actions extend it', t => {
  let time = 0;
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos, now: () => time, idleTimeout: 1000 });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), outsider = namespace.connect('c');
  const host = a.request('create', { name: 'H' });
  time = 900;
  assert.equal(b.request('join', { name: 'F' }).ok, true);
  time = 1800;
  assert.equal(a.request('start').ok, true);
  const game = service.rooms.get(host.code).game;
  const move = {
    id: 'real-peek', roundId: game.roundId, turnNumber: 0,
    action: { type: 'initial-peek', slot: game.hands[0][0].id },
  };
  time = 2700;
  assert.equal(a.request('action', move).ok, true);
  time = 3500;
  assert.equal(a.request('action', move).ok, true);
  assert.equal(outsider.request('join', { name: 'Intruder' }).ok, false);
  a.disconnect();
  const replacement = namespace.connect('a2');
  assert.equal(replacement.request('resume', host).ok, true);
  time = 3699;
  service.clean();
  assert.equal(service.rooms.size, 1);
  time = 3700;
  service.clean();
  assert.equal(service.rooms.size, 0);
  assert.ok(b.messages.some(message => message.event === 'room-closed' && message.payload.message.includes('without a move')));
  assert.ok(replacement.messages.some(message => message.event === 'room-closed'));
  assert.deepEqual(outsider.table(), { status: 'empty', host: null });
  assert.equal(replacement.request('resume', host).ok, false);
  assert.equal(outsider.request('create', { name: 'Next host' }).ok, true);
  time = 4700;
  assert.equal(b.request('join', { name: 'F' }).ok, false);
  assert.equal(service.rooms.size, 0, 'a late join cannot revive an expired waiting table');
  assert.equal(b.request('create', { name: 'Fresh host' }).ok, true);
});

test('reconnection requires the private token, pauses offline play, replaces old tabs, and expires abandoned rooms', t => {
  let time = 0;
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos, now: () => time, grace: 1000 });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b');
  const host = a.request('create', { name: 'H' });
  b.request('join', { name: 'F' });
  a.request('start');
  a.disconnect();
  const game = service.rooms.get(host.code).game;
  assert.equal(b.state().room.players[0].connected, false);
  assert.equal(b.request('action', { id: 'paused', roundId: game.roundId, turnNumber: 0, action: { type: 'ready' } }).ok, false);
  const replacement = namespace.connect('a2');
  assert.equal(replacement.request('resume', { code: host.code, token: 'x'.repeat(32) }).ok, false);
  assert.equal(replacement.request('resume', host).ok, true);
  assert.equal(b.state().room.players[0].connected, true);
  const newest = namespace.connect('a3');
  assert.equal(newest.request('resume', host).ok, true);
  assert.ok(replacement.messages.some(message => message.event === 'session-replaced'));
  newest.disconnect();
  time = 1001;
  service.clean();
  assert.equal(service.rooms.size, 0);
  assert.ok(b.messages.some(message => message.event === 'room-closed'));
  assert.equal(namespace.connect('late').request('resume', host).ok, false);
});

function resultClient(reducedMotion = false) {
  const nodes = new Map(), handlers = {}, frames = [], scrolls = [];
  let document;
  function node(tagName) {
    let text = '', id;
    return {
      tagName, children: [], dataset: {}, attributes: {}, classList: { toggle() {} },
      get textContent() { return text + this.children.map(child => child.textContent).join(''); },
      set textContent(value) { text = String(value); this.children = []; },
      get id() { return id; },
      set id(value) { id = value; nodes.set(value, this); },
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { text = ''; this.children = children; },
      addEventListener() {},
      setAttribute(name, value) { this.attributes[name] = value; },
      scrollIntoView(options) { scrolls.push(options); },
      focus() { document.activeElement = this; },
    };
  }
  document = {
    body: node('body'), activeElement: null, modal: false,
    createElement: node,
    getElementById(id) {
      if (!nodes.has(id)) { const value = node('div'); value.id = id; }
      return nodes.get(id);
    },
    querySelector() { return this.modal || null; },
    querySelectorAll() { return []; },
  };
  const socket = { on(event, callback) { handlers[event] = callback; } };
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'photo-cabo', 'app.js'), 'utf8');
  const client = vm.runInNewContext(`${source}
    let wins = 0;
    render = () => renderResults();
    celebrate = () => { wins++; };
    playTone = () => {};
    connected = true;
    ({
      display(view) { state = view; renderResults(); },
      receive(view) { socketHandlers.state(view); },
      celebrations() { return wins; }
    });`, {
    document, window: { io: () => socket },
    localStorage: { getItem() { return null; } },
    history: { replaceState() {} }, location: { pathname: '/photo-cabo/' },
    matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame: callback => frames.push(callback),
    socketHandlers: handlers,
  });
  return {
    ...client, nodes, document, scrolls,
    flush() { for (const callback of frames.splice(0)) callback(); },
  };
}

function resultView(you = 0) {
  return {
    room: { you, players: [{ name: 'Husein', connected: true }, { name: 'Fatema', connected: true }] },
    game: {
      round: 1, roundId: 'round-one', turnNumber: 1, phase: 'round-end', album: [],
      event: 'A brave Cabo call, but Fatema had the smaller hand.',
      result: { points: [37, 18], sums: [27, 18], totals: [37, 78], caller: 0, reset: [false, false] },
      winners: [], nextReady: [false, false], history: [],
    },
  };
}

test('round announcements name the same winner for both players and distinguish card totals from scored points', () => {
  for (const you of [0, 1]) {
    const client = resultClient(), view = resultView(you);
    client.display(view);
    assert.equal(client.nodes.get('results-title').textContent, 'Fatema wins the round!');
    const scores = client.nodes.get('results').children.find(child => child.className === 'round-score').children;
    for (const [index, seat] of [you, 1 - you].entries()) {
      assert.equal(scores[index].children.find(child => child.tagName === 'strong').textContent, String(view.game.result.sums[seat]));
      assert.match(scores[index].textContent, /Card total/);
      assert.match(scores[index].textContent, new RegExp(`\\+${view.game.result.points[seat]} round points`));
      assert.equal(scores[index].className === 'winner', seat === 1);
    }
    assert.match(scores.find(box => box.textContent.startsWith('Husein')).textContent, /Cabo missed: \+10 penalty/);
  }
});

test('tied rounds, Moonshots, and final match winners receive explicit and correctly highlighted announcements', () => {
  const client = resultClient(), view = resultView();
  view.game.result.points = [4, 4];
  client.display(view);
  assert.equal(client.nodes.get('results-title').textContent, 'A tied round!');
  let scores = client.nodes.get('results').children.find(child => child.className === 'round-score').children;
  assert.ok(scores.every(box => box.className === 'winner' && box.textContent.includes('Joint winner')));
  view.game.result.points = [0, 50];
  view.game.result.sums = [50, 4];
  view.game.result.reason = 'moonshot';
  client.display(view);
  assert.equal(client.nodes.get('results-title').textContent, 'Husein wins the round!');
  view.game.phase = 'finished';
  view.game.winners = [1];
  view.game.result = { points: [25, 40], sums: [25, 30], totals: [115, 95], caller: 1, reset: [false, false] };
  client.display(view);
  assert.equal(client.nodes.get('results-title').textContent, 'Fatema wins the match!');
  scores = client.nodes.get('results').children.find(child => child.className === 'round-score').children;
  assert.ok(scores[1].className === 'winner' && scores[1].textContent.includes('Match winner'));
});

test('new results focus and scroll once, celebrate nonzero wins, respect reduced motion, and avoid stale or modal focus jumps', () => {
  for (const reduced of [false, true]) {
    const client = resultClient(reduced), view = resultView(1);
    client.receive(view); client.flush();
    assert.equal(client.scrolls.length, 1);
    assert.equal(client.scrolls[0].behavior, reduced ? 'instant' : 'smooth');
    assert.equal(client.document.activeElement.id, 'results-title');
    assert.equal(client.celebrations(), 1);
    client.receive({ ...view, game: { ...view.game, nextReady: [true, false] } }); client.flush();
    assert.equal(client.scrolls.length, 1);
    assert.equal(client.celebrations(), 1);
    const stale = resultClient();
    stale.receive(view);
    stale.receive({ ...view, game: { ...view.game, roundId: 'next-round', result: null, phase: 'peek' } });
    stale.flush();
    assert.equal(stale.scrolls.length, 0);
    const modal = resultClient();
    let onClose;
    modal.document.modal = { addEventListener(event, callback) { if (event === 'close') onClose = callback; } };
    modal.receive(view); modal.flush();
    assert.equal(modal.scrolls.length, 0);
    assert.equal(modal.document.activeElement, null);
    modal.document.modal = false;
    onClose(); modal.flush();
    assert.equal(modal.scrolls.length, 1);
    assert.equal(modal.document.activeElement.id, 'results-title');
  }
});
