'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { CaboGame, makeDeck } = require('../lib/photoCabo/game');
const { attach } = require('../lib/photoCabo/rooms');
const crypto = require('node:crypto');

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
  game.hands[seat] = values.map((value, index) => game.slot({ value, faceUp: false }, index + 1));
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

test('opening peeks publicly identify both seats and spots without exposing inspected values', () => {
  const game = fresh();
  for (const seat of [0, 1]) {
    for (const index of seat === 0 ? [1, 3] : [0, 2]) {
      game.act(seat, { type: 'initial-peek', slot: game.hands[seat][index].id });
    }
    game.act(seat, { type: 'ready' });
  }
  const first = game.view(0), other = game.view(1);
  assert.deepEqual(first.openingPeeks, other.openingPeeks);
  assert.deepEqual(first.openingPeeks.map(points => points.map(point => point.position)), [[2, 4], [1, 3]]);
  assert.ok(first.tableMoves.every(move => move.kind === 'inspect' && move.power === 'opening'));
  assert.doesNotMatch(JSON.stringify(first.tableMoves), /"value"|"face"/);
  assert.ok(other.hands.flat().every(slot => slot.face === null));
  first.openingPeeks[0][0].position = 99;
  assert.equal(game.view(1).openingPeeks[0][0].position, 2);
  game.turn = 0;
  const selected = game.hands[0].filter(slot => [2, 4].includes(slot.position));
  selected.forEach(slot => { slot.card.value = 3; });
  draw(game, 1);
  game.act(0, { type: 'exchange', slots: selected.map(slot => slot.id) });
  assert.deepEqual(game.view(1).openingPeeks[0].map(point => point.position), [2, 4],
    'opening locations remain historical metadata even after a selected slot disappears');
  game.startRound();
  assert.deepEqual(game.view(0).openingPeeks, [[], []]);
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

test('public exchanges identify the source, discarded cards and stable destination without exposing mystery draws', () => {
  for (const source of ['deck', 'discard']) {
    const game = ready(fresh());
    hand(game, 0, [8, 4, 9, 4]);
    const slots = game.hands[0].map(slot => slot.id);
    draw(game, 6, source);
    assert.equal(game.view(1).tableMoves.at(-1).face?.value ?? null, source === 'deck' ? null : 6);
    game.act(0, { type: 'exchange', slots: [slots[3], slots[1]] });
    const view = game.view(0), other = game.view(1);
    assert.deepEqual(view.tableMoves, other.tableMoves);
    const move = view.tableMoves.at(-1);
    assert.equal(move.kind, 'exchange');
    assert.equal(move.source, source);
    assert.equal(move.outcome, 'match');
    assert.deepEqual(move.outgoing.map(point => [point.position, point.face.value]), [[2, 4], [4, 4]]);
    assert.equal(move.arrivals[0].id, slots[1], 'hand order, not click order, determines the destination');
    assert.equal(move.arrivals[0].position, 2);
    assert.equal(move.arrivals[0].face?.value ?? null, source === 'deck' ? null : 6);
    assert.deepEqual(other.hands[0].map(slot => slot.position), [1, 2, 3]);
    assert.equal(other.hands[0][1].face?.value ?? null, source === 'deck' ? null : 6);
    move.arrivals[0].face = { value: 13 };
    assert.notEqual(game.view(1).tableMoves.at(-1).arrivals[0].face?.value, 13, 'views cannot alter shared move metadata');
  }
});

test('failed groups announce revealed slots and both appended destinations while keeping penalties private', () => {
  const game = ready(fresh());
  hand(game, 0, [2, 3, 4, 9]);
  game.deck.push({ value: 13, faceUp: false });
  draw(game, 11, 'discard');
  game.act(0, { type: 'exchange', slots: game.hands[0].slice(0, 3).map(slot => slot.id) });
  for (const seat of [0, 1]) {
    const view = game.view(seat), move = view.tableMoves.at(-1);
    assert.equal(move.outcome, 'miss');
    assert.deepEqual(move.outgoing.map(point => point.face.value), [2, 3, 4]);
    assert.deepEqual(move.arrivals.map(point => point.position), [5, 6]);
    assert.equal(move.arrivals[0].source, 'discard');
    assert.equal(move.arrivals[0].face.value, 11);
    assert.equal(move.arrivals[1].source, 'deck');
    assert.equal(move.arrivals[1].penalty, true);
    assert.equal(move.arrivals[1].face, null);
    assert.equal(view.hands[0][3].face, null);
    assert.equal(view.hands[0][5].face, null);
  }
});

test('blind-swap movement reveals only locations and already-public card faces', () => {
  const game = ready(fresh());
  hand(game, 0, [1, 2]);
  hand(game, 1, [5, 6]);
  draw(game, 12);
  game.act(0, { type: 'power' });
  game.act(0, { type: 'swap', own: game.hands[0][0].id, other: game.hands[1][1].id });
  let move = game.view(1).tableMoves.at(-1);
  assert.equal(move.kind, 'swap');
  assert.deepEqual(move.cards.map(change => [change.from.seat, change.from.position, change.to.seat, change.to.position]),
    [[0, 1, 1, 2], [1, 2, 0, 1]]);
  assert.ok(move.cards.every(change => change.face === null));
  assert.ok(game.view(0).hands.flat().every(slot => slot.face === null));
  game.hands[0][1].card.faceUp = true;
  draw(game, 11);
  game.act(1, { type: 'power' });
  game.act(1, { type: 'swap', own: game.hands[1][0].id, other: game.hands[0][1].id });
  move = game.view(0).tableMoves.at(-1);
  assert.equal(move.cards[0].face, null);
  assert.equal(move.cards[1].face.value, 2);
});

test('public move IDs survive repeat views, stay bounded, and reset with the round and physical slots', () => {
  const game = ready(fresh());
  const openingMoves = game.moveNumber;
  for (let turn = 0; turn < 10; turn++) {
    const actor = game.turn;
    draw(game, 3);
    game.act(actor, { type: 'discard' });
  }
  const moves = game.view(0).tableMoves;
  assert.ok(moves.length <= 16);
  assert.equal(moves.at(-1).id, openingMoves + 20);
  assert.ok(moves.every((move, index) => !index || move.id > moves[index - 1].id));
  assert.deepEqual(moves, game.view(1).tableMoves);
  game.act(game.turn, { type: 'cabo' });
  assert.equal(game.view(1).tableMoves.at(-1).kind, 'cabo');
  assert.throws(() => game.act(game.turn, { type: 'cabo' }));
  assert.equal(game.view(1).tableMoves.at(-1).id, openingMoves + 21);
  const round = game.roundId;
  game.startRound();
  assert.notEqual(game.roundId, round);
  assert.deepEqual(game.view(0).tableMoves, []);
  assert.deepEqual(game.view(1).hands[1].map(slot => slot.position), [1, 2, 3, 4]);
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
    const inspection = game.view(1).tableMoves.at(-1);
    assert.deepEqual(inspection, {
      id: game.moveNumber, kind: 'inspect', seat: 0, power: target === 0 ? 'peek' : 'spy',
      target: { seat: target, id: game.hands[target][0].id, position: 1 },
    });
    assert.deepEqual(inspection, game.view(0).tableMoves.at(-1));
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

test('50-point matches finish only above 50 and never apply the 100-point reset', () => {
  const game = new CaboGame(['H', 'F'], photos, { matchMode: 'points-50' });
  hand(game, 0, [1]); hand(game, 1, [1]);
  game.scores = [49, 39];
  game.endRound('deck');
  assert.equal(game.phase, 'round-end');
  assert.deepEqual(game.scores, [50, 40]);
  game.act(0, { type: 'next' }); game.act(1, { type: 'next' });
  hand(game, 0, [1]); hand(game, 1, [1]);
  game.endRound('deck');
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, [1]);
  assert.equal(game.view(0).match.pointLimit, 50);
  const noReset = new CaboGame(['H', 'F'], photos, { matchMode: 'points-50' });
  hand(noReset, 0, [1]); hand(noReset, 1, [0]);
  noReset.scores = [99, 2];
  noReset.endRound('deck');
  assert.deepEqual(noReset.scores, [100, 2]);
  assert.deepEqual(noReset.result.reset, [false, false]);
});

test('fixed-round matches ignore point caps, count exactly 5/10 rounds and retain their format on rematch', () => {
  for (const limit of [5, 10]) {
    const game = new CaboGame(['H', 'F'], photos, { matchMode: `rounds-${limit}` });
    game.scores = [99, 99];
    for (let round = 1; round <= limit; round++) {
      hand(game, 0, [1]); hand(game, 1, [2]);
      game.endRound('deck');
      assert.equal(game.round, round);
      assert.equal(game.view(0).match.roundLimit, limit);
      assert.equal(game.phase, round === limit ? 'finished' : 'round-end');
      assert.deepEqual(game.result.reset, [false, false]);
      assert.deepEqual(game.scores, [99 + round, 99 + round * 2]);
      assert.equal(game.view(0).nextAlbum.length, round === limit ? 14 : 0);
      if (round === limit) assert.deepEqual(game.winners, [0]);
      game.act(0, { type: 'next' });
      assert.equal(game.phase, round === limit ? 'finished' : 'round-end', 'mutual readiness still applies');
      game.act(1, { type: 'next' });
    }
    assert.equal(game.round, 1);
    assert.deepEqual(game.scores, [0, 0]);
    assert.equal(game.matchMode, `rounds-${limit}`);
  }
});

test('unlimited matches keep accumulating scores beyond 100 without resets or an automatic finish', () => {
  const game = new CaboGame(['H', 'F'], photos, { matchMode: 'unlimited' });
  game.scores = [99, 100];
  for (let round = 1; round <= 12; round++) {
    hand(game, 0, [1]); hand(game, 1, [2]);
    game.endRound('deck');
    assert.equal(game.phase, 'round-end');
    assert.deepEqual(game.scores, [99 + round, 100 + 2 * round]);
    assert.deepEqual(game.result.reset, [false, false]);
    assert.deepEqual(game.winners, []);
    assert.equal(game.nextAlbum, null);
    game.act(0, { type: 'next' }); game.act(1, { type: 'next' });
  }
  for (const mode of ['unknown', '__proto__', 'constructor', 50, {}]) {
    assert.throws(() => new CaboGame(['H', 'F'], photos, { matchMode: mode }), /valid match type/);
  }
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

test('only the creator can configure a waiting match; selection syncs, survives reconnect and is locked after dealing', t => {
  let time = 0;
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos, now: () => time });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), outsider = namespace.connect('outside');
  const host = a.request('create', { name: 'H' });
  assert.equal(a.state().room.matchMode, 'points-100');
  time = 100;
  assert.equal(a.request('configure', { matchMode: 'rounds-5' }).ok, true, 'host can choose before the guest arrives');
  assert.equal(service.rooms.get(host.code).lastActivity, time);
  b.request('join', { name: 'F' });
  assert.equal(b.state().room.matchMode, 'rounds-5');
  assert.equal(a.request('configure', { matchMode: 'points-50' }).ok, true);
  assert.equal(b.state().room.matchMode, 'points-50');
  time = 200;
  assert.equal(b.request('configure', { matchMode: 'unlimited' }).ok, false);
  assert.equal(outsider.request('configure', { matchMode: 'unlimited' }).ok, false);
  assert.equal(a.request('configure', { matchMode: 'constructor' }).ok, false);
  assert.equal(a.request('configure', { matchMode: 'points-50' }).ok, true);
  assert.equal(service.rooms.get(host.code).lastActivity, 100, 'invalid or unchanged selections cannot extend the idle timer');
  assert.equal(a.state().room.matchMode, 'points-50');
  a.disconnect();
  const replacement = namespace.connect('replacement');
  assert.equal(replacement.request('resume', host).ok, true);
  assert.equal(replacement.state().room.matchMode, 'points-50');
  assert.equal(replacement.request('start', { matchMode: 'unlimited' }).ok, true);
  assert.equal(replacement.state().game.match.mode, 'points-50', 'start cannot replace the server-confirmed selection');
  assert.equal(b.state().game.match.mode, 'points-50');
  assert.equal(replacement.request('configure', { matchMode: 'unlimited' }).ok, false);
  assert.ok(outsider.messages.every(message => message.event === 'table'));
});

test('waiting-room albums are private to the seats, become the actual game album, and rematches prepare photos before voting', t => {
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), outsider = namespace.connect('c');
  const host = a.request('create', { name: 'H' });
  const waitingAlbum = a.state().album.slice();
  assert.equal(new Set(waitingAlbum).size, 14);
  assert.equal(a.state().game, null, 'preloading does not deal early');
  assert.ok(outsider.messages.every(message => message.event === 'table'));
  b.request('join', { name: 'F' });
  assert.deepEqual(b.state().album, waitingAlbum);
  a.request('start');
  assert.deepEqual(a.state().game.album, waitingAlbum);
  assert.deepEqual(b.state().game.album, waitingAlbum);
  const game = service.rooms.get(host.code).game;
  game.endRound('deck');
  game.act(0, { type: 'next' }); game.act(1, { type: 'next' });
  assert.deepEqual(game.view(0).album, waitingAlbum, 'ordinary rounds keep the same cached pictures');
  game.scores = [200, 0];
  game.endRound('deck');
  assert.equal(game.phase, 'finished');
  const upcoming = game.view(0).nextAlbum;
  assert.equal(new Set(upcoming).size, 14);
  assert.deepEqual(game.view(1).nextAlbum, upcoming);
  assert.deepEqual(game.view(0).album, waitingAlbum, 'preparing a rematch does not replace the current album');
  game.act(0, { type: 'next' });
  assert.equal(game.phase, 'finished', 'preloading never bypasses mutual readiness');
  game.act(1, { type: 'next' });
  assert.deepEqual(game.view(0).album, upcoming);
  assert.equal(game.view(0).nextAlbum.length, 0);
});

test('every production photo has a small content-versioned WebP card asset and both seats receive its optimized URL', t => {
  const root = path.join(__dirname, '..', 'public');
  const originals = JSON.parse(fs.readFileSync(path.join(root, 'tiles', 'photos', 'manifest.json'), 'utf8'));
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'photo-cabo', 'photos', 'manifest.json'), 'utf8'));
  let originalBytes = 0, cardBytes = 0;
  assert.deepEqual(Object.keys(cards).sort(), originals.slice().sort(), 'newly imported photos need card assets too');
  for (const name of originals) {
    const data = fs.readFileSync(path.join(root, 'photo-cabo', 'photos', cards[name]));
    const hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);
    assert.ok(cards[name].endsWith(`-${hash}.webp`), 'immutable URLs must change when image bytes change');
    assert.equal(data.subarray(8, 12).toString(), 'WEBP');
    originalBytes += fs.statSync(path.join(root, 'tiles', 'photos', name)).size;
    cardBytes += data.length;
  }
  assert.ok(cardBytes < originalBytes / 20, 'card assets must not regress to full-size transfers');
  assert.ok(fs.readFileSync(path.join(root, 'photo-cabo', 'index.html'), 'utf8').includes(cards['photo-62.jpg']),
    'the welcome illustration must use the current small asset too');
  const namespace = fakeNamespace(), service = attach(namespace);
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b');
  a.request('create', { name: 'H' }); b.request('join', { name: 'F' });
  assert.ok(a.state().album.every(url => url.startsWith('/photo-cabo/photos/') && url.endsWith('.webp')));
  const album = a.state().album.slice();
  a.request('start');
  assert.deepEqual(a.state().game.album, album);
  assert.ok(b.state().game.hands[0].every(slot => slot.face === null));
});

