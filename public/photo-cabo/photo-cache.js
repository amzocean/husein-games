export function createPhotoCache() {
  const entries = new Map();
  let background = 0;

  function pump() {
    for (const entry of entries.values()) {
      if (background >= 2) break;
      if (!entry.started && !entry.failed) start(entry, true);
    }
  }

  function start(entry, preload) {
    if (entry.started || entry.controller.signal.aborted) return;
    entry.started = true;
    if (preload) background++;
    entry.promise = (async () => {
      try {
        const response = await fetch(entry.url, { cache: 'force-cache', signal: entry.controller.signal });
        if (!response.ok) throw new Error('Photo unavailable');
        const blob = await response.blob();
        if (entry.controller.signal.aborted) return;
        entry.source = URL.createObjectURL(blob);
        for (const image of entry.waiting) if (image.isConnected) image.src = entry.source;
        entry.waiting.clear();
        const decoded = new Image();
        decoded.src = entry.source;
        await decoded.decode();
        if (!entry.controller.signal.aborted) entry.decoded = decoded;
      } catch {
        if (entry.controller.signal.aborted) return;
        if (entry.source) URL.revokeObjectURL(entry.source);
        entry.source = null;
        entry.decoded = null;
        entry.failed = true;
        entry.waiting.clear();
      } finally {
        if (preload) background--;
        pump();
      }
    })();
  }

  function ensure(url) {
    let entry = entries.get(url);
    if (!entry) {
      entry = { url, controller: new AbortController(), waiting: new Set(), started: false, failed: false };
      entries.set(url, entry);
    }
    return entry;
  }

  function release(entry) {
    entry.controller.abort();
    entry.waiting.clear();
    entry.decoded = null;
    if (entry.source) URL.revokeObjectURL(entry.source);
  }

  return {
    retain(urls) {
      const keep = new Set(urls);
      for (const [url, entry] of entries) {
        if (keep.has(url)) continue;
        entries.delete(url);
        release(entry);
      }
      for (const url of keep) ensure(url);
      pump();
    },
    image(url) {
      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      let entry = ensure(url);
      if (entry.failed && !entry.source) {
        entries.delete(url);
        release(entry);
        entry = ensure(url);
      }
      if (entry.source) image.src = entry.source;
      else {
        entry.waiting.add(image);
        // A visible face must not wait behind unrelated album preloads.
        start(entry, false);
      }
      return image;
    },
  };
}
