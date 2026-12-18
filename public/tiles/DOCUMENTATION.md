# Photo Tiles Game — Developer Documentation

> **Parent doc**: [../../DOCUMENTATION.md](../../DOCUMENTATION.md) (project-wide architecture, deployment, common tasks)

---

## Overview

A pattern-matching tile puzzle (5×5 = 25 tiles, 24 active + 1 decorative center). Match tiles by shared visual attributes to clear them. A surprise photo reveals underneath as tiles are cleared, and on win a romantic jigsaw cascade assembles the full photo from scattered pieces. Originally built as "Fatema Tiles" (source: `C:\Users\huseinm\Downloads\fatema-tiles`).

## Architecture (v2 — April 2026 Redesign)

**What changed from v1:**
| Aspect | v1 (old) | v2 (current) |
|--------|----------|--------------|
| Grid | 6×5 = 30 tiles | 5×5 = 25 tiles (24 active + center heart) |
| Matchable dimensions | 4 (bg, ring, shape, accent) | 3 (ring, shape, accent) |
| Background | Per-tile matchable attribute | Board-level uniform canvas (non-matchable) |
| Pool math | 5 patterns × 3 colors = 15 | 4 variants × 3 colors = 12 |
| Center tile | None | Decorative h❤f monogram with heartbeat animation |
| Tile SVG layers | bg → ring → accent → shape | white base → tint → board bg pattern → ring + shape + accent |

**Why the redesign:**
1. When two tiles matched on background, both tiles turned white — light-colored elements (rings, accents) became invisible on white
2. Having 4 matchable dimensions with 15 items each made boards too hard to complete (too many unique combinations)
3. The old approach had background doing double-duty (matchable attribute AND visual canvas), leading to contrast/visibility conflicts

## Files
- `index.html` — HTML structure, PWA meta tags, links to CSS/JS, theme toast element
- `style.css` — Full styling including 5×5 grid layout, center-tile heartbeat animation, `.theme-pill` toast
- `app.js` — Main application controller (ES modules, imports engine + renderer + photos)
  - Shows theme name + emoji as a toast on each new game (fades after 2s)
  - Skips center tile clicks (`.tile:not(.center-tile)` selector)
  - Animates center heart out on win, plays romantic jigsaw cascade reveal (`playCascadeReveal()`)
- `engine.js` — Board generation, game logic & **theme system**
  - Constants: `ROWS=5, COLS=5, TILE_COUNT=25, ACTIVE_TILES=24, CENTER_INDEX=12`
  - `THEMES` array — active themes; `ARCHIVED_THEMES` array — retired themes (check code for current counts)
  - `buildPools(theme)` — generates 3 attribute pools of 12 items each from a theme
  - `generateBoard()` — picks random theme from THEMES, builds pools, creates paired 24-tile board + center heart
  - `GameState` class — manages board, matching, scoring; tracks `currentTheme`
- `renderer.js` — SVG tile rendering — **THE KEY FILE**
  - `renderBg()` — background patterns (board-level, non-matchable)
  - `renderRing()` — ring border styles (3 cases per theme, matchable)
  - `renderShape()` — center shape icons (4 cases per theme, matchable)
  - `renderAccent()` — corner accent decorations (4 cases per theme, matchable)
  - `createTileSVG()` — assembles tile with white base + tint + board bg + matchable layers
  - `createCenterHeartSVG()` — renders the h❤f monogram center tile, with optional theme-title or legacy Husein/Fatema labels
- `photos.js` — Daily photo reveal from `/api/tiles/photo`; the server advances through the shuffled `photos/manifest.json` by UTC calendar date
- `theme-guide.js` — Illustrated scroll-down guide: theme-specific descriptions, exact renderer previews, photo-reference popups with background caching, and a generic fallback for scheduled/older themes
- `photos/` — Personal photos revealed as tiles are cleared (91 manifest-listed photos; filenames are not a contiguous sequence)
- `update-photos.ps1` — PowerShell script to regenerate `photos/manifest.json` from image files in `photos/`
- `../../validate-themes.js` — Pre-commit theme validator (10 checks, all must pass)
- `../../tools/tiles-renderer.test.js` — Dependency-free regression tests: soft/legacy sizing, runtime rendering coverage, distinct variants, no sticker styling, complete current-theme explanations, photo links/popups, cancellable photo preloading and cleanup, legacy named centers, current/archived theme-title centers, balanced natural-language title wrapping, and complete-board matching/reset

## Tile SVG Layer Stack (back-to-front)

Each active tile SVG (`viewBox 0 0 100 100`) in the current high-contrast collection contains:

```
Layer 1: <rect fill="white"/>                              ← fully opaque white base (blocks photo)
Layer 2: <rect fill="${tile.bgColor}" opacity="1"/>        ← one of the theme's three background colors
Layer 3: <g class="board-bg-layer" opacity="0.08">...</g>  ← quiet renderBg(boardBg) texture; skipped for 'solid'
Layer 4: matchable attribute layers (ring, shape, accent)   ← what the player actually matches on
```

For themes without `highContrast: true`, playable tile tints use opacity `0.22` and the texture wrapper uses opacity `1`. The legacy decorative center instead uses `boardBg.color` at opacity `0.12`; a high-contrast center uses `palette.bg[0]` at opacity `1`. Keep these paths distinct when adjusting contrast.

When a tile is cleared (matched), the whole tile element goes to `opacity: 0`, revealing the photo CSS `background-image` on the board div underneath — creating a jigsaw reveal effect.

## Win Cascade Reveal

When all 24 tiles are cleared, a romantic **jigsaw cascade animation** plays:

1. Center heart tile animates out (scale down + fade via `.win-reveal`)
2. The CSS background photo is temporarily hidden
3. 25 overlay `<div>` pieces are created, each showing a slice of the photo via `background-position` offsets
4. Pieces start at **random scattered positions** with random rotations (±60°) and small scale (0.3–0.7×)
5. Each piece **flies into its correct grid cell** with staggered delays (~70ms apart) and bouncy easing (`cubic-bezier(0.34, 1.56, 0.64, 1)`)
6. Cascade order is **fully randomized** each game (Fisher-Yates shuffle)
7. Soft **pink glow pulse** (`rgba(196, 69, 105, 0.3)`) on completion
8. Overlay is removed, CSS background restored, win banner + falling hearts appear

**Timing:** ~2.5s total (25 pieces × 70ms stagger + 900ms settle + 600ms glow)

**Implementation:** `playCascadeReveal(onComplete)` in `app.js` — purely visual, no game state changes. All pieces are absolutely positioned inside a `.cascade-overlay` div appended to `#board`.

## Center Heart Tile (index 12)

The center tile at grid position [2,2] shows an **h❤f** monogram:
- **h** — italic serif, uses theme's first ring color
- **❤** — heart path, uses theme's first accent color, heartbeat CSS animation
- **f** — italic serif, uses theme's second ring color
- The whole tile pulses with a realistic double-pump heartbeat (1.2s cycle)
- On game win, the center tile animates out (scale down + fade)

`showCoupleNames: true` opts into **Husein** above and **Fatema** below the existing monogram, using the first and second ring colors respectively. The renderer also sets the SVG label to "Husein and Fatema". These are fixed keepsake labels, not configurable text or matchable attributes. The guide reuses the same SVG and adds a personalized explanation. Omit the flag to preserve an older theme's original center; changing a title alone must not enable personalization.

`showThemeName: true` displays the title prefix above the unchanged h❤f monogram and the subtitle below, wrapping at word boundaries. The renderer splits `theme.name` at the first colon and wraps the subtitle at 20 characters per line. Text is XML-escaped, including ampersands and angle brackets, and the accessible SVG label includes the full theme name. Theme-title labels take precedence over legacy couple-name labels and are decorative, not matchable. The guide previews the same center tile. Recheck text bounds at phone tile size when changing a title; long prefixes or additional subtitle lines can require layout adjustments.

For titles **without a colon**, the renderer balances the complete title into two word-boundary lines of at most 18 characters when possible, using 10px text above and below the same H/F heart. Longer titles wrap into additional lines distributed above and below; no colon is invented or displayed. The legacy colon-title branch is unchanged so archived place centers retain their original rendering. Always check actual browser SVG text bounds; character limits alone do not guarantee that every font or future title will fit.

## Board Background System

Each theme defines a `boardBg` property:
```javascript
boardBg: { pattern: 'waves', color: '#00bcd4' }
```

- **pattern**: name of a case in `renderBg()`, or `'solid'` for no pattern overlay
- **color**: ink for the background texture, also used for the legacy center tint and as a fallback when a playable tile has no `bgColor`. Generated playable tiles use `palette.bg`, not this color, for their tint.

**boardBg assignments**: Read `engine.js` `THEMES` array for each theme's `boardBg` property. Each has a `pattern` (name of a `renderBg()` case, or `'solid'`) and a `color` (hex).

> Archived themes retain their boardBg definitions in `ARCHIVED_THEMES`. See engine.js for full list.