function photoCacheClient() {
  const requests = [], revoked = [], decoded = [];
  let blobId = 0;
  class Image {
    constructor() { this.isConnected = true; }
    async decode() { decoded.push(this.src); }
  }
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'photo-cabo', 'photo-cache.js'), 'utf8')
    .replace('export function', 'function');
  const cache = vm.runInNewContext(`${source}\ncreatePhotoCache();`, {
    Image, AbortController,
    URL: { createObjectURL: () => `blob:${++blobId}`, revokeObjectURL: url => revoked.push(url) },
    fetch(url, options) {
      return new Promise((resolve, reject) => {
        requests.push({ url, options,
          finish: () => resolve({ ok: true, blob: async () => ({}) }),
          fail: () => reject(new Error('Offline')),
        });
        options.signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
      });
    },
  });
  return { cache, requests, revoked, decoded, flush: () => new Promise(resolve => setImmediate(resolve)) };
}

test('album preloading is bounded, prioritizes visible cards, decodes once and attaches warm photos synchronously', async () => {
  const { cache, requests, decoded, flush } = photoCacheClient();
  cache.retain(['a', 'b', 'c', 'd']);
  assert.deepEqual(requests.map(request => request.url), ['a', 'b']);
  const visible = cache.image('d');
  assert.deepEqual(requests.map(request => request.url), ['a', 'b', 'd'], 'visible cards bypass queued background work');
  assert.equal(cache.image('d').src, undefined);
  requests[2].finish(); await flush();
  assert.equal(visible.src, 'blob:1');
  assert.equal(cache.image('d').src, 'blob:1', 'no promise/microtask blank on an already-warm card');
  assert.equal(decoded.length, 1);
  requests[0].finish(); await flush();
  assert.deepEqual(requests.map(request => request.url), ['a', 'b', 'd', 'c']);
  cache.retain(['a', 'b', 'c', 'd']);
  assert.equal(requests.length, 4, 'repeated round states do not redownload the album');
  assert.ok(requests.every(request => request.options.cache === 'force-cache'));
  cache.retain([]);
});

