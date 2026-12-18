# Husein and Fatema's Game Room — Developer Documentation

## 1. Introduction & Project Context

This is a personal game portal built for Husein and Fatema — a romantic-themed website at **huseinlovesyou.com** that hosts browser games and personal tools. It's a single Node.js process (Express + Socket.IO) deployed on Render.com's free tier.

**Games and tools:**
- **💌 Valentines** — A love-letter puzzle adventure (single-player, fully static, 6 levels) → [Valentines docs](public/valentines/DOCUMENTATION.md)
- **🧩 Photo Tiles** — A pattern-matching tile puzzle with ten photo-inspired Little Moments themes, plus a separate birthday schedule (single-player, SVG-rendered) → [Photo Tiles docs](public/tiles/DOCUMENTATION.md)
- **Photo Cabo** — A two-phone memory/card game using the existing photos as 0–13 card designs, with Peek/Spy/Swap, standard Cabo scoring, one shared code-free table, and a 15-minute idle reset → [Photo Cabo docs](public/photo-cabo/DOCUMENTATION.md)
- **🎲 Ludo** — Classic board game for 2-4 players, plus an opt-in Quick Clash house mode for the same player counts: one piece each starts out, enter on 1 or 6, and only coloured starts/home lanes are safe. Real-time multiplayer via Socket.IO with Canvas rendering → [Ludo docs](public/ludo/DOCUMENTATION.md)
- **🃏 H♥F Deal** — A 2-player card game (simplified Monopoly Deal), collect 3 sets to win, real-time multiplayer via Socket.IO → [H♥F Deal docs](public/cards/DOCUMENTATION.md)
- **📜 Hidaayat Ciphers** — A substitution cipher puzzle decoding wisdom quotes from Raudat Hidayaat 1, with post-solve book page reveal (single-player, no server logic) → [Hidaayat Ciphers docs](public/hidaayat-ciphers/DOCUMENTATION.md)
- **📖 Hidaayaat Lookup** — A static single-player search page (`public/quote-search/`) over 142 quotes across 2 volumes of Raudat Hidayaat.
- **🌸 Fatema's Rida Studio** — A directly accessible, PIN-protected single-player game. Fatema configures a culturally accurate Dawoodi Bohra rida + cheerful scene, generates one live AI keepsake image per request, and can repeatedly regenerate it with the same requirements (`gpt-image-2`) → [Rida Studio docs](public/rida-studio/DOCUMENTATION.md)
- **📷 Fatema's Photo Studio** — A directly accessible, PIN-protected freeform studio. Fatema describes a scene, generates one guarded medium-quality AI picture, and can repeatedly regenerate it with the same description (`gpt-image-2`) → [Photo Studio docs](public/photo-studio/DOCUMENTATION.md)

