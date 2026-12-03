# Ludo Game — Developer Documentation

> **Parent doc**: [../../DOCUMENTATION.md](../../DOCUMENTATION.md) (project-wide architecture, deployment, common tasks)

---

## Overview
Classic Ludo board game ("H&F Ludo"), 2-4 players, real-time multiplayer via Socket.IO. Mobile-optimized with Canvas rendering, sound effects, haptic feedback, spectator mode, exit/end game controls, dice roll animation, token step-by-step animation, confetti on win, emoji reactions, turn timer countdown, in-game chat, per-player board rotation, live commentary toasts, and player nudge system.

## Quick Clash (2-4 Players)

The host can choose **Classic** or **Quick Clash** in the lobby with 2-4 connected players. Everyone sees the selection before the host starts. Classic remains the default for every player count.

| Rule | Classic | Quick Clash |
|------|---------|-------------|
| Starting pieces | All four in base | One on your coloured start, three in base |
| Enter from base | Roll 6 | Roll 1 or 6 |
| Safe common-path cells | Four coloured starts and four neutral stars | Only the four coloured starts |
| Home lanes | Safe | Safe |
| Extra turns | Six, capture, or reaching home | Unchanged; entering on 1 alone gives **no** bonus |
| Finish and win | Exact roll; all four pieces home | Unchanged |

This is a custom house mode, not an official Ludo ruleset. Originally introduced to address slow two-player openings and excessive hiding, the same rules also support three or four players without a second die, a second colour per player, new capture requirements, or a different win condition. Larger groups should have a busier board, but more captures or shorter games are not proven balance claims. Colour assignment, per-player dice bags, mercy sixes, timers, reconnection, commentary, and the existing dice-picker behaviour are unchanged.

**Lobby and reconnect behaviour:** `game.mode` is shared authoritative state. `set_mode` validates both the host's session and current socket; Quick Clash requires at least two connected players, with the existing four-seat lobby limit. Joining, disconnecting, rejoining, and lobby-seat expiry retain the selection while 2-4 players are connected, and normalize it back to Classic only if fewer than two remain connected. After a temporary two-player lobby disconnect, the host must select Quick Clash again. The server requires at least two connected players at start and removes disconnected lobby seats as before. Once playing, the mode is locked and survives reconnects; player departures do not switch either mode.

**Implementation invariants:** `canLeaveBase()` is used by both `canMoveToken()` and `moveToken()`, so every existing move path uses the same entry rules. Entering on either face places a token at step 1. `checkCapture()` selects the mode's safe indices: Quick Clash protects `[0, 13, 26, 39]`. Home lanes never enter the common-path capture check. The client mirrors base-entry eligibility for highlights/taps and removes the four neutral star drawings in Quick Clash; do not make those cells capturable while leaving safe-star markings on the board. Both playing and finished screens retain the mode label and matching board.

### Quick Clash Validation

Run `npm run ludo:test`. `tools/ludo.test.js` runs the actual Ludo server section and inline client in isolated VMs with fake sockets, timers, and Canvas. It covers host-only selection, roster/reconnect/expiry races, the legacy scalar `start` request, both modes with 2/3/4 players, client/server move parity, all safe-square changes, home protection, exact finish, and all **five** completion paths for entry, captures, bonuses, and wins, including entry/turn advancement for the third and fourth colours.

For browser validation, use a disposable server and isolated browser sessions rather than changing another running game's state. Check everyone sees the host's choice, third/fourth joins retain Quick Clash, both modes start with 2/3/4 players, Quick Clash starts with one piece out each, base pieces highlight and move on 1 without a bonus, former neutral stars are unmarked and capturable, and reconnects retain the active mode. Check the lobby, board, and controls on a narrow phone viewport.

## Visual Theme
- **Romantic blush** — background `#fff5f5`, white cards with rose-tinted borders
- **Fonts**: Playfair Display (heading) + Inter (body), matching the landing page
- **Player colors** — standard RGBY (reverted from romantic Rose/Gold/Teal/Indigo theme):
  | Key | Fill | Light (base/path) | Dark (borders) |
  |-----|------|-------------------|----------------|
  | red | `#D32F2F` | `#FFCDD2` | `#B71C1C` |
  | green | `#388E3C` | `#C8E6C9` | `#1B5E20` |
  | yellow | `#F9A825` | `#FFF9C4` | `#F57F17` |
  | blue | `#1976D2` | `#BBDEFB` | `#0D47A1` |