test('album changes retain shared photos, abort obsolete loads, revoke blobs and let failed visible photos retry', async () => {
  const { cache, requests, revoked, flush } = photoCacheClient();
  cache.retain(['a', 'b', 'c']);
  requests[0].finish(); await flush();
  cache.retain(['a', 'new']);
  await flush();
  assert.equal(requests[1].options.signal.aborted, true);
  assert.equal(requests.find(request => request.url === 'c').options.signal.aborted, true);
  assert.equal(cache.image('a').src, 'blob:1');
  assert.deepEqual(revoked, [], 'shared photos stay decoded across rematches');
  const pending = requests.find(request => request.url === 'new');
  pending.fail(); await flush();
  cache.image('new');
  const retry = requests.at(-1);
  assert.equal(retry.url, 'new');
  assert.notEqual(retry, pending);
  retry.finish(); await flush();
  cache.retain([]);
  await flush();
  assert.deepEqual(revoked.sort(), ['blob:1', 'blob:2']);
});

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

test('camera signaling reaches only the current partner, validates sessions and leaves game state untouched', t => {
  const namespace = fakeNamespace();
  const iceServers = [{ urls: 'turn:relay.example.test', username: 'test', credential: 'test' }];
  const service = attach(namespace, { photos, iceServers });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b'), outsider = namespace.connect('outsider');
  const host = a.request('create', { name: 'H' });
  b.request('join', { name: 'F' });
  const readyA = { type: 'ready', session: 'camera-a', enabled: true };
  const readyB = { type: 'ready', session: 'camera-b', enabled: false };
  assert.equal(a.request('camera', readyA).ok, false, 'no video before a game starts');
  a.request('start');
  const room = service.rooms.get(host.code);
  const before = JSON.stringify(room.game);
  assert.equal(outsider.request('camera', readyA).ok, false);
  assert.deepEqual(a.request('camera', readyA), { ok: true, iceServers, peer: null });
  assert.deepEqual(b.request('camera', readyB).peer, { session: 'camera-a', enabled: true });
  const offer = { type: 'description', session: 'camera-a', peerSession: 'camera-b',
    description: { type: 'offer', sdp: 'v=0\r\nvideo-test' }, token: 'not-relayed' };
  assert.equal(a.request('camera', offer).ok, true);
  const received = b.messages.filter(message => message.event === 'camera').at(-1).payload;
  assert.deepEqual(received, { type: 'description', session: 'camera-a', peerSession: 'camera-b', description: offer.description });
  assert.equal(b.request('camera', { ...offer, session: 'camera-b', peerSession: 'camera-a' }).ok, false, 'only host offers');
  assert.equal(a.request('camera', { ...offer, peerSession: 'old-session' }).ok, false);
  assert.equal(a.request('camera', { ...offer, description: { type: 'offer', sdp: 'v=0' + 'x'.repeat(32768) } }).ok, false);
  const candidate = { candidate: 'candidate:video-test', sdpMid: '0', sdpMLineIndex: 0 };
  assert.equal(a.request('camera', { type: 'candidate', session: 'camera-a', peerSession: 'camera-b', candidate }).ok, true);
  assert.equal(a.request('camera', { type: 'candidate', session: 'camera-a', peerSession: 'camera-b',
    candidate: { ...candidate, candidate: 123 } }).ok, false);
  assert.equal(a.request('camera', { type: 'status', session: 'camera-a', enabled: 'yes' }).ok, false);
  assert.equal(a.request('camera', { type: 'status', session: 'camera-a', enabled: false }).ok, true);
  assert.ok(outsider.messages.every(message => message.event === 'table'));
  assert.equal(JSON.stringify(room.game), before, 'camera traffic does not change hidden cards or turns');
  assert.equal(a.request('camera', { type: 'stop', session: 'camera-a' }).ok, true);
  assert.equal(b.messages.at(-1).payload.type, 'stopped');
  assert.equal(a.request('camera', offer).ok, false);
  assert.equal(a.request('camera', { ...readyA, session: 'camera-new' }).ok, true);
  assert.equal(a.request('camera', offer).ok, false, 'an earlier camera attempt cannot signal after retry');
});

test('camera connections stop on seat replacement or disconnect and cannot keep an idle table alive', t => {
  let time = 0;
  const namespace = fakeNamespace();
  const service = attach(namespace, { photos, now: () => time, idleTimeout: 1000 });
  t.after(service.close);
  const a = namespace.connect('a'), b = namespace.connect('b');
  const host = a.request('create', { name: 'H' });
  b.request('join', { name: 'F' });
  a.request('start');
  a.request('camera', { type: 'ready', session: 'old-camera', enabled: true });
  b.request('camera', { type: 'ready', session: 'guest-camera', enabled: true });
  const replacement = namespace.connect('replacement');
  assert.equal(replacement.request('resume', host).ok, true);
  assert.ok(b.messages.some(message => message.event === 'camera' && message.payload.type === 'stopped' &&
    message.payload.session === 'old-camera'));
  assert.equal(a.request('camera', { type: 'status', session: 'old-camera', enabled: true }).ok, false);
  replacement.request('camera', { type: 'ready', session: 'new-camera', enabled: true });
  replacement.disconnect();
  assert.ok(b.messages.some(message => message.event === 'camera' && message.payload.type === 'stopped' &&
    message.payload.session === 'new-camera'));
  const resumed = namespace.connect('resumed');
  resumed.request('resume', host);
  time = 999;
  assert.equal(resumed.request('camera', { type: 'ready', session: 'last-camera', enabled: true }).ok, true);
  time = 1000;
  service.clean();
  assert.equal(service.rooms.size, 0, 'video is not an accepted game action for the idle timer');
  assert.ok(b.messages.some(message => message.event === 'room-closed'));
});

function cameraClient(options = {}) {
  const nodes = new Map(), handlers = {}, peers = [], requests = [], captures = [], timers = new Map();
  const events = {};
  let timerId = 0;
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      hidden: false, attributes: {}, handlers: {}, open: false, srcObject: null,
      setAttribute(key, value) { this.attributes[key] = value; },
      addEventListener(event, callback) { this.handlers[event] = callback; },
      showModal() { this.open = true; }, close() { this.open = false; },
      play() { return Promise.resolve(); },
    });
    return nodes.get(id);
  };
  const track = { kind: 'video', stops: 0, stop() { this.stops++; } };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  class Peer {
    constructor() {
      this.connectionState = 'new';
      this.candidates = [];
      this.sender = { track: null, replaceTrack: async track => { this.sender.track = track; } };
      peers.push(this);
    }
    addTransceiver(kind, config) { assert.equal(kind, 'video'); assert.equal(config.direction, 'sendrecv'); return { sender: this.sender }; }
    async createOffer() { return { type: 'offer', sdp: 'v=0\r\noffer' }; }
    async createAnswer() { return { type: 'answer', sdp: 'v=0\r\nanswer' }; }
    async setLocalDescription(description) { this.localDescription = { ...description, toJSON: () => description }; }
    async setRemoteDescription(description) { this.remoteDescription = description; }
    getTransceivers() { return [{ receiver: { track: { kind: 'video' } }, sender: this.sender }]; }
    async addIceCandidate(candidate) { this.candidates.push(candidate); }
    close() { this.connectionState = 'closed'; }
  }
  const socket = {
    connected: true,
    on(event, callback) { handlers[event] = callback; },
    timeout() { return this; },
    emit(event, payload, callback) {
      requests.push(payload);
      callback(null, { ok: true, iceServers: [], peer: options.peer || null });
    },
  };
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'photo-cabo', 'camera.js'), 'utf8')
    .replace('export function', 'function');
  const client = vm.runInNewContext(`${source}\ncreateCamera(socket);`, {
    socket,
    document: { getElementById: node },
    window: { isSecureContext: options.secure !== false, RTCPeerConnection: Peer,
      addEventListener: (event, callback) => { events[event] = callback; } },
    navigator: { mediaDevices: { getUserMedia(constraints) {
      captures.push(constraints);
      return options.capture ? options.capture(stream) : Promise.resolve(stream);
    } } },
    RTCPeerConnection: Peer, MediaStream: class { constructor(tracks) { this.tracks = tracks; } },
    crypto: { randomUUID: () => `camera-test-${requests.length}` },
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
  });
  const view = { game: {}, room: { you: options.seat || 0,
    players: [{ name: 'H', connected: true }, { name: 'F', connected: true }] } };
  return { client, nodes, peers, requests, captures, track, handlers, events, timers,
    update: () => client.update(view, true),
    click: id => node(id).handlers.click(),
    flush: () => new Promise(resolve => setImmediate(resolve)),
  };
}