**What a new session needs to know immediately:**
- Photo Tiles currently rotates the Little Moments collection: Window Seat Beside You, There's Always Room for Dessert, No Plans, Just Us, Five More Minutes, and Shall We Take a Little Detour? The place collection and its predecessors are preserved as 31 archived themes; scheduled birthday themes remain separate. Each theme needs 16 SVG renderer cases and 11 authored motif explanations. Read the [current collection and creation playbook](public/tiles/DOCUMENTATION.md#theme-lifecycle--creation-guide) before theme work, including grounded photo references, naming/personalization rules, and rendering flags.
- Tiles personalization should follow confirmed preferences and supplied visual references, not assumptions. When replacing a motif, update its related accents, textures, identifiers, guide copy, and collection documentation together while preserving archived artwork. Keep the h❤f center monogram; optional theme-title labels must fit at phone tile size.
- Photo Cabo lives in `lib/photoCabo/` and `public/photo-cabo/`, isolated in Socket.IO namespace `/photo-cabo`. Its engine is authoritative: never send unknown card values to either browser. One shared table has two token-protected seats, no room-code entry or spectators, and a 15-minute idle reset even when both players are connected. Fourteen random photos map to 0–13 for an entire match, not a single round. Results must explicitly name the winner and prominently show both raw card totals, separately from penalties and awarded points. Run `npm run photo-cabo:test` for engine, room, and result-UI regressions.
- Photo Cabo slots retain physical `position` numbers through exchanges. Public `tableMoves` support shared source-to-slot feedback and `inspect` locations; `openingPeeks` shares both seats' opening spots, never faces. Inspected cards visibly lift/glow with eye markers; only the inspector receives private values. Mystery arrivals, blind-swap hidden faces and penalty values must remain private. Show a prominent Cabo call and persistent final-turn status; motion must never delay gameplay or replay on duplicate states.
- Ludo's server logic has **5 separate code paths** that complete a token move. Any change to post-move behavior (extra turns, win checks, captures) MUST be applied to all 5. This is the #1 source of Ludo bugs (see [Ludo docs](public/ludo/DOCUMENTATION.md)).
- Ludo defaults to Classic. Quick Clash is host-selected with 2-4 connected lobby players, stays selected through valid roster changes, resets to Classic only below two connected players, and locks at start. Entry on 1 must not grant an extra turn; the four neutral safe-star drawings must disappear along with their capture immunity. Run `npm run ludo:test` for all five move paths, roster/reconnect rules, Classic regressions, and client/board parity.
- Ludo's playful UI is client-only: RGBY mascot badges, a turn crown, accurate four-dot home progress (step 57 only), and non-blocking "Gotcha!" capture feedback. Keep bubble text upright after board rotation, deduplicate using the victim's actual return to base, and respect reduced motion. Do not change server rules, add turn delays, or interrupt a running game for visual validation.
- Ludo commentary is derived once from the before/after board inside `moveToken()`, covering all five completion paths. Keep factual play events ahead of dice chatter, count home only at step 57, respect mode-specific safety and home-lane boundaries, and use `commentaryId` to avoid replaying a toast.
- The site runs on Render free tier — no persistent storage, auto-deploys on push to `main`, 30s cold starts.
- Git pushes use the **browser-based credential manager** (personal GitHub account `amzocean`). The `gh` CLI is linked to a work account — do NOT use it for this repo.

## 2. Documentation Method

This document is written for **AI session continuity** — its primary audience is a fresh Copilot session picking up where the last one left off. The focus is:

- **Design decisions and their rationale** — not just what was built, but WHY this approach was chosen and what alternatives were rejected
- **Pitfalls and anti-patterns** — mistakes that were actually made in production, documented so they aren't repeated. Each bug fix entry includes the root cause analysis, not just the symptom and fix
- **Architecture constraints** — the non-obvious rules that, if violated, cause subtle bugs (e.g., the 5 code paths that must stay in sync, transient state that must be cleared after exactly one broadcast)
- **Thought process and implementation details** — code is readable on its own; this doc captures the reasoning that code can't express

When updating this documentation: don't just record WHAT changed. Record WHY, what was considered and rejected, and what a future developer would need to know to avoid breaking things.

**Documentation structure:**
| Document | Location | Covers |
|----------|----------|--------|
| This file | `DOCUMENTATION.md` | Project architecture, deployment, shared infrastructure, common tasks |
| Photo Tiles | `public/tiles/DOCUMENTATION.md` | Active Little Moments collection, archived/scheduled themes, SVG rendering, naming/personalization, creation and validation playbook |
| Photo Cabo | `public/photo-cabo/DOCUMENTATION.md` | Create/join/start flow, photo mapping, group exchanges, scoring/result display, shared-table protocol, idle reset, privacy, reconnect and regression guidance |
| Ludo | `public/ludo/DOCUMENTATION.md` | Multiplayer logic, 5 code paths, Socket.IO events, Ludo bug fixes |
| H♥F Deal | `public/cards/DOCUMENTATION.md` | Card game rules, pending action state machine, rent payment flow, bug fixes |
| Valentines | `public/valentines/DOCUMENTATION.md` | Level config, customization |
| Hidaayat Ciphers | `public/hidaayat-ciphers/DOCUMENTATION.md` | Cipher engine, hook+reveal, quote data format, page image mapping |
| Rida Studio | `public/rida-studio/DOCUMENTATION.md` | Permanent PIN-protected AI rida/scene generator: auth, rate limiting, locked prompt, identity references |
| Photo Studio | `public/photo-studio/DOCUMENTATION.md` | Permanent PIN-protected freeform AI portrait generator with locked identity/rida guardrails |