- Center HOME triangles use `COLORS[x].fill` dynamically — auto-updates with color changes
- Capture banner and poof outlines use `COLORS[capturer].fill`; the cream banner keeps dark text readable for every player colour.
- **Design note on color choices**: These are Material Design primary colors chosen for maximum distinguishability on both OLED and LCD screens. The romantic theme colors (Rose/Gold/Teal/Indigo) were visually appealing but Gold and Teal were hard to distinguish on some mobile screens, and the "display name" abstraction (red key -> "Rose" label) created confusion when the base color didn't match the token color. Standard RGBY removes that mismatch entirely — the COLORS object key IS the color you see.

## Client: `public/ludo/index.html` (~1296 lines)

Single file containing all HTML, CSS, and JavaScript.

### Screens (CSS class `.screen`, toggled via `.active`)
1. **`screen-idle`** — No game running. Shows "Create Game" button with name input.
2. **`screen-lobby`** — Game created, waiting for players. Shows player list with color dots, join form, host-only mode choice with 2-4 connected players, shared selection summary, and start button (creator only, 2+ connected players required).
3. **`screen-playing`** — Active game. Player badges/home-progress dots, Canvas board, dice button, turn indicator, pick/no-move hints, capture banner, turn timer bar, emoji reaction bar, chat panel, exit/end game buttons. Debug panel exists in HTML but is hidden (activation code commented out).
4. **`screen-finished`** — Game over. Shows final home-progress badges, board state, winner message, and "New Game" button.

The header's **info button next to the speaker** opens the current mode's rules in a native modal dialog, instead of a permanent Classic/Quick Clash banner above either board. It includes mode-specific entry/safety rules plus shared player, exact-finish and bonus-turn rules. Available while playing and finished; hidden in idle/lobby, where the existing mode selector remains unchanged. "Got it" or Escape dismisses it, native dialog focus handling returns to the opener, and resetting the game closes it automatically. Normal state updates do not dismiss it or pause play.

### Board Geometry (15×15 grid, Canvas)
- Common path: 52 cells, `PATH[0]` = (13,6), goes clockwise
- Color start offsets: Red=0, Green=13, Yellow=26, Blue=39
- Home stretches: 5 cells each leading to center (7,7) — 6 cells including entry
- Classic safe squares: indices 0, 8, 13, 21, 26, 34, 39, 47. Quick Clash: only 0, 13, 26, 39. Coloured starts use their coloured fill; only Classic's four neutral safe cells have star markers.
- Token steps: 0=base, 1-51=common path, 52-56=home stretch, 57=finished
- Base positions (4 tokens per color in home quadrant):
  - Red: rows 9-12, cols 0-5 area
  - Green: rows 0-5, cols 0-5 area
  - Yellow: rows 0-5, cols 9-14 area
  - Blue: rows 9-12, cols 9-14 area

### Token Rendering
- Global position grouping across ALL colors (not per-color) — prevents overlap
- Tokens at same position fan out: offset by index, scaled down when stacked
- Movable tokens get a pulsing golden glow highlight
- Finished tokens (step 57) shown in center HOME area

### Player Badges and Home Progress
- Compact two-column cards above the playing and finished boards retain the standard RGBY colours. Each colour has a fixed decorative mascot (fox, frog, chick, whale); no photo/identity guessing, avatar setup, new assets, or server fields are needed.
- The current player's card has a coloured outline and tiny crown; your own card has a separate "You" label. Finished boards have no turn crown. Spectators see the same players/progress without a "You" label.
- Four dots fill **only for tokens at step 57**, accompanied by a numeric `N/4 home` label and accessible card description. Base pieces and pieces in the home lane are not finished; winning by another player's departure does not fabricate four completed pieces.
- Names use `textContent`, with truncation and the full name in `title`. Badges are informational, not new controls, and never write game state or emit actions.

### Dice Roll Animation
- Dice icon shows a brief CSS tumble animation before revealing the result
- Pure CSS keyframe animation, no external assets

### Token Move Animation
- Tokens animate step-by-step along the path instead of teleporting
- Canvas tweening with configurable speed per step
- Handles both normal path movement and home stretch entry

### Confetti on Win
- Canvas particle burst when a player wins
- Random colors, velocities, and gravity simulation
- Purely cosmetic, auto-clears after animation

### Emoji Reactions
- Players can send quick emoji reactions (❤️ 😂 😤 🎉 👏) during gameplay
- Socket.IO `emoji` event — server validates sender, broadcasts to all
- Emoji floats above the board briefly then fades out
- Minimal server logic — no game state impact

### Turn Timer Countdown Bar
- Green bar below the turn indicator drains over the 60-second turn window
- Server sets `game.turnDeadline` at turn start, sends `turnTimeLeft` and `turnDuration` in state
- Client uses CSS `transition` technique: jump bar width to current %, force reflow, then transition to 0% over remaining time
- Avoids clock-sync issues by using relative milliseconds, not absolute timestamps
- Bar resets on each new turn

