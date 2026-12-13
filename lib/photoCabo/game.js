'use strict';

const crypto = require('crypto');

const MATCH_MODES = Object.freeze({
  'points-100': { label: '100 points', pointLimit: 100, roundLimit: null, resetAt100: true,
    description: 'Ends above 100 points. Exactly 100 resets to 50, once per player.' },
  'points-50': { label: '50 points', pointLimit: 50, roundLimit: null, resetAt100: false,
    description: 'Ends above 50 points. No score resets.' },
  'rounds-10': { label: '10 rounds', pointLimit: null, roundLimit: 10, resetAt100: false,
    description: 'Play 10 rounds. Lowest cumulative score wins. No score resets.' },
  'rounds-5': { label: '5 rounds', pointLimit: null, roundLimit: 5, resetAt100: false,
    description: 'Play 5 rounds. Lowest cumulative score wins. No score resets.' },
  unlimited: { label: 'No limit', pointLimit: null, roundLimit: null, resetAt100: false,
    description: 'Keep playing rounds until you leave. No points cap or score resets.' },
});

function matchRules(mode) {
  requireRule(typeof mode === 'string' && Object.hasOwn(MATCH_MODES, mode), 'Choose a valid match type.');
  return MATCH_MODES[mode];
}

function abilityFor(value) {
  if (value === 7 || value === 8) return 'peek';
  if (value === 9 || value === 10) return 'spy';
  if (value === 11 || value === 12) return 'swap';
  return null;
}

function makeDeck() {
  return Array.from({ length: 14 }, (_, value) =>
    Array.from({ length: value === 0 || value === 13 ? 2 : 4 }, () => ({ value, faceUp: false }))
  ).flat();
}