## 3. Quick Resume Checklist

- **Local project**: `C:\Users\huseinm\Downloads\husein-games\`
- **GitHub repo**: https://github.com/amzocean/husein-games.git (personal account: amzocean)
- **Live URL**: https://huseinlovesyou.com (custom domain) / https://husein-games.onrender.com (Render direct)
- **Render dashboard**: https://dashboard.render.com (free tier, auto-deploys on push to main)
- **Tiles validator**: `node validate-themes.js` — run before every tiles commit (10 checks, all must pass)
- **Photo Cabo tests**: `npm run photo-cabo:test` — engine, single-table lifecycle, privacy, idle reset, and winner/card-total presentation
- **Ludo tests**: `npm run ludo:test` — Quick Clash and unchanged Classic with 2/3/4 players, all five move paths, lobby mode selection, and matching client highlights/safe markings
- **⚠️ DO NOT modify gh CLI auth** — `gh` is linked to work account `huseinm_microsoft`. Git pushes use browser-based credential manager.

---

## 4. Architecture Overview

Single Node.js process serving everything:
- **Express** serves static files from `public/` (landing page, games, and personal tools)
- **Socket.IO** provides real-time multiplayer in independent Ludo (`/ludo`), H♥F Deal (`/cards`), and Photo Cabo (`/photo-cabo`) namespaces; Cabo's public table availability is separate from its private per-player game state
- Deployed on **Render.com free tier** (spins down after 15min of no HTTP requests, ~30s cold start)

```
husein-games/
├── server.js              # Express + Socket.IO server (~1750 lines)
├── package.json           # express ^4.18.2, socket.io ^4.7.4
├── .gitignore             # node_modules, package-lock.json, .birthday-studio/
├── DOCUMENTATION.md       # This file — project-wide docs
├── validate-themes.js     # Pre-commit validator for tiles themes
├── lib/
│   ├── photoCabo/          # Authoritative Photo Cabo rules and shared-table service
│   │   ├── game.js
│   │   └── rooms.js
│   ├── shared/             # Shared production helpers
│   │   ├── tilesPhotos.js    # Tiles photo path allowlist (manifest-backed)
│   │   └── openaiImagesClient.js  # OpenAI images/edits HTTP client + response-shape checks
│   ├── ridaStudio/          # Production Rida Studio game backend (mounted at /rida-studio/api)
│   └── photoStudio/         # Guarded Photo Studio backend (mounted at /photo-studio/api)
│       ├── options.js         # Curated allowlisted rida/scene option catalog
│       ├── promptBuilder.js    # Locked/immutable prompt construction
│       ├── identity.js          # Reference-photo resolution (env var + local fallback)
│       ├── session.js            # PIN auth, failed-attempt lockout + opaque sessions
│       ├── rateLimit.js           # Shared daily rate limit + concurrency guard
│       ├── router.js               # Express router: login/logout/session/options/generate
│       └── selftest.js              # Self-test suite (zero external calls)
├── tools/
│   ├── ludo.test.js        # Ludo mode/lobby rules, all five move paths, and client/board parity
│   ├── photo-cabo.test.js  # Cabo engine, rooms, privacy, idle reset, and result-UI tests
│   └── start-rida-local.ps1 # DPAPI-backed local Rida Studio launcher
└── public/
    ├── index.html          # Landing page with game cards
    ├── valentines/         # Valentine puzzle game (static, single-player)
    │   ├── DOCUMENTATION.md
    │   ├── index.html
    │   ├── images/
    │   └── music.mp3
    ├── tiles/              # Photo tiles game (static, single-player)
    │   ├── DOCUMENTATION.md
    │   ├── index.html
    │   ├── style.css
    │   ├── app.js
    │   ├── engine.js
    │   ├── renderer.js
    │   ├── photos.js
    │   ├── photos/
    │   ├── manifest.json
    │   └── sw.js
    ├── photo-cabo/         # Two-phone photo-card game, one shared code-free table
    │   ├── DOCUMENTATION.md
    │   ├── index.html
    │   ├── style.css
    │   └── app.js
    ├── ludo/               # Ludo board game (2-4 player multiplayer)
    │   ├── DOCUMENTATION.md
    │   └── index.html
    ├── cards/              # H♥F Deal card game (2-player multiplayer)
    │   ├── DOCUMENTATION.md
    │   └── index.html
    ├── hidaayat-ciphers/   # Cipher puzzle game (static, single-player)
    │   ├── DOCUMENTATION.md
    │   ├── index.html
    │   ├── cipher.js
    │   ├── style.css
    │   ├── quotes.json     # 78 wisdom quotes
    │   └── pages/          # 243 book page JPGs (~68MB)
    ├── quote-search/       # Hidaayaat Lookup — static quote search (single-player)
    │   └── index.html
    ├── rida-studio/        # Fatema's Rida Studio — permanent PIN-protected AI game
    └── photo-studio/       # Fatema's Photo Studio — guarded freeform AI portraits
        ├── DOCUMENTATION.md
        ├── index.html
        ├── style.css
        └── app-v6.js
