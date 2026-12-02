const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const tilesDir = path.join(__dirname, '..', 'public', 'tiles');
const load = (file, names, globals = {}) => {
  const source = fs.readFileSync(path.join(tilesDir, file), 'utf8')
    .replace(/^import .+;$/gm, '')
    .replace(/export\s*\{[^}]*\};?/g, '');
  return vm.runInNewContext(`${source}\n;({ ${names.join(', ')} });`, globals);
};
const engine = load('engine.js', ['THEMES', 'ARCHIVED_THEMES', 'BIRTHDAY_THEMES', 'buildPools']);
const renderer = load('renderer.js', ['createTileSVG', 'createCenterHeartSVG', 'renderBg'], {
  document: {
    createElementNS() {
      return { setAttribute() {}, innerHTML: '' };
    },
  },
});
const markup = (theme, attributes, bgColor = theme.palette.bg[0]) =>
  renderer.createTileSVG({
    index: 0,
    bgColor,
    attributes: new Map(attributes.map(attr => [attr.id, attr])),
  }, theme).innerHTML;

test('soft illustration adds breathing room without changing legacy high-contrast sizing', () => {
  const theme = engine.THEMES.find(item => item.softIllustration);
  assert.ok(theme, 'A soft illustration theme is required for this regression test');
  const pools = engine.buildPools(theme);
  const softShape = markup(theme, [pools.shape[0]]);
  const softRing = markup(theme, [pools.ring[0]]);
  const softAccent = markup(theme, [pools.accent[0]]);
  assert.match(softShape, /translate\(50 50\) scale\(1\) translate\(-50 -50\)/);
  assert.match(softRing, /translate\(50 50\) scale\(1\) translate\(-50 -50\)/);
  assert.match(softAccent, /translate\(16 16\) scale\(1\.25\) translate\(-16 -16\)/);

  const legacy = { ...theme, softIllustration: false };
  assert.match(markup(legacy, [pools.shape[0]]), /scale\(1\.15\)/);
  assert.match(markup(legacy, [pools.ring[0]]), /scale\(0\.92\)/);
  assert.match(markup(legacy, [pools.accent[0]]), /scale\(1\.6\)/);
});