function shuffled(items, random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeAlbum(photos, random = max => crypto.randomInt(max)) {
  return shuffled([...new Set(photos)], random).slice(0, 14);
}

function requireRule(condition, message) {
  if (!condition) throw new Error(message);
}

function cardFace(card) {
  return { value: card.value, ability: abilityFor(card.value) };
}

function tableSlot(seat, slot) {
  return { seat, id: slot.id, position: slot.position };
}

class CaboGame {
  constructor(names, photos, options = {}) {
    requireRule(names.length === 2, 'Photo Cabo needs two players.');
    requireRule(new Set(photos).size >= 14, 'At least 14 photos are needed.');
    this.names = names.slice();
    this.photos = [...new Set(photos)];
    this.random = options.random || (max => crypto.randomInt(max));
    this.photoUrl = options.photoUrl || (name => `/tiles/photos/${name}`);
    this.matchMode = options.matchMode ?? 'points-100';
    matchRules(this.matchMode);
    this.newMatch(options.album);
  }

  newMatch(album) {
    if (album) requireRule(Array.isArray(album) && album.length === 14 && new Set(album).size === 14 &&
      album.every(name => this.photos.includes(name)), 'Invalid prepared photo album.');
    this.scores = [0, 0];
    this.resetUsed = [false, false];
    this.history = [];
    this.winners = [];
    this.round = 0;
    this.starter = this.random(2);
    this.album = album ? album.slice() : makeAlbum(this.photos, this.random);
    this.nextAlbum = null;
    this.startRound();
  }

  slot(card, position) {
    return { id: crypto.randomUUID(), position, card };
  }

  recordMove(kind, seat, details = {}) {
    this.tableMoves.push({ id: ++this.moveNumber, kind, seat, ...details });
    if (this.tableMoves.length > 16) this.tableMoves.shift();
  }

  nextPosition(seat) {
    return Math.max(0, ...this.hands[seat].map(slot => slot.position)) + 1;
  }

  startRound() {
    this.round++;
    this.roundId = crypto.randomUUID();
    this.tableMoves = [];
    this.moveNumber = 0;
    this.deck = shuffled(makeDeck(), this.random);
    this.hands = [[], []];
    for (let i = 0; i < 4; i++) {
      for (let seat = 0; seat < 2; seat++) this.hands[seat].push(this.slot(this.deck.pop(), i + 1));
    }
    this.discard = [this.deck.pop()];
    this.discard[0].faceUp = true;
    this.initialPeeks = [[], []];
    this.openingPeeks = [[], []];
    this.ready = [false, false];
    this.nextReady = [false, false];
    this.phase = 'peek';
    this.turn = this.starter;
    this.turnNumber = 0;
    this.caller = null;
    this.drawn = null;
    this.drawSource = null;
    this.power = null;
    this.reveal = null;
    this.result = null;
    this.event = 'Two private peeks, then keep them guessing.';
  }

  findSlot(seat, id) {
    const slot = this.hands[seat].find(item => item.id === id);
    requireRule(slot, 'That card is no longer on the table.');
    return slot;
  }

  finishTurn(message) {
    this.drawn = null;
    this.drawSource = null;
    this.power = null;
    this.reveal = null;
    this.event = message;
    if (this.caller !== null || this.deck.length === 0) {
      this.endRound(this.caller !== null ? 'cabo' : 'deck');
    } else {
      this.turn = 1 - this.turn;
      this.turnNumber++;
      this.phase = 'turn';
    }
  }

  endRound(reason) {
    const rules = matchRules(this.matchMode);
    const sums = this.hands.map(hand => hand.reduce((sum, slot) => sum + slot.card.value, 0));
    const moonshot = this.hands.findIndex(hand =>
      hand.length === 4 && hand.filter(slot => slot.card.value === 12).length === 2 &&
      hand.filter(slot => slot.card.value === 13).length === 2
    );
    const points = sums.slice();
    let successfulCall = null;
    if (moonshot !== -1) {
      points[moonshot] = 0;
      points[1 - moonshot] = 50;
      reason = 'moonshot';
    } else if (this.caller !== null) {
      successfulCall = sums[this.caller] <= sums[1 - this.caller];
      points[this.caller] = successfulCall ? 0 : sums[this.caller] + 10;
    }
    const reset = [false, false];
    this.scores = this.scores.map((score, seat) => {
      const next = score + points[seat];
      if (rules.resetAt100 && next === 100 && !this.resetUsed[seat]) {
        this.resetUsed[seat] = true;
        reset[seat] = true;
        return 50;
      }
      return next;
    });
    this.result = {
      round: this.round, reason, caller: this.caller, successfulCall, moonshot,
      sums, points, totals: this.scores.slice(), reset,
    };
    this.history.push(this.result);
    const finished = (rules.pointLimit !== null && this.scores.some(score => score > rules.pointLimit)) ||
      (rules.roundLimit !== null && this.round >= rules.roundLimit);
    this.phase = finished ? 'finished' : 'round-end';
    if (this.phase === 'finished') {
      this.nextAlbum = makeAlbum(this.photos, this.random);
      const low = Math.min(...this.scores);
      this.winners = [0, 1].filter(seat => this.scores[seat] === low);
      if (this.winners.length === 2 && points[0] !== points[1]) {
        this.winners = [points[0] < points[1] ? 0 : 1];
      }
    }
    this.nextReady = [false, false];
    this.event = reason === 'moonshot'
      ? `${this.names[moonshot]} made a moonshot! Two 12s and two 13s.`
      : reason === 'deck' ? 'The draw pile is empty. Time for the big reveal!'
        : successfulCall ? `${this.names[this.caller]} called it beautifully!`
          : `A brave Cabo call, but ${this.names[1 - this.caller]} had the smaller hand.`;
  }

  act(seat, action) {
    requireRule(seat === 0 || seat === 1, 'Join a seat first.');
    requireRule(action && typeof action.type === 'string', 'Choose an action.');
    const type = action.type;
    if (this.phase === 'peek') {
      requireRule(!this.ready[seat], 'Your cards are tucked away. Waiting for your partner.');
      if (type === 'initial-peek') {
        const slot = this.findSlot(seat, action.slot);
        requireRule(this.initialPeeks[seat].length < 2, 'You can peek at two cards.');
        requireRule(!this.initialPeeks[seat].includes(slot.id), 'You already peeked at that card.');
        this.initialPeeks[seat].push(slot.id);
        const target = tableSlot(seat, slot);
        this.openingPeeks[seat].push(target);
        this.recordMove('inspect', seat, { power: 'opening', target });
      } else {
        requireRule(type === 'ready', 'First, peek at two of your own cards.');
        requireRule(this.initialPeeks[seat].length === 2, 'Peek at exactly two cards before you are ready.');
        this.ready[seat] = true;
        if (this.ready.every(Boolean)) {
          this.phase = 'turn';
          this.event = `${this.names[this.turn]} goes first. Small numbers, big secrets.`;
        }
      }
      return;
    }
    if (this.phase === 'round-end' || this.phase === 'finished') {
      requireRule(type === 'next', 'The round is over.');
      requireRule(!this.nextReady[seat], 'Waiting for your partner to be ready.');
      this.nextReady[seat] = true;
      if (this.nextReady.every(Boolean)) {
        if (this.phase === 'finished') this.newMatch(this.nextAlbum);
        else {
          const points = this.result.points;
          this.starter = points[0] === points[1] ? 1 - this.starter : points[0] < points[1] ? 0 : 1;
          this.startRound();
        }
      }
      return;
    }
    requireRule(seat === this.turn, 'It is your partner\'s turn.');
    if (this.phase === 'turn') {
      if (type === 'cabo') {
        requireRule(this.caller === null, 'Cabo has already been called.');
        this.caller = seat;
        this.turn = 1 - seat;
        this.turnNumber++;
        this.event = `${this.names[seat]} called Cabo! ${this.names[this.turn]} gets one last turn.`;
        this.recordMove('cabo', seat);
      } else {
        requireRule(type === 'draw', 'Draw a card or call Cabo.');
        requireRule(action.source === 'deck' || action.source === 'discard', 'Choose a pile.');
        const pile = action.source === 'deck' ? this.deck : this.discard;
        requireRule(pile.length > 0, 'That pile is empty.');
        this.drawn = pile.pop();
        this.drawSource = action.source;
        this.phase = 'drawn';
        this.event = action.source === 'deck'
          ? `${this.names[seat]} drew a mystery card.` : `${this.names[seat]} picked up the discard.`;
        this.recordMove('draw', seat, {
          source: action.source, face: action.source === 'discard' ? cardFace(this.drawn) : null,
        });
      }
      return;
    }
    if (this.phase === 'drawn') {
      if (type === 'exchange') {
        requireRule(Array.isArray(action.slots) && action.slots.length > 0 &&
          action.slots.length <= this.hands[seat].length, 'Select cards from your own hand.');
        requireRule(new Set(action.slots).size === action.slots.length, 'Choose each card only once.');
        const selected = action.slots.map(id => this.findSlot(seat, id));
        const matches = selected.every(slot => slot.card.value === selected[0].card.value);
        this.drawn.faceUp = this.drawSource === 'discard';
        const source = this.drawSource;
        // All selected cards become public, including a failed group's cards.
        const outgoing = this.hands[seat].filter(slot => action.slots.includes(slot.id))
          .map(slot => ({ ...tableSlot(seat, slot), face: cardFace(slot.card) }));
        const arrivals = [];
        if (matches) {
          const ids = new Set(action.slots);
          const first = this.hands[seat].find(slot => ids.has(slot.id));
          for (const slot of this.hands[seat]) {
            if (ids.has(slot.id)) {
              slot.card.faceUp = true;
              this.discard.push(slot.card);
            }
          }
          this.hands[seat] = this.hands[seat].filter(slot => !ids.has(slot.id) || slot === first);
          first.card = this.drawn;
          arrivals.push({ ...tableSlot(seat, first), source, face: first.card.faceUp ? cardFace(first.card) : null });
          this.recordMove('exchange', seat, { source, outcome: 'match', outgoing, arrivals });
          this.finishTurn(selected.length > 1
            ? `${this.names[seat]} matched ${selected.length} cards. A little less to remember!`
            : `${this.names[seat]} swapped a card into their hand.`);
        } else {
          for (const slot of selected) slot.card.faceUp = true;
          const incoming = this.slot(this.drawn, this.nextPosition(seat));
          this.hands[seat].push(incoming);
          arrivals.push({ ...tableSlot(seat, incoming), source, face: incoming.card.faceUp ? cardFace(incoming.card) : null });
          if (selected.length >= 3 && this.deck.length) {
            const penalty = this.slot(this.deck.pop(), this.nextPosition(seat));
            this.hands[seat].push(penalty);
            arrivals.push({ ...tableSlot(seat, penalty), source: 'deck', face: null, penalty: true });
          }
          this.recordMove('exchange', seat, { source, outcome: 'miss', outgoing, arrivals });
          this.finishTurn(`${this.names[seat]}'s cards did not match. The revealed cards stay face up, and the hand grows.`);
        }
      } else {
        requireRule(this.drawSource === 'deck', 'A discard-pile card must be exchanged into your hand.');
        requireRule(type === 'discard' || type === 'power', 'Exchange the card, discard it, or use its power.');
        const power = abilityFor(this.drawn.value);
        requireRule(type !== 'power' || power, 'That card has no special power.');
        this.drawn.faceUp = true;
        this.discard.push(this.drawn);
        this.recordMove('discard', seat, { source: 'deck', face: cardFace(this.drawn), power: type === 'power' ? power : null });
        if (type === 'power') {
          this.power = power;
          this.phase = 'power';
          this.drawn = null;
          this.drawSource = null;
          this.event = `${this.names[seat]} is using ${power === 'peek' ? 'Peek' : power === 'spy' ? 'Spy' : 'Swap'}.`;
        } else this.finishTurn(`${this.names[seat]} let that one go.`);
      }
      return;
    }
    requireRule(this.phase === 'power', 'That action is not available.');
    if (type === 'done') {
      this.finishTurn(`${this.names[seat]} finished their little trick.`);
    } else if (this.power === 'swap') {
      requireRule(type === 'swap', 'Choose one card from each hand.');
      const own = this.findSlot(seat, action.own);
      const other = this.findSlot(1 - seat, action.other);
      const cards = [
        { from: tableSlot(seat, own), to: tableSlot(1 - seat, other), face: own.card.faceUp ? cardFace(own.card) : null },
        { from: tableSlot(1 - seat, other), to: tableSlot(seat, own), face: other.card.faceUp ? cardFace(other.card) : null },
      ];
      [own.card, other.card] = [other.card, own.card];
      this.recordMove('swap', seat, { cards });
      this.finishTurn(`${this.names[seat]} made a little switcheroo!`);
    } else {
      requireRule(type === 'reveal' && !this.reveal, 'You can look at only one card.');
      const target = this.power === 'peek' ? seat : 1 - seat;
      const slot = this.findSlot(target, action.slot);
      this.reveal = { seat: target, slot: slot.id, value: slot.card.value };
      this.recordMove('inspect', seat, { power: this.power, target: tableSlot(target, slot) });
    }
  }

  view(seat) {
    const ended = this.phase === 'round-end' || this.phase === 'finished';
    return {
      round: this.round, roundId: this.roundId, turn: this.turn, turnNumber: this.turnNumber,
      match: { mode: this.matchMode, ...matchRules(this.matchMode) },
      phase: this.phase, scores: this.scores.slice(), resetUsed: this.resetUsed.slice(),
      starter: this.starter, caller: this.caller, ready: this.ready.slice(), nextReady: this.nextReady.slice(),
      album: this.album.map(name => this.photoUrl(name)),
      nextAlbum: this.nextAlbum ? this.nextAlbum.map(name => this.photoUrl(name)) : [],
      hands: this.hands.map((hand, owner) => hand.map(slot => {
        const initial = this.phase === 'peek' && owner === seat && !this.ready[seat] && this.initialPeeks[seat].includes(slot.id);
        const privatePeek = this.phase === 'power' && this.turn === seat && this.reveal?.slot === slot.id;
        return {
          id: slot.id, position: slot.position, public: slot.card.faceUp,
          face: ended || slot.card.faceUp || initial || privatePeek ? cardFace(slot.card) : null,
        };
      })),
      initialPeeks: this.initialPeeks[seat].slice(),
      openingPeeks: structuredClone(this.openingPeeks),
      deckCount: this.deck.length,
      discard: this.discard.length ? cardFace(this.discard[this.discard.length - 1]) : null,
      drawn: this.drawn && (seat === this.turn || this.drawSource === 'discard') ? cardFace(this.drawn) : null,
      hasDrawn: Boolean(this.drawn), drawSource: this.drawSource,
      power: this.power, hasReveal: Boolean(this.reveal),
      reveal: this.turn === seat && this.reveal ? { ...this.reveal } : null,
      event: this.event, result: this.result ? structuredClone(this.result) : null,
      tableMoves: structuredClone(this.tableMoves),
      history: structuredClone(this.history), winners: this.winners.slice(),
    };
  }
}

module.exports = { CaboGame, makeDeck, makeAlbum, abilityFor, MATCH_MODES, matchRules };