```

### Key Technical Decisions
- Socket.IO namespace `/ludo` (`io.of('/ludo')` on server, `io('/ludo')` on client) — keeps Ludo traffic separate
- Socket.IO namespace `/cards` (`io.of('/cards')` on server, `io('/cards')` on client) — H♥F Deal traffic
- `broadcastState()` uses `ludoNs.emit()` (namespace-scoped, not global)
- **Cache-busting middleware** runs BEFORE `express.static`: sets `Cache-Control: no-cache` on `.html` files and directory-root requests (`/`, `/ludo/`, etc.). This forces browsers to revalidate on every visit — if the file hasn't changed, server returns 304 (no body, ~200 bytes), so performance cost is negligible. Without this, mobile browsers (esp. iOS Safari) would serve stale HTML for hours/days after a deploy.
- Static files served with `express.static(path.join(__dirname, 'public'))` — MUST use `path.join` for Render (relative paths fail)
- Game state is **in-memory only** — Render process restart = game state lost
- `process.env.PORT || 3000` — Render assigns its own port

### Deployment & Domain
- **Render build**: `npm install` → **start**: `node server.js`
- **Auto-deploy**: Connected to GitHub repo, deploys on every push to `main`
- **Free tier behavior**: Spins down after 15min of no HTTP requests. Socket.IO heartbeats (every 25s) keep it alive while players are connected.
- **Custom domain**: `huseinlovesyou.com` (GoDaddy) — `A` record → `216.24.57.1` (Render LB), `CNAME www` → `husein-games.onrender.com`. Both verified with Let's Encrypt SSL.

### Caching — Mobile Browsers Are Aggressive

`express.static` serves files with default ETags but no explicit Cache-Control header. Mobile browsers (especially iOS Safari) interpret this as "cache indefinitely" and may serve stale HTML for days.

**Solution**: Middleware before `express.static` sets `Cache-Control: no-cache` on HTML and directory requests. This doesn't disable caching — it forces revalidation. The browser sends an `If-None-Match` header, server responds 304 (Not Modified, no body) if unchanged. Overhead is ~200-500 bytes per page load.

**What NOT to do:**
- Don't use `no-store` — that disables caching entirely, forcing full re-download every time
- Don't set `max-age: 0` alone — some browsers treat this differently from `no-cache`
- Don't add cache-busting query strings to Socket.IO URLs — the library handles its own versioning
- Don't apply `no-cache` to images/CSS/JS unless they change frequently — those are fine to cache

---

## 5. Landing Page (`public/index.html`)

- **Title**: "Husein and Fatema's Game Room"
- **Theme**: Romantic blush — background `#fff5f5` with subtle radial glows
- **Fonts**: Playfair Display (headings) + Inter (body) from Google Fonts
- **Colors**: Rose `#c44569` headings, gold `#b8860b` subtitle, warm pastel tag backgrounds
- **Cards**: White with rose-tinted borders and soft shadows, hover scale effect
- Responsive grid: 1 column on mobile, 2 columns on 700px+
- Game cards:
  1. **💌 Valentines** → `/valentines/` (tag: Story)
  2. **🧩 Photo Tiles** → `/tiles/` (tag: Solo)
  3. **🎲 Ludo** → `/ludo/` (tag: Multiplayer)
  4. **🃏 H♥F Deal** → `/cards/` (tag: Multiplayer)
  5. **🔐 Hidaayat Ciphers** → `/hidaayat-ciphers/` (tag: Solo)
  6. **📖 Hidaayaat Lookup** → `/quote-search/` (tag: Solo)
  7. **🌸 Fatema's Rida Studio** → `/rida-studio/` (tag: Private · PIN) — direct URL always works; Game Room card is hidden until September 6, 2026 UTC; see section 9
  8. **📷 Fatema's Photo Studio** → `/photo-studio/` (tag: Private · PIN) — direct URL always works; Game Room card has the same September 6 visibility gate; see section 10
