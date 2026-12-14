export function createActionEffects(layer, {
  random = Math.random,
  reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches,
} = {}) {
  const variants = {
    peek: ['wink', 'peekaboo', 'twinkle'],
    spy: ['binoculars', 'radar', 'magnify'],
    swap: ['arc', 'twirl', 'shuffle'],
    cabo: ['stamp', 'jelly', 'spotlight'],
  };
  const bags = new Map(), active = new Set();
  const quiet = () => !layer || typeof layer.animate !== 'function' || document.hidden || reducedMotion();
  const valid = rect => rect?.width > 0 && rect.height > 0 &&
    Number.isFinite(rect.left) && Number.isFinite(rect.top);

  function choose(kind) {
    let bag = bags.get(kind);
    if (!bag) { bag = { remaining: [], last: null }; bags.set(kind, bag); }
    if (!bag.remaining.length) {
      bag.remaining = variants[kind].slice();
      for (let i = bag.remaining.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag.remaining[i], bag.remaining[j]] = [bag.remaining[j], bag.remaining[i]];
      }
      if (bag.remaining.at(-1) === bag.last) {
        const last = bag.remaining.length - 1;
        [bag.remaining[0], bag.remaining[last]] = [bag.remaining[last], bag.remaining[0]];
      }
    }
    bag.last = bag.remaining.pop();
    return bag.last;
  }

  function play(node, frames, { remove = false, ...options } = {}) {
    const animation = node.animate(frames, {
      duration: 650, easing: 'ease-in-out', fill: 'both', ...options,
    });
    const item = { node, animation, remove };
    active.add(item);
    const done = () => {
      active.delete(item);
      animation.cancel();
      if (remove) node.remove();
    };
    animation.finished.then(done, done);
  }

  function emblem(kind, variant, rect, icon, frames) {
    const node = document.createElement('div');
    node.className = `action-effect effect-${kind} effect-${variant}`;
    node.dataset.actionEffect = kind;
    node.dataset.variant = variant;
    node.setAttribute('aria-hidden', 'true');
    node.style.left = `${rect.left + rect.width / 2}px`;
    node.style.top = `${rect.top + rect.height / 2}px`;
    const symbol = document.createElement('span');
    symbol.className = 'effect-symbol';
    symbol.textContent = icon;
    node.append(symbol);
    layer.append(node);
    play(node, frames, { remove: true });
    return { node, symbol };
  }

  function inspect(power, rect) {
    if (quiet() || !valid(rect)) return;
    const kind = power === 'spy' ? 'spy' : 'peek', variant = choose(kind);
    const icons = {
      wink: '\uD83D\uDC40', peekaboo: '\uD83E\uDEE3', twinkle: '\u2728',
      binoculars: '', radar: '', magnify: '\uD83D\uDD0D',
    };
    const paths = {
      wink: ['scale(.6) rotate(-8deg)', 'scale(1.12) rotate(5deg)', 'scale(1)', 'scale(.8)'],
      peekaboo: ['translateY(25px) scale(.3)', 'translateY(-8px) scale(1.15)', 'translateY(0) scale(1)', 'translateY(20px) scale(.5)'],
      twinkle: ['scale(.2) rotate(-35deg)', 'scale(1.25) rotate(10deg)', 'scale(1) rotate(25deg)', 'scale(1.4) rotate(45deg)'],
      binoculars: ['translateX(-14px) rotate(-12deg)', 'translateX(10px) rotate(9deg)', 'translateX(-5px) rotate(-4deg)', 'scale(.8)'],
      radar: ['scale(.4)', 'scale(1.15)', 'scale(1)', 'scale(1.3)'],
      magnify: ['translate(-13px,10px) rotate(-20deg)', 'translate(12px,-12px) rotate(15deg)', 'translate(-8px,-2px) rotate(-8deg)', 'translate(8px,12px) scale(.7)'],
    };
    const { symbol } = emblem(kind, variant, rect, icons[variant],
      paths[variant].map((transform, index) => ({ transform, opacity: index === 0 || index === 3 ? 0 : 1 })));
    if (variant === 'wink') play(symbol, [
      { transform: 'scaleY(1)' }, { transform: 'scaleY(.12)' },
      { transform: 'scaleY(1)' }, { transform: 'scaleY(1)' },
    ], { duration: 400 });
    if (variant === 'radar') play(symbol, [
      { transform: 'rotate(0)' }, { transform: 'rotate(300deg)' },
    ]);
  }

  function swap(cards) {
    if (quiet() || !cards.some(card => valid(card.from) && valid(card.to))) return [];
    const variant = choose('swap');
    const first = cards.find(card => valid(card.from) && valid(card.to));
    const center = {
      left: (first.from.left + first.to.left) / 2,
      top: (first.from.top + first.to.top) / 2, width: first.from.width, height: first.from.height,
    };
    emblem('swap', variant, center, variant === 'arc' ? '\u21C4' : variant === 'twirl' ? '\uD83D\uDD04' : '\u21C6', [
      { transform: 'scale(.3) rotate(-25deg)', opacity: 0 },
      { transform: 'scale(1.1) rotate(10deg)', opacity: 1 },
      { transform: 'scale(1.2) rotate(0)', opacity: 0 },
    ]);
    return cards.map(({ from, to }, index) => {
      if (!valid(from) || !valid(to)) return null;
      const dx = to.left - from.left, dy = to.top - from.top;
      const scale = to.width / from.width, side = index % 2 ? 1 : -1;
      const viewport = document.documentElement?.clientWidth;
      const padding = Math.max(from.width, to.width) / 4;
      const safeX = x => viewport > 0
        ? Math.max(padding - from.left, Math.min(viewport - from.left - from.width - padding, x)) : x;
      const start = { transform: 'translate(0,0) scale(1)', opacity: 1 };
      const end = { transform: `translate(${dx}px,${dy}px) scale(${scale})`, opacity: .9 };
      if (variant === 'arc') return [start,
        { transform: `translate(${safeX(dx / 2 + side * 42)}px,${dy / 2}px) rotate(${side * 16}deg) scale(1.08)`, opacity: 1 }, end];
      if (variant === 'twirl') return [start,
        { transform: `translate(${dx / 2}px,${dy / 2}px) rotate(${side * 180}deg) scale(.85)`, opacity: 1 },
        { ...end, transform: `translate(${dx}px,${dy}px) rotate(${side * 360}deg) scale(${scale})` }];
      return [start,
        { transform: `translate(${safeX(side * 22)}px,-12px) rotate(${side * 12}deg)`, opacity: 1 },
        { transform: `translate(${dx}px,${dy - 12}px) rotate(${-side * 8}deg) scale(${scale})`, opacity: 1 }, end];
    });
  }

  function cabo(node) {
    if (quiet() || !node || typeof node.animate !== 'function') return;
    const variant = choose('cabo');
    node.dataset.actionVariant = variant;
    const burst = document.createElement('div');
    burst.className = 'cabo-burst';
    burst.dataset.actionEffect = 'cabo';
    burst.dataset.variant = variant;
    burst.setAttribute('aria-hidden', 'true');
    const stamp = document.createElement('span');
    stamp.className = 'cabo-stamp';
    stamp.textContent = 'CABO!';
    burst.append(stamp);
    layer.append(burst);
    const frames = {
      stamp: [
        { transform: 'scale(.15) rotate(-18deg)', opacity: 0, offset: 0 },
        { transform: 'scale(1.08) rotate(4deg)', opacity: 1, offset: .22 },
        { transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: .38 },
        { transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: .78 },
        { transform: 'scale(1.12) rotate(2deg)', opacity: 0, offset: 1 },
      ],
      jelly: [
        { transform: 'scale(.2,.1)', opacity: 0, offset: 0 },
        { transform: 'scale(1.08,.88)', opacity: 1, offset: .22 },
        { transform: 'scale(.96,1.08)', opacity: 1, offset: .38 },
        { transform: 'scale(1)', opacity: 1, offset: .55 },
        { transform: 'scale(1)', opacity: 1, offset: .78 },
        { transform: 'scale(.85)', opacity: 0, offset: 1 },
      ],
      spotlight: [
        { transform: 'translateY(70px) scale(.7)', opacity: 0, filter: 'brightness(1.4)', offset: 0 },
        { transform: 'translateY(-5px) scale(1.04)', opacity: 1, filter: 'brightness(1.15)', offset: .25 },
        { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'brightness(1)', offset: .45 },
        { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'brightness(1)', offset: .78 },
        { transform: 'translateY(-18px) scale(1.1)', opacity: 0, filter: 'brightness(1)', offset: 1 },
      ],
    };
    play(burst, frames[variant], { duration: 1100, remove: true });
  }

  function clear() {
    for (const { node, animation, remove } of active) {
      animation.cancel();
      if (remove) node.remove();
    }
    active.clear();
  }

  return { inspect, swap, cabo, clear };
}