test('camera stays opt-in and video-only, updates tracks without renegotiation, and releases hardware on stop', async () => {
  const ui = cameraClient({ peer: { session: 'remote-camera', enabled: true } });
  ui.update();
  assert.equal(ui.captures.length, 0);
  assert.equal(ui.nodes.get('partner-camera').hidden, true);
  ui.click('camera-toggle');
  await ui.flush();
  assert.equal(ui.captures.length, 1);
  assert.equal(ui.captures[0].audio, false);
  assert.equal(ui.captures[0].video.facingMode, 'user');
  assert.equal(ui.peers.length, 1);
  assert.equal(ui.peers[0].sender.track, ui.track);
  assert.equal(ui.requests.filter(signal => signal.type === 'description').length, 1);
  assert.equal(ui.nodes.get('camera-toggle').attributes['aria-pressed'], 'true');
  ui.click('camera-collapse');
  assert.equal(ui.nodes.get('partner-camera').hidden, true);
  assert.equal(ui.track.stops, 0, 'hiding partner video does not pretend to turn off your camera');
  ui.click('camera-toggle');
  await ui.flush();
  assert.equal(ui.track.stops, 1);
  assert.equal(ui.peers[0].sender.track, null);
  assert.equal(ui.nodes.get('camera-toggle').attributes['aria-pressed'], 'false');
  assert.equal(ui.nodes.get('partner-camera').hidden, true);
  ui.click('camera-toggle');
  await ui.flush();
  assert.equal(ui.requests.filter(signal => signal.type === 'description').length, 1, 'turning video back on reuses the negotiated video track');
  ui.events.pagehide();
  assert.equal(ui.track.stops, 2);
  assert.equal(ui.peers[0].connectionState, 'closed');
  assert.equal(ui.nodes.get('camera-remote').srcObject, null);
  assert.equal(ui.timers.size, 0);
});

test('partner video does not request local camera permission and early candidates wait for the offer', async () => {
  const ui = cameraClient({ seat: 1, peer: { session: 'remote-camera', enabled: true } });
  ui.update();
  ui.handlers.camera({ type: 'ready', session: 'remote-camera', enabled: true });
  const candidate = { candidate: 'early-candidate' };
  ui.handlers.camera({ type: 'candidate', session: 'remote-camera', peerSession: 'camera-test-0', candidate });
  ui.handlers.camera({ type: 'description', session: 'remote-camera', peerSession: 'camera-test-0',
    description: { type: 'offer', sdp: 'v=0\r\noffer' } });
  await ui.flush();
  assert.equal(ui.captures.length, 0);
  assert.equal(ui.peers.length, 1);
  assert.equal(ui.peers[0].candidates.length, 1);
  assert.equal(ui.requests.filter(signal => signal.type === 'description')[0].description.type, 'answer');
  ui.click('camera-toggle');
  await ui.flush();
  assert.equal(ui.peers[0].sender.track, ui.track, 'the answering player sends on the offered video transceiver');
  assert.equal(ui.peers.length, 1);
  ui.handlers.camera({ type: 'status', session: 'old-camera', enabled: false });
  assert.equal(ui.nodes.get('partner-camera').hidden, false, 'stale camera messages cannot hide the current partner');
  ui.handlers.camera({ type: 'status', session: 'remote-camera', enabled: false });
  assert.equal(ui.nodes.get('partner-camera').hidden, true);
  ui.client.stop();
});

test('camera denial, cancelled permission prompts, disconnect and failed connections never leave capture running', async () => {
  const denied = cameraClient({ capture: () => Promise.reject(Object.assign(new Error('Denied'), { name: 'NotAllowedError' })) });
  denied.update(); denied.click('camera-toggle');
  await denied.flush();
  assert.match(denied.nodes.get('camera-status').textContent, /permission was not allowed/);
  assert.equal(denied.requests.length, 0);
  let grant;
  const delayed = cameraClient({ capture: stream => new Promise(resolve => { grant = () => resolve(stream); }) });
  delayed.update(); delayed.click('camera-toggle'); delayed.click('camera-toggle');
  grant(); await delayed.flush();
  assert.equal(delayed.track.stops, 1);
  assert.equal(delayed.requests.length, 0, 'late permission cannot start a cancelled camera');
  const connected = cameraClient({ peer: { session: 'remote-camera', enabled: true } });
  connected.update(); connected.click('camera-toggle'); await connected.flush();
  connected.client.update(null, false);
  assert.equal(connected.track.stops, 1);
  assert.equal(connected.nodes.get('camera-toggle').disabled, true);
  const failed = cameraClient({ peer: { session: 'remote-camera', enabled: true } });
  failed.update(); failed.click('camera-toggle'); await failed.flush();
  const old = failed.peers[0];
  old.connectionState = 'failed'; old.onconnectionstatechange();
  assert.equal(failed.track.stops, 1);
  assert.match(failed.nodes.get('camera-status').textContent, /could not connect/);
  failed.click('camera-toggle'); await failed.flush();
  assert.equal(failed.peers.length, 2, 'retry creates a fresh transport rather than reusing a failed peer');
  failed.client.stop();
  const insecure = cameraClient({ secure: false });
  insecure.update();
  assert.equal(insecure.nodes.get('camera-toggle').disabled, true);
  assert.match(insecure.nodes.get('camera-status').textContent, /HTTPS/);
});

const actionEffectsSource = fs.readFileSync(path.join(__dirname, '..', 'public', 'photo-cabo', 'action-effects.js'), 'utf8')
  .replace(/^export /gm, '');

function actionEffectsClient(random = Math.random) {
  const animations = [], media = { matches: false }, document = { hidden: false, documentElement: { clientWidth: 320 } };
  function node() {
    return {
      children: [], dataset: {}, style: {}, attributes: {},
      append(child) { child.parent = this; this.children.push(child); },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); },
      setAttribute(name, value) { this.attributes[name] = value; },
      animate(frames, options) {
        let finish, reject;
        const animation = {
          frames, options, cancelled: false,
          finished: new Promise((resolve, fail) => { finish = resolve; reject = fail; }),
          finish() { finish(); },
          cancel() { this.cancelled = true; reject(new Error('Cancelled')); },
        };
        animations.push(animation);
        return animation;
      },
    };
  }
  document.createElement = node;
  const layer = node(), banner = node(), container = node();
  container.append(banner);
  const create = vm.runInNewContext(`${actionEffectsSource}; createActionEffects`, {
    document, matchMedia: () => media,
  });
  return { effects: create(layer, { random }), layer, banner, container, animations, media, document };
}

test('each action shuffles through all three variants without repeating at cycle boundaries', () => {
  const a = { left: 10, top: 20, width: 60, height: 84 };
  const b = { left: 200, top: 100, width: 80, height: 112 };
  for (const kind of ['peek', 'spy', 'swap', 'cabo']) {
    let roll = 0;
    const client = actionEffectsClient(() => [.99, .99, 0, .99][roll++ % 4]);
    const variants = [], paths = new Map();
    for (let i = 0; i < 18; i++) {
      if (kind === 'cabo') client.effects.cabo(client.banner);
      else if (kind === 'swap') {
        const frames = client.effects.swap([{ from: a, to: b }, { from: b, to: a }]);
        const variant = client.layer.children.at(-1).dataset.variant;
        paths.set(variant, JSON.stringify(frames));
        assert.equal(frames.length, 2);
        assert.match(frames[0].at(-1).transform, /translate\(190px,80px\)/);
        assert.match(frames[1].at(-1).transform, /translate\(-190px,-80px\)/);
      } else client.effects.inspect(kind, a);
      const variant = kind === 'cabo' ? client.banner.dataset.actionVariant : client.layer.children.at(-1).dataset.variant;
      assert.notEqual(variant, variants.at(-1));
      variants.push(variant);
      client.effects.clear();
    }
    for (let i = 0; i < variants.length; i += 3) assert.equal(new Set(variants.slice(i, i + 3)).size, 3);
    if (kind === 'swap') assert.equal(new Set(paths.values()).size, 3, 'swap variants must have distinct paths');
  }
});