- Footer: "Made with ♥ by Husein"

### October 2 IVF Support Love Letter

On `2026-10-02` UTC (Cycle 4 blood test results day), the landing page displays an intimate love letter overlay:

- Elegant letter card with rose silk aesthetic
- Heart seal at top with warm gradient
- Empathetic, personal message acknowledging the emotional toll of the IVF journey
- Expresses commitment to being together through ups and downs
- Styled as a handwritten intimate letter, not a celebration (unlike the birthday gala)
- Scrollable card layout (intimate, personal, letter-based)
- Close button (×) to dismiss; clicking backdrop or pressing Escape also closes
- Stored in `sessionStorage` — shows once per session but can be reopened
- Mobile-optimized sizing with proper padding

For local development, append `?ivf-support=preview` to test without changing the device date.

### September 6 Birthday Gala

On `2026-09-06` UTC, the root landing page becomes a one-day birthday celebration for Fatema:

- Animated curtains open onto a birthday stage
- Three full-screen portraits are darkened and overlaid with large,
  romantic birthday wishes
- The three dedicated `/birthday-wishes/` portraits use full-image containment
  over blurred edge-to-edge backdrops, preserving the complete user-prepared
  crop on narrow mobile screens
- Scene changes use overlapping crossfades so no blank or flashing frame
  appears between portraits
- The fourth scene is a dedicated grand finale with layered fireworks,
  confetti, and a birthday message
- Music can be controlled throughout the cinematic sequence
- The celebration can be replayed, and the Gala can be reopened after entering
  the Game Room
- Music reports playback failures instead of failing silently
- The overlay uses mobile viewport/safe-area sizing and locks background scroll
- The curtain leads through four resumable scenes: three image-wishes and
  the fireworks finale
- The Gala is staged as a royal romantic garden: blush velvet curtains with
  gold trim, chandelier light, floral architecture, moving light trails,
  continuous falling petals, and gold-framed content
- Opening the curtains starts the music (when browser playback allows it) and
  launches a two-wave firework and petal fanfare; the final scene adds its
  own extended multi-wave fireworks sequence
- Progress is stored in `sessionStorage` for the current browser session, with
  Back, replay, and music controls
- The normal game cards remain accessible as decorated party booths
- Photo Tiles is highlighted as "Today's Birthday Game"