test('every active and scheduled foreground renders on all three backgrounds', () => {
  for (const theme of [...engine.THEMES, ...engine.BIRTHDAY_THEMES]) {
    const pools = engine.buildPools(theme);
    for (const attributes of Object.values(pools)) {
      const distinct = new Set();
      for (const attr of attributes) {
        for (const bgColor of theme.palette.bg) {
          const svg = markup(theme, [attr], bgColor);
          assert.doesNotMatch(svg, /undefined|NaN|Infinity/, `${theme.name}: ${attr.type}`);
          assert.match(svg, /<rect[^>]*fill="white"/, `${theme.name}: opaque photo backing`);
          const layer = svg.slice(svg.indexOf('<g class="attr-layer"'));
          assert.match(layer, /<(?:path|rect|circle|ellipse|polygon|line)\b/, `${theme.name}: blank ${attr.type}`);
          if (theme.softIllustration) {
            assert.doesNotMatch(layer, /#172033|paint-order="stroke"/, `${theme.name}: sticker styling`);
          }
          if (bgColor === theme.palette.bg[0]) distinct.add(layer);
        }
      }
      assert.equal(distinct.size, 12, `${theme.name}: visually duplicated attribute variants`);
    }
    for (const pattern of theme.bgPatterns) {
      const svg = renderer.renderBg({ pattern, color: theme.boardBg.color });
      assert.match(svg, /<(?:path|rect|line)\b/, `${theme.name}: blank background ${pattern}`);
    }
  }
});

test('every current motif has its own guide explanation', () => {
  const { GUIDES } = load('theme-guide.js', ['GUIDES']);
  for (const theme of engine.THEMES) {
    const guide = GUIDES[theme.name];
    assert.ok(guide?.intro && guide.background, `${theme.name}: missing theme introduction`);
    const identifiers = [...theme.shapeNames, ...theme.ringStyles, ...theme.accentShapes];
    for (const identifier of identifiers) {
      const entry = guide.elements[identifier];
      assert.ok(entry?.[0] && entry[1], `${theme.name}: unexplained motif ${identifier}`);
    }
    assert.deepEqual(Object.keys(guide.elements).sort(), [...identifiers].sort(), `${theme.name}: stale guide motif`);
  }
});

test('guide photo references link to existing photos without interpreting description HTML', () => {
  const document = {
    createElement(tagName) {
      return {
        tagName, children: [], attributes: {}, textContent: '',
        append(...nodes) { this.children.push(...nodes); },
        setAttribute(name, value) { this.attributes[name] = value; },
      };
    },
    createTextNode(textContent) { return { textContent }; },
  };
  const { GUIDES, photoDescription } = load('theme-guide.js', ['GUIDES', 'photoDescription'], { document });
  const text = 'See photo-62, Photo-42 and photo-7. <b>Original supporting artwork</b>';
  const paragraph = photoDescription(text, 'theme-guide-intro');
  const links = paragraph.children.filter(node => node.tagName === 'a');
  assert.equal(paragraph.className, 'theme-guide-intro');
  assert.equal(paragraph.children.map(node => node.textContent).join(''), text);
  assert.deepEqual(links.map(link => link.href), [
    'photos/photo-62.jpg', 'photos/photo-42.jpg', 'photos/photo-07.jpg',
  ]);
  for (const link of links) {
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
    assert.match(link.attributes['aria-label'], /opens in a new tab/);
  }
  const supporting = photoDescription('An original supporting shop motif, not a photographed display.');
  assert.equal(supporting.children.filter(node => node.tagName === 'a').length, 0);

  const manifest = new Set(JSON.parse(fs.readFileSync(path.join(tilesDir, 'photos', 'manifest.json'), 'utf8')));
  for (const guide of Object.values(GUIDES)) {
    const descriptions = [guide.intro, guide.background, ...Object.values(guide.elements).map(entry => entry[1])];
    for (const description of descriptions) {
      assert.doesNotMatch(description, /\bphotos?\s+\d/i, 'Use an explicit photo-N reference for each linked photo');
      for (const link of photoDescription(description).children.filter(node => node.tagName === 'a')) {
        const filename = link.href.slice('photos/'.length);
        assert.ok(manifest.has(filename), `Unlisted guide photo: ${filename}`);
        assert.ok(fs.existsSync(path.join(tilesDir, 'photos', filename)), `Missing guide photo: ${filename}`);
      }
    }
  }
});

test('guide photo popup opens, closes, recovers from missing images, and preserves modified clicks', () => {
  const document = {
    createElement(tagName) {
      return {
        tagName, children: [], events: {}, attributes: {}, textContent: '', open: false,
        append(...nodes) { this.children.push(...nodes); },
        setAttribute(name, value) { this.attributes[name] = value; },
        addEventListener(name, callback) { this.events[name] = callback; },
        showModal() { this.open = true; },
        close() { this.open = false; },
      };
    },
    createTextNode(textContent) { return { textContent }; },
  };
  const { createPhotoViewer, photoDescription } = load('theme-guide.js', ['createPhotoViewer', 'photoDescription'], { document });
  const viewer = createPhotoViewer();
  const paragraph = photoDescription('See photo-62.', undefined, viewer.open);
  const link = paragraph.children.find(node => node.tagName === 'a');
  let prevented = false;
  const event = { button: 0, preventDefault() { prevented = true; } };
  link.events.click(event);
  assert.ok(prevented);
  assert.equal(link.attributes['aria-haspopup'], 'dialog');
  assert.equal(link.attributes['aria-label'], 'View photo 62');
  const [close, title, image, status] = viewer.dialog.children;
  assert.equal(viewer.dialog.open, true);
  assert.equal(title.textContent, 'Photo 62');
  assert.equal(image.src, 'photos/photo-62.jpg');
  assert.equal(close.attributes['aria-label'], 'Close photo');
  assert.equal(image.hidden, true);
  assert.equal(status.textContent, 'Loading photo...');
  image.events.load();
  assert.equal(image.hidden, false);
  assert.equal(status.hidden, true);
  image.events.error();
  assert.equal(image.hidden, true);
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /could not be loaded/);
  close.events.click();
  assert.equal(viewer.dialog.open, false);
  viewer.open('photos/photo-42.jpg', 'Photo-42');
  assert.equal(title.textContent, 'Photo 42');
  assert.equal(image.src, 'photos/photo-42.jpg');
  assert.equal(image.hidden, true);
  assert.equal(status.textContent, 'Loading photo...');
  image.events.load();
  assert.equal(image.hidden, false);
  assert.equal(status.hidden, true);
  close.events.click();
  prevented = false;
  link.events.click({ ...event, ctrlKey: true });
  assert.equal(prevented, false);
  assert.equal(viewer.dialog.open, false);
});

test('named center keepsakes are opt-in and retain the original monogram', () => {
  const theme = engine.ARCHIVED_THEMES.find(item => item.showCoupleNames);
  assert.ok(theme);
  const named = renderer.createCenterHeartSVG(theme).innerHTML;
  assert.match(named, />Husein<\/text>/);
  assert.match(named, />Fatema<\/text>/);
  assert.match(named, /class="center-heart"/);
  const legacy = renderer.createCenterHeartSVG({ ...theme, showCoupleNames: false }).innerHTML;
  assert.doesNotMatch(legacy, /Husein|Fatema/);
  assert.match(legacy, /class="center-heart"/);
});