test('decorative effects finish and clean up, while cancelling never removes the actual Cabo announcement', async () => {
  const client = actionEffectsClient(), rect = { left: 10, top: 20, width: 60, height: 84 };
  client.effects.inspect('opening', rect);
  client.effects.cabo(client.banner);
  assert.equal(client.layer.children.length, 2);
  assert.ok(client.animations.every(animation => animation.options.duration <= 1100));
  for (const animation of client.animations) animation.finish();
  await Promise.resolve();
  assert.equal(client.layer.children.length, 0);
  assert.ok(client.animations.every(animation => animation.cancelled));
  client.effects.inspect('spy', rect);
  client.effects.cabo(client.banner);
  client.effects.clear();
  await Promise.resolve();
  assert.equal(client.layer.children.length, 0);
  assert.ok(client.animations.every(animation => animation.cancelled));
  assert.deepEqual(client.container.children, [client.banner], 'only decorative nodes may be removed');
});

test('swap arcs and shuffle wiggles keep edge-column cards inside a narrow viewport', () => {
  const client = actionEffectsClient();
  const a = { left: 250, top: 20, width: 60, height: 84 };
  const b = { left: 245, top: 500, width: 65, height: 91 };
  for (let i = 0; i < 3; i++) {
    const cards = [{ from: a, to: b }, { from: b, to: a }];
    const paths = client.effects.swap(cards);
    for (const [index, frames] of paths.entries()) {
      for (const frame of frames.slice(1, -1)) {
        const x = Number(frame.transform.match(/translate\(([-\d.]+)px/)[1]) + cards[index].from.left;
        assert.ok(x >= 0 && x + cards[index].from.width <= 320);
      }
    }
    client.effects.clear();
  }
});

test('reduced motion, hidden tabs and missing geometry skip all playful effects', () => {
  const rect = { left: 10, top: 20, width: 60, height: 84 };
  for (const quiet of ['reduced', 'hidden', 'geometry']) {
    const client = actionEffectsClient();
    client.media.matches = quiet === 'reduced';
    client.document.hidden = quiet === 'hidden';
    const target = quiet === 'geometry' ? null : rect;
    client.effects.inspect('peek', target);
    client.effects.inspect('spy', target);
    assert.equal(client.effects.swap([{ from: target, to: target }]).length, 0);
    if (quiet !== 'geometry') client.effects.cabo(client.banner);
    assert.equal(client.animations.length, 0);
    assert.equal(client.layer.children.length, 0);
  }
});

function resultClient(reducedMotion = false, tableUI = false, savedMotion = reducedMotion ? 'off' : null) {
  const nodes = new Map(), handlers = {}, frames = [], scrolls = [];
  const timers = new Map();
  const storage = new Map(savedMotion ? [['photo-cabo-motion', savedMotion]] : []);
  let clock = 0, timerId = 0, motionChange;
  const media = { matches: reducedMotion, addEventListener(event, callback) { if (event === 'change') motionChange = callback; } };
  let document;
  function node(tagName) {
    let text = '', id;
    const value = {
      tagName, children: [], dataset: {}, attributes: {}, style: {}, className: '',
      get textContent() { return text + this.children.map(child => child.textContent).join(''); },
      set textContent(value) { text = String(value); this.children = []; },
      get id() { return id; },
      set id(value) { id = value; nodes.set(value, this); },
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { text = ''; this.children = children; },
      events: {},
      addEventListener(name, callback) { this.events[name] = callback; },
      click() { if (!this.disabled) this.events.click?.(); },
      setAttribute(name, value) { this.attributes[name] = value; },
      scrollIntoView(options) { scrolls.push(options); },
      focus() { document.activeElement = this; },
      close() { this.open = false; }, showModal() { this.open = true; },
    };
    value.classList = {
      contains(name) { return value.className.split(' ').includes(name); },
      add(name) { if (!this.contains(name)) value.className = `${value.className} ${name}`.trim(); },
      remove(name) { value.className = value.className.split(' ').filter(part => part !== name).join(' '); },
      toggle(name, force) { if (force ?? !this.contains(name)) this.add(name); else this.remove(name); },
    };
    return value;
  }
  document = {
    body: node('body'), documentElement: node('html'), activeElement: null, modal: false,
    createElement: node,
    getElementById(id) {
      if (!nodes.has(id)) { const value = node('div'); value.id = id; }
      return nodes.get(id);
    },
    querySelector() { return this.modal || null; },
    querySelectorAll() { return []; },
  };
  const socket = { on(event, callback) { handlers[event] = callback; } };
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'photo-cabo', 'app.js'), 'utf8')
    .replace(/^import .+;$/gm, '');
  const client = vm.runInNewContext(`${actionEffectsSource}
    ${source}
    let wins = 0;
    const tones = [];
    ${tableUI ? '' : 'render = () => { if (state?.game) renderResults(); };'}
    celebrate = () => { wins++; };
    playTone = kind => { tones.push(kind); };
    connected = true;
    ({
      display(view) { state = view; renderResults(); },
      receive(view) { socketHandlers.state(view); },
      celebrations() { return wins; },
      select(owner, id) { chooseCard(owner, id); },
      reset() { resetSeat(); },
      disconnect() { socketHandlers.disconnect(); },
      reconnect() { socketHandlers.connect(); },
      setSound(value) { sound = value; },
      tones() { return tones.length; },
      toneKinds() { return tones.join(','); },
      toggleMotion() { toggleMotion(); },
      motionReduced() { return reducedMotion(); },
      watchCaboMotion() {
        const events = [];
        actionEffects.cabo = () => events.push('cabo');
        actionEffects.clear = () => events.push('clear');
        return events;
      },
      queuedMoves() { return motionTimers.size; }
    });`, {
    document, window: { io: () => socket },
    createCamera: () => ({ update() {}, stop() {} }),
    createPhotoCache: () => ({ retain() {}, image: () => node('img') }),
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); },
      removeItem(key) { storage.delete(key); },
    },
    history: { replaceState() {} }, location: { pathname: '/photo-cabo/' },
    matchMedia: () => media,
    AbortController, URL, fetch: () => new Promise(() => {}),
    Date: class extends Date { static now() { return clock; } },
    setTimeout(callback, delay) { timers.set(++timerId, { at: clock + delay, callback }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame: callback => frames.push(callback),
    socketHandlers: handlers,
  });
  return {
    ...client, nodes, document, scrolls, storage,
    flush() { for (const callback of frames.splice(0)) callback(); },
    reduceMotion() { if (!client.motionReduced()) client.toggleMotion(); },
    tick(ms) {
      const end = clock + ms;
      while (true) {
        const next = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        timers.delete(next[0]); clock = next[1].at; next[1].callback();
      }
      clock = end;
    },
    pendingTimers() { return timers.size; },
  };
}

test('motion defaults on even with device reduced motion, while an explicit off choice persists', () => {
  for (const reduced of [false, true]) {
    const client = resultClient(reduced, false, null);
    assert.equal(client.motionReduced(), false);
    assert.equal(client.nodes.get('motion').textContent, 'Motion on');
    client.toggleMotion();
    assert.equal(client.motionReduced(), true);
    assert.equal(client.document.documentElement.dataset.motion, 'off');
    assert.equal(client.nodes.get('motion').attributes['aria-pressed'], 'false');
    const saved = client.storage.get('photo-cabo-motion');
    const reloaded = resultClient(reduced, false, saved);
    assert.equal(reloaded.motionReduced(), true);
    reloaded.toggleMotion();
    assert.equal(reloaded.motionReduced(), false);
  }
  assert.equal(resultClient(true, false, 'invalid').motionReduced(), false);
});