Outside that exact date, the existing landing page is unchanged. For local development, append
`?birthday=preview` to the root URL (for example, `http://localhost:3000/?birthday=preview`) to
activate the gala without changing the device date. The music currently reuses
`public/valentines/music.mp3`; playback is requested when the user opens the
curtains and can also be controlled from the top bar.
For visual review of a specific opened moment, add `&open=1&step=1` through
`&open=1&step=4`.

### December 18 Anniversary Ritual

On `2026-12-18` (the **device-local** calendar date, not UTC), the shared layer in
`public/anniversary/` (`anniversary.js` + `anniversary.css`) celebrates the 4th anniversary.
Before and after that day it does nothing. Gameplay is never changed.

- **Landing page** (`data-launch="true"`): a "moonlit winter night" launch (midnight navy,
  silver, candle-gold, snow), deliberately distinct from the birthday gala. Tapping the moon
  starts an original synthesized music-box waltz (Web Audio). If `public/anniversary/music.mp3`
  exists, it plays instead. Scenes: a "days of us" counter with four "Year one–four" keepsake
  photos (`public/anniversary/year-{one..four}.jpg`), then the daily ritual (Photo Tiles →
  Better Half → Photo Cabo) with progress checkmarks. The three ritual cards move to the top with
  "Ritual · N" tags. After the first view in a session, the page opens directly, and a
  "🌙 Our Anniversary" button reopens the launch.
- **Games**: a short "Happy 4th Anniversary" toast, a soft edge glow, and drifting snow.
- **Photo Tiles theme**: the scheduled theme "Where Our Forever Began" 💍 (UTC `2026-12-18`,
  in `BIRTHDAY_THEMES`) draws on the two-thrones photo, includes a "4" tile, and reveals
  `public/tiles/special/anniversary-2026-12-18.jpg` instead of the daily photo.
- **Better Half sentences**: for the UTC `2026-12-18` puzzle set (LEAFY, MOCHA, NINTH), custom
  sentences from `public/love-in-one/anniversary-sentences.js` replace the usual ones. Their
  voice audio is `public/audio/anniversary/2026-12-18-<0|1|2>.mp3`, generated with
  `node tools/generate-anniversary-tts.js` (needs `FISH_AUDIO_API_KEY` and `FISH_AUDIO_VOICE_ID`).
  "Hear it" is hidden if the file is missing.
- **Love notes**: a note card with heart bursts appears when Photo Tiles is revealed, when all
  three Better Half words are solved, and when a Photo Cabo match finishes. Each card shows
  ritual progress (stored in `localStorage`) and links to the next game. Cabo's romantic result
  overlay also says "Happy 4th anniversary 💞".
- Games integrate with a single guarded call: `window.Anniversary?.complete('tiles' | 'words' | 'cabo')`.
- Note text lives in `NOTES` at the top of `anniversary.js`.

Preview on any day with `?anniversary=preview` on any page. The setting persists for the tab, so
you can navigate between games. `?anniversary=off` clears it.

---

## 6. Known Issues & Limitations

1. **In-memory game state**: Render process restart loses the game. No persistence layer. Free tier can restart anytime (though Socket.IO heartbeats prevent idle shutdown while connected).

2. **Single game at a time, per multiplayer game**: One Ludo game, one H♥F Deal game, and one Photo Cabo table can each run globally, independently of the others. Cabo follows the same discoverable create/join/start pattern, not multiple room-code tables.

3. **No account sign-in**: Ludo and H♥F Deal identify players by UUID sessionId stored in localStorage (`ludo_session` / `cards_session`). Refreshing reloads sessionId from localStorage; `visibilitychange` handles tab suspension. Photo Cabo instead uses a private random reconnect token saved in `photo-cabo-seat`; do not broadcast it or replace it with a publicly discoverable room identifier.

4. **Winner display shows player name**: If a player names themselves "2", it shows "2 wins!" — this is correct behavior, not a bug.

---

## 7. Common Tasks

