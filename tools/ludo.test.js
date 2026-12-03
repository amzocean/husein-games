'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const ludoSource = server.slice(server.indexOf("const ludoNs = io.of('/ludo');"), server.indexOf('// PROPERTY DUEL CARD GAME'));
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'ludo', 'index.html'), 'utf8');
const clientSource = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function table(playerCount = 2, mode) {
  let now = 0;
  let timerId = 0;
  let onConnection;
  const timers = new Map();
  const sockets = new Set();
  const namespace = {
    on(event, handler) { assert.equal(event, 'connection'); onConnection = handler; },
    emit(event, data) { for (const socket of sockets) socket.emit(event, data); }
  };
  const api = vm.runInNewContext(ludoSource + `\n({
    get game() { return game; },
    canMoveToken, moveToken, checkCapture, getClientState, startAutoPlayTimer, isTokenThreatened
  })`, {
    io: { of: () => namespace },
    crypto,
    console: { log() {} },
    Date: class extends Date { static now() { return now; } },
    setTimeout(fn, delay) {
      timers.set(++timerId, { at: now + delay, fn });
      return timerId;
    },
    clearTimeout(id) { timers.delete(id); }
  }, { filename: 'ludo-server.js' });

  function connect() {
    const handlers = new Map();
    const messages = [];
    const socket = {
      id: crypto.randomUUID(),
      messages,
      on(event, handler) { handlers.set(event, handler); },
      emit(event, data) { messages.push({ event, data: structuredClone(data) }); },
      fire(event, data) {
        if (event === 'disconnect') sockets.delete(socket);
        handlers.get(event)(data);
      },
      get sessionId() { return messages.findLast(m => m.event === 'session')?.data; },
      get state() { return messages.findLast(m => m.event === 'state')?.data; },
      get error() { return messages.findLast(m => m.event === 'error_msg')?.data; }
    };
    sockets.add(socket);
    onConnection(socket);
    return socket;
  }
  function tick(ms) {
    const target = now + ms;
    while (true) {
      const next = [...timers].filter(([, timer]) => timer.at <= target)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = next[1].at;
      next[1].fn();
    }
    now = target;
  }
  const host = connect();
  host.fire('create', { name: 'Host' });
  const players = [host];
  for (let i = 1; i < playerCount; i++) {
    const guest = connect();
    guest.fire('join', { name: `Guest ${i}` });
    players.push(guest);
  }
  const choose = mode => host.fire('set_mode', { sessionId: host.sessionId, mode });
  if (mode) {
    choose(mode);
    host.fire('start', host.sessionId);
  }
  return { api, host, players, choose, connect, tick };
}

test('only the connected host can choose a supported mode with at least two connected players', () => {
  const room = table(1);
  room.choose('quick-clash');
  assert.equal(room.api.game.mode, 'classic');
  assert.match(room.host.error, /at least 2/);
  const guest = room.connect();
  guest.fire('join', { name: 'Guest' });
  guest.fire('set_mode', { sessionId: room.host.sessionId, mode: 'quick-clash' });
  guest.fire('start', room.host.sessionId);
  assert.equal(room.api.game.mode, 'classic');
  assert.equal(room.api.game.phase, 'lobby');
  assert.match(guest.error, /creator/);
  room.host.fire('set_mode', null);
  room.choose('two-dice');
  assert.equal(room.api.game.mode, 'classic');
  room.choose('quick-clash');
  assert.equal(room.host.state.mode, 'quick-clash');
  assert.equal(guest.state.mode, 'quick-clash');
  room.host.fire('start', room.host.sessionId);
  assert.deepEqual(room.host.state.tokens, { red: [1, 0, 0, 0], green: [1, 0, 0, 0] });
  room.choose('classic');
  assert.equal(room.api.game.mode, 'quick-clash');
});

