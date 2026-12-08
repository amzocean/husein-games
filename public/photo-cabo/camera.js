export function createCamera(socket) {
  const $ = id => document.getElementById(id);
  const supported = Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection);
  let active = false, seat = 0, partner = 'Your partner';
  let stream = null, remote = null, peer = null, sender = null;
  let session = null, peerSession = null, starting = null;
  let iceServers = [], candidates = [], pendingSignals = [];
  let remoteEnabled = false, collapsed = false, acquiring = false, generation = 0;
  let message = '';
  let connectionTimer = null;

  function render() {
    $('camera-toggle').disabled = !active || !supported;
    $('camera-toggle').textContent = acquiring ? 'Cancel camera' : stream ? 'Turn camera off' : 'Turn camera on';
    $('camera-toggle').setAttribute('aria-pressed', String(Boolean(stream)));
    $('camera-collapse').hidden = !remoteEnabled;
    $('camera-collapse').textContent = collapsed ? 'Show video' : 'Hide video';
    $('camera-collapse').setAttribute('aria-expanded', String(!collapsed));
    $('partner-camera').hidden = !remoteEnabled || collapsed;
    $('camera-name').textContent = partner;
    $('camera-expand').setAttribute('aria-label', `Expand ${partner}'s video`);
    $('camera-placeholder').hidden = Boolean(remote && peer?.connectionState === 'connected');
    $('camera-placeholder').textContent = 'Connecting...';
    $('camera-status').textContent = !supported ? 'Camera needs HTTPS and a supported browser.' :
      message || (stream ? 'Your camera is on. Video only; no recording.' :
        remoteEnabled ? 'Your camera is off. Video only; no recording.' : 'Optional video only. Your camera is off.');
    $('camera-self').hidden = !stream;
    if (!remoteEnabled && $('camera-dialog').open) $('camera-dialog').close();
  }

  function send(type, extra = {}) {
    const current = session;
    return new Promise((resolve, reject) => {
      socket.timeout(10000).emit('camera', { type, session: current, ...extra }, (error, reply) => {
        if (current !== session) return resolve(null);
        if (error || !reply?.ok) return reject(new Error(reply?.error || 'Video could not connect. The game is still ready.'));
        resolve(reply);
      });
    });
  }

  function showError(text) {
    message = text;
    render();
  }

  function closePeer() {
    clearTimeout(connectionTimer);
    connectionTimer = null;
    if (peer) {
      peer.onicecandidate = peer.ontrack = peer.onconnectionstatechange = null;
      peer.close();
    }
    peer = sender = remote = null;
    candidates = [];
    $('camera-remote').srcObject = $('camera-large').srcObject = null;
  }

  function stopLocal() {
    acquiring = false;
    generation++;
    stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    stream = null;
    $('camera-self').srcObject = null;
    if (sender) void sender.replaceTrack(null).catch(() => {});
  }

  function stop(notify = true) {
    if (notify && session && socket.connected) void send('stop').catch(() => {});
    session = peerSession = null;
    starting = null;
    pendingSignals = [];
    stopLocal();
    closePeer();
    remoteEnabled = false;
    message = '';
    render();
  }

  function videoError(error) {
    stop();
    showError(error?.message || 'Video disconnected. Turn camera on to retry; the game is unaffected.');
  }

  async function connectPeer(info) {
    remoteEnabled = info.enabled;
    if (peerSession === info.session && peer) { render(); return; }
    closePeer();
    peerSession = info.session;
    const currentSession = session;
    const pc = peer = new RTCPeerConnection({ iceServers });
    if (seat === 0) sender = pc.addTransceiver('video', { direction: 'sendrecv' }).sender;
    if (stream && sender) await sender.replaceTrack(stream.getVideoTracks()[0]);
    if (peer !== pc) return;
    const signal = (type, extra) => send(type, { peerSession: info.session, ...extra });
    pc.onicecandidate = event => {
      if (event.candidate && peer === pc) void signal('candidate', { candidate: event.candidate.toJSON() }).catch(error => {
        if (peer === pc) videoError(error);
      });
    };
    pc.ontrack = event => {
      if (peer !== pc || event.track.kind !== 'video') return;
      remote = new MediaStream([event.track]);
      for (const id of ['camera-remote', 'camera-large']) {
        $(id).srcObject = remote;
        void $(id).play().catch(() => {});
      }
      render();
    };
    pc.onconnectionstatechange = () => {
      if (peer !== pc) return;
      if (pc.connectionState === 'failed') {
        videoError(new Error('Video could not connect on this network. You can keep playing and retry camera.'));
        return;
      }
      if (pc.connectionState === 'connected') {
        clearTimeout(connectionTimer);
        message = '';
      } else if (pc.connectionState === 'disconnected') {
        message = 'Video reconnecting. Your game is unaffected.';
      }
      render();
    };
    connectionTimer = setTimeout(() => {
      if (peer === pc && pc.connectionState !== 'connected') {
        videoError(new Error('Video could not connect. Try again; some networks require a TURN relay.'));
      }
    }, 25000);
    render();
    if (seat === 0) {
      const offer = await pc.createOffer();
      if (peer !== pc || session !== currentSession) return;
      await pc.setLocalDescription(offer);
      if (peer === pc) await signal('description', { description: pc.localDescription.toJSON() });
    }
  }

  function startTransport() {
    if (starting) return starting;
    if (session) return Promise.resolve();
    const current = session = crypto.randomUUID();
    starting = (async () => {
      const result = await send('ready', { enabled: Boolean(stream) });
      if (session !== current || !result) return;
      iceServers = result.iceServers;
      if (result.peer) await connectPeer(result.peer);
      const queued = pendingSignals;
      pendingSignals = [];
      starting = null;
      for (const signal of queued) await receive(signal);
    })().catch(error => {
      if (session === current) { stop(); showError(error.message); }
      throw error;
    }).finally(() => { if (session === current) starting = null; });
    return starting;
  }

  async function receive(signal) {
    if (!active || !supported) return;
    if (starting) { pendingSignals.push(signal); return; }
    if (signal.type === 'ready') {
      await startTransport();
      if (active && session) await connectPeer(signal);
      return;
    }
    if (signal.session !== peerSession) return;
    if (signal.type === 'stopped') {
      stop();
      showError(`${partner}'s video connection ended. Cameras are off; you can keep playing.`);
      return;
    }
    if (signal.type === 'status') {
      remoteEnabled = signal.enabled;
      render();
      return;
    }
    if (!peer || signal.peerSession !== session) return;
    const pc = peer;
    if (signal.type === 'description') {
      await pc.setRemoteDescription(signal.description);
      if (peer !== pc) return;
      for (const candidate of candidates.splice(0)) await pc.addIceCandidate(candidate);
      if (signal.description.type === 'offer') {
        const video = pc.getTransceivers().find(item => item.receiver.track.kind === 'video');
        if (!video) throw new Error('Your partner did not offer a video connection.');
        video.direction = 'sendrecv';
        sender = video.sender;
        if (stream) await sender.replaceTrack(stream.getVideoTracks()[0]);
        if (peer !== pc) return;
        await pc.setLocalDescription(await pc.createAnswer());
        if (peer === pc) await send('description', { peerSession, description: pc.localDescription.toJSON() });
      }
    } else if (signal.type === 'candidate') {
      if (pc.remoteDescription) await pc.addIceCandidate(signal.candidate);
      else candidates.push(signal.candidate);
    }
  }

  async function toggle() {
    if (!active || !supported) return;
    if (stream || acquiring) {
      stopLocal();
      message = '';
      if (session) void send('status', { enabled: false }).catch(() => {});
      render();
      return;
    }
    const attempt = ++generation;
    acquiring = true;
    message = 'Allow front-camera access to share video. Microphone stays off.';
    render();
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 400 }, frameRate: { ideal: 15, max: 20 } },
      });
      if (!active || generation !== attempt) { acquired.getTracks().forEach(track => track.stop()); return; }
      stream = acquired;
      acquiring = false;
      stream.getVideoTracks()[0].onended = () => {
        stopLocal();
        if (session) void send('status', { enabled: false }).catch(() => {});
        showError('Camera stopped. Turn it on again when ready.');
      };
      $('camera-self').srcObject = stream;
      void $('camera-self').play().catch(() => {});
      message = '';
      await startTransport();
      if (generation !== attempt || !stream) return;
      if (sender) await sender.replaceTrack(stream.getVideoTracks()[0]);
      if (generation !== attempt) return;
      await send('status', { enabled: true });
      render();
    } catch (error) {
      if (generation !== attempt) return;
      stopLocal();
      if (session) void send('status', { enabled: false }).catch(() => {});
      showError(error.name === 'NotAllowedError' ? 'Camera permission was not allowed. The game still works normally.' :
        error.name === 'NotFoundError' ? 'No camera found. You can keep playing normally.' :
          'Camera unavailable. Close other camera apps or try again; your game is unaffected.');
    }
  }

  $('camera-toggle').addEventListener('click', () => { void toggle(); });
  $('camera-collapse').addEventListener('click', () => { collapsed = !collapsed; render(); });
  $('camera-expand').addEventListener('click', () => $('camera-dialog').showModal());
  $('camera-close').addEventListener('click', () => $('camera-dialog').close());
  socket.on('camera', signal => {
    void receive(signal).catch(error => {
      if (active && signal.session === peerSession) videoError(error);
    });
  });
  window.addEventListener('pagehide', () => stop());
  render();
  return {
    update(state, connected) {
      const next = Boolean(connected && state?.game && state.room.players.every(player => player?.connected));
      if (active && !next) stop();
      active = next;
      if (state) { seat = state.room.you; partner = state.room.players[1 - seat]?.name || 'Your partner'; }
      render();
    },
    stop,
  };
}