### Run locally
```bash
cd C:\Users\huseinm\Downloads\husein-games
npm install   # first time only
node server.js
# Opens at http://localhost:3000
# Network URL shown in console for mobile testing on same WiFi
```

### Push changes to production
```bash
cd C:\Users\huseinm\Downloads\husein-games
git add -A
git commit -m "description of changes"
git push
# Render auto-deploys within ~1-2 minutes
```

### Check Render logs
Go to https://dashboard.render.com → husein-games service → Logs tab.
Server logs are prefixed with `[LUDO timestamp]` or `[CARDS timestamp]`.

### Add a new game
1. Create folder under `public/` (e.g., `public/newgame/`)
2. Add `index.html` and assets
3. Add a card to `public/index.html` in the `.games` grid
4. If it needs server-side logic, add a new Socket.IO namespace in `server.js`
5. Add a `DOCUMENTATION.md` in the game folder
6. Push to deploy

### Change Ludo timers
All constants are at the top of `server.js` (lines 20-23):
```javascript
const IDLE_TIMEOUT = 30 * 60 * 1000;      // Game ends if no turns for 30 min
const TURN_SKIP_DELAY = 1500;              // Pause before auto-skipping unmovable turn
const DISCONNECT_GRACE = 15 * 60 * 1000;   // Grace period for socket drops
const AUTO_PLAY_DELAY = 60 * 1000;         // Auto-play idle player's turn
```

### Work on Photo Cabo

Open `/photo-cabo/` on the running server. The first player creates the table, the second taps Join, and the host starts. Do not add code-entry or invite-copy steps. A third browser only sees availability, never a spectator view.

Run `npm run photo-cabo:test` for Cabo changes. When shared photo behavior is involved, also run:
```powershell
node --test tools\photo-cabo.test.js tools\tiles-renderer.test.js
```

The idle and disconnect constants are in `lib/photoCabo/rooms.js`, not the Ludo section of `server.js`. No accepted action for 15 minutes resets the table even with both players online; reconnecting does not renew activity. Backend changes require restarting the server and lose its in-memory table; static UI changes require refreshing the page.