test('joining, disconnecting, rejoining and expiring lobby seats keep mode eligibility synchronized', () => {
  const room = table();
  room.choose('quick-clash');
  const third = room.connect();
  third.fire('join', { name: 'Third' });
  assert.equal(room.host.state.mode, 'quick-clash');
  const fourth = room.connect();
  fourth.fire('join', { name: 'Fourth' });
  assert.equal(room.host.state.mode, 'quick-clash');
  fourth.fire('disconnect');
  assert.equal(room.host.state.mode, 'quick-clash');
  third.fire('disconnect');
  assert.equal(room.api.game.mode, 'quick-clash');
  const returningThird = room.connect();
  returningThird.fire('rejoin', third.sessionId);
  assert.equal(room.host.state.mode, 'quick-clash');
  returningThird.fire('disconnect');
  room.tick(5 * 60 * 1000);
  assert.equal(room.api.game.players.length, 2);
  assert.equal(room.host.state.mode, 'quick-clash');
  room.players[1].fire('disconnect');
  assert.equal(room.host.state.mode, 'classic');
  const returningGuest = room.connect();
  returningGuest.fire('rejoin', room.players[1].sessionId);
  assert.equal(room.host.state.mode, 'classic');
  room.choose('quick-clash');
  room.host.fire('start', room.host.sessionId);
  const reconnectedHost = room.connect();
  reconnectedHost.fire('rejoin', room.host.sessionId);
  assert.equal(reconnectedHost.state.mode, 'quick-clash');
  assert.deepEqual(reconnectedHost.state.tokens.red, [1, 0, 0, 0]);
});

test('Classic remains the default for legacy start requests and for two, three or four players', () => {
  for (const playerCount of [2, 3, 4]) {
    const room = table(playerCount);
    room.host.fire('start', room.host.sessionId);
    assert.equal(room.host.state.mode, 'classic');
    assert.ok(Object.values(room.host.state.tokens).every(steps => steps.every(step => step === 0)));
    if (playerCount === 3) {
      room.players[2].fire('exit_game', room.players[2].sessionId);
      assert.equal(room.host.state.phase, 'playing');
      assert.equal(room.host.state.players.length, 2);
      assert.equal(room.host.state.mode, 'classic');
    }
  }
});

test('Quick Clash supports two, three and four players with one piece out for every colour', () => {
  for (const playerCount of [2, 3, 4]) {
    const room = table(playerCount);
    room.choose('quick-clash');
    room.choose('classic');
    assert.equal(room.host.state.mode, 'classic');
    room.choose('quick-clash');
    room.host.fire('start', room.host.sessionId);
    assert.equal(room.host.state.phase, 'playing');
    assert.equal(room.host.state.mode, 'quick-clash');
    assert.equal(Object.keys(room.host.state.tokens).length, playerCount);
    for (const player of room.players) {
      assert.equal(player.state.mode, 'quick-clash');
      for (const steps of Object.values(player.state.tokens)) assert.deepEqual(steps, [1, 0, 0, 0]);
    }
  }
  const invalid = table();
  invalid.choose('quick-clash');
  invalid.players[1].fire('disconnect');
  invalid.host.fire('start', invalid.host.sessionId);
  assert.equal(invalid.api.game.phase, 'lobby');
  assert.equal(invalid.api.game.players.length, 2);
  assert.match(invalid.host.error, /at least 2 connected/);
});

function completeMove(room, route, value, playerIndex = 0) {
  const { game } = room.api;
  const player = room.players[playerIndex];
  const color = game.players[playerIndex].color;
  game.currentPlayerIndex = playerIndex;
  game.diceBag[color] = [value];
  if (route === 'manual' || route === 'auto-pick') {
    game.diceValue = value;
    game.diceRolled = true;
  }
  if (route === 'manual') {
    player.fire('move', { sessionId: player.sessionId, tokenIndex: 0 });
  } else if (route === 'auto-roll' || route === 'auto-pick') {
    room.api.startAutoPlayTimer();
    room.tick(61500);
  } else {
    player.fire(route === 'debug' ? 'debug_roll' : 'roll',
      route === 'debug' ? { sessionId: player.sessionId, value } : player.sessionId);
    room.tick(1500);
  }
}

test('third and fourth players can enter on 1 in every move path and pass the turn without a bonus', () => {
  for (const playerCount of [3, 4]) {
    for (const route of ['manual', 'roll', 'auto-roll', 'auto-pick', 'debug']) {
      const room = table(playerCount, 'quick-clash');
      const color = room.api.game.players[playerCount - 1].color;
      room.api.game.tokens[color] = [0, 57, 57, 57];
      completeMove(room, route, 1, playerCount - 1);
      assert.equal(room.api.game.tokens[color][0], 1, `${playerCount} players, ${route}`);
      assert.equal(room.api.game.currentPlayerIndex, 0, `${playerCount} players, ${route}`);
      assert.equal(room.api.game.phase, 'playing');
      assert.equal(comments(room).length, 1, 'entry on 1 gets move-aware commentary');
      assert.ok(comments(room)[0].commentary.startsWith(`Guest ${playerCount - 1}: `));
    }
  }
});