### Game Chat
- Collapsible chat panel at the bottom of the playing screen
- Toggle via "💬 Chat" button with unread badge counter
- Server validates sender by sessionId, trims messages to 200 chars, broadcasts `{name, color, text}`
- Client renders messages color-coded by player, 50-message buffer, auto-scrolls
- Ephemeral — chat history lost on page refresh (by design, no persistence)

### Board Rotation (Per-Player View)
- Each player sees the board rotated so their base is always in the **bottom-left** corner (closest to the dice)
- Implemented via canvas `ctx.translate(center) → ctx.rotate(θ) → ctx.translate(-center)` wrapper around `drawBoard()`
- Rotation angles: Red=0, Green=3π/2 (270° CW), Yellow=π (180°), Blue=π/2 (90° CW)
- Click handling uses inverse rotation transform: `cos(-θ)/sin(-θ)` to map screen coordinates back to logical board coordinates
- `getBoardRotation(color)` returns the angle; `getMyColor()` determines current player's color from session
- Spectators see the unrotated (Red=bottom-left) default view

### Player Name Labels on Board
- Each player's name is drawn in UPPERCASE at the edge of their base quadrant
- Drawn **outside** the rotated canvas context (after `ctx.restore()`) in screen space
- Uses a **fixed screen-slot** approach: 4 slots (bottom-left, top-left, top-right, bottom-right) are always at top/bottom edges, never sides
- Color-to-slot mapping: `slot = (colorIndex - viewerIndex + 4) % 4` — viewer's own color always at slot 0 (bottom-left)
- White stroke outline behind dark-colored text for readability on colored backgrounds
- Only shown when `state.players` is populated
- `drawPlayerNames(ctx)` called in `drawBoard()` after the rotation `ctx.restore()`

### Sound Effects (Web Audio API, no external files)
- `sfxRoll()` — Dice roll sound (noise burst)
- `sfxMove()` — Token move (short beep)
- `sfxLeaveBase()` — Token leaves base (ascending tone)
- `sfxCapture()` — Capture (descending sawtooth)
- `sfxYourTurn()` — Your turn notification (gentle chime)
- `sfxWin()` — Win fanfare (ascending arpeggio)
- `sfxNudge()` — Nudge received (880→660→880 Hz sine sweep)
- Sound toggle button (🔊/🔇) persisted in `localStorage` key `ludo_sound`
- AudioContext created lazily, resumed if suspended (mobile autoplay policy)

### Haptic Feedback
- `hapticLight()` — 10ms vibration (dice roll, token move)
- `hapticMedium()` — 30ms (leave base)
- `hapticHeavy()` — [50, 30, 100] pattern (capture)
- Nudge received — [50, 40, 80] pattern (distinct from capture)
- Via `navigator.vibrate()` — works on Android, limited iOS support

### Nudge Feature
- A 🔔 button appears in the turn indicator when it is **not** your turn (to nudge the current player)
- **Client**: `sendNudge()` emits `nudge` event with `sessionId`; immediately adds `.cooldown` class (opacity 0.3, pointer-events none) for 5 seconds as visual feedback
- **Server**: Validates sender is in the game and is NOT the current turn holder; enforces universal 5-second cooldown (`game.lastNudgeTime`); broadcasts `nudge` event with `targetSessionId` to all clients
- **Receiver**: Targeted player's client triggers: vibration pattern `[50, 40, 80]`, `sfxNudge()` audio tone, and CSS board shake animation (200ms)
- **Cooldown reset**: `game.lastNudgeTime` is reset to `null` in `nextTurn()`, so each new turn allows a fresh nudge immediately

### Socket.IO Connection
- Connects to `/ludo` namespace: `io('/ludo')`
- Session persistence: `mySessionId` stored in JS variable (not localStorage)
- On reconnect (`socket.on('connect')`): auto-sends `rejoin` with sessionId
- `visibilitychange` listener: forces reconnect when tab becomes visible again

### Debug Panel
- HTML and JS code preserved but **disabled** in production
- Activation code (5 rapid taps on dice area) is commented out in the JS
- To re-enable: uncomment the `debugTapCount` / `addEventListener` block (~line 818)
- Force dice value buttons (1-6) — only works on your turn
- Sends `debug_roll` event to server

### Exit & End Game Controls
- **🚪 Exit Game** — visible to all players during gameplay
  - Removes the player from the game (tokens deleted, player array spliced)
  - If only 1 player remains, they win by default
  - Adjusts `currentPlayerIndex` correctly if exiting player was mid-turn
  - Requires confirmation dialog