**Why 'solid' remains a safe fallback:** Older decorative backgrounds sometimes looked matchable (e.g., Bollywood's spotlight had concentric circles resembling ring elements). High-contrast collections use quiet textures under an 8% opacity wrapper instead. A solid theme skips the texture entirely but retains the white base and its normal per-tile tint.

## Gameplay
1. Start: 24 randomly generated tiles on a 5×5 grid (center = decorative h❤f heart) — theme chosen randomly
2. Theme name + emoji shown briefly as a toast overlay (e.g. "🎬 Now Showing: Husein & Fatema")
3. Tap two tiles that share at least one visual attribute (ring, shape, or accent) to match them
4. Matched tiles fade out, revealing a photo underneath (jigsaw reveal)
5. Track combo streaks and clear all 24 tiles to win
6. Romantic jigsaw cascade — photo pieces fly in from random positions and assemble the full photo
7. "✨ New" button starts a fresh board with a new random theme + random photo

### Illustrated Theme Guide

The game occupies the first viewport. Scroll below it, or use **Explore this theme**, to read **Behind the tiles** for the current board. The guide updates on every new game and contains 4 center illustrations, 3 frames, 4 corner motifs, the background, and the H/F monogram.

Previews use `createTileSVG()` with one real board attribute at a time, or `createCenterHeartSVG()` for the monogram. They retain the actual paths, colors, scale, texture, and background treatment; do not substitute emoji, screenshots, or independently redrawn icons. Guide SVGs are decorative beside descriptive text and are not playable tiles. Matching/removal selectors remain scoped to `#board`, so clearing an attribute never removes its guide example.

`GUIDES` in `theme-guide.js` maps each current theme name to an introduction, background explanation, and `[title, description]` entries keyed by all 11 motif identifiers. Keep those keys consistent with `shapeNames`, `ringStyles`, and `accentShapes` when artwork changes. Explain both the reference and the illustration choice; distinguish actual series references from original supporting motifs. Dar-e-Nijaat copy must respect the episode-15 boundary. Scheduled/older themes without metadata get readable motif names and generic descriptions automatically.

Explicit `photo-N` references in introductions and descriptions become underlined links that open the corresponding existing `photos/photo-NN.jpg` in an in-page photo dialog. Close it with **X** or **Escape**; native modal focus handling keeps keyboard navigation inside the viewer and restores focus afterward. Viewing references leaves the board and daily-photo selection unchanged: load the static image directly, not the daily-photo API. Modified clicks retain normal new-tab behavior. Write every photo in a list or range as its own reference so each is linked; original supporting motifs without a photo reference remain unlinked. Build links with DOM/text nodes, never description HTML. Regression tests cover link creation, viewer controls, and manifest/file coverage for authored photo references.

After each guide renders, preload its unique linked photos in the background, at most two at a time and at low fetch priority. Downloads use `force-cache` to reuse the browser's HTTP cache on subsequent games. Popups share pending downloads and reuse compressed-image blob URLs rather than fetching again; images are only decoded when viewed to avoid retaining full-resolution decoded copies for the whole theme. A new game aborts the old preload queue and revokes its blob URLs before warming the new guide. Failed preloads are retryable, and a failed popup fetch falls back to the original static image URL. Preloading never delays board rendering, loads unlinked gallery photos, or calls the daily-photo API.

### Score Display
- Current combo, best combo, tiles cleared (X/24)

---

## Theme Lifecycle & Creation Guide

Themes rotate regularly — archive stale ones, add fresh ones. Keep **5–8 active themes** for variety without overwhelm. This section is the **complete operational playbook** — it tells Copilot (or any implementer) exactly what to do for each workflow.

### Current Little Moments Collection

Ten active themes draw from the existing photo collection, concentrating on moments within trips rather than repeating the previous destinations or inventing shared hobbies. The original five remain playable alongside the five additions below; this was an explicit expansion, not an archive/replace rotation.

| Theme | Rendering style | Background identity | Center illustrations | Photo references |
|-------|-----------------|---------------------|----------------------|------------------|
| Window Seat Beside You | Standard | Pastel sky blue, butter yellow, lilac | Airplane-window view, H/F seat pair, U-shaped neck pillow, rolling case | 43, 69, 70 |
| There's Always Room for Dessert | Standard | Pastel rose, pistachio, biscuit | Ice-cream cup and cone, chocolate cake, plated dessert, display counter | 32, 42, 62 |
| No Plans, Just Us | Cute Light | Pastel seafoam, peach, butter yellow | Paired loungers, straw parasol, curved pool, palm-lined walk | 52, 53, 55 |
| Five More Minutes | Cute Light | Pastel lavender, apricot, mist blue | Shoulder-rest pair, floral duvet, cushion stack, reclining seat | 35, 41, 53 |
| Shall We Take a Little Detour? | Standard | Pastel peach, sage, vanilla | Canal lock gates, market roof, flower display, H/F hanging sign | 82-85, 92, 94 |

All ten use `highContrast: true`, `softIllustration: true`, and `showThemeName: true`. They retain opaque photo backing, deep separated match colors, authored-scale centers/frames, and 1.25-scale corner motifs. Each five-theme set contributes 80 renderer cases and 55 authored motif explanations, presented as 13 exact-renderer guide cards per theme. The center retains the h❤f monogram, with balanced natural-language title labels instead of full couple names.

The richer palette trial was replaced with softer pastel backgrounds, quieter texture inks, and less saturated matching colors. Travel, holiday, and detour use rose, forest, denim blue, and ochre; desserts and comfort use berry, forest, violet, and ochre. Softness must not introduce near-matches: keep pairwise Lab distance at least 45 within each matching dimension, at least 20 between decorative backgrounds, and rendered foreground/background contrast at least 3:1. Backgrounds remain decorative, never matchable. Preserve artwork, opacity, sizing, archives, schedules, and game rules; soften the palette rather than fading the tile/photo backing or adding sticker outlines. The pastel revision passes all 10 validator checks and 7 regression tests, with actual-size Edge review of all five boards.

**Ground the memories, not assumptions:** the guides identify the relevant photo numbers and distinguish observed details from original supporting motifs. A suitcase, display counter, towel, pool ladder, cushion stack, or hanging H/F sign can support the pictured setting without claiming those exact possessions or activities were photographed. Do not infer ice-cream flavours, favourite foods, airline routes, purchases, resort names, a celebration, or a daily routine. The shoulder-rest illustration is a simplified pose, not a detailed portrait; the blanket reference does not identify other people in the photo. Copy no brand marks, passenger data, or shop logos.

**Keep the visual vocabulary separate:** travel uses runway dashes, cabin seams, overhead compartments, and window mullions. Desserts use waffle weaving, layered cake, piped edges, and display glass rather than another dinner plate. The holiday uses angular light refractions, reed shade, asymmetric pool coping, and loungers rather than Nile waves or a rain umbrella. Comfort uses quilt stitches, pinched pillow piping, turned fabric, and padded seat wings rather than stars and moons. The detour uses lock timber, a receding glazed arcade, cobble fans, and shop-sign brackets rather than repeating the archived UK landmarks and awning.

The five former place themes moved unchanged to the top of `ARCHIVED_THEMES`, raising the archive from 26 to 31. Their definitions, artwork, center labels, and authored guides remain intact. The separate five-theme birthday schedule and all photo-selection state are unchanged.

**Verification completed December 1, 2026:** all 10 validator checks and all 7 renderer/gameplay regression tests pass. Isolated Edge checks exercised all five themes at 390px and 1280px widths: 25 tiles, 13 guide cards, guide/back navigation, no horizontal overflow, center-label SVG bounds, matching to completion, the 25-piece animated photo reveal, and reset. The final dessert-counter refinement was rechecked through both viewport gameplay paths. Artwork was visually reviewed alone and with frames/corners at 70px and 100px tile sizes. A deterministic baseline comparison confirmed all 31 archived definitions, guides, center renderings, and 3,348 foreground/background combinations remain unchanged, as do the scheduled birthday definitions. Browser tests used disposable profiles and a mock photo endpoint; real photo state was not advanced.

### More Little Moments — December 7 Additions

These five were added alongside the existing five after reviewing the expanded 91-photo collection and recent archived artwork. They follow the approved soft, non-sticker treatment rather than repeating the earlier bold-palette trial.

| Theme | Style | Background identity | Center illustrations | Photo references |
|-------|-------|---------------------|----------------------|------------------|
| Pull Up a Chair | Cute Light | Light terracotta, olive cream, pale slate | Shared platter, low floor spread, nested bowls, long group table | 24, 54, 63, 67 |
| The View Is Better With You | Standard | Glacier, wisteria, warm stone | Faceted panorama, stepped skyline, reflective building, viewing terrace | 26, 27, 79, 80, 112 |
| You Wear It Best | Cute Light | Orchid, jade, pale yellow | Two-piece rida, embroidered topi, casual cap, clear glasses | 25, 30, 98, 100, 104 |
| After Sunset, Still You | Standard | Periwinkle, apricot, sea glass | Hanging bulbs, night window, staggered light cluster, water reflections | 28, 45, 107 |
| One More for the Album | Standard | Lemon paper, lavender, soft coral | Fold-out album, contact sheet, overlapping prints, paired-selfie phone | 25, 30, 97, 108 |

The new vocabulary remains separate from nearby themes: group serving rather than the archived dinner menu; faceted urban views rather than landmark towers or oval airplane windows; garment construction rather than duvets; evening fittings and broken light rather than stars/moons; and paper sleeves, concertina folds and binder spines rather than cinema film strips or game-date photo corners.

The guides distinguish visible references from supporting drawings. Do not identify other people, infer a meal's recipe or occasion, name an unconfirmed building, or claim ownership of the illustrated albums, tableware or light fittings. Preserve the rida's separate upper cape and skirt; the topi's embroidery is original geometric detail, never invented sacred writing. No brands, logos, passenger data, private captions or detailed portraits are copied.

The 31 archived themes, five scheduled birthday themes, original five active themes, and December 7 daily-photo shuffle/anchor are unchanged by this addition. Existing regression tests iterate every active theme, including all ten boards, actual-renderer guide coverage and photo links.

**Verification completed December 7, 2026:** all 10 theme-validator checks and all 43 combined Tiles/Cabo regression tests pass. Edge layout checks cover the five additions at 390px and 1280px: 25 tiles, 13 guide cards, in-bounds center labels, and no horizontal overflow. Artwork was reviewed at 70px and 100px tile sizes. A deterministic baseline comparison preserves the original five active themes, all 31 archived themes, all five birthday themes, existing guides, and 4,428 rendered foreground/background combinations. Photo files, the shuffled manifest, and the rotation server are unchanged.

### Archived Places-in-Our-Story Collection

The former rotation was five places connected to your story, not a generic country/flag collection:

| Theme | Rendering style | Background identity | Center illustrations |
|-------|-----------------|---------------------|----------------------|
| Auckland: A Chapter of You | Cute Light | Fern green, glacier aqua, apricot | Kiwi, Sky Tower, study books, harbour sailboat |
| Seattle: My Side of the Map | Standard | Powder blue, orchid pink, butter yellow | Space Needle, ferry, umbrella, seaplane |
| Mumbai: Your Side of the Map | Standard | Mango, sea-glass mint, rose | Gateway of India, local train, auto-rickshaw, vada pav |
| UK: Remember Us Here? | Standard | Cherry peach, pale denim, butter yellow | Tour bus, Big Ben clock tower, Harrods-inspired facade, London Bridge |
| Egypt: You, Me & Ancient Wonders | Standard | Sand gold, Nile aqua, sunset rose | Pyramids, museum, river-tour boat, Al Jami al-Anwar courtyard fountain |

All five retain `highContrast: true`, `softIllustration: true`, and use `showThemeName: true` around the unchanged H/F center. The collection introduced 80 renderer cases and 55 authored motif explanations, rendered as 13 guide cards per theme. Backgrounds, frames, centers, and corners have location-specific geometry rather than numeric variations of one generic helper.

The UK guide includes the bus tour, Harrods, London Bridge, clock tower/Big Ben, and Ferris wheel references. The London Eye appears through an airy frame and capsule corners rather than recycling the archived fairground wheel center. London Bridge is drawn as a low deck on piers, not confused with Tower Bridge; Big Ben and the clock tower are one motif, not two landmarks.

Egypt includes a respectful zari mubarak lattice frame and Al Jami al-Anwar arcade alongside a domed courtyard-fountain center based on the supplied reference photos. Sacred references are original, restrained architectural illustrations: no depiction of Imam Husain, tomb interior, invented sacred writing, or invented ritual. The museum is a general museum symbol, not a specific museum facade. The boat depicts the stated river tour, not an assumed sailing excursion.

Keep personal references grounded in supplied details. Auckland represents studying, not an assumed graduation; Seattle and Mumbai are companion home-city themes, not claims about commutes or sightseeing. Guide copy distinguishes place symbols from confirmed shared trips. Harrods has no copied logo, wordmark, or claim about purchases.

When the place collection was introduced, the former five date themes below moved unchanged into `ARCHIVED_THEMES`, bringing the archive to 26 themes at that time. Archiving the places later raised the total to 31. Their renderer cases and authored guides remain available; all scheduled birthday themes are unchanged.

**Verification completed November 20, 2026:** all 10 validator checks and all 6 renderer/gameplay regression tests pass. Isolated Edge checks covered all five active themes at 390px and 1280px viewport widths: 25 tiles, 13 guide cards, guide navigation, no horizontal overflow, complete matching, animated photo reveal, and reset. The browser checks used a mock photo endpoint and disposable browser contexts, without changing real photo state. Revised artwork was visually checked alone and with frames/corners; all five full center titles were visually checked at 70px and 100px tile sizes and every text element passed browser SVG bounds checks. A deterministic comparison also confirmed historical artwork and guides were unchanged across 3,348 foreground/background combinations.

### Archived Date-Ideas Collection

The previous rotation was five imagined date invitations, not claims about shared past outings:

| Theme | Rendering style | Background identity | Center illustrations |
|-------|-----------------|---------------------|----------------------|
| Now Showing: Husein & Fatema | Standard | Cherry blush, butter, sky | Popcorn tub, lifted clapperboard, H/F cinema seats, open film reel |
| Dinner's on Husein | Standard | Peach, cream, pistachio | Twirled spaghetti fork, H/F-engraved cloche, bottle candle, sundae |
| Swings Before Sunset | Cute Light | Leaf green, sunshine, blue | Hanging swing, curling slide, H/F seesaw, duck |
| Meet Me at the Ferris Wheel | Cute Light | Raspberry pink, aqua, gold | Ferris wheel, carousel horse, H+F bumper car, cotton candy |
| A Little Paint, A Lot of Us | Standard | Periwinkle, apricot, lemon | Open palette, H/heart/F easel, diagonal brush and swoosh, tilted paint tube |

All five opt into `showCoupleNames: true`: the decorative center tile displays Husein and Fatema above and below the existing H/F heart. Full names stay on this non-playable keepsake and in the guides, with selected titles adding a personal nod; small initials personalize selected matchable objects without squeezing long labels into gameplay silhouettes. The guide reuses this same named center SVG. Themes without the flag keep their existing monogram unchanged.

**Design reference:** retain the clean, non-sticker birthday-era treatment: substantial palette-colored centers, slim subject-specific frames, rounded forms, and readable corner motifs. There are no cream sticker keylines, dark offset shadows, or Bold Sticker helpers. All five set `highContrast: true` and `softIllustration: true`; those flags take precedence over legacy Cute Light transforms. Centers and frames remain at authored scale and accents scale to 1.25 around their corners. Match colors remain deep and separated; softness comes from the backgrounds and artwork, not extra foreground fading.

Each theme provides 5 quiet texture cases, 3 differently structured frames, 4 distinct center silhouettes, 4 corner motifs, and all 11 authored motif explanations in `theme-guide.js`. The existing guide renders the actual board SVGs, including backgrounds and the shared H/F monogram, for 13 illustrated cards per theme.

**Keep the dates distinct:** Cinema uses ticket notches, perforated film rails, and screen curtains rather than remote controls or shared sofas. Dinner has a scalloped plate, bistro awning, and open cutlery setting. Park uses sloping swing supports, wandering rails, and picket posts instead of a generic flower/picnic collection. Fair has a peaked booth canopy, coaster rails, and splayed Ferris supports. Painting has broken brush edges, a tilted canvas stretcher, and taped paper. Do not reduce these to the same rounded rectangle with different dash patterns. Existing `renderShowTexture`, `renderDramaFrame`, and `renderDramaIllustration` helpers apply consistent treatment only; each case supplies its own subject-specific geometry.

At the date collection's introduction, the previous five drama/game-date themes were preserved unchanged in `ARCHIVED_THEMES`, bringing the archive to 21 themes at that time. Archiving the date collection subsequently raised the total to 26. Their renderer cases and illustrated guides remain available for reactivation. Scheduled birthday themes are separate and unchanged. All new art is original SVG, with no copied film imagery, brands, or attraction logos.

**Archived-theme boundaries still apply:** Our Little Game Dates refers to Photo Tiles, Hidaayat Ciphers, Ludo, Better Half, Wordle, Strands, Connections, and Pips, not H/F Deal or shared-TV assumptions. Dar-e-Nijaat remains episode-15-safe: an ordinary phone, plain non-wedding chadar, and original supporting lamp/hands illustrations, with no later gifts or plot outcomes.

### Naming & Personalization Lessons

Avoid repeating the couple's names or the same activity label in every title; that makes otherwise distinct themes sound interchangeable. Vary title rhythm while keeping the subject recognizable. Use a paired naming structure only when it expresses a deliberate relationship between themes, not as a default template for the whole collection.

Use names selectively in titles, and carry the shared identity through the H/F heart, grounded guide stories, and occasional subject-specific initials. Theme-title center labels should replace, not duplicate, full couple-name labels. Full names on every matchable object would be unreadably small at phone tile size. Personal details must preserve the objects' recognizable silhouettes and existing matching rules.

**Revising personalized artwork:**

1. Follow explicitly supplied preferences; do not infer that a person likes a food, drink, activity, or landmark simply because it fits the theme.
2. When removing a motif, check its related accents, background textures, identifiers, guide explanations, and documentation. Replace the complete reference consistently, not just its title.
3. Use supplied photos to identify the recognizable silhouette, structure, and setting for original SVG artwork. Avoid generic substitutes when a specific visual reference is available; do not invent inscriptions or unsupported personal experiences.
4. Keep retired theme definitions, artwork, and guides intact unless explicitly asked to revise them.
5. Verify revised motifs alone and with frames/corners at normal tile size. For center-label changes, preserve the H/F heart, escape text, update the guide, and check actual browser text bounds.

**Renaming an existing theme is a label change, not a redesign:**

1. Change `theme.name` in `engine.js` and the corresponding `GUIDES` key in `theme-guide.js` together. They must match exactly, including apostrophes; JavaScript escaping does not change the displayed name.
2. Update the collection table and any preview/test fixtures that hardcode the old display names.
3. Keep motif identifiers, palettes, rendering flags, archived themes, and approved artwork unchanged unless the user also requests design changes.
4. Run `node --test tools\tiles-renderer.test.js`; guide coverage catches a renamed theme whose guide key was missed.

### Non-Negotiable Quality Gates

Every new collection must satisfy all of these before it is considered complete:

1. **Instant match readability** — players must distinguish every ring, shape, and accent color at normal tile size without pausing to scrutinize shades. Different hex values are not enough.
2. **Collection-level color identity** — each active theme needs a recognizable dominant color story. Do not build six themes from minor variations of the same pink/yellow/green/blue triad.
3. **Recent-history novelty** — compare against the active set and at least the 15–20 most recently archived themes. Do not repeat their central objects, accent vocabulary, border silhouettes, or background grammar with renamed identifiers.
4. **Theme-specific rendering** — a helper is acceptable only when it produces visibly different geometry for each theme. Passing different numeric family IDs into the same five backgrounds and three borders is not sufficient.
5. **Actual-size review** — generate several boards and judge them at the size players see. Artwork that looks distinct when zoomed into SVG source may collapse into the same silhouette or color at gameplay scale.
6. **Emotional intent** — for romantic collections, novelty must not make the art cold or abstract. Preserve rounded forms, bright cheerful backgrounds, affectionate paired motifs, and specific H/F storytelling.

### Four Workflows

| # | Workflow | When | Files Modified |
|---|---------|------|---------------|
| 1 | [Brainstorm New Themes](#workflow-1-brainstorm-new-themes) | User asks for theme ideas | None (ideas only) |
| 2 | [Implement New Themes](#workflow-2-implement-new-themes) | User picks themes to build | `engine.js`, `renderer.js`, `theme-guide.js` |
| 2B | [Implement Bold Sticker Themes](#workflow-2b-implement-bold-sticker-themes) | User requests the Bold Sticker look | `engine.js`, `renderer.js` |
| 3 | [Archive / Reactivate Themes](#workflow-3-archive--reactivate-themes) | User wants to rotate themes | `engine.js` only |
| 4 | [Scheduled Birthday Themes](#workflow-4-scheduled-birthday-themes) | Date-locked special-occasion themes | `engine.js`, `renderer.js`, `app.js` |

### Architecture Quick Reference

```
engine.js (THEMES array)                     renderer.js (SVG rendering)
─────────────────────────────────            ──────────────────────────────────────
Theme {                                      renderBg(attr)     → switch(attr.pattern)
  name, emoji,                                 attr.color = boardBg.color
  style?,  ← optional rendering convention    const o = 0.35  (global bg opacity)
  highContrast?,      ← opaque bg + quiet texture
  softIllustration?,  ← authored-size centers/frames, 1.25 accents with highContrast
  showCoupleNames?,   ← legacy named decorative center only
  showThemeName?,     ← theme-title decorative center only
  palette: {
    bg:     [3 colors],  ← per-tile tint       → 5 cases per theme
    ring:   [4 colors],  ← matchable
    shape:  [3 colors],  ← matchable         renderRing(attr)   → switch(attr.style)
    accent: [3 colors],  ← matchable           attr.color = one of palette.ring[]
  },                                           → 3 cases per theme
  bgPatterns:   [5],  ← board bg only
  ringStyles:   [3],  ← 4×3=12 pool items   renderShape(attr)  → switch(attr.shape)
  shapeNames:   [4],  ← 4×3=12 pool items     attr.color = one of palette.shape[]
  accentShapes: [4],  ← 4×3=12 pool items     const o = 0.85  (shape opacity)
  boardBg: { pattern, color },                 → 4 cases per theme
}
                                             renderAccent(attr) → switch(attr.accentShape)
Pool math: each dimension needs exactly 12     loops CORNERS=[[16,16],[84,16],[16,84],[84,84]]
items. ring: 4 colors × 3 styles = 12.        attr.color = one of palette.accent[]
shape: 4 names × 3 colors = 12.               uses `out += ...; break;` (NOT return)
accent: 4 shapes × 3 colors = 12.             → 4 cases per theme
bg is NOT in pools (board-level only).
                                             TOTAL: 16 new renderer cases per theme
```

### Supported Rendering Styles

The theme schema and matching engine stay the same for every visual style. A style changes only how a theme's 16 renderer cases are drawn.

| Style | Theme property | Rendering approach |
|-------|----------------|--------------------|
| Standard | Omit `style` | Direct palette-colored SVG with normal opacity and stroke minimums |
| Cute Light | `style: 'cute-light'` | Rounded romantic SVG with airy ring/accent treatment; sizing depends on the high-contrast and soft-illustration flags described below |
| Bold Sticker | `style: 'bold-sticker'` | Chunky colored SVG layered over a cream keyline and dark offset shadow |

`style` selects a renderer convention only; it never changes the theme schema, matching rules, or validator requirements. Cute Light receives the shared airy treatment in `renderer.js`, while Bold Sticker cases provide their own keyline and shadow layers. Each theme still requires the standard palette counts, pool math, globally unique identifiers, renderer coverage, and contrast checks. (Board *selection* can branch on other metadata — see Workflow 4 for date-scheduled themes — but that only affects which theme object is chosen, never how its 16 cases are matched.)

---

### Workflow 1: Brainstorm New Themes

**Trigger**: User says "give me theme ideas", "what new themes should we add", etc.

**Procedure:**

1. **Read current active themes** — open `engine.js`, read the `THEMES` array. Note each theme's name, emoji, and `palette.bg` colors. Present them to the user in this format:
   ```
   Current active themes (N):
   - [Name] [emoji] — [bg color descriptions] ([intensity])
   - ...
   ```

2. **Read archived themes** — scan `ARCHIVED_THEMES` in the same file. Note names to avoid re-proposing (unless explicitly reactivating). Present count to user. For implementation planning, inspect at least the **15–20 most recently archived themes**, including their shape, accent, ring, and background identifiers—not only their display names.

3. **Assess the current palette spread** — categorize each active theme by intensity:
   - **Light**: pastel/soft bg colors (HSL lightness > 60%)
   - **Medium**: mid-tone bg colors (HSL lightness 40-60%)
   - **Bold**: dark or vivid bg colors (HSL lightness < 40% or saturation > 80%)
   
   Identify which intensity bands are over/under-represented. If 4 of 6 themes are light pastels, new themes should be medium or bold.

4. **Assess the current style spread** — count active themes by rendering style:
   - **Standard**: no `style` property
   - **Cute Light**: `style: 'cute-light'`
   - **Bold Sticker**: `style: 'bold-sticker'`

   Identify under-represented styles. Recommendations should improve or preserve style variety rather than defaulting every new idea to Standard.

5. **Identify dominant hue families** — list which hue families are already used across all active themes' bg colors. If blue appears in 3 themes, avoid proposing another blue-dominant theme.

6. **Generate 5–7 theme ideas** with these criteria:
   - **Novelty**: Not similar to any active theme or the 15–20 most recently archived themes. Changing names while reusing hearts, stars, bows, gifts, flowers, cups, or the same border geometry does not count as novelty.
   - **Rich element vocabulary**: The theme concept must support at least 4 distinct shapes, 4 distinct accents, 3 distinct ring styles, and 5 bg patterns — all visually different from each other
   - **Unique color identity**: Each proposed theme should have a signature dominant color family NOT already dominant in active themes. When proposing a multi-theme collection, describe how a player will identify each theme from color alone.
   - **Variety of intensity**: Propose a mix of light, medium, and bold themes
   - **Variety of style**: Recommend ideas across the three supported rendering styles. A normal 5–7 idea set should include a suitable mix of Standard, Cute Light, and Bold Sticker options unless the user explicitly restricts the style.
   - **Style fit is the primary rule**: Assign each idea the style that best supports its subject and visual vocabulary. Never force a theme into a style merely to satisfy a numerical balance.
   - **Do not rotate styles mechanically**: Bold Sticker needs chunky recognizable silhouettes. Cute Light suits bright, romantic, playful subjects with airy detail. Standard is best when the subject naturally reads through borders, a central icon, and corner accents.
   - **Style balance is the tie-breaker**: Only when two styles fit equally well, prefer the style with fewer active themes.
   - **Implementability**: Shapes/accents should be achievable in simple SVG (paths, circles, rects, polygons). Avoid themes that require complex illustrations.

7. **Present ideas** to the user with:
   - Theme name + emoji
   - 1-line vibe description
   - Recommended rendering style
   - Why that style fits the subject
   - Proposed signature colors (bg feel)
   - Intensity category (light/medium/bold)
   - Style-appropriate visual vocabulary:
     - Standard: sample rings, center shapes, and corner accents
     - Cute Light: rounded romantic centers, paired storytelling details, airy but theme-specific borders, and playful accents
     - Bold Sticker: sample chunky sticker silhouettes, patch borders, and decal accents
   
   Let the user pick which themes to implement. If the user selects a theme but does not confirm its recommended style, ask whether to use the recommended style before coding.

---

### Workflow 2: Implement New Themes

**Trigger**: User says "let's do [theme names]", "implement these themes", etc.

**This is a 7-step procedure. Do ALL steps for EACH theme, including its illustrated guide.**

#### Step 1: Plan Color Identity (BEFORE any code)

> **The #1 lesson learned**: Themes that individually look fine can feel identical when played together. Every theme needs a **unique color fingerprint**, and every matchable palette needs colors that are instantly distinguishable at actual tile size.

**Exact procedure:**

1. Open `engine.js` and extract ALL `palette.bg` arrays from every active theme in `THEMES`.

2. For each active theme, classify:
   - **Hue family**: What color family do the 3 bg colors belong to? (e.g., "blue/green/orange", "pink/blue/mint")
   - **Intensity**: Light / Medium / Bold
   
3. For the new theme, choose 3 bg colors that:
   - ✅ Use a hue family NOT already dominant in active themes
   - ✅ Fill an intensity gap (if most themes are light, make this one bold)
   - ✅ Span ≥ 40° of HSL hue across the 3 colors (validator enforces this)
   - ✅ Are visually distinct from each other (not 3 shades of the same blue)
   - ❌ Do NOT reuse the same "blue + green + warm" triad that many themes default to

4. For element colors (ring/shape/accent), choose colors with:
   - ✅ HSL lightness ≤ 50% (Material Design 600–900 range) — these render on near-white tiles
   - ✅ No color that matches any bg color in the same theme (element would disappear on that bg tile)
   - ✅ All colors within each group perceptually separated. `validate-themes.js` requires a minimum CIE Lab distance of **45** for active ring, shape, and accent palettes.
   - ✅ Prefer clearly separated hue families such as red/green/cyan/blue over nearby dark shades such as berry/chocolate, blue/teal, or green/teal
   - ✅ Keep cute softness in `palette.bg`; use saturated jewel-tone colors for matchable elements when necessary for instant recognition
   - ❌ NEVER use: white (`#ffffff`), near-white (`#eeeeee`), light gray (`#cccccc`), bright yellow (`#ffeb3b`, `#ffff00`, `#ffd740`), or any pastel as an element color

5. **Present the planned palette to the user** before coding:
   ```
   [ThemeName] planned palette:
   BG: #hex1 (description), #hex2 (description), #hex3 (description)
   Identity: [intensity] — [signature description]
   Compared to active themes: [why this is different]
   ```

6. **For a multi-theme collection, present the collection matrix before coding:**
   ```
   Theme                    Dominant identity       Closest active theme       Why still distinct
   Strawberry Kisses        Berry/blush/mint        [name]                     [difference]
   Butterfly Wishes         Lavender/aqua/lime      [name]                     [difference]
   ```
   If two rows sound interchangeable, redesign one palette before implementing either theme.

#### Step 2: Define Theme Object (engine.js)

**Exact procedure:**

1. Open `engine.js`, find the active `const THEMES = [` declaration by symbol, not a remembered line number.

2. Find the closing `];` of the active `THEMES` array immediately before the Birthday Countdown Themes section. Do not add ordinary themes to `BIRTHDAY_THEMES` or `ARCHIVED_THEMES`.

3. **Add the new theme object BEFORE the closing `];`**, after the last existing theme. Follow this exact template:

```javascript
  {
    name: 'ThemeName', emoji: '🎯',
    palette: {
      bg:     ['#hex1', '#hex2', '#hex3'],
      ring:   ['#hex1', '#hex2', '#hex3', '#hex4'],
      shape:  ['#hex1', '#hex2', '#hex3'],
      accent: ['#hex1', '#hex2', '#hex3'],
    },
    bgPatterns:   ['themename-pat1', 'themename-pat2', 'themename-pat3', 'themename-pat4', 'themename-pat5'],
    ringStyles:   ['themename-ring1', 'themename-ring2', 'themename-ring3'],
    shapeNames:   ['themename-shape1', 'themename-shape2', 'themename-shape3', 'themename-shape4'],
    accentShapes: ['themename-acc1', 'themename-acc2', 'themename-acc3', 'themename-acc4'],
    boardBg:      { pattern: 'solid', color: '#hex' },
  },
```

4. **Verify counts** (the validator catches these but catch them early):
   - `palette.bg` — exactly 3
   - `palette.ring` — exactly 4
   - `palette.shape` — exactly 3
   - `palette.accent` — exactly 3
   - `bgPatterns` — exactly 5
   - `ringStyles` — exactly 3
   - `shapeNames` — exactly 4
   - `accentShapes` — exactly 4

5. **Verify name uniqueness** — search renderer.js for each pattern/style/shape/accent name. If ANY name already exists as a `case` label, rename it (prefix with theme name, e.g., `'circus-star'` not `'star'`).

6. **boardBg rules:**
   - `pattern` must be either `'solid'` or one of the names in `bgPatterns`
   - `color` should be the theme's dominant/primary color
   - When in doubt, use `'solid'` — it's the safest choice (no visual confusion)

#### Step 3: Add Renderer Cases (renderer.js)

**Add exactly 16 case blocks** across 4 switch statements. `renderer.js` is large and grows with every archived theme; locate functions and insertion points by symbol name and nearby theme headers, never by remembered line number.

##### 3a: Background patterns — `renderBg()` (5 cases)

**Function location**: Search for `function renderBg(attr)`. Add cases inside its `switch(attr.pattern)` before `default: return '';`.

**Function signature and available variables:**
```javascript
function renderBg(attr) {
  const c = attr.color;    // boardBg.color from engine.js
  const o = 0.35;          // global bg opacity — use this, don't hardcode
  switch (attr.pattern) {
    // ... existing cases ...
    
    // ── YourTheme ──           ← ADD COMMENT HEADER
    case 'your-pattern-name': {  ← ADD YOUR CASES BEFORE default:
      // Build SVG string, return it
    }
    
    default: return '';          ← DO NOT DELETE THIS LINE OR THE } BELOW IT
  }
}                                ← DO NOT DELETE THIS CLOSING BRACE
```

**Rules for bg patterns:**
- ✅ Start each pattern with a base tint rect: `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`
- ✅ Add decorative elements on top (lines, dashes, texture marks)
- ✅ Give each theme a distinct pattern grammar: for example rows, sweeping curves, vertical steam, staff lines, spiral tracks, or botanical hatching
- ✅ If using a shared helper, inspect the generated SVG and confirm themes differ in structure—not merely spacing, stroke width, or a numeric seed
- ❌ NEVER use circles, rings, or geometric shapes — they'll be confused with game elements
- ❌ NEVER use elements positioned in corners — they'll be confused with accents
- For randomness: `const rng = mulberry32(c.charCodeAt(1));` then `rng()` returns 0-1

**Template — bg pattern with subtle texture:**
```javascript
    // ── MyTheme ──
    case 'my-texture': {
      let s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25}"/>`;
      // Add decorative texture on top
      for (let i = 0; i < 5; i++) {
        s += `<line x1="${10+i*20}" y1="4" x2="${10+i*20}" y2="96" stroke="${c}" stroke-width="0.5" opacity="${o*0.3}"/>`;
      }
      return s;
    }
```

##### 3b: Ring styles — `renderRing()` (3 cases)

**Function location**: Search for `function renderRing(attr)`. Add cases inside its `switch(attr.style)` before `default: return '';`.

**Function signature and available variables:**
```javascript
function renderRing(attr) {
  const c = attr.color;    // one of palette.ring[] colors
  switch (attr.style) {
    // ... existing cases ...
    // ADD YOUR CASES BEFORE default:
    default: return '';
  }
}
```

**Rules**: `stroke-width ≥ 2.5`, `opacity ≥ 0.6`. Rings are borders/frames around the tile edge.

The three ring styles must also have different silhouettes. A rounded rectangle, the same rectangle with dashes, and the same rectangle with a second inset line are not enough for a fresh theme collection. Use subject-specific structures such as canopies, rails, wing fans, tray ovals, perches, crossed sashes, or botanical arches.

**Template — simple rect border:**
```javascript
    // ── MyTheme ──
    case 'my-border': {
      const c = attr.color;
      return `<rect x="4" y="4" width="92" height="92" rx="8"
        fill="none" stroke="${c}" stroke-width="4" opacity="0.8"/>`;
    }
```

**Template — double border:**
```javascript
    case 'my-double': {
      const c = attr.color;
      return `<rect x="3" y="3" width="94" height="94" rx="7" fill="none" stroke="${c}" stroke-width="3" opacity="0.7"/>` +
             `<rect x="9" y="9" width="82" height="82" rx="4" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.7"/>`;
    }
```

**Template — dashed border:**
```javascript
    case 'my-dashed': {
      const c = attr.color;
      return `<rect x="4" y="4" width="92" height="92" rx="6"
        fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="8 4" opacity="0.7"/>`;
    }
```

##### 3c: Center shapes — `renderShape()` (4 cases)

**Function location**: Search for `function renderShape(attr)`. Add cases inside its `switch(attr.shape)` before `default: return '';`.

**Function signature and available variables:**
```javascript
function renderShape(attr) {
  const c = attr.color;    // one of palette.shape[] colors
  const o = 0.85;          // shape opacity convention — always use this
  switch (attr.shape) {
    // ... existing cases ...
    // ADD YOUR CASES BEFORE default:
    default: return '';
  }
}
```

**Rules**: Shapes render in the CENTER of the tile (~50,50). Keep within roughly x:25-75, y:25-75 to avoid overlap with ring borders and corner accents.

For legacy `cute-light` without `highContrast`, `createTileSVG()` currently applies `translate(11 11) scale(1.1)` to shapes, plus decorative H/F flourishes. This is not a centered transform. Inspect the actual rendering path rather than relying on the historical 0.78-scale description; avoid tiny internal details.

The active date-ideas collection sets `highContrast: true`. This opt-in uses each theme's opaque pastel background triad, reduces background texture opacity to 8%, and removes the extra foreground fade. By default, shapes scale to 1.15 around (50,50), accents scale to 1.6 around their own corners, and rings retain 0.92 scale. The new collection also sets `softIllustration: true`, which leaves centers and rings at scale 1 and uses 1.25-scale accents for more breathing room. Both paths omit the extra Cute Light monogram flourishes. These flags control legibility and spacing, not sticker styling; the new themes use plain SVG artwork. Other collections retain their existing rendering.

**Template — simple filled shape:**
```javascript
    // ── MyTheme ──
    case 'my-circle': {
      const c = attr.color;
      const o = 0.85;
      return `<circle cx="50" cy="50" r="16" fill="${c}" opacity="${o}"/>`;
    }
```

**Template — compound shape (multiple SVG elements):**
```javascript
    case 'my-star': {
      const c = attr.color;
      const o = 0.85;
      return `<polygon points="50,30 55,45 70,45 58,55 62,70 50,60 38,70 42,55 30,45 45,45"
        fill="${c}" opacity="${o}"/>`;
    }
```

**Template — path-based shape:**
```javascript
    case 'my-custom': {
      const c = attr.color;
      const o = 0.85;
      return `<path d="M50 32 C60 32 68 40 68 50 C68 60 60 68 50 68 C40 68 32 60 32 50 C32 40 40 32 50 32Z"
        fill="${c}" opacity="${o}"/>`;
    }
```

##### 3d: Corner accents — `renderAccent()` (4 cases)

**Function location**: Search for `function renderAccent(attr)` after the `CORNERS` constant. Add cases inside its `switch(attr.accentShape)` before `default: break;`.

**⚠️ renderAccent is DIFFERENT from the other functions** — it loops over 4 corners and uses `break` + `out +=`, NOT `return`:

```javascript
const CORNERS = [[16, 16], [84, 16], [16, 84], [84, 84]];

function renderAccent(attr) {
  const c = attr.color;    // one of palette.accent[] colors
  let out = '';
  for (const [cx, cy] of CORNERS) {
    switch (attr.accentShape) {
      // ... existing cases ...
      // ADD YOUR CASES BEFORE default:
      default: break;       // note: `break` not `return ''`
    }
  }
  return out;
}
```

**CRITICAL**: Each case MUST use `out += ...; break;` — NOT `return`. The loop runs 4 times (once per corner). `cx` and `cy` are the corner coordinates.

**Rules**: `opacity ≥ 0.6`, circle `r ≥ 2.5`, `stroke-width ≥ 1.5`.

**Template — filled dots:**
```javascript
      // ── MyTheme ──
      case 'my-dots':
        out += `<circle cx="${cx}" cy="${cy}" r="4" fill="${c}" opacity="0.7"/>`; break;
```

**Template — small diamonds:**
```javascript
      case 'my-diamonds':
        out += `<polygon points="${cx},${cy-5} ${cx+5},${cy} ${cx},${cy+5} ${cx-5},${cy}"
          fill="${c}" opacity="0.7"/>`; break;
```

**Template — corner squares:**
```javascript
      case 'my-squares':
        out += `<rect x="${cx-4}" y="${cy-4}" width="8" height="8" rx="1.5"
          fill="${c}" opacity="0.7"/>`; break;
```

**Template — stroked circles (outline only):**
```javascript
      case 'my-rings':
        out += `<circle cx="${cx}" cy="${cy}" r="5" fill="none"
          stroke="${c}" stroke-width="2" opacity="0.7"/>`; break;
```

#### Step 4: Add the Illustrated Theme Guide (theme-guide.js)

Every new theme must ship with a complete **Behind the tiles** guide, not just artwork. Add an entry to `GUIDES` keyed by the exact `theme.name`:

```javascript
  'ThemeName': {
    intro: 'Describe the theme story and how its objects fit together.',
    background: 'Explain the background texture, palette, and their references.',
    elements: {
      'themename-shape1': ['Human-readable title', 'Explain what this object refers to and why it was drawn this way.'],
      // Add all remaining shapeNames, ringStyles, and accentShapes.
    },
  },
```

1. Supply a specific `[title, description]` for **every** identifier in `shapeNames` (4), `ringStyles` (3), and `accentShapes` (4): exactly **11 entries**, with no stale or misspelled keys.
2. Explain the references and design choices in reader-friendly language. For drama themes, distinguish recognizable series references from original supporting symbols; respect the user's viewing progress and avoid spoilers or invented scene claims.
3. Explain the background treatment in `background`. The guide automatically adds the shared H/F heart explanation, giving **13 illustrated cards** in total. Do not add a heart identifier to `elements`.
4. Reuse the existing guide renderer: it displays the actual board SVGs through `createTileSVG()` and `createCenterHeartSVG()`, including the current palette and scaling. Do not create separate icons, emoji substitutes, or copied SVG paths for the descriptions.
5. Keep descriptions synchronized whenever a motif is renamed or redesigned. Generic fallback descriptions support older/scheduled themes but are **not a substitute for authored explanations in a new theme**.

#### Step 5: Validate

Run from the repository root:

```powershell
node validate-themes.js
node --test tools\tiles-renderer.test.js
```

**All 10 checks must be green ✅ before committing.** If any fail:

| Check | What It Catches | How to Fix |
|-------|----------------|-----------|
| Syntax | Missing braces, unclosed strings | Look at the line number in error. Usually a deleted `}` or missing backtick. |
| Pool math | Wrong counts (needs 4×3=12 per dimension) | Count your arrays: bg=3, ring=4, shape=3, accent=3, bgPatterns=5, ringStyles=3, shapeNames=4, accentShapes=4 |
| Name uniqueness | Duplicate case labels across themes | Rename the duplicate — prefix with theme name |
| Engine→Renderer coverage | Pattern defined in engine.js but no case in renderer.js | Add the missing case block in the right function |
| Duplicate cases | Same label twice in one function | Search for the label, remove the duplicate |
| Function dependencies | Calling undefined functions | If using `mulberry32`, it's at the top of renderer.js — already defined |
| Color distinctness | Duplicate colors, or active match colors with CIE Lab distance below 45; opt-in high-contrast backgrounds below Lab distance 20 or foreground/background contrast below 3:1 | Replace near-neighbor shades; check every foreground/background pairing, accounting for opacity |
| Bg hue diversity | All 3 bg colors same hue (needs 40°+ spread) | Replace one bg color with a different hue family. Warm tones (~15°) are close to each other — pair with a cool tone (180°+). |
| boardBg validation | Missing boardBg property | Add `boardBg: { pattern: 'solid', color: '#hex' }` |
| Orphan cases | Cases in renderer with no theme using them | Warning only — OK for archived themes. Ignore. |

**The renderer regression tests must also pass.** They cover soft/legacy scaling, active and scheduled foreground variants across all backgrounds, guide coverage for exactly 11 motif identifiers, archived opt-in named centers, current and archived theme-title centers with escaped text and unchanged H/F monograms, balanced/wrapped natural-language titles without invented punctuation, and three complete generated boards per active theme through matching and reset. The engine test proves solvability; browser checks are still needed for the animated photo reveal and actual title bounds.

Archived renderer cases intentionally remain available for reactivation, so orphan-case warnings are expected. Do not delete historical artwork merely to eliminate warnings; distinguish these from failed checks or missing coverage for an active theme.

#### Step 6: Manual Verification (IMPORTANT — validator cannot judge the full board)

The validator catches structural errors and minimum match-color distance, but it cannot decide whether a board is effortless to read, emotionally coherent, or visually original. Check these manually:

1. **Generate multiple boards** — reload until every palette color and most visual variants appear. One favorable board is not sufficient.

2. **Use the one-second test** — at normal browser size, glance at the board for one second. Every ring color, shape color, and accent color should form an obvious category. If two colors require comparison tile-by-tile, replace one.

3. **Check same-type colors first** — compare ring against ring, shape against shape, and accent against accent. Near-neighbor shades such as berry red versus chocolate brown can pass casual code review but fail during play.

4. **Element color lightness** — Eyeball every ring/shape/accent hex. If it looks light/pastel, it may disappear on the near-white tile. Verify HSL lightness ≤ 50%.

5. **Bg-vs-element collision** — Any matchable color can land on any tile tint. Verify every ring, shape, and accent remains legible across all three backgrounds.

6. **Cross-theme identity** — Compare screenshots of all new themes side by side. Each should have a clearly different dominant color impression, background grammar, border silhouette, and center-object vocabulary.

7. **Recent-history comparison** — compare against screenshots or renderer definitions for the 15–20 latest archived themes. Reject renamed repeats of recent cups, gifts, bows, generic hearts, bouquets, watering cans, stars, flowers, or identical helper-generated borders.

8. **Romantic/cute intent** — after improving contrast and novelty, verify the theme still feels affectionate and playful. High-separation colors should support the art, not turn the collection harsh. Keep soft backgrounds, rounded geometry, paired H/F details, and a clear romantic interaction.

9. **Center scale** — centers should be recognizable immediately and visually balanced with the rings. Check the renderer branch: high-contrast shapes normally use centered 1.15 scaling, or scale 1 with `softIllustration`; legacy Cute Light uses a different transform. Increase source geometry rather than adding fragile tiny details.

10. **Illustrated guide** — scroll below the board and use **Explore this theme** / **Back to game** on mobile and desktop. Confirm all 13 cards appear, the 11 motif previews use the exact corresponding board artwork, and descriptions match the visible designs. Start a new game to check that the guide switches themes. Clear matches and complete a win/reset to confirm guide previews remain intact and gameplay still works. Check for horizontal overflow and browser errors.

**Date-collection browser verification:** All five designs were exercised in Edge at 390×844 and 1280×900, including the personalized center, guide navigation, matching, photo reveal, and reset. For future automated checks, wait for the staggered tile entrance animation before measuring or taking screenshots; an early capture can make correctly sized tiles appear shrunken. Use an isolated test server with a mocked `/api/tiles/photo` response rather than advancing real photo-selection state. Confirm full center names fit within the SVG viewBox, no horizontal overflow occurs, and guide previews remain intact while board attributes disappear.

#### Step 7: Commit & Deploy

```powershell
git add public\tiles\engine.js public\tiles\renderer.js public\tiles\theme-guide.js
git commit -m "Add [ThemeName] theme to Photo Tiles

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
git push
```

Auto-deploys to Render.com (~2 min). Hard-refresh (Ctrl+Shift+R) to bypass cache.

**If implementing multiple themes at once**: Add all theme objects to engine.js, all renderer cases to renderer.js, and all guide entries to theme-guide.js. Run both validation commands, complete the browser checks, and commit the collection together. Don't do one theme at a time.

---

### Workflow 2B: Implement Bold Sticker Themes

**Trigger**: User asks for "Bold Sticker", "sticker style", "decal style", or wants a visually heavier alternative to the standard themes.

Bold Sticker is a rendering convention, not a new game mode. Matching, board generation, palettes, pool math, and validator behavior are identical to Workflow 2. Follow every step in Workflow 2, then apply the rules below to all 16 renderer cases.

#### Theme Object

Add the optional style marker immediately after `name` and `emoji`:

```javascript
  {
    name: 'Theme Stickers', emoji: '🏷️',
    style: 'bold-sticker',
    palette: {
      // Standard palette counts and color rules still apply.
    },
    // Standard pattern/style/shape/accent arrays and boardBg.
  },
```

If making a sticker variant of an existing theme:

1. Keep the original theme unchanged unless the user explicitly asks to replace it.
2. Give the variant a distinct display name such as `Stadium Stickers`.
3. Give every identifier a new global prefix. Never reuse the original theme's renderer case names.
4. Create a new style-specific palette. Never copy the Standard theme palette unchanged.
5. Use related subject matter so the visual-style comparison is meaningful, but do not simply duplicate the original SVG paths.

#### Visual Identity

Every matchable sticker element uses three layers:

```
back:   dark shadow/backing, offset approximately (+2.5,+3) to (+3,+4)
middle: cream keyline, thick enough to separate the element from every tile tint
front:  palette color, carrying the actual matchable color identity
```

Reference defaults from the first approved pilot:

| Role | Default | Purpose |
|------|---------|---------|
| Keyline | `#fff4d6` | Warm cream separation without introducing a matchable palette color |
| Shadow | `#172033` | Deep navy backing visible against light and saturated tints |
| Shadow offset | `translate(3 4)` or coordinate offset `(+2.5,+3)` | Creates the physical decal effect |

These constants may change for a future collection only if the replacement keyline and shadow pass the same contrast matrix. Do not add keyline or shadow colors to the theme palette: they are rendering support colors, not matchable attributes.

#### Palette Rules

All standard palette rules still apply, plus:

- A Bold Sticker theme MUST have a style-specific palette. Adding keylines and shadows to an unchanged Standard palette is not a complete style conversion.
- Use saturated `palette.bg` colors so the theme reads as bold rather than pastel or muted.
- Change the palette's overall identity, not only one hex value. The three bg colors should form an unmistakably bolder fingerprint than the Standard theme or the theme's previous version.
- Keep ring, shape, and accent palette colors dark or medium (HSL lightness <= 50%).
- The foreground palette color must contrast with both the cream keyline and dark shadow.
- Internal details drawn over the foreground should normally use the shadow color.
- Do not rely on the cream keyline to rescue an extremely light foreground color.
- Compare the proposed palette against every active Bold Sticker theme. Avoid reusing the same saturated triad, even when the subject matter is different.

#### Background Patterns (5)

Backgrounds are not stickers and do not receive keylines or shadows. They remain subtle, non-matchable textures:

- Start with the standard base tint rect at `opacity="${o*0.25}"`.
- Use sparse scuffs, fibers, stitches, hatching, scan lines, or print grain.
- Keep decorative line opacity around `${o*0.24}` to `${o*0.28}`.
- Avoid centered icons, closed frames, circles, corner decorations, or anything resembling a ring, shape, or accent.
- A patterned `boardBg` is allowed only when the pattern remains visually subordinate. Otherwise use `solid`.

#### Sticker Rings (3)

Rings use nested outlines in this order:

1. Offset or expanded dark backing: `stroke-width` approximately 7.
2. Cream keyline: `stroke-width` approximately 7-8.
3. Palette-colored foreground: `stroke-width` approximately 3.5-4.5.

Template:

```javascript
case 'prefix-patch-frame':
  return `<rect x="8" y="8" width="88" height="88" rx="11"
      fill="none" stroke="#172033" stroke-width="7" opacity="0.9"/>` +
    `<rect x="4" y="4" width="92" height="92" rx="11"
      fill="none" stroke="#fff4d6" stroke-width="8" opacity="0.96"/>` +
    `<rect x="4" y="4" width="92" height="92" rx="11"
      fill="none" stroke="${c}" stroke-width="4.5" opacity="0.96"/>`;
```

Ring requirements:

- Keep all strokes inside the 100x100 viewBox.
- Preserve the minimum standard ring stroke and opacity requirements.
- The three ring styles must remain structurally distinct, not merely different dash arrays.
- Good variants include patch frame, varsity double border, ticket/perforated patch, stitched badge, or shield edge.

#### Sticker Center Shapes (4)

Shapes should use chunky, immediately recognizable silhouettes. Build each shape inside a group using:

1. A translated dark filled/stroked copy for the shadow.
2. A foreground copy with a cream stroke and `paint-order="stroke"`.
3. Optional internal details in the dark shadow color.

Template:

```javascript
case 'prefix-sticker-shape':
  return `<g opacity="${o}" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="..." transform="translate(3 4)"
      fill="#172033" stroke="#172033" stroke-width="6"/>` +
    `<path d="..." fill="${c}" stroke="#fff4d6"
      stroke-width="6" paint-order="stroke"/>` +
    `<path d="..." fill="none" stroke="#172033" stroke-width="3.5"/>` +
    `</g>`;
```

Shape requirements:

- Keep the cream keyline visually continuous around the silhouette.
- Use rounded line joins where sharp SVG joins would create spikes.
- Keep the shadow visibly offset; a centered dark outline alone does not create the sticker effect.
- Keep the complete sticker approximately within x:23-77 and y:21-77 so the keyline and shadow do not collide with rings or accents.
- Retain the shape opacity convention `o = 0.85`.

#### Sticker Corner Accents (4)

Accents use the same shadow-keyline-foreground layering at a smaller scale. Continue using `out += ...; break;` inside the four-corner loop.

Template:

```javascript
case 'prefix-sticker-badge':
  out += `<circle cx="${cx+2.5}" cy="${cy+3}" r="7"
      fill="#172033" opacity="0.9"/>` +
    `<circle cx="${cx}" cy="${cy}" r="7"
      fill="#fff4d6" opacity="0.96"/>` +
    `<circle cx="${cx}" cy="${cy}" r="4.5"
      fill="${c}" opacity="0.92"/>`; break;
```

Accent requirements:

- Use an offset of roughly `(+2.5,+3)`, scaled consistently across all four accents.
- The cream keyline must remain visible between shadow and foreground.
- Keep accents inside the corner safe area around `(16,16)`, `(84,16)`, `(16,84)`, `(84,84)`.
- Preserve standard accent minimums: opacity >= 0.6, circle radius >= 2.5, outline stroke >= 1.5.
- Avoid excessive detail; accents must remain identifiable at game size.

#### Bold Sticker Contrast Matrix

The validator does not check the support layers. Manually verify every new sticker theme:

| Pair | Required result |
|------|-----------------|
| Tile tint vs dark shadow | Shadow remains clearly visible on all 3 bg tints |
| Tile tint vs cream keyline | Keyline remains visible and does not blend into the tile surface |
| Cream keyline vs foreground | Foreground edge is unmistakable |
| Dark shadow vs foreground | Offset depth is visible rather than merging into one dark mass |
| Internal detail vs foreground | Detail remains legible on all 3 shape colors |
| Accent vs ring | Corner stickers remain separate from the ring border |
| Shape vs accent | Center silhouette remains dominant |
| Background texture vs matchable layers | Texture never resembles a ring, center icon, or corner badge |
| Sticker palette vs Standard palette | Sticker theme has a clearly bolder, independently recognizable color fingerprint |
| Sticker palette vs other sticker themes | No two Bold Sticker themes share the same dominant color triad |

Also compare the sticker theme directly beside its standard counterpart. The sticker version should be recognizable as the same subject but immediately distinguishable by silhouette weight, keyline, shadow, and saturated presentation.

#### Validation and Review

Run the unchanged validator from the repository root:

```bash
node validate-themes.js
```

All 10 checks must pass. Then perform these Bold Sticker-specific checks:

1. Confirm exactly 5 bg, 3 ring, 4 shape, and 4 accent cases.
2. Confirm all case names use the sticker theme's unique prefix.
3. Search each ring for all three layers: shadow, keyline, foreground.
4. Search each shape for a translated shadow and cream keyline.
5. Search each accent for offset shadow, keyline, foreground, and `out += ...; break;`.
6. Verify no support color was added to a matchable palette.
7. Confirm the theme did not retain an unchanged Standard-era palette.
8. Compare its bg triad with every other active Bold Sticker theme.
9. Perform browser review at normal mobile game size, not only zoomed-in SVG inspection.
10. Start several boards to see every palette color and as many variants as possible.

The first approved reference implementation is `Stadium Stickers` in `engine.js` and the `stkstd-*` cases in `renderer.js`.

---

---

### Workflow 3: Archive / Reactivate Themes

**Trigger**: User says "archive [theme names]", "move X to archive", "reactivate Y", etc.

#### Archiving (Active → Archived)

**Exact procedure:**

1. Open `engine.js`.

2. Find the active array by its `const THEMES = [` declaration, not a remembered line number.

3. Find the archive by its `const ARCHIVED_THEMES = [` declaration.

4. For each theme to archive:
   - **Cut** the entire theme object (from `{` to `},`) out of the `THEMES` array
   - **Paste** it at the TOP of the `ARCHIVED_THEMES` array (just after the opening `[`)
   - Add a comment if desired: `// Archived [date]`

5. **DO NOT** touch renderer.js — leave all case blocks in place. They become dead code (harmless). The validator will warn about "orphan cases" — this is expected and OK.

6. **DO NOT** touch DOCUMENTATION.md Appendix A — archived theme entries stay for historical reference.

7. Run `node validate-themes.js` — must pass (ignore orphan case warnings).

8. Verify the THEMES array still has at least 5 themes for good variety.

9. Commit:
   ```bash
   git add public/tiles/engine.js
   git commit -m "Archive [ThemeName1], [ThemeName2] themes
   
   Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
   git push
   ```

#### Reactivating (Archived → Active)

**Exact procedure:**

1. Open `engine.js`.

2. **Cut** the theme object from `ARCHIVED_THEMES`.

3. **Paste** it into the `THEMES` array (at the end, before the closing `];`).

4. **IMPORTANT**: Check palette colors against currently active themes (same as Workflow 2, Step 1). The reactivated theme may have been archived precisely because its colors were too similar to others. If the current active set has changed, the old palette may now be fine — or may still clash.

5. Run `node validate-themes.js` — must pass.

6. Commit and push.

---

### Workflow 4: Scheduled Birthday Themes

**Trigger**: A theme must appear only on specific real-world dates (e.g. a birthday countdown), never in the normal random rotation.

#### How it works

- `engine.js` exports a separate **`BIRTHDAY_THEMES`** array, structurally identical to a `THEMES` entry plus two extra fields:
  - `activeDate`: an exact `YYYY-MM-DD` string (UTC).
  - `countdownMessage`: short toast text shown alongside the theme name (optional).
  - `revealPhoto`: optional relative path (e.g. `special/anniversary-2026-12-18.jpg`). `startNewGame()` in `app.js` uses it instead of the daily `/api/tiles/photo` pick. Keep these files in `special/`, not `photos/` or the manifest, so they never enter the daily rotation.
- `BIRTHDAY_THEMES` themes are **never added to `THEMES`** and never participate in the random `Math.floor(Math.random() * THEMES.length)` pick. Only the current active themes belong to the normal rotation.
- `getScheduledBirthdayTheme()` compares today's date against each `BIRTHDAY_THEMES[i].activeDate` using the **same UTC convention as the daily photo**: `new Date().toISOString().slice(0, 10)`. No timezone library, no local-time or Asia/Kolkata conversion — this keeps board theme and daily photo rotation on identical, predictable UTC-day boundaries.
- `generateBoard()` checks the scheduled theme first: if today matches an `activeDate`, that theme is used for **every** board generated that day (including every "New Board" click) — it is deterministic, not random. Outside the 6 scheduled dates, `generateBoard()` falls back to the current `THEMES` random pick.
- Because they are date-gated rather than curated for permanent rotation, scheduled themes live in their own array instead of `THEMES`. This keeps `ARCHIVED_THEMES` (nonselectable, reference-only) conceptually separate from `BIRTHDAY_THEMES` (selectable, but only on their date).

#### Current schedule (2026 — Fatema's Birthday Countdown)

| UTC Date | Theme | Style | Toast countdown message |
|---|---|---|---|
| 2026-09-02 | September Sparkle ✨ | Standard | "4 days until Fatema's birthday" |
| 2026-09-03 | Wrapped With Love 🎁 | Standard | "3 days until Fatema's birthday" |
| 2026-09-04 | Balloons & Kisses 🎈 | Bold Sticker | "2 days until Fatema's birthday" |
| 2026-09-05 | Birthday Eve Wishes 🕯️ | Standard | "Tomorrow is Fatema's birthday" |
| 2026-09-06 | Fatema's Birthday 🎂 | Bold Sticker | "Happy Birthday, Fatema! 💖" |

Before 2026-09-02 and after 2026-09-06, the board picks randomly among the current `THEMES` entries.

#### 2026-12-18 — 4th Anniversary

| UTC Date | Theme | Style | Toast message | Reveal photo |
|---|---|---|---|---|
| 2026-12-18 | Where Our Forever Began 💍 | Soft illustration, high contrast, title label | "Happy 4th Anniversary, Fatema 🤍" | `special/anniversary-2026-12-18.jpg` |

Motifs come from the two-thrones photo it reveals: twin thrones, maang tikka, mehndi hand and a numeral **4** (shapes); throne arch, kurta collar and scalloped hem (rings); wall star, sequin chevron, filigree scroll and henna dots (accents). 10am IST on Dec 18 is 04:30 UTC on Dec 18, so the theme is active then.

#### Toast behavior (app.js)

`startNewGame()` shows `emoji + name` for every theme, same as always. When the selected theme has a `countdownMessage`, the toast appends it on a second line via `textContent` (a literal `\n`, never `innerHTML`) so no markup injection is possible, and stays visible slightly longer (3200ms vs. the normal 2000ms) so the extra line is readable. `#theme-toast` uses `white-space: pre-line` to render that line break; ordinary theme text has no `\n` so it still renders as a single line, unchanged.

#### Validation

`validate-themes.js` validates `THEMES` **and** `BIRTHDAY_THEMES` together — every scheduled theme must pass the exact same 10 checks (pool math, duplicate names, renderer coverage, orphan cases, duplicate case labels, color distinctness, bg hue diversity, etc.) as an ordinary active theme. `ARCHIVED_THEMES` remains excluded from validation, matching its existing nonselectable/reference-only status.

#### Adding another scheduled theme

1. Follow Workflow 2 (or 2B for Bold Sticker) to design the palette and write the 16 renderer cases, using a distinct identifier prefix as usual.
2. Add the theme object to `BIRTHDAY_THEMES` (not `THEMES`) in `engine.js`, with an `activeDate` and optional `countdownMessage`.
3. Run `node validate-themes.js` — it validates scheduled themes the same as active ones.
4. Manually sanity-check the date logic (e.g. temporarily log `getScheduledBirthdayTheme()`), then revert any temporary logging.

---

### Common Pitfalls (Quick Reference)

| # | Pitfall | How to Avoid |
|---|---------|-------------|
| 1 | **All themes look the same** | Plan color identity BEFORE coding (Step 0). Map against active themes. |
| 2 | **Light element colors invisible** | Ring/shape/accent lightness ≤ 50%. No whites, pastels, bright yellows. |
| 3 | **Element disappears on matching bg** | Check every element color against every bg color in the same theme. |
| 4 | **Bg pattern confused with game elements** | No circles/rings/geometry in bg patterns. Use `'solid'` when in doubt. |
| 5 | **Thin/faint elements** | Enforce minimums: ring stroke ≥ 2.5, accent r ≥ 2.5, opacity ≥ 0.6 |
| 6 | **Duplicate case name** | Prefix with theme: `'circus-star'` not `'star'`. Search renderer first. |
| 7 | **Deleted closing brace** | Add cases BEFORE `default:`. Validator catches syntax errors. |
| 8 | **All-same-hue bg** | 3 bg colors need ≥ 40° hue spread. Validator catches this. |
| 9 | **Identical palette colors** | `ring: ['#333', '#333', '#333', '#333']` makes game unsolvable. Validator catches this. |
| 10 | **Wrong pattern count** | Must be exactly 5 bgPatterns, 3 ringStyles, 4 shapeNames, 4 accentShapes. Validator catches this. |
| 11 | **Case with no return** | `case 'x': { /* forgot return */ }` — silent blank tile. Manual check. |
| 12 | **Bright yellow as element** | `#ffeb3b` or `#ffff00` — the single worst offender. Substitute deep orange `#e65100` or amber `#ff8f00`. |

### Element Size & Opacity Minimums

These thresholds were established after a sweep found **197 sub-threshold elements** across all themes. The validator does NOT check these — manual discipline required.

| Element Type | Attribute | Minimum | Why |
|-------------|-----------|---------|-----|
| Ring | `stroke-width` | 2.5 | Thinner strokes disappear at game zoom levels |
| Ring | `opacity` | 0.6 | Lower opacity blends into background |
| Accent | `opacity` | 0.6 | Must be clearly visible in corners |
| Accent | `r` (circle radius) | 2.5 | Smaller circles become invisible dots |
| Accent | `stroke-width` | 1.5 | Stroked-only accents need visible lines |
| Shape | `opacity` | 0.85 (convention) | Center shapes must dominate the tile |

**Reference "good" elements** (copy these patterns when starting):
- Ring: Azulejo `solid` — `stroke-width="5"`, full opacity
- Accent: Azulejo `circles` — `r="7"`, full opacity, solid fill
- Shape: Most shapes use `const o = 0.85` — strong and clear

### Colors That Failed in Production

These specific colors were shipped (or nearly shipped) and had to be hotfixed. Keep this list as a reference when choosing palette colors.

| Color | Hex | Theme | What Happened |
|-------|-----|-------|---------------|
| White | `#ffffff` | Noir, Arithmetic, Street Food | Completely invisible ring/shape/accent |
| Near-white | `#eeeeee` | Noir | Invisible accent |
| Light gray | `#cccccc` | Noir | Barely visible ring |
| Bright yellow | `#ffeb3b` | Arithmetic, Street Food, Tropical | Nearly invisible on white |
| Pure yellow | `#ffff00` | Neon | Invisible accent |
| Light blue | `#b3e5fc` | Arctic | Invisible accent |
| Light teal | `#80deea` | Arctic | Invisible accent |
| Light blue-gray | `#b0bec5`, `#90a4ae` | Celestial | Faint ring/accent |
| Yellow-amber | `#ffd740` | Celestial | Weak accent |
| Light tan | `#d4a574`, `#c49a6c` | Sepia | Blends with parchment tint |

**What replaced them**: Every case above was fixed by substituting a darker variant from the same hue family (e.g., Arctic `#b3e5fc` → `#0d47a1`, Noir `#ffffff` → `#222222`).

### Opacity & Layer Stack Reference

```
Board div:
  └── CSS background-image: url(photo.jpg)     ← revealed when tiles cleared
  └── Tile elements (25 total):
      ├── Active tile SVG (24 tiles):
      │   ├── Layer 1: <rect fill="white"/>                     opacity=1.0 (blocks photo)
      │   ├── Layer 2: <rect fill="${boardBg.color}"/>          opacity=0.12 (subtle tint)
      │   ├── Layer 3: board-bg-layer (if pattern != 'solid')   opacity=0.35 (global) × per-pattern hardcoded
      │   ├── Layer 4: ring SVG                                 opacity ≥ 0.6
      │   ├── Layer 5: shape SVG                                opacity = 0.85
      │   └── Layer 6: accent SVG (×4 corners)                  opacity ≥ 0.6
      └── Center tile SVG (index 12):
          ├── Layers 1-3: same as active tile
          ├── "h" text (italic serif, ring color 1)
          ├── ❤ heart path (accent color 1, scale 0.22)
          └── "f" text (italic serif, ring color 2)

CSS animations:
  .center-tile: heartPulse 1.2s infinite (double-pump: scale 1→1.12→1→1.08→1)
  .center-tile.win-reveal: opacity 0, scale 0.3 (animate out on win)
  .cascade-overlay: 25 absolutely-positioned photo slices fly in from random positions
    - Each piece: transition 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) with staggered delays
    - Completion glow: inset box-shadow rgba(196, 69, 105, 0.3)
```

### Pattern Opacity Hardcodes

Some board bg patterns have hardcoded opacity values (overriding the global 0.35). If adding a patterned bg, follow these guidelines:

| Pattern Weight | Hardcoded Opacity | Examples |
|---------------|-------------------|---------|
| Heavy (fills most of tile) | 0.3 | checkered-tablecloth, ice-crystals |
| Medium (lines/grid) | 0.3-0.35 | chalkboard, sky-gradient |
| Light (sparse elements) | 0.35 (global default) | waves, gingham |
| None | skipped entirely | solid (7 themes) |

---

## Key Bug Fixes History

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| Tiles blank after Neon/Tropical theme add | Sub-agent placed `default: return '';` but deleted the closing `}` of the switch + function in `renderBg` and `renderRing` — brace count coincidentally balanced | Re-added missing closing braces; added structural validation to catch this |
| Indian/Bollywood/Arithmetic themes blank tiles | `mulberry32()` PRNG called by 5 patterns (paisley, sequins, disco-floor, chalkboard, sequin-border) but never defined in renderer.js — `ReferenceError` crashed tile rendering | Added `mulberry32` function definition at top of renderer.js |
| Bollywood star shape never renders | Duplicate `case 'star'` in renderShape — Azulejo's 8-pointed star (earlier in file) always matched first, Bollywood's was unreachable | Renamed Bollywood's to `case 'filmi-star'` in both engine.js and renderer.js |
| Noir/Sepia game unsolvable | Palette had identical repeated colors (e.g. 3x `#212121`) — tiles visually identical but different IDs | Changed to distinct shades within same hue family |
| **7 themes washed-out / invisible bg** | Light/pastel bg palette colors (lightness 75-95%) rendered at `o=0.6` opacity over the white tile base (`rgba(255,255,255,0.88)` in style.css). Many bg patterns further reduced opacity with multipliers like `o*0.3`. Combined effect: bg colors nearly invisible. Arithmetic & Sky were unaffected because they hardcode solid rect fills at 0.82-0.88 opacity instead of using the shared `o` variable. | Two-pronged fix: (1) Bumped renderer base bg opacity from `0.6` to `0.75` (renderer.js line 18). (2) Darkened bg palette colors for Azulejo, Garden, Deco, Mosaic, Candy, Sepia, Tropical — shifting lightest hex values down 1-2 steps on the Material Design scale. All proposed colors cross-checked against shape/ring/accent palettes to avoid same-color collisions that would break tile solvability. |
| **Celestial tiles appear all-white** | `createTileSVG()` starts every tile with `fill="white" opacity="0.1"` base rect. Celestial bg patterns (starfield, nebula, aurora, cosmic-dust, void) only drew tiny decorative elements (2px stars, faint ellipses at 0.25-0.4 opacity) with NO base area fill — the white base showed through. Newer themes (Arithmetic, Sky) correctly start each bg pattern with a solid `<rect>` fill. | Added `<rect x="4" y="4" width="92" height="92" rx="6" fill="${c}" opacity="${o*0.25-0.3}"/>` as the first SVG element in all 5 Celestial bg patterns to provide a visible color base tint. |
| **36 sparse bg patterns across 10 themes** | Same root cause as Celestial: older bg patterns only drew decorative line work (dots, thin strokes, arcs) without a base area fill. Affected: Garden (5), Deco (5), Neon (5), Indian (5), Tropical (4), Mosaic (2), Candy (2), Noir (3), Sepia (3), Bollywood (2). Patterns with existing area coverage (e.g. checkerboard, gingham, sunset-gradient, disco-floor) were unaffected. | Added base tint `<rect>` as first SVG element in each sparse pattern. Opacity multiplier chosen per-theme: `o*0.25` for patterns with moderate decorative coverage, `o*0.3` for very sparse patterns (scattered dots, thin lines). |
| **Bg palette hue diversity** | Arctic theme used 3 shades of blue as bg colors — tiles looked monochrome despite technically distinct hex values. Arithmetic had 3 shades of green. | Diversified bg palettes (Arctic: blue+ice-white+lavender; Arithmetic: green+cream+brown). Added validator CHECK 9: bg hue diversity requires 40° minimum hue spread across the 3 bg colors (Noir/Sepia/Neon exempt as intentionally narrow palettes). |

### v2 Redesign-Era Fixes (April 2026)

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| **Photo bleed-through on tiles** | Old architecture: tile bg was semi-transparent, letting the underlying photo show through on uncleared tiles | v2: Added opaque `<rect fill="white"/>` as Layer 1 in `createTileSVG()`. Photo is blocked until tile is cleared (opacity → 0). |
| **Dark backgrounds on tiles** | Some themes' boardBg produced very dark tile backgrounds where ring/accent elements were invisible | v2: Changed boardBg tint to only 12% opacity (`opacity="0.12"`). Tiles are always near-white. Combined with `'solid'` pattern for 7 themes. |
| **Edge tile border clipping** | Ring borders (stroke-width 3-5) on edge tiles were clipped by the grid container's overflow hidden | Added `overflow: visible` and `padding: 4px` to `#board` container in style.css |
| **Bollywood spotlight ≈ ring confusion** | Bollywood's `spotlight` bg pattern used concentric circles — players thought circles were ring game elements | Changed Bollywood boardBg from `spotlight` to `'solid'`. Applied same fix to 6 other themes with confusing patterns. |
| **Board bg pattern too strong** | Pattern overlay at 0.75 opacity competed with matchable elements for attention | Reduced global bg pattern opacity from 0.75 → 0.35. Heavy patterns hardcoded to 0.3. |
| **197 low-visibility elements** | Across all 16 themes: 60 ring opacities < 0.6, 49 ring strokes < 2.5, 39 accent opacities < 0.6, 34 accent radii < 2.5, 15 accent strokes < 1.5 | Wrote Python audit script to scan renderer.js for sub-threshold values. Automated regex fix clamped all 197 to minimums. Validator 10/10 post-fix. |
| **Tropical yellow accent invisible** | `#ffeb3b` (bright yellow) nearly invisible on near-white tile background | Changed Tropical accent `#ffeb3b` → `#e65100` (deep orange) |
| **Arctic accents invisible** | `['#b3e5fc', '#ffffff', '#80deea']` — all pastel/white on light blue tile | Changed to `['#0d47a1', '#4a148c', '#00695c']` — all dark colors |
| **7 themes with invisible palette colors** | Ring/shape/accent palettes used whites, light grays, bright yellows, pastels — all invisible on near-white tile backgrounds | Batch fix: Arctic, Noir, Neon, Arithmetic, Street Food, Celestial, Sepia — substituted every light color with a dark variant from same hue. See the "Colors That Failed" table above. |
| **Street Food elements too thin** | Ring strokes and accent sizes below visibility thresholds — elements present but essentially invisible | Boosted ring stroke widths and accent sizes specifically for Street Food; then caught the same issue globally (the "197 fixes" above) |
| **Center heart off-center** | Heart SVG Y position was calculated from top of viewBox, not visual center | Adjusted Y translate position in `createCenterHeartSVG()` for visual centering |
| **h❤f letter spacing uneven** | "h" at x=22, heart at x=50, "f" at x=78 — gap before heart was larger than gap after | Adjusted: h at x=20, heart at x=52, f at x=80 — optically balanced |
| **Indistinguishable tile backgrounds** | `boardBg.color` tint was uniform (same color at 12% opacity for ALL tiles). All tiles looked identically near-white regardless of theme | Per-tile bg tint: `generateBoard()` assigns a random `bgColor` from `theme.palette.bg` to each tile. `createTileSVG()` renders it at 22% opacity. Tiles now have distinct colored tints. |

### Feature Additions (April 2026)

| Feature | Description | Implementation |
|---------|-------------|----------------|
| **Romantic jigsaw cascade reveal** | On win, instead of just showing the photo, 25 pieces fly in from random scattered positions and assemble the full photo like a jigsaw puzzle snapping together | `playCascadeReveal(onComplete)` in `app.js`. Creates 25 overlay divs with `background-position` slices. Fisher-Yates shuffle for random order, staggered 70ms delays, bouncy `cubic-bezier(0.34, 1.56, 0.64, 1)` easing, pink glow pulse on completion. ~2.5s total. |

---

## Photo Reveal System

### Daily Photo Rotation
Each UTC calendar day shows **one** photo as the jigsaw reveal. The server advances through the saved, shuffled manifest in order; it does not randomly choose a photo on each request.

**Key behavior:**
- The rotation restarted on **December 7, 2026**, at manifest index 0.
- Each following UTC date advances one entry, whether or not someone plays.
- Same day, multiple plays → same photo all day
- After all **91 photos**, the rotation cycles back to the first manifest entry.
- Restarts and deployments do not advance or reset the rotation.

**How it works:** `photos.js` sends the current UTC date to `/api/tiles/photo`. `server.js` loads the manifest at startup and calculates `index = ((day - ANCHOR_DAY) % length + length) % length`. `ANCHOR_DAY` is December 7, 2026. A server restart is required after changing the manifest or anchor.

`tiles-photo-state.json` is an ignored, obsolete artifact and is not read. The legacy client fallback uses localStorage only after a network failure; it is not the authoritative rotation and does not follow the shuffled manifest.

### Managing Photos

**Adding new photos:**
1. Compare incoming photos against the entire collection, using exact hashes and visual comparisons for resized/recompressed copies. Keep distinct shots; preserve source originals.
2. Copy unique image files into `public/tiles/photos/`, continuing after the highest existing photo number and retaining the actual file extension. Preserve existing filenames because authored theme guides link to specific photos.
3. If rebuilding the manifest from the folder, run from `public/tiles/`:
   ```powershell
   .\update-photos.ps1
   ```
4. Preserve or explicitly reshuffle the resulting manifest order. To restart assignments, also change the server's `ANCHOR_DAY` to the intended restart date.
5. Run the Tiles and Photo Cabo regression tests, verify every manifest file and guide reference, and restart the server. Commit/push only when requested.

**`update-photos.ps1`** scans the `photos/` folder and writes `manifest.json` as a JSON array of filenames. It does not preserve the previous shuffled order or update the server anchor, so do not run it after a deliberate shuffle unless you intend to replace that order.

**Current inventory:** 91 manifest-listed photos, approximately three months of daily reveals. On December 7, 2026, 19 supplied files were checked: 16 unique photos were added as `photo-98` through `photo-113` (including `photo-103.png`), and three exact copies of `photo-26.jpg`, `photo-52.jpg`, and `photo-58.jpg` were not imported. The whole collection was visually reviewed and perceptually compared; similar but distinct shots were retained. All previous photo IDs and guide references remain unchanged.

### Usage Tracking & Stats

The deterministic server does **not** track visits or which photos were actually viewed. `await photoStats()` reports the manifest count; its used/unused fields are placeholders, not real usage history. Old `tiles_photo_date` and `tiles_photo_index` localStorage keys belong only to the legacy network-failure fallback. There is no active `tiles_photo_log` writer.

---

## Future Ideas

### Vision
The game has a rotating set of active themes on a streamlined 5×5 / 3-dimension architecture. Background is board-level, visibility minimums are enforced, and the h❤f center tile adds personality. Future expansion should explore two directions: (1) **Pattern Mode** — a fundamentally different engine mode for monochrome themes, and (2) **UX enhancements** that improve the gameplay experience.

### Pattern Mode (Monochrome Themes)

The current engine uses **Color Mode**: `4 variants × 3 colors = 12` per dimension. This works great for colorful themes but limits monochrome designs (repeating the same color makes tiles visually identical but with different IDs, breaking solvability).

A new **Pattern Mode** would use: `12 unique patterns × 1 color = 12` per dimension. All differentiation comes from shapes, line work, and geometric complexity — not color.

`buildPools()` would need a `monochrome: true` flag (or similar) to switch between the two generation strategies.

**Inspiration:**
| Style | Description | Color Palette |
|-------|------------|---------------|
| **Moorish/Moroccan** | Compass stars, diamond frames, geometric interlocking | Black + gold on white |
| **Portuguese Azulejo (v2)** | Intricate line art tiles, floral & geometric | Blue on white |
| **Noir (v2)** | Intricate line art, stipple, crosshatch | White on black |
| **Sepia (v2)** | Vintage engraving style, ornate frames | Brown on parchment |

**Implementation effort per pattern-mode theme:**
- 12 unique ring styles (border treatments)
- 12 unique center shapes (geometric motifs)
- 12 unique corner accents (decorative details)
- 5 background patterns (board-level only)
- Total: ~41 new SVG rendering cases per theme

### UX Enhancements

| Idea | Description | Complexity |
|------|-------------|------------|
| **Theme selector** | Let players choose a specific theme instead of random | Low — add dropdown to UI, pass to `generateBoard()` |
| **Difficulty modes** | Easy (2 dims to match) vs Normal (3 dims) vs Hard (timer) | Medium — parameterize `buildPools()` |
| **Photo upload** | Let users upload their own photos for the jigsaw reveal | Medium — replace `photos.js` with upload handler |
| **Undo last move** | Let players undo their last tile selection | Low — track last selection in GameState |
| **Sound effects** | Match sound, combo sound, win jingle | Low — HTML5 Audio |
| **Structural redesigns** | Change what the 3 dimensions ARE (nested squares, concentric circles, quadrant tiles) | High — new renderer architecture |

---

## Appendix A: Theme Palette Reference (Historical)

> **DO NOT maintain active theme listings here.** Active themes change frequently via rotation. Always read `engine.js` `THEMES` array for the current active set. This appendix is a **historical record** of palette decisions and bug fixes for the original 16 v2 themes.

Each theme defines: palette (bg 3 / ring 4 / shape 3 / accent 3), 5 bg patterns, 3 ring styles, **4** center shapes, **4** corner accents, and a `boardBg` assignment.

> **v2 changes from v1**: Ring palette reduced 5→4 colors. shapeNames reduced 5→4. accentShapes reduced 5→4. Added `boardBg` per theme. Several themes had palette colors replaced for visibility (see Bug Fixes History).

### Original 16 Themes (v2 Launch)

These were the original themes at v2 launch. Many are now archived; some may have been reactivated. Check `engine.js` for current status.

#### Azulejo 🎨 (original)
- **Vibe**: Portuguese ceramic tiles
- **boardBg**: checkerboard / `#66BB6A`
- **Palette**: bg `#66BB6A, #F06292, #FFB300` / ring `#2E7D32, #C2185B, #1565C0, #6A1B9A` / shape `#43A047, #E91E63, #1E88E5` / accent `#FF6D00, #00ACC1, #AB47BC`
- **Ring styles**: solid, dashed, double
- **Shapes**: cross, flower, star, diamond
- **Accents**: circles, diamonds, squares, triangles

#### Celestial 🌙
- **Vibe**: Night sky, cosmic
- **boardBg**: solid / `#1a237e`
- **Palette**: bg `#1a237e, #4a148c, #ff8f00` / ring `#455a64, #ffab00, #00838f, #e040fb` / shape `#00838f, #e040fb, #ffab00` / accent `#5c6bc0, #00838f, #e65100`
- **v2 fixes**: Ring `#90a4ae` → `#455a64`, accent `#b0bec5` → `#5c6bc0`, `#ffd740` → `#e65100`
- **Ring styles**: glow, dotted, eclipse
- **Shapes**: crescent, starburst, hexagon, saturn
- **Accents**: tiny-stars, sparks, orbs, carets

#### Garden 🌿
- **Vibe**: Botanical, floral
- **boardBg**: solid / `#4caf50`
- **Palette**: bg `#4caf50, #ba68c8, #fbc02d` / ring `#2e7d32, #7b1fa2, #ef6c00, #00838f` / shape `#43a047, #ab47bc, #ff7043` / accent `#ff6f00, #00897b, #d81b60`
- **Ring styles**: vine, thorn, ribbon
- **Shapes**: heart, tulip, leaf, raindrop
- **Accents**: seeds, dewdrops, buds, rosettes

#### Deco ✨
- **Vibe**: Art Deco geometric
- **boardBg**: solid / `#ffb300`
- **Palette**: bg `#ffb300, #4db6ac, #e57373` / ring `#bf360c, #1b5e20, #4a148c, #01579b` / shape `#d84315, #1b5e20, #283593` / accent `#ff6f00, #2e7d32, #6a1b9a`
- **Ring styles**: thick-thin, dotted-line, fillet
- **Shapes**: arch, bowtie, pentagon, keystone
- **Accents**: rays, studs, arrows, wings

#### Mosaic 🏺
- **Vibe**: Terracotta tessellation
- **boardBg**: solid / `#8d6e63`
- **Palette**: bg `#8d6e63, #4db6ac, #ffb74d` / ring `#d84315, #00695c, #f9a825, #283593` / shape `#bf360c, #00897b, #f57f17` / accent `#e65100, #00838f, #827717`
- **Ring styles**: rope, notched, inset
- **Shapes**: octagon, arrow-shape, hourglass, shield
- **Accents**: plus-signs, arrowheads, wedges, pips

#### Candy 🍬
- **Vibe**: Sweet shop, playful
- **boardBg**: gingham / `#f06292`
- **Palette**: bg `#f06292, #81c784, #ffcc80` / ring `#c2185b, #00897b, #ff6f00, #6a1b9a` / shape `#e91e63, #00bfa5, #ff9100` / accent `#d81b60, #00acc1, #ff6d00`
- **Ring styles**: frosting, licorice, candy-dots
- **Shapes**: lollipop, gumdrop, pretzel, donut
- **Accents**: mini-sprinkles, cherries, drops, gumballs

#### Noir 🖤
- **Vibe**: Film noir, monochrome
- **boardBg**: solid / `#111111`
- **Palette**: bg `#111111, #333333, #666666` / ring `#222222, #444444, #777777, #555555` / shape `#222222, #666666, #444444` / accent `#222222, #666666, #333333`
- **v2 fixes**: Ring/shape/accent all changed from whites/light grays to dark grays (`#222-#777`). On Noir's dark boardBg, dark elements on white tiles create the intended contrast.
- **Ring styles**: sharp, etched, shadow
- **Shapes**: spade, crown, bolt-shape, mask
- **Accents**: crosshairs, slashes, corners, pins

#### Sepia 📜
- **Vibe**: Vintage parchment, antique
- **boardBg**: parchment / `#d4c4a8`
- **Palette**: bg `#d4c4a8, #c0a080, #a07850` / ring `#3e2723, #6b4423, #8b6914, #a0522d` / shape `#3e2723, #8b6914, #795548` / accent `#5c3a1e, #a0522d, #6d4c41`
- **v2 fixes**: Shape `#c49a6c` → `#795548`, accent `#d4a574` → `#6d4c41` (light tans → medium browns)
- **Ring styles**: ornate, worn, gilded
- **Shapes**: quill, compass, anchor, fleur
- **Accents**: filigree, rivets, scrolls, stamps

#### Neon 💡
- **Vibe**: Cyberpunk, electric glow
- **boardBg**: grid-lines / `#0d0221`
- **Palette**: bg `#0d0221, #1a0533, #2b0845` / ring `#ff00ff, #00ffff, #ff3366, #39ff14` / shape `#ff00ff, #00ffff, #39ff14` / accent `#ff3366, #ff6d00, #00ffff`
- **v2 fixes**: Accent `#ffff00` → `#ff6d00` (pure yellow → deep orange)
- **Ring styles**: neon-glow, pulse, wireframe
- **Shapes**: lightning, pixel-heart, pac-ghost, controller
- **Accents**: glitch-dots, brackets, pixels, signal-bars

#### Tropical 🌴
- **Vibe**: Island paradise, vibrant nature
- **boardBg**: waves / `#00bcd4`
- **Palette**: bg `#00bcd4, #ff7043, #ffca28` / ring `#e91e63, #4caf50, #ff9800, #2196f3` / shape `#e91e63, #4caf50, #ff9800` / accent `#f44336, #00bcd4, #e65100`
- **v2 fixes**: Accent `#ffeb3b` → `#e65100` (bright yellow → deep orange)
- **Ring styles**: lei, rope-twist, shell-border
- **Shapes**: flamingo, pineapple, hibiscus, surfboard
- **Accents**: coconuts, fish, waves-mini, shells

#### Indian 🪷
- **Vibe**: Traditional Indian motifs, rich heritage
- **boardBg**: solid / `#ff9933`
- **Palette**: bg `#ff9933, #138808, #4a0082` / ring `#d4af37, #b22222, #ff6f00, #1a5276` / shape `#d4af37, #b22222, #138808` / accent `#ff9933, #d4af37, #e91e63`
- **Ring styles**: zari-border, kolam, thread-wrap
- **Shapes**: diya, lotus, elephant, peacock
- **Accents**: bindis, bells, bangles, om-dots

#### Bollywood 🎬
- **Vibe**: Glamorous cinema, sequins and spotlights
- **boardBg**: solid / `#e91e63`
- **Palette**: bg `#e91e63, #ffd700, #6a1b9a` / ring `#ff4081, #ffc107, #00bcd4, #e040fb` / shape `#ff4081, #ffd700, #00bcd4` / accent `#e040fb, #ff5722, #ffc107`
- **Ring styles**: marquee-lights, bollywood-arch, sequin-border
- **Shapes**: filmi-star, filmi-heart, microphone, clapperboard
- **Accents**: music-notes, sparkles, cameras, roses

#### Arithmetic 🔢
- **Vibe**: Chalkboard math, classroom nostalgia
- **boardBg**: chalkboard / `#2e7d32`
- **Palette**: bg `#2e7d32, #fff8e1, #5d4037` / ring `#1a237e, #e65100, #ff7043, #42a5f5` / shape `#1a237e, #e65100, #42a5f5` / accent `#ff7043, #ef5350, #1a237e`
- **v2 fixes**: Ring `#ffffff, #ffeb3b` → `#1a237e, #e65100`. Shape `#ffffff, #ffeb3b` → `#1a237e, #e65100`. Accent `#ffffff` → `#1a237e`. (whites/yellows → navy/orange)
- **Ring styles**: ruler-marks, protractor, bracket-border
- **Shapes**: plus-sign, divide-symbol, pi-symbol, infinity
- **Accents**: equal-signs, percent, tally-marks, decimal-dots

#### Sky 🌈
- **Vibe**: Daytime sky, clouds and rainbows
- **boardBg**: sky-gradient / `#64b5f6`
- **Palette**: bg `#64b5f6, #90caf9, #fff176` / ring `#e53935, #ff9800, #4caf50, #7b1fa2` / shape `#e53935, #ff9800, #1565c0` / accent `#4caf50, #f48fb1, #ffb300`
- **Ring styles**: cloud-border, rainbow-ring, breeze-dash
- **Shapes**: airplane, songbird, bright-sun, kite
- **Accents**: tiny-birds, butterflies, raindrops, drifting-leaves

#### Street Food 🍕
- **Vibe**: Food trucks, warm spices, playful culinary chaos
- **boardBg**: checkered-tablecloth / `#d84315`
- **Palette**: bg `#d84315, #f9a825, #2e7d32` / ring `#bf360c, #f57f17, #1b5e20, #4e342e` / shape `#f57f17, #1b5e20, #bf360c` / accent `#4e342e, #1b5e20, #ff6e40`
- **v2 fixes**: Shape `#ffffff` → `#f57f17`, accent `#ffeb3b, #ffffff` → `#4e342e, #1b5e20` (whites/yellows → dark browns/greens)
- **Ring styles**: pretzel-twist, sauce-drizzle, chopstick-border
- **Shapes**: pizza-slice, taco, boba-cup, soft-pretzel
- **Accents**: sesame-seeds, chili-flakes, crumbs, steam-wisps

#### Arctic ❄️
- **Vibe**: Icy tundra, cool-tone complement to Tropical's warm palette
- **boardBg**: ice-crystals / `#1565c0`
- **Palette**: bg `#1565c0, #e1f5fe, #b39ddb` / ring `#0d47a1, #00838f, #6a1b9a, #1b5e20` / shape `#0d47a1, #c62828, #1b5e20` / accent `#0d47a1, #4a148c, #00695c`
- **v2 fixes**: Accent `#b3e5fc, #ffffff, #80deea` → `#0d47a1, #4a148c, #00695c` (pastels/white → deep dark colors)
- **Ring styles**: frost-border, icicle-ring, snowdrift-edge
- **Shapes**: snowflake, penguin, igloo, polar-bear
- **Accents**: ice-shards, snowflakes-tiny, frost-dots, icicle-drops