test('all five move paths honor entry on 1 without a bonus, entry on 6, captures, home bonuses and wins', () => {
  for (const mode of ['classic', 'quick-clash']) {
    for (const route of ['manual', 'roll', 'auto-roll', 'auto-pick', 'debug']) {
      for (const scenario of ['enter-one', 'enter-six', 'capture-star', 'reach-home', 'win']) {
        const room = table(2, mode);
        const game = room.api.game;
        const quick = mode === 'quick-clash';
        const label = `${mode}, ${route}, ${scenario}`;
        let value = 2;
        if (scenario.startsWith('enter')) {
          game.tokens.red = [0, 57, 57, 57];
          value = scenario === 'enter-one' ? 1 : 6;
        } else if (scenario === 'capture-star') {
          game.tokens.red = [7, 0, 0, 0];
          game.tokens.green = [48, 0, 0, 0];
        } else {
          game.tokens.red = scenario === 'win' ? [55, 57, 57, 57] : [55, 0, 0, 0];
        }
        completeMove(room, route, value);
        if (scenario === 'enter-one') {
          assert.equal(game.tokens.red[0], quick ? 1 : 0, label);
          if (quick) assert.equal(game.currentPlayerIndex, 1, label + ': no bonus for entering on 1');
        } else if (scenario === 'enter-six') {
          assert.equal(game.tokens.red[0], 1, label);
          assert.equal(game.currentPlayerIndex, 0, label + ': six retains bonus');
        } else if (scenario === 'capture-star') {
          assert.equal(game.tokens.red[0], 9, label);
          assert.equal(game.tokens.green[0], quick ? 0 : 48, label);
          assert.equal(game.currentPlayerIndex, quick ? 0 : 1, label);
          assert.equal(room.host.state.lastCapture?.pathIdx, quick ? 8 : undefined, label);
        } else {
          assert.equal(game.tokens.red[0], 57, label);
          assert.equal(game.phase, scenario === 'win' ? 'finished' : 'playing', label);
          assert.equal(game.winner, scenario === 'win' ? 'red' : null, label);
          assert.equal(game.currentPlayerIndex, 0, label + ': home retains bonus');
        }
        assert.equal(game.mode, mode, label + ': mode stays locked');
      }
    }
  }
});

test('all four starts stay safe, all four neutral stars become capturable, and home remains protected', () => {
  for (const mode of ['classic', 'quick-clash']) {
    const room = table(2, mode);
    const game = room.api.game;
    for (const index of [0, 8, 13, 21, 26, 34, 39, 47]) {
      const step = (index - 13 + 52) % 52 + 1;
      game.tokens.green = [step, step, 0, 0];
      const captured = mode === 'quick-clash' && [8, 21, 34, 47].includes(index);
      assert.equal(room.api.checkCapture('red', index), captured, `${mode}, square ${index}`);
      assert.equal(game.tokens.green[0], captured ? 0 : step);
      assert.equal(game.tokens.green[1], captured ? 0 : step);
    }
    for (let step = 52; step <= 57; step++) {
      game.tokens.green = [step, 0, 0, 0];
      for (let index = 0; index < 52; index++) room.api.checkCapture('red', index);
      assert.equal(game.tokens.green[0], step);
    }
    game.tokens.red = [56, 55, 57, 0];
    assert.equal(room.api.canMoveToken('red', 0, 2), false);
    assert.equal(room.api.canMoveToken('red', 1, 2), true);
    assert.equal(room.api.canMoveToken('red', 2, 1), false);
    assert.equal(room.api.canMoveToken('red', 3, 2), false);
  }
});

function comments(room) {
  return room.host.messages.filter(message => message.event === 'state' && message.data.commentary).map(message => message.data);
}