test('a CABO call after a rapid blind swap clears old flights before starting its own animation', () => {
  const game = ready(fresh()), client = resultClient(false, true);
  client.receive(tableView(game, 0));
  draw(game, 11);
  client.receive(tableView(game, 0));
  game.act(0, { type: 'power' });
  client.receive(tableView(game, 0));
  game.act(0, { type: 'swap', own: game.hands[0][0].id, other: game.hands[1][0].id });
  client.receive(tableView(game, 0));
  assert.ok(client.queuedMoves() > 0);
  const events = client.watchCaboMotion();
  game.act(1, { type: 'cabo' });
  client.receive(tableView(game, 0));
  assert.deepEqual(Array.from(events), ['clear', 'cabo'], 'backlog cleanup must not immediately cancel CABO');
  assert.equal(client.queuedMoves(), 0);
  assert.equal(client.nodes.get('move-announcement').hidden, true);
  client.receive(tableView(game, 0));
  assert.equal(events.filter(event => event === 'cabo').length, 1);
});

test('turning motion off clears queued card movement immediately without advancing the game', () => {
  const game = ready(fresh()), client = resultClient(false, true);
  client.receive(tableView(game, 0));
  draw(game, 3);
  client.receive(tableView(game, 0));
  game.act(0, { type: 'exchange', slots: [game.hands[0][0].id] });
  client.receive(tableView(game, 0));
  assert.ok(client.queuedMoves() > 0);
  const turn = game.turnNumber;
  client.toggleMotion();
  assert.equal(client.queuedMoves(), 0);
  assert.equal(game.turnNumber, turn);
  assert.equal(client.storage.get('photo-cabo-motion'), 'off');
});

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

test('only Husein and Fatema get the same romantic result on both screens, regardless of case or seat order', () => {
  for (const names of [['hUsEiN', 'FATEMA'], ['fatema', 'HUSEIN']]) {
    for (const you of [0, 1]) {
      for (const won of [false, true]) {
        const client = resultClient(), view = resultView(you);
        view.room.players.forEach((player, seat) => { player.name = names[seat]; });
        const fatema = names.findIndex(name => name.toLowerCase() === 'fatema');
        view.game.result.points = [10, 10];
        view.game.result.points[won ? 1 - fatema : fatema] = 20;
        client.receive(view); client.flush();
        const overlay = client.nodes.get('romantic-result');
        assert.equal(overlay.hidden, false);
        assert.equal(overlay.textContent, won ? '\uD83D\uDE0D \uD83D\uDE0D \uD83D\uDE0D' : '\uD83D\uDE18Sorry baby');
        client.tick(3000);
        client.receive({ ...view, game: { ...view.game, nextReady: [true, false] } }); client.flush();
        client.tick(1500);
        assert.equal(overlay.hidden, true, 'readiness updates must not replay or extend the overlay');
      }
    }
  }
  for (const names of [['Husein', 'Someone'], ['Someone', 'Fatema'], ['Husein Jr', 'Fatema'], ['Husein', 'Fatema!']]) {
    const client = resultClient(), view = resultView();
    view.room.players.forEach((player, seat) => { player.name = names[seat]; });
    client.receive(view); client.flush();
    assert.equal(client.nodes.get('romantic-result').hidden, true);
  }
});

test('equal hand totals give the successful Cabo caller the winning romantic reaction, not a tie', () => {
  for (const caller of [0, 1]) {
    const game = ready(fresh());
    game.names = ['Husein', 'Fatema'];
    game.turn = caller;
    hand(game, 0, [3, 7]); hand(game, 1, [4, 6]);
    game.act(caller, { type: 'cabo' });
    draw(game, 5);
    game.act(1 - caller, { type: 'discard' });
    assert.deepEqual(game.result.sums, [10, 10]);
    assert.equal(game.result.points[caller], 0);
    assert.equal(game.result.points[1 - caller], 10);
    for (const you of [0, 1]) {
      const client = resultClient();
      client.receive(tableView(game, you)); client.flush();
      assert.match(client.nodes.get('results-title').textContent, new RegExp(`${game.names[caller]} wins the round`));
      assert.match(client.nodes.get('romantic-result').textContent, caller === 1 ? /\uD83D\uDE0D/ : /Sorry baby/);
    }
  }
});

test('romantic results keep ties neutral, follow the final match winner, defer for dialogs and clear on a new round or reset', () => {
  const tied = resultClient(), tieView = resultView();
  tieView.game.result.points = [4, 4];
  tied.receive(tieView); tied.flush();
  assert.equal(tied.nodes.get('romantic-result').hidden, true);
  const final = resultClient(true), finalView = resultView();
  finalView.game.phase = 'finished';
  finalView.game.winners = [1];
  finalView.game.result.points = [0, 20];
  final.receive(finalView); final.flush();
  assert.equal(final.nodes.get('romantic-result').textContent, '\uD83D\uDE0D \uD83D\uDE0D \uD83D\uDE0D');
  final.receive({ ...finalView, game: { ...finalView.game, roundId: 'new-round', result: null } }); final.flush();
  assert.equal(final.nodes.get('romantic-result').hidden, true);
  const modal = resultClient(), view = resultView();
  let onClose;
  modal.document.modal = { addEventListener(event, callback) { if (event === 'close') onClose = callback; } };
  modal.receive(view); modal.flush();
  assert.equal(modal.nodes.get('romantic-result').hidden, true);
  modal.document.modal = false;
  onClose(); modal.flush();
  assert.equal(modal.nodes.get('romantic-result').hidden, false);
  modal.reset();
  assert.equal(modal.nodes.get('romantic-result').hidden, true);
  modal.tick(4500);
  assert.equal(modal.nodes.get('romantic-result').hidden, true);
  const disconnected = resultClient();
  disconnected.receive(resultView());
  disconnected.disconnect(); disconnected.flush();
  assert.equal(disconnected.nodes.get('romantic-result').hidden, true, 'a pending presentation cannot show after disconnect');
});

function tableView(game, you) {
  return {
    room: { you, players: [{ name: 'Husein', connected: true }, { name: 'Fatema', connected: true }] },
    game: game.view(you),
  };
}

function actionButton(client, key) {
  return client.nodes.get('actions').children.find(node => node.dataset.action === key);
}

test('power controls explain the discard cost and center-pile draws stay private to the actor', () => {
  for (const [value, power] of [[7, 'Peek'], [9, 'Spy'], [11, 'Swap']]) {
    const game = ready(fresh());
    const clients = [resultClient(false, true), resultClient(false, true)];
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    assert.equal(Boolean(clients[0].nodes.get('piles').children[0].children[1].disabled), false);
    assert.equal(clients[1].nodes.get('piles').children[0].children[1].disabled, true);
    draw(game, value);
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    assert.equal(actionButton(clients[0], 'power').textContent, `Discard & ${power}`);
    assert.equal(clients[0].nodes.get('piles').children.length, 3);
    assert.equal(clients[0].nodes.get('piles').children[2].dataset.pile, 'drawn');
    assert.match(clients[0].nodes.get('piles').children[2].textContent, new RegExp(`Your draw${value}`));
    assert.equal(clients[1].nodes.get('actions').hidden, true);
    const back = clients[1].nodes.get('piles').children[2].children[1];
    assert.equal(back.classList.contains('back'), true);

    const discardGame = ready(fresh()), discardClient = resultClient(false, true);
    draw(discardGame, value, 'discard');
    discardClient.receive(tableView(discardGame, 0));
    assert.equal(actionButton(discardClient, 'power'), undefined, 'discard draws cannot activate a power');
  }
});

