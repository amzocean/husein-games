'use strict';

const crypto = require('crypto');
const fs = require('fs');
const { CaboGame, makeAlbum, MATCH_MODES, matchRules } = require('./game');
const cardPhotos = require('../../public/photo-cabo/photos/manifest.json');
const { readTilesManifest, resolveAllowedPhoto } = require('../shared/tilesPhotos');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DISCONNECT_GRACE = 15 * 60 * 1000;
const IDLE_TIMEOUT = 15 * 60 * 1000;

function attach(namespace, options = {}) {
  const rooms = new Map();
  const now = options.now || Date.now;
  const grace = options.grace || DISCONNECT_GRACE;
  const idleTimeout = options.idleTimeout || IDLE_TIMEOUT;
  const iceServers = options.iceServers || JSON.parse(process.env.PHOTO_CABO_ICE_SERVERS ||
    '[{"urls":"stun:stun.l.google.com:19302"}]');
  if (!Array.isArray(iceServers)) throw new Error('PHOTO_CABO_ICE_SERVERS must be a JSON array.');
  const manifest = options.photos || readTilesManifest();
  const photos = options.photos || manifest.filter(name => {
    try { return fs.existsSync(resolveAllowedPhoto(name, manifest)); } catch { return false; }
  });
  if (new Set(photos).size < 14) throw new Error('Photo Cabo needs at least 14 manifest-listed photos.');
  const photoUrl = name => cardPhotos[name] ? `/photo-cabo/photos/${cardPhotos[name]}` : `/tiles/photos/${name}`;

  function tableStatus() {
    const room = rooms.values().next().value;
    return {
      status: !room ? 'empty' : room.game ? 'playing' : room.players[1] ? 'full' : 'waiting',
      host: room?.players[0]?.name || null,
    };
  }

  function publishTable() {
    namespace.emit('table', tableStatus());
  }

  function publish(room) {
    for (let seat = 0; seat < 2; seat++) {
      const player = room.players[seat];
      if (!player?.socketId) continue;
      namespace.to(player.socketId).emit('state', {
        room: {
          code: room.code, you: seat, host: seat === 0,
          matchMode: room.matchMode,
          matchOptions: room.game ? [] : Object.entries(MATCH_MODES).map(([mode, rules]) => ({ mode, ...rules })),
          players: room.players.map(item => item ? { name: item.name, connected: Boolean(item.socketId) } : null),
        },
        album: room.game ? [] : room.album.map(photoUrl),
        game: room.game ? room.game.view(seat) : null,
      });
    }
  }

  function closeRoom(room, message) {
    rooms.delete(room.code);
    for (const player of room.players) {
      const socket = player?.socketId && namespace.sockets.get(player.socketId);
      if (socket) {
        delete socket.data.cabo;
        socket.emit('room-closed', { message });
      }
    }
    publishTable();
  }

  function clean() {
    for (const room of rooms.values()) {
      if (now() - room.lastActivity >= idleTimeout) {
        closeRoom(room, 'The table reset after 15 minutes without a move. Start a fresh little match together.');
      } else if (room.players.some(player => player && !player.socketId && now() - player.disconnectedAt >= grace)) {
        closeRoom(room, 'This table expired after 15 minutes offline. Make a fresh little table.');
      }
    }
  }

  const timer = setInterval(clean, options.cleanupInterval || 30000);
  timer.unref();
  namespace.server?.httpServer?.once('close', () => clearInterval(timer));

  function playerName(value) {
    if (typeof value !== 'string') throw new Error('Tell us your name first.');
    const name = value.trim().replace(/\s+/g, ' ');
    if (!name || name.length > 24) throw new Error('Use a name between 1 and 24 characters.');
    return name;
  }

  function roomCode(value) {
    if (typeof value !== 'string') throw new Error('Your saved table is no longer available.');
    const code = value.trim().toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) throw new Error('Your saved table is no longer available.');
    return code;
  }

  function newPlayer(name, socket) {
    return {
      name, socketId: socket.id, token: crypto.randomBytes(24).toString('base64url'),
      disconnectedAt: null, actions: new Set(),
    };
  }

  function membership(socket) {
    const member = socket.data.cabo;
    const room = member && rooms.get(member.code);
    const player = room?.players[member.seat];
    if (!player || player.socketId !== socket.id) throw new Error('Reconnect to your table first.');
    return { room, player, seat: member.seat };
  }

  function stopCamera(room, seat) {
    const player = room.players[seat];
    if (!player?.cameraSession) return;
    const other = room.players[1 - seat];
    if (other?.socketId) namespace.to(other.socketId).emit('camera', {
      type: 'stopped', session: player.cameraSession,
    });
    delete player.cameraSession;
    delete player.cameraEnabled;
  }

  namespace.on('connection', socket => {
    clean();
    socket.emit('table', tableStatus());
    let windowStart = now();
    let requests = 0;
    function handle(event, action) {
      socket.on(event, (payload, acknowledge) => {
        const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
        try {
          if (now() - windowStart >= 1000) { windowStart = now(); requests = 0; }
          if (++requests > 30) throw new Error('One little moment. Try again in a second.');
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid request.');
          clean();
          const result = action(payload);
          reply({ ok: true, ...result });
        } catch (error) {
          reply({ ok: false, error: error.message || 'That move could not be completed.' });
        }
      });
    }

    handle('create', payload => {
      if (socket.data.cabo) throw new Error('Leave your current table before creating another.');
      if (rooms.size) throw new Error('A table already exists. Join it when a chair is free.');
      const name = playerName(payload.name);
      let code;
      do { code = Array.from({ length: 6 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join(''); }
      while (rooms.has(code));
      const player = newPlayer(name, socket);
      const room = { code, players: [player, null], game: null, lastActivity: now(),
        album: makeAlbum(photos, options.gameOptions?.random), matchMode: 'points-100' };
      rooms.set(code, room);
      socket.data.cabo = { code, seat: 0 };
      publish(room);
      publishTable();
      return { code, token: player.token, name };
    });

    handle('join', payload => {
      if (socket.data.cabo) throw new Error('Leave your current table before joining another.');
      const room = rooms.values().next().value;
      if (!room) throw new Error('No table is open yet. Make one for the two of you.');
      if (room.players[1] || room.game) throw new Error('That table already has two players. Reconnect from your original browser.');
      const name = playerName(payload.name);
      const player = newPlayer(name, socket);
      room.players[1] = player;
      room.lastActivity = now();
      socket.data.cabo = { code: room.code, seat: 1 };
      publish(room);
      publishTable();
      return { code: room.code, token: player.token, name };
    });

    handle('resume', payload => {
      const code = roomCode(payload.code);
      const room = rooms.get(code);
      if (!room || typeof payload.token !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(payload.token)) {
        throw new Error('Your saved table is no longer available.');
      }
      const seat = room.players.findIndex(player => player &&
        crypto.timingSafeEqual(Buffer.from(player.token), Buffer.from(payload.token)));
      if (seat === -1) throw new Error('Your saved table is no longer available.');
      if (socket.data.cabo && (socket.data.cabo.code !== code || socket.data.cabo.seat !== seat)) {
        throw new Error('You are already at another table.');
      }
      const player = room.players[seat];
      const previous = player.socketId && namespace.sockets.get(player.socketId);
      if (previous !== socket) stopCamera(room, seat);
      player.socketId = socket.id;
      player.disconnectedAt = null;
      socket.data.cabo = { code, seat };
      if (previous && previous !== socket) {
        delete previous.data.cabo;
        previous.emit('session-replaced', { message: 'Your seat was opened in another tab.' });
        previous.disconnect();
      }
      publish(room);
      return { code, token: player.token, name: player.name };
    });

    handle('configure', payload => {
      const { room, seat } = membership(socket);
      if (seat !== 0 || room.game) throw new Error('Only the host can choose the match type before dealing.');
      matchRules(payload.matchMode);
      if (room.matchMode !== payload.matchMode) {
        room.matchMode = payload.matchMode;
        room.lastActivity = now();
      }
      publish(room);
    });

    handle('start', () => {
      const { room, seat } = membership(socket);
      if (seat !== 0 || room.game) throw new Error('Only the host can start a waiting table.');
      if (!room.players.every(player => player?.socketId)) throw new Error('Both players need to be here.');
      room.game = new CaboGame(room.players.map(player => player.name), photos,
        { ...options.gameOptions, album: room.album, photoUrl, matchMode: room.matchMode });
      room.lastActivity = now();
      publish(room);
      publishTable();
    });

    handle('action', payload => {
      const { room, player, seat } = membership(socket);
      const game = room.game;
      if (!game) throw new Error('The game has not started yet.');
      if (!room.players.every(item => item?.socketId)) throw new Error('Your partner is reconnecting. Your cards are safe.');
      if (typeof payload.id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(payload.id)) throw new Error('Invalid move identifier.');
      if (player.actions.has(payload.id)) { publish(room); return; }
      if (payload.roundId !== game.roundId || payload.turnNumber !== game.turnNumber) {
        throw new Error('The table has moved on. Choose your move again.');
      }
      game.act(seat, payload.action);
      room.lastActivity = now();
      player.actions.add(payload.id);
      if (player.actions.size > 200) player.actions.delete(player.actions.values().next().value);
      publish(room);
    });

    handle('camera', payload => {
      const { room, player, seat } = membership(socket);
      const other = room.players[1 - seat];
      if (!room.game || !other?.socketId) throw new Error('Both players must be at the game table.');
      if (typeof payload.session !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(payload.session)) {
        throw new Error('Invalid camera session.');
      }
      if (payload.type === 'ready') {
        if (typeof payload.enabled !== 'boolean') throw new Error('Invalid camera status.');
        if (player.cameraSession !== payload.session) stopCamera(room, seat);
        player.cameraSession = payload.session;
        player.cameraEnabled = payload.enabled;
        namespace.to(other.socketId).emit('camera', {
          type: 'ready', session: player.cameraSession, enabled: player.cameraEnabled,
        });
        return { iceServers, peer: other.cameraSession
          ? { session: other.cameraSession, enabled: other.cameraEnabled } : null };
      }
      if (player.cameraSession !== payload.session) throw new Error('That camera session has ended.');
      if (payload.type === 'stop') { stopCamera(room, seat); return; }
      if (payload.type === 'status') {
        if (typeof payload.enabled !== 'boolean') throw new Error('Invalid camera status.');
        player.cameraEnabled = payload.enabled;
        namespace.to(other.socketId).emit('camera', {
          type: 'status', session: player.cameraSession, enabled: player.cameraEnabled,
        });
        return;
      }
      if (!other.cameraSession || payload.peerSession !== other.cameraSession) throw new Error('Your partner camera has changed.');
      let signal;
      if (payload.type === 'description') {
        const description = payload.description;
        if (!description || description.type !== (seat === 0 ? 'offer' : 'answer') ||
            typeof description.sdp !== 'string' || description.sdp.length > 32768 || !description.sdp.startsWith('v=0')) {
          throw new Error('Invalid video description.');
        }
        signal = { description: { type: description.type, sdp: description.sdp } };
      } else if (payload.type === 'candidate') {
        const candidate = payload.candidate;
        if (!candidate || typeof candidate.candidate !== 'string' || candidate.candidate.length > 4096 ||
            !(candidate.sdpMid == null || typeof candidate.sdpMid === 'string' && candidate.sdpMid.length <= 128) ||
            !(candidate.sdpMLineIndex == null || Number.isInteger(candidate.sdpMLineIndex) && candidate.sdpMLineIndex >= 0 && candidate.sdpMLineIndex < 8) ||
            !(candidate.usernameFragment == null || typeof candidate.usernameFragment === 'string' && candidate.usernameFragment.length <= 256)) {
          throw new Error('Invalid video candidate.');
        }
        signal = { candidate: { candidate: candidate.candidate, sdpMid: candidate.sdpMid ?? null,
          sdpMLineIndex: candidate.sdpMLineIndex ?? null, usernameFragment: candidate.usernameFragment ?? null } };
      } else throw new Error('Invalid camera message.');
      namespace.to(other.socketId).emit('camera', {
        type: payload.type, session: player.cameraSession, peerSession: other.cameraSession, ...signal,
      });
    });

    handle('leave', () => {
      const { room, seat } = membership(socket);
      delete socket.data.cabo;
      if (seat === 1 && !room.game) {
        room.players[1] = null;
        room.lastActivity = now();
        publish(room);
        publishTable();
      } else closeRoom(room, 'The table was closed. A fresh little table is ready whenever you are.');
    });

    socket.on('disconnect', () => {
      const member = socket.data.cabo;
      const room = member && rooms.get(member.code);
      const player = room?.players[member.seat];
      if (!player || player.socketId !== socket.id) return;
      stopCamera(room, member.seat);
      player.socketId = null;
      player.disconnectedAt = now();
      publish(room);
    });
  });

  return { rooms, clean, close: () => clearInterval(timer) };
}

module.exports = { attach };