test('current and archived center titles replace names without changing the H/F heart', () => {
  for (const theme of [...engine.THEMES, ...engine.ARCHIVED_THEMES].filter(item => item.showThemeName)) {
    const svg = renderer.createCenterHeartSVG(theme).innerHTML;
    assert.doesNotMatch(svg, />Husein<\/text>|>Fatema<\/text>/);
    assert.match(svg, />h<\/text>/);
    assert.match(svg, />f<\/text>/);
    assert.match(svg, /class="center-heart"/);
    const labels = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)]
      .map(match => match[1].replace(/&amp;/g, '&')).filter(text => text !== 'h' && text !== 'f');
    assert.equal(theme.name.includes(':') ? labels[0] + ': ' + labels.slice(1).join(' ') : labels.join(' '), theme.name);
    const legacy = renderer.createCenterHeartSVG({ ...theme, showThemeName: false }).innerHTML;
    assert.doesNotMatch(legacy, /font-size="14"/);
    assert.match(legacy, /class="center-heart"/);
  }
  const escaped = renderer.createCenterHeartSVG({ ...engine.THEMES[0], name: '<Trip>: You & Me' }).innerHTML;
  assert.match(escaped, /&lt;Trip&gt;/);
  assert.match(escaped, /You &amp; Me/);
});

test('natural-language center titles wrap around the monogram without adding punctuation', () => {
  for (const name of ['Window Seat Beside You', 'Five More Minutes', 'There\'s Always Room for Dessert', 'Shall We Take a Little Detour?', 'A Longer Title That Needs More Than Two Short Lines', '<You> & Me']) {
    const svg = renderer.createCenterHeartSVG({ ...engine.THEMES[0], name, showThemeName: true }).innerHTML;
    const labels = [...svg.matchAll(/<text x="50" y="(\d+)"[^>]*>([^<]*)<\/text>/g)];
    assert.ok(labels.some(label => Number(label[1]) <= 21), `${name}: missing upper label`);
    assert.ok(labels.some(label => Number(label[1]) >= 81), `${name}: missing lower label`);
    assert.ok(labels.every(label => label[2].replace(/&(?:lt|gt|amp);/g, '_').length <= 18), `${name}: unwrapped label`);
    assert.equal(labels.map(label => label[2].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')).join(' '), name);
    assert.match(svg, /class="center-heart"/);
    assert.doesNotMatch(svg, /font-size="14"/);
  }
  const balanced = renderer.createCenterHeartSVG({ ...engine.THEMES[0], name: 'Window Seat Beside You', showThemeName: true }).innerHTML;
  assert.match(balanced, />Window Seat<\/text>/);
  assert.match(balanced, />Beside You<\/text>/);
});

test('every active theme can be matched through to a complete photo reveal', () => {
  const { THEMES, GameState } = load('engine.js', ['THEMES', 'GameState'], {
    Date: class extends Date {
      constructor(...args) {
        super(...(args.length ? args : ['2026-11-11T12:00:00Z']));
      }
    },
  });
  const themes = [...THEMES];
  for (const theme of themes) {
    THEMES.splice(0, THEMES.length, theme);
    for (let attempt = 0; attempt < 3; attempt++) {
      const game = new GameState();
      const board = game.newGame();
      assert.equal(board.theme.name, theme.name);
      assert.equal(board.tiles.filter(tile => tile.isCenter).length, 1);
      assert.equal(game.selectTile(12).action, 'invalid');
      let won = false;
      while (!won && game.moveCount < 36) {
        if (game.selectedTile !== null) game.selectTile(game.selectedTile);
        const first = board.tiles.find(tile => !tile.isCenter && tile.attributes.size);
        assert.ok(first, `${theme.name}: no selectable tile before win`);
        const second = board.tiles.find(tile =>
          tile !== first && [...first.attributes.keys()].some(id => tile.attributes.has(id))
        );
        assert.ok(second, `${theme.name}: orphaned match`);
        assert.equal(game.selectTile(first.index).action, 'selected');
        const result = game.selectTile(second.index);
        assert.equal(result.action, 'match');
        won = result.isWin;
      }
      assert.ok(won, `${theme.name}: board must finish within 36 attribute pairs`);
      assert.equal(game.tilesCleared, 24);
      assert.ok(board.tiles.every(tile => tile.attributes.size === 0));
      game.newGame();
      assert.equal(game.tilesCleared, 0);
      assert.equal(game.currentCombo, 0);
      assert.equal(game.selectedTile, null);
    }
  }
});