test('Swap guides either seat from their own hand to the other hand and clears both local targets without a move', () => {
  for (const seat of [0, 1]) {
    const game = ready(fresh()), client = resultClient(false, true);
    game.turn = seat;
    draw(game, 11);
    game.act(seat, { type: 'power' });
    client.receive(tableView(game, seat));
    const original = JSON.stringify(game.view(seat));
    const own = game.hands[seat][0].id, other = game.hands[1 - seat][1].id;
    assert.match(client.nodes.get('prompt').textContent, /Swap 1\/2/);
    assert.equal(client.nodes.get('own-hand').classList.contains('swap-target'), true);
    assert.equal(client.nodes.get('opponent-hand').children[0].children[0].disabled, true);
    client.select(1 - seat, other);
    assert.match(client.nodes.get('prompt').textContent, /Swap 1\/2/, 'cannot skip the own-hand step');
    client.select(seat, own);
    assert.match(client.nodes.get('prompt').textContent, /Swap 2\/2/);
    assert.equal(client.nodes.get('opponent-hand').classList.contains('swap-target'), true);
    assert.equal(Boolean(client.nodes.get('opponent-hand').children[0].children[0].disabled), false);
    client.select(1 - seat, other);
    assert.match(client.nodes.get('prompt').textContent, /Your 1 \u2194 .+'s 2/);
    assert.equal(actionButton(client, 'swap').textContent, 'Swap');
    assert.equal(actionButton(client, 'done').textContent, 'Skip');
    assert.equal(actionButton(client, 'swap').disabled, false);
    actionButton(client, 'clear-selection').click();
    assert.match(client.nodes.get('prompt').textContent, /Swap 1\/2/);
    assert.equal(actionButton(client, 'swap').disabled, true);
    assert.equal(actionButton(client, 'clear-selection'), undefined);
    assert.equal(JSON.stringify(game.view(seat)), original, 'choosing and clearing never changes server cards or turn');
    client.select(seat, own);
    client.select(1 - seat, other);
    client.select(seat, own);
    assert.match(client.nodes.get('prompt').textContent, /Swap 1\/2/, 'deselecting the own target also resets the other target');
  }
});

test('Clear selection removes a group preview without discarding, hiding, or replacing the drawn card', () => {
  const game = ready(fresh()), client = resultClient(false, true);
  draw(game, 3);
  client.receive(tableView(game, 0));
  const original = JSON.stringify(game.view(0));
  for (const slot of game.hands[0].slice(0, 3)) client.select(0, slot.id);
  assert.match(actionButton(client, 'exchange').textContent, /Trade 3/);
  assert.equal(actionButton(client, 'clear-selection').textContent, 'Clear');
  assert.match(client.nodes.get('actions').textContent, /Mismatch: \+2 cards; picks turn face up/);
  assert.equal(client.nodes.get('prompt').children.length, 1, 'gameplay shows one brief status without a paragraph');
  actionButton(client, 'clear-selection').click();
  assert.equal(actionButton(client, 'exchange').disabled, true);
  assert.equal(client.nodes.get('own-hand').children.some(node => node.classList.contains('destination')), false);
  assert.equal(client.nodes.get('piles').children.length, 3);
  assert.match(client.nodes.get('piles').children[2].textContent, /Your draw3/);
  assert.equal(JSON.stringify(game.view(0)), original);
});

test('new local turns update the tab and cue once, with independent sound/motion settings and no reconnect replay', () => {
  for (const [motionOff, soundOn, hidden] of [[false, false, false], [false, true, false], [true, true, false], [false, true, true]]) {
    const game = ready(fresh()), client = resultClient(false, true, motionOff ? 'off' : 'on');
    client.document.hidden = hidden;
    client.setSound(soundOn);
    client.receive(tableView(game, 1));
    assert.match(client.document.title, /Partner's turn/);
    assert.equal(client.tones(), 0, 'a resumed first snapshot is silent');
    draw(game, 3);
    game.act(0, { type: 'discard' });
    client.receive(tableView(game, 1));
    assert.match(client.document.title, /Your turn!/);
    assert.equal(client.tones(), Number(soundOn));
    assert.equal(client.toneKinds(), soundOn ? 'turn' : '');
    assert.equal(client.nodes.get('own-hand').classList.contains('turn-arrived'), !motionOff && !hidden);
    client.receive(tableView(game, 1));
    client.tick(1100);
    assert.equal(client.nodes.get('own-hand').classList.contains('turn-arrived'), false);
    client.disconnect();
    assert.match(client.document.title, /Reconnecting/);
    client.reconnect();
    client.receive(tableView(game, 1));
    assert.match(client.document.title, /Your turn!/);
    assert.equal(client.nodes.get('own-hand').classList.contains('turn-arrived'), false, 'resuming an active turn does not replay its pulse');
    assert.equal(client.tones(), Number(soundOn));
    draw(game, 4);
    client.receive(tableView(game, 1));
    game.act(1, { type: 'discard' });
    client.receive(tableView(game, 1));
    assert.match(client.document.title, /Partner's turn/);
    assert.equal(client.tones(), Number(soundOn), 'draw, duplicate and outgoing-turn updates do not chime');
    client.reset();
    assert.equal(client.document.title, 'Photo Cabo');
  }
});

test('readiness shows both seats when the partner votes first, while disconnected seats remain explicit', () => {
  for (const phase of ['round-end', 'finished']) {
    for (const seat of [0, 1]) {
      const client = resultClient(), view = resultView(seat);
      view.game.phase = phase;
      view.game.winners = [0];
      view.game.nextReady[1 - seat] = true;
      client.display(view);
      assert.match(client.nodes.get('round-readiness').textContent, /You: deciding/);
      assert.match(client.nodes.get('round-readiness').textContent, /: ready/);
      view.game.nextReady[seat] = true;
      client.display(view);
      assert.equal(client.nodes.get('round-readiness').children.every(node => node.classList.contains('is-ready')), true);
      view.room.players[1 - seat].connected = false;
      client.display(view);
      assert.match(client.nodes.get('round-readiness').textContent, /: reconnecting/);
    }
  }
  const game = fresh(), client = resultClient(false, true);
  for (const slot of game.hands[0].slice(0, 2)) game.act(0, { type: 'initial-peek', slot: slot.id });
  game.act(0, { type: 'ready' });
  client.receive(tableView(game, 1));
  assert.match(client.nodes.get('peek-readiness').textContent, /You: peekingHusein: ready/);
});

test('both players get a clear Cabo announcement and persistent final-turn instructions without duplicate alerts', () => {
  const game = ready(fresh());
  const clients = [resultClient(false, true), resultClient(false, true)];
  clients.forEach((client, seat) => client.receive(tableView(game, seat)));
  game.act(0, { type: 'cabo' });
  clients.forEach((client, seat) => {
    client.receive(tableView(game, seat));
    assert.equal(client.nodes.get('cabo-announcement').hidden, false);
    assert.match(client.nodes.get('cabo-announcement').textContent, /Husein called CABO!/);
    assert.match(client.nodes.get('cabo-status').textContent, seat === 0 ? /Fatema's final turn/ : /Your FINAL turn/);
    assert.equal(client.nodes.get('table-feedback').hidden, true, 'do not repeat CABO in the last-move box');
    assert.match(client.nodes.get('prompt').textContent, seat === 0 ? /Fatema's final turn/ : /Final turn \u00b7 draw/);
    client.tick(6000);
    client.receive(tableView(game, seat));
    client.tick(500);
    assert.equal(client.nodes.get('cabo-announcement').hidden, true, 'duplicate states must not extend or restart the alert');
    assert.equal(client.nodes.get('cabo-status').hidden, false);
  });
  draw(game, 3);
  game.act(1, { type: 'discard' });
  clients.forEach((client, seat) => {
    client.receive(tableView(game, seat));
    assert.equal(client.nodes.get('cabo-status').hidden, true);
    assert.equal(client.nodes.get('cabo-announcement').hidden, true);
  });
});

test('replacement previews and both hand views keep stable spots and show the actual new-card source', () => {
  for (const source of ['deck', 'discard']) {
    const game = ready(fresh());
    hand(game, 0, [4, 8, 4, 9]);
    const clients = [resultClient(false, true), resultClient(false, true)];
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    draw(game, 2, source);
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    const ids = game.hands[0].map(slot => slot.id);
    clients[0].select(0, ids[2]);
    clients[0].select(0, ids[0]);
    assert.match(clients[0].nodes.get('prompt').textContent, /2 \u2192 slot 1 if matched/);
    assert.match(clients[0].nodes.get('actions').textContent, /Mismatch: \+1 card; picks turn face up/);
    const preview = clients[0].nodes.get('own-hand').children;
    assert.equal(preview[0].classList.contains('destination'), true);
    assert.match(preview[0].textContent, /New here if matched/);
    game.act(0, { type: 'exchange', slots: [ids[2], ids[0]] });
    clients.forEach((client, seat) => {
      const view = tableView(game, seat), snapshot = JSON.stringify(view);
      client.receive(view);
      assert.equal(JSON.stringify(view), snapshot);
      const hand = client.nodes.get(seat === 0 ? 'own-hand' : 'opponent-hand').children;
      assert.deepEqual(hand.map(slot => slot.dataset.tableSlot), ['0:1', '0:2', '0:3', '0:4']);
      assert.match(hand[0].textContent, source === 'deck' ? /From mystery pile/ : /From discard/);
      assert.match(hand[2].textContent, /Empty.*Slot 3.*To discard/);
      assert.equal(hand[0].classList.contains('last-arrival'), true);
      assert.match(client.nodes.get('table-feedback').textContent, /slots 1, 3 \u2192 Discard/);
      assert.match(client.nodes.get('table-feedback').textContent, source === 'deck'
        ? /Mystery pile \u2192 slot 1/ : /Discard \u2192 slot 1/);
      const timers = client.pendingTimers();
      client.receive(tableView(game, seat));
      assert.equal(client.pendingTimers(), timers, 'a retried request or busy rerender must not replay movement');
      client.tick(10000);
      assert.equal(client.nodes.get('move-announcement').hidden, true);
      assert.equal(hand[0].classList.contains('last-arrival'), true, 'persistent slot cues survive the brief announcement');
      client.reset();
      assert.equal(client.pendingTimers(), 0);
      assert.equal(client.nodes.get('table-feedback').hidden, true);
    });
  }
});

test('both players see both opening peeks as lifted eye-marked cards without seeing the other faces', () => {
  const game = fresh(), clients = [resultClient(false, true), resultClient(false, true)];
  clients.forEach((client, seat) => client.receive(tableView(game, seat)));
  for (const owner of [0, 1]) {
    for (const index of [0, 2]) {
      game.act(owner, { type: 'initial-peek', slot: game.hands[owner][index].id });
      clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    }
    game.act(owner, { type: 'ready' });
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
  }
  for (const [seat, client] of clients.entries()) {
    for (const id of ['own-hand', 'opponent-hand']) {
      const cards = client.nodes.get(id).children;
      assert.deepEqual(cards.map(slot => slot.classList.contains('inspected')), [true, false, true, false]);
      for (const index of [0, 2]) {
        assert.match(cards[index].textContent, /Opening peek/);
        assert.ok(cards[index].children[0].children.some(node => node.className === 'inspection-eye'));
        assert.equal(cards[index].children[0].classList.contains('back'), true);
      }
    }
    assert.match(client.nodes.get('table-feedback').textContent, /Fatema: opening peek at slot 3/);
    const resumed = resultClient(false, true);
    resumed.receive(tableView(game, seat));
    assert.equal(resumed.pendingTimers(), 0);
    assert.equal(resumed.nodes.get('opponent-hand').children[0].classList.contains('inspected'), true);
    client.reset();
    assert.equal(client.pendingTimers(), 0);
  }
});

test('Peek and Spy highlight the exact private inspection for both players and clear it on the next card interaction', () => {
  for (const [value, target] of [[7, 0], [9, 1]]) {
    const game = ready(fresh()), clients = [resultClient(false, true), resultClient(false, true)];
    hand(game, target, [2, 13, 4, 6]);
    const id = game.hands[target][1].id;
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    draw(game, value);
    game.act(0, { type: 'power' });
    clients.forEach((client, seat) => client.receive(tableView(game, seat)));
    game.act(0, { type: 'reveal', slot: id });
    clients.forEach((client, seat) => {
      client.receive(tableView(game, seat));
      const container = client.nodes.get(target === seat ? 'own-hand' : 'opponent-hand');
      const inspected = container.children[1];
      assert.equal(inspected.classList.contains('inspected'), true);
      assert.match(inspected.textContent, target === 0 ? /Husein peeked/ : /Husein spied/);
      assert.ok(inspected.children[0].children.some(node => node.className === 'inspection-eye'));
      assert.equal(inspected.children[0].classList.contains('back'), seat !== 0);
      if (seat !== 0) assert.doesNotMatch(inspected.children[0].textContent, /13/);
      assert.match(client.nodes.get('table-feedback').textContent, /slot 2.*Only Husein sees the number/);
      if (seat === 1) assert.match(client.nodes.get('prompt').textContent, /Husein.*slot 2/);
    });
    game.act(0, { type: 'done' });
    clients.forEach((client, seat) => {
      client.receive(tableView(game, seat));
      const inspected = client.nodes.get(target === seat ? 'own-hand' : 'opponent-hand').children[1];
      assert.equal(inspected.classList.contains('inspected'), true);
      assert.equal(inspected.children[0].classList.contains('back'), true);
    });
    draw(game, 3);
    game.act(1, { type: 'exchange', slots: [game.hands[1][1].id] });
    clients.forEach((client, seat) => {
      client.receive(tableView(game, seat));
      assert.ok(client.nodes.get('own-hand').children.every(slot => !slot.classList.contains('inspected')));
      assert.ok(client.nodes.get('opponent-hand').children.every(slot => !slot.classList.contains('inspected')));
      client.reset();
    });
  }
});

test('blind swaps label each highlighted destination with the other player and exact source spot', () => {
  const game = ready(fresh()), clients = [resultClient(false, true), resultClient(false, true)];
  clients.forEach((client, seat) => client.receive(tableView(game, seat)));
  draw(game, 12);
  game.act(0, { type: 'power' });
  game.act(0, { type: 'swap', own: game.hands[0][1].id, other: game.hands[1][3].id });
  clients.forEach((client, seat) => {
    client.receive(tableView(game, seat));
    const own = client.nodes.get(seat === 0 ? 'own-hand' : 'opponent-hand').children[1];
    const other = client.nodes.get(seat === 1 ? 'own-hand' : 'opponent-hand').children[3];
    assert.match(own.textContent, /Swapped with Fatema's slot 4/);
    assert.match(other.textContent, /Swapped with Husein's slot 2/);
    assert.equal(own.classList.contains('last-arrival'), true);
    assert.equal(other.classList.contains('last-arrival'), true);
    assert.ok([own, other].every(slot => slot.children[0].classList.contains('back')));
    client.reset();
  });
});

test('both hands grow to six columns before wrapping and preserve sparse numbered spots', () => {
  const game = ready(fresh()), client = resultClient(false, true);
  for (const count of [4, 5, 6, 7]) {
    for (const seat of [0, 1]) hand(game, seat, Array(count).fill(3));
    client.receive(tableView(game, 0));
    for (const id of ['own-hand', 'opponent-hand']) {
      const container = client.nodes.get(id);
      assert.equal(container.dataset.columns, String(Math.min(6, count)));
      assert.equal(container.children.length, count);
    }
  }
  for (const seat of [0, 1]) {
    game.hands[seat] = game.hands[seat].filter(slot => [1, 3, 6].includes(slot.position));
  }
  client.receive(tableView(game, 0));
  for (const id of ['own-hand', 'opponent-hand']) {
    const container = client.nodes.get(id);
    assert.equal(container.dataset.columns, '6');
    assert.equal(container.children.length, 6);
    assert.match(container.children[4].textContent, /Empty.*Slot 5/);
    assert.match(container.children[5].textContent, /Slot 6/);
  }
  for (const seat of [0, 1]) hand(game, seat, [1, 2, 3, 4]);
  client.receive(tableView(game, 0));
  for (const id of ['own-hand', 'opponent-hand']) {
    assert.equal(client.nodes.get(id).dataset.columns, '4');
  }
});

test('reconnect snapshots do not replay old card flights; reduced motion and reset cancel pending movement', () => {
  const game = ready(fresh());
  draw(game, 3);
  game.act(0, { type: 'exchange', slots: [game.hands[0][1].id] });
  const resumed = resultClient(false, true);
  resumed.receive(tableView(game, 1));
  assert.equal(resumed.queuedMoves(), 0);
  assert.equal(resumed.pendingTimers(), 0);
  assert.match(resumed.nodes.get('table-feedback').textContent, /slot 2/);
  for (const reduced of [false, true]) {
    const client = resultClient(reduced, true), next = ready(fresh());
    client.receive(tableView(next, 0));
    draw(next, 2);
    client.receive(tableView(next, 0));
    next.act(0, { type: 'exchange', slots: [next.hands[0][0].id] });
    client.receive(tableView(next, 0));
    assert.equal(client.queuedMoves() > 0, !reduced);
    client.reduceMotion();
    assert.equal(client.queuedMoves(), 0);
    client.reset();
    client.tick(10000);
    assert.equal(client.nodes.get('move-announcement').hidden, true);
    assert.equal(client.pendingTimers(), 0);
  }
});

test('rapid table updates do not build a stale animation backlog or delay the actual turn', () => {
  const game = ready(fresh()), client = resultClient(false, true);
  client.receive(tableView(game, 0));
  for (let turn = 0; turn < 8; turn++) {
    const actor = game.turn;
    draw(game, 3);
    client.receive(tableView(game, 0));
    game.act(actor, { type: 'discard' });
    client.receive(tableView(game, 0));
    assert.ok(client.queuedMoves() <= 2, 'old animation queues are compacted to recent feedback');
    assert.match(client.nodes.get('prompt').textContent, game.turn === 0 ? /Your turn/ : /Fatema's turn/);
  }
  assert.equal(game.turnNumber, 8);
  client.reset();
  client.tick(60000);
  assert.equal(client.pendingTimers(), 0);
  assert.equal(client.nodes.get('move-announcement').hidden, true);
});