test('all five move paths prioritize named captures, home progress, home-lane entry and wins in both modes', () => {
  for (const mode of ['classic', 'quick-clash']) {
    for (const route of ['manual', 'roll', 'auto-roll', 'auto-pick', 'debug']) {
      for (const scenario of ['capture', 'home', 'one-left', 'home-lane', 'win']) {
        const room = table(2, mode);
        const game = room.api.game;
        game.tokens.red = [55, 0, 0, 0];
        let value = 2;
        let expected = /1\/4 home/;
        if (scenario === 'capture') {
          game.tokens.red = [7, 0, 0, 0];
          game.tokens.green = [49, 0, 0, 0];
          value = 3;
          expected = /Guest 1's piece sent back to base/;
        } else if (scenario === 'one-left') {
          game.tokens.red = [55, 57, 57, 0];
          expected = /3\/4 home - just one piece left/;
        } else if (scenario === 'home-lane') {
          game.tokens.red = [50, 0, 0, 0];
          value = 3;
          expected = /4 steps/;
        } else if (scenario === 'win') {
          game.tokens.red = [55, 57, 57, 57];
          expected = /All 4 pieces home/;
        }
        if (scenario !== 'home-lane') game.commentaryTurn = game.turnNumber;
        completeMove(room, route, value);
        const lines = comments(room);
        assert.equal(lines.length, 1, `${mode}, ${route}, ${scenario}: exactly one comment`);
        assert.match(lines[0].commentary, /^Host: /);
        assert.match(lines[0].commentary, expected);
        assert.equal(lines[0].commentaryId, 1);
        assert.equal(game.commentary, null, 'broadcast consumes commentary, including on win');
      }
    }
  }
});

test('rolls do not steal the move cooldown or comment on unchosen moves; no-move reasons match the board', () => {
  for (const mode of ['classic', 'quick-clash']) {
    const room = table(2, mode);
    const game = room.api.game;
    game.tokens.red = [56, 55, 57, 57];
    game.diceBag.red = [1];
    room.host.fire('roll', room.host.sessionId);
    assert.equal(comments(room).length, 0, 'wait for the actual token selection');
    assert.equal(game.commentaryTurn, -99);
    room.host.fire('move', { sessionId: room.host.sessionId, tokenIndex: 0 });
    assert.match(comments(room)[0].commentary, /3\/4 home/);
    assert.deepEqual(Array.from(game.tokens.red), [57, 55, 57, 57]);

    for (const route of ['roll', 'auto-roll', 'auto-pick', 'debug']) {
      const base = table(2, mode);
      base.api.game.tokens.red = [0, 57, 57, 57];
      completeMove(base, route, 3);
      const message = comments(base)[0].commentary;
      assert.match(message, /3/);
      assert.match(message, mode === 'classic' ? /needs? 6/i : /needs? 1 or 6/i);
      const home = table(2, mode);
      home.api.game.tokens.red = [56, 57, 57, 57];
      completeMove(home, route, 3);
      assert.match(comments(home)[0].commentary, /home|ghar/i);
      assert.match(comments(home)[0].commentary, /3/);
    }
  }
});

test('commentary distinguishes real safety, escapes, repeated threats and multiple captured pieces', () => {
  for (const mode of ['classic', 'quick-clash']) {
    const safe = table(2, mode);
    safe.api.game.tokens.red = [7, 57, 57, 57];
    completeMove(safe, 'manual', 2);
    if (mode === 'classic') assert.match(comments(safe)[0].commentary, /safe/i);
    else assert.equal(comments(safe).length, 0, 'Quick Clash neutral stars provide no safety');
    const escape = table(2, mode);
    escape.api.game.tokens.red = [6, 57, 57, 57];
    escape.api.game.tokens.green = [40, 0, 0, 0];
    completeMove(escape, 'manual', 2);
    assert.match(comments(escape)[0].commentary, /capture|escape/i);
    const threatened = table(3, mode);
    threatened.api.game.tokens.red = [6, 57, 57, 57];
    threatened.api.game.tokens.green = [40, 0, 0, 0];
    threatened.api.game.tokens.yellow = [32, 0, 0, 0];
    completeMove(threatened, 'manual', 2);
    assert.equal(comments(threatened).length, 0, 'another opponent can still capture this piece');
    const quiet = table(2, mode);
    quiet.api.game.tokens.red = [3, 57, 57, 57];
    completeMove(quiet, 'roll', 1);
    assert.equal(comments(quiet).length, 0, 'ordinary low rolls no longer generate filler');
    const six = table(2, mode);
    six.api.game.tokens.red = [4, 57, 57, 57];
    completeMove(six, 'roll', 6);
    assert.equal(comments(six).length, 1, 'a six can still celebrate an otherwise ordinary completed move');
    assert.match(comments(six)[0].commentary, /^Host: /);
    assert.equal(six.api.game.currentPlayerIndex, 0, 'six still grants its usual extra turn');
  }
  const stacked = table(3, 'quick-clash');
  stacked.api.game.tokens.red = [7, 0, 0, 0];
  stacked.api.game.tokens.green = [48, 48, 0, 0];
  stacked.api.game.tokens.yellow = [35, 0, 0, 0];
  completeMove(stacked, 'manual', 2);
  assert.match(comments(stacked)[0].commentary, /Guest 1's 2 pieces, Guest 2's piece sent back to base/);
});