- **⛔ End Game** — visible only to the game creator (players[0])
  - Force-ends the game for everyone, resets to idle
  - Server validates that only `players[0].sessionId` can trigger this
  - Requires confirmation dialog
- **UI placement**: Both buttons are positioned at the very bottom of the playing screen (below chat panel) with a top border separator, smaller font, and muted opacity (0.75) to avoid accidental clicks near the dice

## Server: Ludo section of `server.js` (lines 14–1751)

### Constants
```javascript
COLORS = ['red', 'green', 'yellow', 'blue']
IDLE_TIMEOUT = 30 * 60 * 1000      // 30 minutes — no turns taken
TURN_SKIP_DELAY = 1500              // 1.5s pause before auto-skipping (no valid moves)
DISCONNECT_GRACE = 15 * 60 * 1000   // 15 minutes — socket drop grace period
AUTO_PLAY_DELAY = 60 * 1000         // 1 minute — auto-play idle player's turn
COMMENTARY_COOLDOWN = 2             // minimum turns between non-forced comments
```

### Game State Object (`game`)
```javascript
{
  phase: 'lobby' | 'playing' | 'finished',
  mode: 'classic' | 'quick-clash',
  players: [{
    sessionId: string (UUID),
    name: string,
    color: 'red' | 'green' | 'yellow' | 'blue',
    connected: boolean,
    socketId: string,
    disconnectTimer: timeout | null
  }],
  currentPlayerIndex: number,
  diceValue: number | null,
  diceRolled: boolean,
  tokens: { red: [0,0,0,0], green: [0,0,0,0], ... },  // step values per token
  winner: string | null,  // color name, 'idle', or 'disconnect'
  lastCapture: { by, victim, tokenIdx, pathIdx } | null,
  consecutiveSixes: number,         // resets each turn; capped roll after 2 consecutive 6s
  noSixWhileAllBase: { color: count },  // mercy-6 tracker; free 6 after 5 non-6 rolls with all tokens in base
  diceBag: { color: [faces...] },   // per-player shuffled bag (3 copies of 1-6); refilled when empty
  lastNudgeTime: number | null,     // Date.now() of last nudge (universal cooldown); reset in nextTurn()
  idleTimer: timeout,
  turnTimer: timeout,
  autoPlayTimer: timeout,
  turnDeadline: number | null       // Date.now() + AUTO_PLAY_DELAY, for client countdown
}
```

### Socket Events (server ↔ client)