See the [Cabo play flow](public/photo-cabo/DOCUMENTATION.md#playing-together), [result-display contract](public/photo-cabo/DOCUMENTATION.md#reading-the-round-result), and [design/bug-fix rationale](public/photo-cabo/DOCUMENTATION.md#design-decisions-and-regressions-to-avoid) before changing lobby, scoring presentation, or reconnection behavior.

---

## 8. Shared Bug Fixes History

These are project-wide bugs not specific to any single game:

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| **"Not Found" on subgame pages (Render)** | `express.static('public')` — relative path fails on Render | Changed to `path.join(__dirname, 'public')` |
| **Mobile serves stale cached HTML after deploy** | `express.static` serves HTML with default caching headers. Mobile browsers (esp. iOS Safari) aggressively cache and don't revalidate. | Added middleware BEFORE `express.static` that sets `Cache-Control: no-cache` on `.html` files and directory paths. |

> For game-specific bug fixes, see each game's documentation:
> - [Photo Tiles bug fixes](public/tiles/DOCUMENTATION.md#key-bug-fixes-history)
> - [Ludo bug fixes](public/ludo/DOCUMENTATION.md#key-bug-fixes-history)
> - [H♥F Deal bug fixes](public/cards/DOCUMENTATION.md#key-bug-fixes-history)
> - [Hidaayat Ciphers](public/hidaayat-ciphers/DOCUMENTATION.md)

---

## 9. Fatema's Rida Studio (permanent production game)

`public/rida-studio/` + `lib/ridaStudio/` implement a PIN-protected game whose
direct URL and API are always available. Its Game Room card remains hidden
until September 6, 2026 UTC. Fatema logs in with a private PIN, then uploads,
then chooses **Complete Rida** or **Build Step by Step**. Complete mode accepts
one whole-rida photo or description and skips split cloth/design configuration.
Guided mode retains separate base cloth, panel, lace, border, and embroidery
controls. Uploaded images are analyzed in the background according to their
slot: Base Cloth extracts only fabric, Design extracts ordered lower-design
elements, and Complete Rida extracts the coordinated full garment. The user
can review and correct that interpretation before generation. The prompt fixes
Fatema at her natural 5'10" height/body type and
uses 6–8 inch standard or 8–10 inch broad panels at realistic garment scale.
Referenced design stacks repeat independently on both pieces instead of being
split between the pardi and ghaghro, and upload-based requests use six
distributed identity references to strengthen body fidelity.
She then chooses a photorealistic treatment and location. The game generates
one medium-quality live AI image per request via OpenAI `gpt-image-2`; the
results screen can repeatedly replace it with a new variation
(`POST /v1/images/edits`, multipart `image[]` identity references).

Generated images are automatically retained in an uncapped same-browser
IndexedDB library until the user deletes them or browser storage is cleared.
The browser loads the library 12 creations at a time to avoid decoding the
entire full-resolution history on mobile.
Saving uses the native share sheet on iOS and an object-URL download fallback
elsewhere.

Full flow, security/privacy design, locked-prompt design, env vars, local
setup instructions, and self-test coverage:
[public/rida-studio/DOCUMENTATION.md](public/rida-studio/DOCUMENTATION.md).

**Key architecture points relevant project-wide:**
- Backend lives at `lib/ridaStudio/` and is mounted in root `server.js` at
  `/rida-studio/api`. It depends only on `lib/shared/` (tiles-photo allowlist
  + OpenAI client).
- New env vars: `RIDA_STUDIO_PIN` (required, never logged/returned to the
  browser), `RIDA_REFERENCE_PHOTOS` (comma-separated list of exactly 10 filenames,
  each validated against `public/tiles/photos/manifest.json`), optional
  `RIDA_SESSION_SECRET` (reserved for future use — in-memory random sessions
  work fine without it) and `OPENAI_IMAGE_MODEL` (overrides the default
  `gpt-image-2`).
- Self-tests: `npm run rida-studio:selftest` (zero external/OpenAI calls,
  fetch guard enforced).

---

## 10. Fatema's Photo Studio (permanent production app)

`public/photo-studio/` + `lib/photoStudio/` implement a separate, streamlined
AI portrait experience at `/photo-studio/`. Its direct URL and API are always
available, while its Game Room card remains hidden until September 6 UTC. It
uses the same `RIDA_STUDIO_PIN`, ten identity references, OpenAI image client,
and concurrency protection as Rida Studio.

The UI is centered on one freeform description box with curated suggestion
chips spanning realistic photography, dreamy scenes, cute cartoons, and
hand-painted animation-inspired looks, including funny and exaggerated
expressions. The API accepts only that description and wraps it in a locked prompt:
Fatema must remain the only person, her identity must come from the fixed
references, and she must always wear an authentic Dawoodi Bohra rida. The
description can direct the setting, mood, pose, lighting, camera style, props,
and artistic medium, but cannot override identity, modesty, single-person
composition, or safety.

Each successful request produces one medium-quality `1024x1536` PNG candidate.
The results screen can repeatedly regenerate it with the same description.
There is no daily generation limit. A shared concurrency lock allows only one
generation to run across the two studios at a time.

Full behavior and production details:
[public/photo-studio/DOCUMENTATION.md](public/photo-studio/DOCUMENTATION.md).
Offline tests: `npm run photo-studio:selftest`.

---

## Appendix: Original Source Locations

| Game | Original Location | Notes |
|------|-------------------|-------|
| Valentines | `C:\Users\huseinm\OneDrive - Microsoft\Documents\ValenineSite` | Copied to public/valentines/ |
| Photo Tiles | `C:\Users\huseinm\Downloads\fatema-tiles` | Copied to public/tiles/ |
| Ludo | `C:\Users\huseinm\ludo-game\` | Original standalone version (may still exist). Portal version modified for /ludo namespace. |