test('threat analysis accounts for path wrap, home-lane boundaries, safe squares and disconnected players', () => {
  const room = table(2, 'classic');
  const game = room.api.game;
  game.tokens.green = [37, 0, 0, 0];
  assert.equal(room.api.isTokenThreatened('red', 3, game.tokens), true, 'capture across path index zero');
  game.tokens.green = [51, 0, 0, 0];
  assert.equal(room.api.isTokenThreatened('red', 13, game.tokens), false, 'opponent enters its home lane instead');
  game.tokens.green = [42, 0, 0, 0];
  assert.equal(room.api.isTokenThreatened('red', 9, game.tokens), false, 'Classic star is safe');
  game.mode = 'quick-clash';
  assert.equal(room.api.isTokenThreatened('red', 9, game.tokens), true, 'Quick Clash neutral star is exposed');
  game.players[1].connected = false;
  assert.equal(room.api.isTokenThreatened('red', 9, game.tokens), false, 'disconnected opponent cannot take a turn');
  assert.equal(room.api.isTokenThreatened('red', 52, game.tokens), false);
});

function client(options = {}) {
  const elements = new Map();
  const texts = [];
  const textCalls = [];
  const handlers = new Map();
  const sent = [];
  const timers = new Map();
  const frames = new Map();
  const motion = { matches: Boolean(options.reducedMotion) };
  let now = 1000;
  let nextId = 0;
  const ctx = new Proxy({}, { get: (target, key) => target[key] ?? (
    key === 'fillText' ? (text, ...args) => { texts.push(text); textCalls.push({ text, args }); } : () => {}
  ) });
  function element() {
    const node = {
      style: { setProperty(key, value) { this[key] = value; } },
      className: '', children: [], attributes: {},
      innerHTML: '', textContent: '', width: 300, height: 300,
      open: false, showModal() { this.open = true; }, close() { this.open = false; },
      appendChild(child) { this.children.push(child); },
      replaceChildren(...children) { this.children = children; },
      setAttribute(key, value) { this.attributes[key] = value; },
      getAttribute(key) { return this.attributes[key] ?? null; },
      addEventListener() {}, getContext: () => ctx
    };
    node.classList = {
      add(name) { node.className += ' ' + name; },
      remove(name) { node.className = node.className.split(' ').filter(value => value !== name).join(' '); },
      contains(name) { return node.className.split(' ').includes(name); }
    };
    return node;
  }
  function get(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  const api = vm.runInNewContext(clientSource + `\n({
    setState(value, sessionId) { state = value; mySessionId = sessionId; cellSize = 20; },
    setDiceAnimating(value) { diceAnimating = value; },
    getValidTokenIndices, render, renderLobby, renderPlaying, renderFinished, renderPlayerBadges, openModeInfo,
    get captureActive() { return captureFlash !== null; },
    draw() { drawBoard(document.getElementById('board').getContext('2d'), document.getElementById('board')); }
  })`, {
    io: () => ({
      on(event, handler) { handlers.set(event, handler); },
      emit(event, data) { sent.push({ event, data }); }
    }),
    document: { getElementById: get, createElement: element, addEventListener() {}, querySelectorAll: () => [] },
    localStorage: { getItem: () => 'off' },
    window: { addEventListener() {}, innerWidth: 390, matchMedia: () => motion },
    navigator: { vibrate() {} },
    Date: class extends Date { static now() { return now; } },
    setTimeout(fn, delay) { timers.set(++nextId, { at: now + delay, fn }); return nextId; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { frames.set(++nextId, fn); return nextId; },
    cancelAnimationFrame(id) { frames.delete(id); }
  }, { filename: 'ludo-client.js' });
  function tick(ms) {
    now += ms;
    for (const [id, timer] of [...timers]) {
      if (timer.at <= now) { timers.delete(id); timer.fn(); }
    }
  }
  function frame(ms = 0) {
    tick(ms);
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach(callback => callback());
  }
  return { api, get, texts, textCalls, sent, motion, tick, frame, receive: (event, data) => handlers.get(event)(data) };
}

test('client highlights match authoritative moves, including multiple base pieces on 1 and exact finish', () => {
  const browser = client();
  for (const mode of ['classic', 'quick-clash']) {
    const room = table(2, mode);
    for (const steps of [[0, 0, 1, 57], [0, 55, 56, 57], [51, 52, 53, 54]]) {
      room.api.game.tokens.red = steps;
      for (let value = 1; value <= 6; value++) {
        const state = room.api.getClientState();
        state.diceRolled = true;
        state.diceValue = value;
        browser.api.setState(state, room.host.sessionId);
        assert.deepEqual(Array.from(browser.api.getValidTokenIndices()),
          steps.flatMap((_, i) => room.api.canMoveToken('red', i, value) ? [i] : []),
          `${mode}, ${steps}, roll ${value}`);
      }
    }
  }
});

test('lobby selection is host-only, uses connected counts, and shows the shared choice', () => {
  const browser = client();
  const room = table();
  room.choose('quick-clash');
  browser.api.setState(room.host.state, room.host.sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('lobbyModes').style.display, 'block');
  assert.equal(browser.get('modeChoices').disabled, false);
  assert.equal(browser.get('modeQuickClash').checked, true);
  assert.equal(browser.get('lobbyStartButton').textContent, 'Start Quick Clash');
  browser.api.setState(room.host.state, room.players[1].sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('modeChoices').disabled, true);
  const third = room.connect();
  third.fire('join', { name: 'Third' });
  browser.api.setState(room.host.state, room.host.sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('lobbyModes').style.display, 'block');
  assert.equal(browser.get('modeQuickClash').checked, true);
  const fourth = room.connect();
  fourth.fire('join', { name: 'Fourth' });
  browser.api.setState(room.host.state, room.host.sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('lobbyModes').style.display, 'block');
  assert.equal(browser.get('modeQuickClash').checked, true);
  third.fire('disconnect');
  fourth.fire('disconnect');
  browser.api.setState(room.host.state, room.host.sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('lobbyModes').style.display, 'block');
  assert.equal(browser.get('modeQuickClash').checked, true);
  room.players[1].fire('disconnect');
  browser.api.setState(room.host.state, room.host.sessionId);
  browser.api.renderLobby();
  assert.equal(browser.get('lobbyStart').style.display, 'none');
  assert.equal(browser.get('lobbyModes').style.display, 'none');
  assert.equal(browser.get('modeClassic').checked, true);
});

test('playing and finished boards keep mode-specific stars and put the locked rules in the info dialog', () => {
  const browser = client();
  for (const mode of ['classic', 'quick-clash']) {
    const room = table(2, mode);
    const state = room.host.state;
    browser.api.setState(state, room.host.sessionId);
    browser.texts.length = 0;
    browser.api.render();
    assert.equal(browser.texts.filter(text => text === '\u2605').length, mode === 'classic' ? 4 : 0);
    assert.equal(browser.get('activeModeName').textContent, mode === 'classic' ? 'Classic Ludo' : 'Quick Clash');
    assert.match(browser.get('activeModeRules').textContent, mode === 'classic' ? /Enter on 6/ : /Enter on 1 or 6/);
    state.phase = 'finished';
    state.winner = 'red';
    browser.api.setState(state, room.host.sessionId);
    browser.texts.length = 0;
    browser.api.render();
    assert.equal(browser.texts.filter(text => text === '\u2605').length, mode === 'classic' ? 4 : 0);
    assert.equal(browser.get('activeModeName').textContent, mode === 'classic' ? 'Classic Ludo' : 'Quick Clash');
    assert.equal(browser.get('modeInfoButton').hidden, false);
    assert.equal(browser.get('modeInfoDialog').open, false, 'rules are not shown above the board');
  }
});

test('mode info opens only during a game, survives normal updates, and closes on reset', () => {
  const browser = client();
  const room = table(2, 'quick-clash');
  const state = room.host.state;
  const original = JSON.stringify(state);
  browser.receive('state', state);
  browser.api.openModeInfo();
  browser.api.openModeInfo();
  assert.equal(browser.get('modeInfoDialog').open, true);
  assert.match(browser.get('activeModeRules').textContent, /One piece starts out\. Enter on 1 or 6/);
  browser.receive('state', structuredClone(state));
  assert.equal(browser.get('modeInfoDialog').open, true, 'state broadcasts do not dismiss the rules');
  browser.receive('state', { ...state, phase: 'finished', winner: 'red' });
  assert.equal(browser.get('modeInfoButton').hidden, false);
  assert.equal(browser.get('modeInfoDialog').open, true);
  browser.receive('state', { phase: 'idle' });
  assert.equal(browser.get('modeInfoDialog').open, false);
  assert.equal(browser.get('modeInfoButton').hidden, true);
  browser.api.openModeInfo();
  assert.equal(browser.get('modeInfoDialog').open, false);
  browser.receive('state', { ...state, phase: 'lobby' });
  assert.equal(browser.get('modeInfoButton').hidden, true, 'lobby keeps its existing mode selector instead');
  assert.equal(JSON.stringify(state), original);
  assert.deepEqual(browser.sent, []);
});
function descendants(node, className) {
  return node.children.flatMap(child => [
    ...(child.classList.contains(className) ? [child] : []),
    ...descendants(child, className)
  ]);
}

test('player badges show only finished pieces as home, identify you and the turn, and preserve literal names', () => {
  const browser = client();
  const room = table(4, 'quick-clash');
  const state = room.host.state;
  state.players[0].name = '<img src=x>';
  state.currentPlayerIndex = 2;
  state.tokens = { red: [0, 52, 56, 57], green: [57, 57, 57, 57], yellow: [1, 0, 0, 0], blue: [57, 57, 51, 55] };
  const original = JSON.stringify(state);
  browser.api.setState(state, room.players[1].sessionId);
  browser.api.renderPlaying();
  const badges = browser.get('playerBadges').children;
  assert.equal(badges.length, 4);
  assert.deepEqual(badges.map(badge => descendants(badge, 'is-home').length), [1, 4, 0, 2]);
  assert.ok(badges.every(badge => descendants(badge, 'home-dot').length === 4));
  assert.equal(descendants(browser.get('playerBadges'), 'turn-crown').length, 1);
  assert.equal(badges[2].getAttribute('aria-current'), 'true');
  assert.match(badges[2].getAttribute('aria-label'), /current turn/);
  assert.match(badges[0].getAttribute('aria-label'), /1 of 4 pieces home/);
  assert.match(badges[1].getAttribute('aria-label'), /you/);
  assert.equal(descendants(badges[1], 'badge-you').length, 1);
  const name = descendants(badges[0], 'badge-name')[0];
  assert.equal(name.textContent, '<img src=x>');
  assert.equal(name.innerHTML, '');
  assert.equal(JSON.stringify(state), original);
  assert.deepEqual(browser.sent, []);

  state.phase = 'finished';
  state.winner = 'red';
  browser.api.renderFinished();
  assert.equal(descendants(browser.get('finishedPlayerBadges'), 'turn-crown').length, 0);
  assert.equal(descendants(browser.get('finishedPlayerBadges').children[0], 'is-home').length, 1);
  browser.api.setState(state, 'spectator');
  browser.api.renderPlayerBadges('finishedPlayerBadges');
  assert.equal(descendants(browser.get('finishedPlayerBadges'), 'badge-you').length, 0);
});

function captureStates() {
  const room = table(2, 'quick-clash');
  const before = room.host.state;
  before.tokens = { red: [7, 0, 0, 0], green: [48, 0, 0, 0] };
  const after = structuredClone(before);
  after.tokens.red[0] = 9;
  after.tokens.green[0] = 0;
  after.lastCapture = { by: 'red', victim: 'green', tokenIdx: 0, pathIdx: 8 };
  return { before, after, sessionId: room.host.sessionId };
}

test('fresh captures show a non-blocking poof/bubble once, do not extend on rebroadcast, and leave moves unchanged', () => {
  const browser = client();
  const { before, after, sessionId } = captureStates();
  browser.api.setState(before, sessionId);
  const original = JSON.stringify(after);
  browser.receive('state', after);
  assert.equal(browser.get('captureBanner').style.display, 'flex');
  assert.match(browser.get('captureMessage').textContent, /Host sent Guest 1's piece back to base/);
  assert.match(browser.get('captureAnnouncement').textContent, /^Gotcha! Host sent Guest 1's piece back to base/);
  assert.equal(browser.get('diceBtn').disabled, false);
  assert.equal(browser.api.captureActive, true);
  browser.frame();
  assert.ok(browser.texts.includes('Gotcha!'));
  const bubble = browser.textCalls.find(call => call.text === 'Gotcha!');
  assert.ok(bubble.args.every(coordinate => coordinate > 0 && coordinate < 400));
  browser.tick(1100);
  browser.receive('state', structuredClone(after));
  browser.texts.length = 0;
  browser.frame();
  assert.ok(browser.texts.includes('Gotcha!'), 'the bubble stays readable well after the initial poof');
  assert.equal(browser.api.captureActive, true);
  browser.texts.length = 0;
  browser.frame(400);
  assert.equal(browser.api.captureActive, false);
  assert.ok(!browser.texts.includes('Gotcha!'));
  assert.equal(browser.get('captureBanner').style.display, 'flex', 'the named banner remains after the bubble fades');
  browser.tick(1500);
  assert.equal(browser.get('captureBanner').style.display, 'none');
  assert.equal(JSON.stringify(after), original);
  assert.deepEqual(browser.sent, []);

  const nextApproach = structuredClone(before);
  browser.receive('state', nextApproach);
  browser.receive('state', structuredClone(after));
  assert.equal(browser.get('captureBanner').style.display, 'flex', 'another capture on the same square still celebrates');
  browser.receive('state', { phase: 'idle' });
  assert.equal(browser.get('captureBanner').style.display, 'none');
  assert.equal(browser.get('captureMessage').textContent, '');
  assert.equal(browser.get('captureAnnouncement').textContent, '');
  assert.equal(browser.api.captureActive, false);
});

test('initial snapshots do not replay captures; reduced motion keeps the readable announcement without canvas effects', () => {
  const { before, after, sessionId } = captureStates();
  const reconnect = client();
  reconnect.receive('state', structuredClone(after));
  assert.equal(reconnect.api.captureActive, false);
  assert.notEqual(reconnect.get('captureBanner').style.display, 'flex');
  const reduced = client({ reducedMotion: true });
  reduced.api.setState(before, sessionId);
  reduced.receive('state', after);
  assert.equal(reduced.get('captureBanner').style.display, 'flex');
  assert.match(reduced.get('captureAnnouncement').textContent, /Gotcha!/);
  assert.equal(reduced.api.captureActive, false);
  reduced.frame();
  assert.ok(!reduced.texts.includes('Gotcha!'));
  reduced.tick(2000);
  assert.equal(reduced.get('captureBanner').style.display, 'flex');
  reduced.tick(1000);
  assert.equal(reduced.get('captureBanner').style.display, 'none');
});

test('commentary survives dice delays, does not replay on rerender, and shows the winning play on the finished screen', () => {
  const browser = client();
  const room = table(2, 'quick-clash');
  const state = room.host.state;
  const message = "<img src=x>: 3/4 home - just one piece left!";
  browser.api.setState(state, room.host.sessionId);
  browser.api.setDiceAnimating(true);
  browser.receive('state', { ...state, commentary: message, commentaryId: 1 });
  assert.notEqual(browser.get('commentaryToast').style.display, 'block');
  browser.receive('state', { ...state, commentary: null, commentaryId: 1 });
  browser.api.setDiceAnimating(false);
  browser.tick(100);
  assert.equal(browser.get('commentaryToast').textContent, message, 'delayed display retains the original event, not mutable state');
  assert.equal(browser.get('commentaryToast').innerHTML, '');
  browser.tick(1000);
  browser.receive('state', { ...state, commentary: message, commentaryId: 1 });
  browser.tick(2500);
  assert.equal(browser.get('commentaryToast').style.display, 'none', 'rebroadcast must not extend display');
  browser.receive('state', { ...state, commentary: message, commentaryId: 2 });
  assert.equal(browser.get('commentaryToast').style.display, 'block', 'a new event with identical text is not lost');
  browser.receive('state', { ...state, phase: 'finished', winner: 'red', commentary: 'Host: All 4 pieces home!', commentaryId: 3 });
  assert.equal(browser.get('finishedCommentaryToast').textContent, 'Host: All 4 pieces home!');
  assert.equal(browser.get('finishedCommentaryToast').style.display, 'block');
  assert.equal(browser.get('commentaryToast').style.display, 'none');
  browser.receive('state', { phase: 'idle' });
  browser.tick(5000);
  assert.equal(browser.get('finishedCommentaryToast').style.display, 'none');
  browser.api.setDiceAnimating(true);
  browser.receive('state', { ...state, commentary: message, commentaryId: 1 });
  browser.receive('state', { phase: 'idle' });
  browser.api.setDiceAnimating(false);
  browser.tick(100);
  assert.equal(browser.get('commentaryToast').style.display, 'none', 'reset cancels pending messages');
  assert.deepEqual(browser.sent, []);
});