**Client → Server:**
| Event | Payload | Description |
|-------|---------|-------------|
| `rejoin` | `sessionId` | Reconnect to existing game |
| `create` | `{ name }` | Create new game (becomes lobby host) |
| `join` | `{ name }` | Join existing lobby |
| `set_mode` | `{ sessionId, mode }` | Host's current socket chooses `classic` or `quick-clash` in lobby; Quick Clash needs at least two connected players |
| `start` | `sessionId` | Start selected mode (host's current socket only, 2+ connected players). Legacy scalar payload unchanged |
| `roll` | `sessionId` | Roll dice (current player only) |
| `move` | `{ sessionId, tokenIndex }` | Move a token (current player only) |
| `debug_roll` | `{ sessionId, value }` | Force dice value (debug) |
| `exit_game` | `sessionId` | Player leaves mid-game |
| `end_game` | `sessionId` | Creator force-ends game |
| `reset` | (none) | Force reset game |
| `emoji` | `{ sessionId, emoji }` | Send emoji reaction (❤️ 😂 😤 🎉 👏) |
| `chat` | `{ sessionId, text }` | Send chat message (max 200 chars) |
| `nudge` | `{ sessionId }` | Nudge current player (sender must not be current) |

**Server → Client:**
| Event | Payload | Description |
|-------|---------|-------------|
| `state` | full game state object | Broadcast after every change (includes `mode`, `turnTimeLeft`, `turnDuration`) |
| `session` | `sessionId` | Sent once on create/join |
| `error_msg` | `string` | Error message |
| `emoji` | `{ name, color, emoji }` | Broadcast emoji reaction to all clients |
| `chat` | `{ name, color, text }` | Broadcast chat message to all clients |
| `nudge` | `{ targetSessionId }` | Nudge event — target client plays audio/haptic/shake |

### Game Flow
1. **Idle** → Someone creates a game → **Lobby**
2. **Lobby** → Players join (2-4). With at least two connected, host chooses Classic or Quick Clash. Creator clicks Start → **Playing**
3. **Playing** → Players take turns rolling dice and moving tokens
4. **Finished** → Someone gets all 4 tokens to step 57, or timeout/disconnect
5. Auto-reset to **Idle** after 30 seconds (10s for idle timeout)

### Dice Roll — Per-Player Bag (crypto-shuffled)
- **Bag model, not independent draws.** Each player (color) has their **own** bag containing `DICE_BAG_COPIES` (=3) copies of every face 1–6 → an 18-roll bag. Rolls `pop()` from the bag; when empty it is refilled and re-shuffled. This guarantees a balanced distribution over every 18 rolls, preventing the long low/high droughts that make games one-sided — while individual draws still feel random.
- **Why bags instead of `crypto.randomInt(1,7)`:** pure IID rolls can produce arbitrarily long streaks (e.g. 10 straight lows). A per-player bag caps the worst-case drought (≤9 consecutive lows/highs, realistically ~3–5) without biasing the long-run odds (still uniform 1/6 each).
- **Per-player isolation:** bags are keyed by color (`game.diceBag[color]`), so one player draining the 6s can't starve another. Initialized in the `start` handler; also part of fresh game state.
- **Cryptographic shuffle:** `makeDiceBag()` builds the bag and Fisher-Yates shuffles it using `crypto.randomInt` (OS entropy pool) — no deterministic PRNG seed, hard to card-count (each player only advances their bag ~1 roll/turn).
- **Server-side only** — clients send a roll request, server draws from the bag and broadcasts the result. No client-side cheating possible.
- **Consecutive-6 cap**: After 2 consecutive 6s, the 3rd roll is capped to **1–3** via `drawFromBag(color, v => v <= 3)` (draws the next qualifying card, rejected cards returned to the bag to keep it balanced). Tracked via `game.consecutiveSixes`, reset on non-6 roll.
- **Dice button styling**: 2.4rem font-size, 72px min-width, 14px 28px padding — large enough for comfortable mobile tapping

### Mercy 6 Rule (All Tokens in Base)
- If ALL 4 of a player's tokens are in base (step 0) and they roll 5 consecutive non-6 values, the 6th roll is **forced to 6** via `drawFromBag(color, v => v === 6)` (pulls a 6 from the bag; refills first if none remain)
- Per-color counter `game.noSixWhileAllBase[color]` tracks consecutive non-6 rolls while all tokens are in base
- Counter is **reset immediately when a token leaves base** (inside `moveToken()`), not when the turn ends
- Counter is also reset when the player rolls a natural 6 (even if they don't move out)
- If the player already has tokens on the board (not all in base), the counter is not incremented
- Mercy and the consecutive-6 cap are constraints layered on top of the bag draw; rejected cards are returned so the bag distribution stays balanced

### Turn Logic (`nextTurn()`)
1. Clear turnTimer and autoPlayTimer
2. Reset idle timer
3. Clear dice state
4. Reset `game.lastNudgeTime = null` (allows fresh nudge for new turn)
5. Reset `game.consecutiveSixes = 0`
6. Advance to next connected player (skip disconnected)
7. If no connected players → game over
8. Broadcast state
9. **Clear `game.lastCapture = null`** (after broadcast — ensures exactly-once delivery)
10. Start 60-second auto-play timer

### Auto-Play Timer (`startAutoPlayTimer()`)
- Single 60-second timer covers the ENTIRE turn (roll + token pick)
- If player hasn't rolled: auto-roll + auto-move (random valid token)
- If player rolled but hasn't picked: auto-pick random valid token
- Timer starts at turn begin, does NOT reset on roll (one deadline for whole turn)
- Cleared only when player completes their move (via `move` handler)

### Post-Roll Logic (after dice roll)
- **0 movable tokens**: Show dice, auto-skip turn after 1.5s
- **1 movable token**: Show dice for 1s, then auto-move that token
- **2+ movable tokens**: Show dice, wait for player to tap a token (auto-play timer still ticking)

### Extra Turn Rules
- Rolling a 6 → extra turn
- Capturing an opponent → extra turn
- **Token reaching home (step 57) → extra turn**
- Extra turn means the same player rolls again immediately (no turn advancement)
- All three conditions are checked at every code path where a move completes (5 locations — see design note below)
- Win check runs BEFORE extra turn check, so if the last token reaches home, the game ends rather than granting a useless extra turn

**Design note — why 5 locations**: See "The 5 Code Paths Problem" section below for the full table and rationale.

### Capture Mechanics
- Landing on opponent's token on the common path sends them back to base (step 0)
- Safe squares are immune to capture: Classic indices 0, 8, 13, 21, 26, 34, 39, 47; Quick Clash only 0, 13, 26, 39
- Home stretch is immune (steps 52-57)
- `lastCapture` stored in game state for client banner display

### Disconnect Handling
- Socket disconnect → 15-minute grace period starts
- If player reconnects within grace → timer cleared, game continues
- If grace expires:
  - Player marked `connected: false`
  - If ≤1 connected player → game over (last player standing wins)
  - If disconnected player was current → advance turn
- `visibilitychange` on client auto-reconnects when tab becomes visible

### Spectator Mode
- Non-players connecting during an active game see the live board
- Turn indicator shows "👀 Spectating — [name]'s turn"
- Dice area and control hints hidden
- Capture banners still visible
- Can join the next game after reset

### Playful Capture Feedback
- A fresh capture shows a cream "Gotcha!" bubble for 1.5 seconds (holding clearly before its final 300ms fade), a 1-second outlined poof, and a named banner for 3 seconds. These are cosmetic: no blocking overlay, delayed turn, disabled dice, or changes to captures/extra turns.
- The poof is drawn inside the board rotation; the bubble is drawn in screen coordinates **after restoring the rotation**, so it stays upright for all four player views and clamps away from the board edges.
- `isNewCapture(previous, next)` requires an actual victim-token transition from a positive step to base while playing. Comparing only attacker/path metadata can miss consecutive captures on the same square, replay initial snapshots, or restart effects on repeated broadcasts.
- The server's existing transient-state clearing remains unchanged. The client starts a celebration once per fresh capture, lets the banner finish its 3 seconds even if the next state clears `lastCapture`, and cancels its own frame/timer on reset or finish.
- `prefers-reduced-motion` suppresses the new Canvas poof/bubble and banner entrance animation, including a preference change mid-effect. The readable named banner and persistent, visually hidden `role="status"` announcement still work; no new sound or haptic effect is added. When previewing, check the animation toggle before changing durations: disabled motion intentionally shows only the named banner.
- `npm run ludo:test` also covers exact home counting, turn/you/spectator badges, literal player names, capture deduplication and same-square repeats, initial snapshots, reduced motion, cleanup, and absence of state mutation/socket actions. Browser-check Classic/Quick Clash, 2/4-player layouts at 320px and 390px, every board rotation, and rolling during a celebration. Use disposable fixtures, never alter an active preview game to create screenshots.

**Design note — why clear AFTER broadcast, not before**: See "State Lifecycle — When to Clear Transient Fields" section below for the full pattern table.

**Design note — why not clear on client side only**: Client deduplication is a defensive rendering boundary, not a substitute for clearing authoritative transient fields. The server must still keep stale capture metadata out of later updates and reconnect snapshots.

### Logging
- All server events logged with `[LUDO HH:MM:SS.mmm]` prefix
- Key events: CONNECT, DISCONNECT, REJOIN, CREATE, JOIN, START, ROLL, MOVE, CAPTURE, AUTO-PLAY, GAME OVER, GRACE EXPIRED

### Commentary System
Server-side commentary generates English + Hinglish toast messages for game events. Indian cultural flavor (cricket, chai, monsoon, Bollywood, auto-rickshaws) — no American pop culture references.

**Play first, dice second**: `moveToken()` snapshots the board and calls `addMoveCommentary()` once after a successful move. This shared hook covers manual moves, single-choice auto-moves, idle auto-roll/move, idle auto-pick, and debug moves without duplicating commentary in five handlers. Comments describe completed moves, not unchosen opportunities or recommended moves.

| Priority / pool | Trigger and factual context | Cooldown |
|-----------------|-----------------------------|----------|
| 1. `win` | Names the player whose fourth piece actually reaches step 57 | Bypasses |
| 2. `capture` | Names the attacker and every victim, including multiple pieces/colours captured together | Bypasses |
| 3. `reachHome` | Reports the actual `N/4 home`; at three, calls out the final remaining piece | Bypasses |
| 4. `homeLane` | Crosses from the common path into steps 52-56; reports distance to finish | Normal |
| 5. `leaveBase` | A piece actually enters, including entry on 1 in Quick Clash | Normal |
| 6. `safeLanding` | Moves from an unsafe common square onto a mode-specific safe square | Normal |
| 7. `escape` | Previously threatened piece moves beyond every connected opponent's one-roll capture reach | Normal |
| 8. `six` | Six-based banter only if the completed move has no higher-priority event | Normal |
| `stuckBase` | No legal move because remaining pieces are in base; names the rolled value and correct entry rule (6, or 1/6) | Normal |
| `stuckHome` | No legal move because the roll overshoots remaining home-lane pieces | Normal |
| `stuck` | General no-legal-move fallback | Normal |

Ordinary rolls of 1-5 no longer generate filler, and rolling never consumes the move-comment cooldown. Legacy `one`-`five` and `doubleSix` text remains in the master collection but is not triggered. Existing celebratory Hinglish pools remain for captures, home arrivals, entries, sixes and wins; player names and factual context are added rather than replacing that tone.

**Threats and safety**: Use the same safe-square helper as capture resolution. Classic stars are safe; Quick Clash neutral stars are not. Threat checks account for common-path wrap, ignore disconnected attackers, and require the attacking piece to stay on its common path rather than turn into its own home lane. "Immediate capture range" means one legal roll of 1-6, not a prediction about future rolls, bonus chains or which move an opponent will choose.

**Variety and pacing**: Each pool is copied and crypto-shuffled per game into the server's `COMMENTARY` collection. Successful selections rotate through that shuffled order, so a pool's lines do not repeat until its cycle completes. `COMMENTARY_COOLDOWN = 2` completed turn slots between normal comments; captures, exact home arrivals and wins bypass it. Choosing a comment does not affect dice, legal moves, bonus turns, timers or automatic token selection.

**Client display**: `commentaryId` increases for each selected event. The client deduplicates by that ID, captures the message text before waiting for a dice animation, and does not restart the toast on unrelated renders. The toast auto-hides after 3.5 seconds. Winning commentary appears on the finished screen; reset cancels pending/displayed messages. Names and messages use `textContent`.

**Transient field**: `broadcastState()` clears `game.commentary` immediately after emitting it, including auto-play and win broadcasts. Later states/rejoins do not replay stale commentary. The ID remains available for deduplication.

**Validation**: `npm run ludo:test` covers all five move paths in both modes, factual home counts and captures during cooldown, quiet rolls/token selection, no-move reasons, mode-specific safe stars, real/false escapes, multiple victims, threat wrap/home-lane boundaries, duplicate events, dice-delay races, reset cleanup and the finished-screen toast. Keep live games untouched during validation.

## Design Pitfalls & Patterns

Read this BEFORE making Ludo changes to avoid re-introducing fixed bugs.

### The "5 Code Paths" Problem

Token movement can complete through 5 distinct code paths in server.js:

| # | Path | Location | Token Variable | When It Runs |
|---|------|----------|---------------|-------------|
| 1 | Roll handler auto-move | `socket.on('roll')` | `movable[0]` | Player rolls, only 1 token can move → auto-moved after 1s delay |
| 2 | Move handler | `socket.on('move')` | `tokenIdx` | Player manually picks a token |
| 3 | Auto-play roll+move | `startAutoPlayTimer()` first branch | `pick` | 60s timeout, player hasn't rolled yet |
| 4 | Auto-play pick-only | `startAutoPlayTimer()` second branch | `pick` | 60s timeout, player rolled but hasn't picked |
| 5 | Debug roll auto-move | `socket.on('debug_roll')` | `movable[0]` | Debug panel forced dice value, single valid token |

**Rule**: Any logic that runs after a move completes (extra turn, win check, capture handling) MUST be duplicated across all 5 paths. If you add something to one path, grep for the others and add it there too. Search for `reachedHome` to find the current pattern.

**Why not extract a shared function?** Each path has different surrounding context (timers, delays, broadcast timing). A shared `completeMove()` would need many parameters and conditionals, making it harder to read than the current explicit approach. The tradeoff is accepted: duplication is the cost of readability. If a 6th path is ever added, consider refactoring.

### State Lifecycle — When to Clear Transient Fields

The `game` object holds both persistent state (tokens, players, phase) and transient state (lastCapture, diceValue). Transient fields that trigger client UI effects MUST be cleared after exactly one broadcast:

| Field | Set By | Cleared By | If Not Cleared |
|-------|--------|-----------|----------------|
| `lastCapture` | `checkCapture()` | `nextTurn()` after `broadcastState()` | Banner re-appears on every broadcast forever |
| `diceValue` | Roll handler | `nextTurn()` before broadcast | Previous dice shows on next player's turn |
| `diceRolled` | Roll handler | `nextTurn()` before broadcast | Next player can't roll |

**Pattern**: Clear transient UI-trigger fields AFTER `broadcastState()` if clients need to see them once, or BEFORE if clients should never see stale values. `lastCapture` is the "after" pattern (show once then clear). `diceValue/diceRolled` is the "before" pattern (clean slate for next turn).

### Color System — The COLORS Object is the Single Source of Truth

All visual color references in both client and server flow through the `COLORS` object in `public/ludo/index.html`. The keys (`red`, `green`, `yellow`, `blue`) match the server's `COLORS` array and player `.color` field.

**What NOT to do:**
- Don't hardcode hex values in drawing functions — always reference `COLORS[x].fill/light/dark`
- Don't add a "display name" abstraction (e.g., mapping "red" → "Rose") — this was tried and caused confusion when base colors didn't match token colors
- Don't use colors that are too similar (Rose and Plum were nearly indistinguishable on some screens)

**What TO do:**
- Use Material Design primary colors or similar well-tested palettes
- Ensure the `light` variant is a near-white pastel (for base/path fill) — it should be obviously lighter than `fill`
- Ensure the `dark` variant is deeply saturated (for borders) — it should be obviously darker than `fill`
- Test on both OLED and LCD screens if possible — some color pairs look distinct on one but not the other

### broadcastState() — The Central Sync Mechanism

Every game state change MUST go through `broadcastState()` to reach all clients. Common mistakes:

1. **Mutating state AFTER broadcast but expecting clients to see it**: If you change `game.foo` after `broadcastState()`, clients won't see it until the next broadcast. This is sometimes intentional (lastCapture clearing) but must be deliberate.

2. **Forgetting to broadcast**: If you change game state but don't call `broadcastState()` or `nextTurn()` (which calls it internally), clients will be out of sync until the next action triggers a broadcast.

3. **Broadcasting too often**: Each `broadcastState()` sends the full game state to all connected clients. Don't call it in a tight loop. The current architecture calls it at natural break points: after roll, after move, after turn change.

---

## Key Bug Fixes History

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| Game ends randomly mid-play | Aggressive 15s disconnect grace — mobile suspends sockets | Increased to 15 min + added visibilitychange auto-reconnect |
| Tokens won't leave base after rolling 6 | Client sends `tokenIndex`, server expected `tokenIdx` | Destructuring rename in move handler |
| Auto-move too fast, no dice feedback | Single token auto-moved instantly | Added 1s delay: broadcast state first, then auto-move |
| Capture banner stays forever | `lastCapture` never cleared server-side | Client auto-hides banner after 3 seconds |
| Cross-color token overlap on board | Position grouping was per-color | Changed to global position grouping across all colors |
| Pink and purple too similar | Plum `#7b2d8e` too close to Rose `#c44569` | Changed 4th color to Indigo `#3355a0` |
| Home center triangles old colors | Hardcoded `#D32F2F` etc in drawCenter() | Updated to use `COLORS[x].fill` dynamically |
| Light/dark variants indistinguishable | Light/dark hex values too close to fill | Widened gap: lights are near-white pastels, darks are deep saturated |
| **Home/base color mismatch** | Romantic theme colors (Rose/Gold/Teal/Indigo) created mismatch — key says "red" but token looks pink. Display name abstraction added confusion. | **Reverted to standard RGBY** (Material Design primaries). Eliminated the display name layer entirely — what the code calls "red" now IS red. |
| **No extra turn on reaching home** | Extra turn only granted for rolling 6 or capturing. Token reaching home (step 57) gave no reward. | Added `reachedHome` check at all 5 move-completion code paths. Pattern: `const reachedHome = game.tokens[color][tokenIdx] === 57;` appended to existing extra-turn condition. |
| **Capture banner keeps reappearing** | `game.lastCapture` set on capture but NEVER cleared. Every `broadcastState()` re-sent stale capture data, re-triggering the client banner in an infinite show/hide loop. | Added `game.lastCapture = null;` immediately after `broadcastState()` in `nextTurn()`. Ensures exactly-once delivery: banner data included in one broadcast, then gone. |
| **Mobile serves stale cached HTML after deploy** | `express.static` serves HTML with default caching headers. Mobile browsers (esp. iOS Safari) aggressively cache and don't revalidate. | Added middleware BEFORE `express.static` that sets `Cache-Control: no-cache` on `.html` files and directory paths. Browser still caches but must revalidate via ETag/304 — negligible overhead (~200-500 byte round-trip), guarantees new deploys are picked up. |
| **Board rotation Green/Blue swap** | Board rotation feature placed each player's base at bottom-left, but Green (π/2) and Blue (3π/2) angles were swapped. Green base appeared at top-right instead of bottom-left; Blue base appeared at top-left. | Swapped the two values in `getBoardRotation()`: Green=3π/2 (270° CW), Blue=π/2 (90° CW). Verified with 2D rotation math: 3π/2 maps top-left→bottom-left, π/2 maps bottom-right→bottom-left. |
| **Dice roll clustering / perceived unfairness** | `Math.random()` uses V8's xorshift128+ PRNG — seeded once at process start, producing a deterministic sequence that can cluster in short sessions (e.g., one player getting disproportionate 6s). | Switched to `crypto.randomInt(1, 7)` — draws from OS entropy pool for true independent randomness per roll. Server-side only change, no client impact. |
