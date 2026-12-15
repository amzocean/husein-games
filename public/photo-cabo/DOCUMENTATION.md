# Photo Cabo

Two players on separate phones share one discoverable table, like Ludo. The first player creates it; the second opens Photo Cabo and taps Join; the host starts when both are connected. No room codes, invitations, or spectators. The existing photos are the actual numbered card faces, not a board background or a memory quiz. The interface and card backs are original; no commercial Cabo illustrations, logos, or rulebook text are copied.

## Playing together

1. Both players open `/photo-cabo/` on the same server, from their own phones or browsers.
2. With no existing table, the first player enters their name and taps **Make our table**.
3. The second player's page automatically offers **Join our table**. They enter their own name and join without copying anything.
4. The host chooses the match format in the waiting room, even before their partner arrives. Both players see the selection live. **Deal our little memories** becomes available when both players are connected.
5. Each player privately peeks at two cards and taps **Ready**. Turns begin after both are ready.

When both seats are occupied, other visitors see a full-table or game-in-progress message, with no join/create action and no cards. An offline seat is reserved, not made available to a third player.

A guest leaving before the deal frees their chair. The host leaving, or either player explicitly leaving a started match, closes the table for both. Refreshing instead resumes the same seat from locally saved credentials. Both players must agree to each next round or rematch; neither can silently advance the other's game.

## Files and integration

- `lib/photoCabo/game.js`: authoritative, transport-independent game engine and player-specific views.
- `lib/photoCabo/rooms.js`: single shared table, public availability, reconnect credentials, Socket.IO validation, cleanup, and private delivery.
- `public/photo-cabo/index.html`, `style.css`, `app.js`: mobile-first lobby, photo cards, prompts, actions, results, original rules summary, and optional synthesized sounds.
- `public/photo-cabo/camera.js`: optional video-only WebRTC, compact partner thumbnail, camera permission and track/connection cleanup.
- `public/photo-cabo/photo-cache.js`: bounded background fetch/decode, immediate warm image attachment, visible-card priority and album resource cleanup.
- `public/photo-cabo/action-effects.js`: shuffled Peek, Spy, Swap and Cabo animation variants with bounded, decorative-only overlays and cleanup.
- `public/photo-cabo/photos/`: generated, content-versioned 360 x 504 WebP card assets and their source-name manifest.
- `tools/generate-cabo-photos.py`: regenerate card assets locally using Pillow when adding or changing source photos.
- `tools/photo-cabo.test.js`: dependency-free engine, room, result-UI, and tabletop-feedback tests. Run `npm run photo-cabo:test`.
- `server.js`: attaches the `/photo-cabo` namespace. There are no changes to the older Ludo or Deal game engines.
- `public/index.html`: game-room entry.

The server must be restarted after backend changes. Like the other multiplayer games, the table exists only in this Node process; a Render restart loses it. Static client assets use the existing Express static server and Socket.IO browser bundle. No new runtime dependencies, deployment build step, external fonts or AI image generation are required. Cabo uses committed lightweight derivatives of the existing photos rather than fetching their full-resolution originals.

## Rules implemented

The game uses standard second-edition Cabo mechanics, with original explanatory copy. Rule reference: [second-edition rulebook](https://board-game-rules.com/wp-content/uploads/2025/01/cabo-second-edition_Official-Rules.pdf).

- A 52-card deck: two zeros, two 13s, and four copies of each number 1 through 12.
- Four face-down cards per player. Each privately chooses exactly two to inspect before confirming readiness. Once confirmed, those cards are hidden again. Both players must be ready.
- Start a turn by drawing from the deck, taking the top discard, or calling Cabo before drawing.
- A deck draw can replace one own card or a group of equal-valued cards. Alternatively discard it, optionally activating Peek (7/8), Spy (9/10), or blind Swap (11/12).
- Taking a discard requires an exchange. The incoming card stays face up, and its power cannot be activated.
- Successful group exchanges replace the group with one card. Failed group exchanges retain the selected cards face up and append the drawn card; selecting three or more also adds one unseen deck card, if available.
- Peek and Spy reveal at most one appropriate card to the acting player. The player explicitly hides it to finish the turn. No arbitrary short timer or server auto-play guesses private decisions.
- Blind swaps exchange card contents, including face-up status, while retaining opaque table-position IDs.
- Calling Cabo gives the opponent exactly one final turn. A lowest or tied-lowest caller scores zero; a missed caller scores their hand plus 10. The other player scores their hand.
- The deck is not reshuffled. Drawing its last card permits finishing the current exchange, discard, or power, then ends the round.
- **Moonshot** is the friendly UI name for the standard Kamikaze combination: exactly two 12s and two 13s, with no other cards. It overrides ordinary scoring: zero to its holder, 50 to the opponent.
- The lowest round score starts the next round; tied round scores pass the start to the other player.
- In the default 100-point format, a cumulative score of exactly 100 resets to 50, once per player per match.
- Point-limit matches end when either player exceeds the chosen limit; fixed-round matches end after their selected round count. Lowest cumulative score wins; tied totals use the latest round's points, with a remaining exact tie shared.
- Both players confirm the next round or rematch. A rematch keeps the selected format, resets scores and selects a fresh photo album.

### Match formats

| Format | Match ends | Score resets |
| --- | --- | --- |
| 100 points (default) | Either total goes above 100 | Exactly 100 becomes 50, once per player |
| 50 points | Either total goes above 50 | None |
| 10 rounds | After round 10 | None |
| 5 rounds | After round 5 | None |
| No limit | No automatic match end; keep playing until someone leaves | None |

All formats keep the same round scoring, Cabo penalties, Moonshot and mutual readiness. Fixed-round formats use straight cumulative totals, even above 100. No limit still has individual round results, but no final match result or automatic rematch. The existing 15-minute inactivity/disconnection cleanup applies to every format.

The host alone may send `configure` with `{ matchMode }` while the table is waiting. Allowed IDs are `points-100`, `points-50`, `rounds-10`, `rounds-5` and `unlimited`. Private seated state includes `room.matchMode` and the waiting room's `room.matchOptions`; each game view includes its `match` rules and label. Choices survive reconnects. Only actual selection changes refresh the idle timer. Starting uses the server-confirmed selection, not fields in the start payload; selection is locked after dealing, including during rematches.

### Exchanging a matching group

After drawing, tap two or more of your own cards, then **Trade 2** (or the selected count). The selected cards must match **each other**; the newly drawn card does not need to match them.

For example, exchanging two 5s for a drawn 2 removes both 5s and keeps one 2, shrinking a four-card hand to three. If the selected cards are different numbers, they stay in the hand face up and the drawn card is added. A failed attempt with three or more selected cards also adds one unseen deck card, if available.

This is a turn-based exchange after drawing, not an extra out-of-turn discard or a way to remove a group without taking a replacement card.

### Turn controls and readiness

One compact panel groups a brief status and minimal turn buttons between the center piles and your hand, with the primary action on its own row. Draw directly from the Mystery or Discard pile rather than duplicate draw buttons. The drawn card stays beside those piles for both players, with its private face visible only to the actor. The panel remains in normal document flow so it never covers cards or traps scrolling on small/landscape screens. Routine instructional paragraphs are omitted; group selections retain a short mismatch/face-up warning, and full explanations remain in the rules.

Power buttons explicitly say **Discard & Peek**, **Discard & Spy**, or **Discard & Swap**. Swap first highlights your hand, then the other hand, and finally names both selected slots before confirmation. **Clear** resets an uncommitted group or both Swap targets locally; it never submits a move, reveals a value, or undoes a committed action.

A newly received local turn briefly highlights your hand and changes the browser tab to **Your turn!**. Sound-enabled players also hear a short rising two-note cue; sound remains off by default. Motion off removes the highlight without removing the title or enabling sound. Rerenders and reconnect snapshots do not repeat turn cues, and no cue scrolls or steals focus.

Opening peeks and next-round/rematch results show both players' **ready**, **peeking/deciding**, or **reconnecting** status, including when the partner votes first. Both players must still agree before continuing.

## Tabletop feedback and physical card positions

Cards occupy stable, numbered spots. Hands start with four normal-size columns; a fifth or sixth spot makes the cards smaller to keep them in one row. Slot seven starts a second row, with at most six columns. This applies to both hands and uses the highest occupied position, including intervening empty spots, so shrinking a hand does not silently move cards into different slots. Both players see the same slot numbers for a hand. When cards leave, empty spots remain: the other cards do not slide over or get renumbered. Opaque slot IDs and their one-based `position` belong to table locations, not card identities.

- **Preview before replacing:** selecting cards marks the destination with **New card here** (or **New here if matched**). A successful group replacement keeps the **lowest-numbered selected slot** (the first in table order), regardless of click order. The prompt names that slot before confirmation. Other selected spots clear.
- **Successful replacement:** both players see the selected cards turn face up and move to Discard, followed by the incoming card travelling from the drawn-card spot into its destination. Brief announcements and persistent slot labels distinguish **Mystery pile** from **Discard**. The latest card-interaction markers remain through unrelated draws and rerenders until another exchange, inspection, swap or new round.
- **Failed groups:** selected cards stay face up in their original spots. The incoming card is appended after the highest-numbered occupied position. A failed 3+ attempt adds an unseen penalty card in the following position when available. Pre-action copy and post-action cues explicitly identify these destinations.
- **Draw, discard, and blind Swap:** cards also travel from the chosen pile into the draw spot, from there into Discard, or between the two swapped table spots. A hidden card's flight uses its ordinary back, never its secret face.
- **Opening peeks:** both players see both chosen cards lift, glow purple and gain an eye marker, including after that player tucks them away. These opening markers stay until the first subsequent card interaction. Only the inspecting player sees the faces before tucking them away.
- **Peek and Spy:** the exact inspected card lifts with a back-only motion overlay, purple outline and eye marker for both seats. The slot label and announcement identify who looked and at whose slot. Only the acting player receives the inspected value; the observer sees the ordinary back unless the card was already public. The latest inspection marker remains after the private face is hidden, until the next card interaction.
- **Swap destinations:** both exchanged spots receive gold highlights and labels naming the other player and source slot. Each travelling card names its destination player/slot; secret faces remain backs.
- **Cabo call:** both players get a prominent, non-blocking 6.5-second **[Name] called CABO!** alert and, with motion on, a large centered 1.1-second CABO burst. New calls clear older queued card motion before starting the burst, so backlog cleanup cannot immediately cancel it. A high-contrast banner above the local hand persists through the final turn, telling the caller to wait and the other player to finish one last turn. The brief prompt also says **Final turn**. Open rules/confirmation dialogs defer the transient alert until closed; the persistent status remains available.
- **Local instructions:** the short, bold action prompt sits immediately above your hand, not inside the pile tray. It names the current action and, during replacement, the destination.

The latest public move is also described below the piles and in a brief on-screen notice, so a change to an offscreen opponent hand is not silent. Motion overlays never intercept taps, lock controls, delay actions or change turns. Reduced motion keeps the written announcements and slot cues but omits card flights, including when the preference changes mid-flight. Rapid updates compact old queued motion rather than replaying a long stale animation backlog.

### Playful action variants

Each browser independently shuffles a three-variant bag for each action. Every variant appears once per cycle, and the next cycle cannot start with the previous variant. Choices do not alter game state or require new network messages.

- **Peek**, including opening peeks: blinking eyes, peekaboo, or a sparkling twinkle.
- **Spy**: scanning binoculars, a sweeping radar, or a searching magnifying glass.
- **Swap**: curved crossing paths, a twirling exchange, or a shuffle-and-settle motion.
- **Cabo**: a large centered golden stamp, a pink jelly bounce, or a lilac spotlight entrance, with comic-style rays.

Decorative ability badges last 650 ms, Cabo bursts last 1,100 ms, and card flights remain 700 ms. Inspections animate only symbols and ordinary card backs. Swap paths use the existing server-filtered public faces, never private values. Effects are clipped to the viewport, never capture input or focus, and do not wait before applying game actions. No photos or other assets are added.

The header's **Motion on/off** button controls all game motion: action effects, card flights, CSS animations, celebrations and result scrolling. Motion defaults to **on** and sound starts **off**. A previously saved motion choice is retained, including off. Tapping enables or disables motion for this game only, saving `photo-cabo-motion` in this browser when storage is available; it does not change Windows, phone accessibility settings or the other player's preference. Without storage, the choice still works for the current page.

Reduced motion and hidden tabs skip these effects. Turning motion off, hiding/leaving the page, disconnecting, resetting, or changing rounds cancels active effects along with card flights. Completed effects remove themselves. Reconnect history does not replay ability variants; a current Cabo reminder can still appear statically, but its entrance runs only for a newly received Cabo event. Text and persistent slot/final-turn cues remain unchanged.

### Public movement metadata

The authoritative engine includes a bounded `tableMoves` list in both private player views. Its per-round, increasing IDs identify opening inspections, Peek/Spy inspections, public draws, exchanges, discards/powers, swaps and Cabo calls. Each event names the acting seat, source pile and relevant slot IDs/positions. Exchange events include the actual destination, group outcome, outgoing revealed cards, and separate incoming/penalty destinations. `inspect` events contain only the power and target seat/slot/position, never the inspected value or face. Public `openingPeeks` records both seats' chosen opening locations separately from private `initialPeeks`; these historical locations survive slot removal and reset each round.

Only already-public faces appear in this shared metadata: discarded/revealed outgoing cards, discard-pile draws and face-up cards being swapped. **A private mystery draw, hidden replacement, hidden swap card or penalty value must remain `null`, including for the actor in the shared event.** The actor's existing private `drawn`/peek fields remain separate. Movement must never reveal an incoming mystery value to the other player.

The client deduplicates action IDs, skips old flight history on a reconnect snapshot, and uses the latest public event for static cues. Busy rerenders and duplicate request acknowledgements do not replay actions. Round changes, rematches, leaving, session replacement and reset clear motion/announcements; disconnect cancels motion while preserving the saved hand. Public move history resets for each round.

## Reading the round result

The result panel appears **above the revealed cards**, not below the entire table. It contains:

- An explicit **"[Name] wins the round!"** headline, or a clear tie announcement. The final round instead names the overall match winner.
- Both players' names and large **Card total** numbers: the raw sums of their revealed cards.
- Separate awarded **round points** and cumulative **match total**, with any Cabo penalty or once-only 100-point reset explained.
- A highlighted winning player and a **Round winner**, **Match winner**, or **Joint winner** label.
- Next-round/rematch voting, followed by the expandable round-by-round scrapbook. Both hands remain visible below for inspection.

Card total and round points are not interchangeable. For example, with card totals of 27 and 18, a failed Cabo call by the 27-point player awards 37 round points to that player and 18 to their opponent. The 18-point player wins the round. Conversely, a successful caller's raw card total is still displayed even though their awarded round points are zero. Moonshot can likewise make the higher raw card total win.

The lowest awarded round points determine the round winner. The overall match winner comes from the server's cumulative-score/tiebreak result, so the final match winner need not have the smallest hand in that last round.

Each result scrolls into view and its heading receives keyboard/screen-reader focus once. Open rules or confirmation dialogs are not interrupted; presentation waits until they close. Readiness updates do not repeatedly jump the page or replay celebrations. Reduced-motion preferences disable smooth scrolling and animated hearts.

When the two player names are exactly **Husein** and **Fatema**, ignoring case, both screens also receive a brief romantic result overlay: a kiss emoji and **Sorry baby** when Fatema loses, or three heart-eyes emojis without a text caption when she wins. It follows the announced winner (awarded round points, or the overall match winner on the final result), not raw card totals. An equal-lowest Cabo call still awards the caller zero and triggers that caller's winning reaction. No scoring or game rules change, and other player names get the ordinary result only.

The overlay disappears after 4.5 seconds, never captures taps or focus, waits for open dialogs, and does not replay on readiness updates. It clears on a new round, disconnect or leaving. Reduced motion keeps the static emoji/message without the arrival animation. A genuinely shared result has no win/loss overlay.

## Photo design and performance

When the first player creates the waiting table, 14 distinct existing manifest-listed photos are randomly assigned to values 0–13. Only seated players receive this prepared album, so their browsers can fetch and decode it while waiting. Starting the game uses that exact album rather than choosing another set. Each value keeps its photo throughout that match, including repeated cards in the deck. This gives pictures the same recognition/memory role as repeated numbered illustrations without assigning personal meaning, quality, or preference to a number.

Both players see the same mapping: every 7, for example, uses the same photo. New rounds keep it unchanged and reuse the already-decoded pictures. When a match finishes, the next fresh album is prepared and preloaded in the background on the results screen. Both players must still agree to the rematch before that album replaces the current one and scores reset. Photos may overlap with a previous match, and a completely disjoint album is not guaranteed.

Faces use edge-to-edge photos, a quiet dark contrast gradient, large opposing corner numbers, and small power labels. Hidden backs are identical rose/cream patterns with an H/F heart; they contain no photo, value-specific style, or revealing accessible label. The table uses soft blush, sage, and lilac, plain-language next-step prompts, visible selection states, a confirmation before calling Cabo, gentle optional audio, and reduced-motion-aware celebrations.

Cards and the welcome illustration use Cabo-only 360 x 504 WebP copies, with centered cropping equivalent to the card's existing `object-fit: cover`. Full-resolution originals, the Tiles manifest and photo rotation remain untouched. The initial 91 assets total 2,851,208 bytes versus 229,879,248 original bytes (98.8% smaller), averaging 30.6 KB each. They preserve EXIF orientation and color profiles but omit EXIF metadata. Content-hashed filenames receive `Cache-Control: public, max-age=31536000, immutable`; the derivative manifest revalidates.

The public album mapping is intentionally shared between the seats; preloading its 14 images does **not** reveal which hidden slots contain which values. Hidden cards remain identical backs and receive no photo URLs in their slot data. At most two background photo fetch/decode operations run together. A newly visible face can bypass queued background work. Compressed blob URLs and decoded image references are retained across rerenders and rounds; warm images receive their `src` synchronously instead of waiting for another promise callback. Shared photos survive a rematch, obsolete requests are aborted, and unused blob URLs/decoded references are released. Failed background requests do not block other photos; a visible card can retry a failure. Loading never disables dealing or card actions, and an unavailable photo never hides the number or prevents play.

After adding photos to the Tiles manifest, run `python tools\generate-cabo-photos.py` locally with Pillow installed and commit the generated WebPs and Cabo photo manifest. The Node deployment serves these files directly; it does not need Pillow. If the generated `photo-62` asset changes, update the welcome illustration's hashed filename too. Existing originals are never rewritten by this command. Photos not yet represented in the derivative manifest fall back to their original URL; the regression test requires every production photo to have a derivative so this fallback is not the normal deployed path.

**December 11, 2026 verification:** all 91 derivatives decode at 360 x 504, all 52 combined Cabo/Tiles tests pass, and isolated Edge tests at 1 Mbps/100 ms latency warmed both waiting-room albums in about 3.8 seconds. The first photo appeared 64 ms after tapping a warm card; the first rematch reveal took 61 ms, with no additional fetches at the deal, round transition or rematch reveal. As an illustrative cold original, `photo-105.jpg` required 16.8 seconds to download/decode at the same throttle (1.95 MB, versus its 25.2 KB derivative). These are local emulated-network measurements, not guaranteed device timings. Full two-player video/gameplay checks also passed after the photo changes.

The Tiles photo API and photo-selection state are not used or changed.

## Optional partner camera

After the deal, **Turn camera on** explicitly requests the front camera. Camera is off on every page load and is never enabled by a remote request. Microphone capture is always disabled. Watching a partner does not require sharing your own camera. The game neither records nor stores video.

The partner thumbnail sits beside their hand label, outside the playable cards, at 80 x 100 CSS pixels. It does not shrink either hand. **Hide video** collapses only the partner view; it does not switch off your camera. **Turn camera off** stops local capture immediately while allowing the partner's video to continue. Tap the thumbnail for an expanded dialog, with a small mirrored self-preview only while your own camera is on.

WebRTC carries encrypted live video between the two browsers, directly when possible or through a configured TURN relay. The Cabo Socket.IO namespace relays only connection descriptions, ICE candidates and camera status to the current other seat. It never broadcasts them to the public table, includes them in game state, or stores them in round history. The signaling handler validates membership, current camera sessions, host-offer/guest-answer roles and bounded payloads; stale attempts and replaced tabs cannot signal as the current camera. Only the host offers, and the guest attaches its track to the offered video transceiver, avoiding simultaneous-offer collisions and a receive-only answer.

Leaving, refreshing, switching the seat to another tab, losing a player connection, or an unsuccessful video connection stops capture and closes video peers. Turning camera back on is explicit. Cancelling an outstanding permission request also stops any stream that arrives late. Camera errors and permission denial never block card actions. Video traffic does not refresh the 15-minute game idle timer.

### HTTPS and relay configuration

Camera access requires HTTPS, except on localhost. An ordinary `http://192.168...` phone/LAN URL cannot request the camera; use an HTTPS deployment for the two-phone trial. Mobile browsers may suspend camera/video when backgrounded, and may require enabling site camera permission in browser settings after a denial.

The default ICE list contains Google's public STUN service (`stun:stun.l.google.com:19302`). STUN discovers network connectivity; it does not carry the video. A successful direct connection is not guaranteed across mobile carriers, restrictive networks or some VPNs. For reliable cross-network play, configure a TURN provider before deployment with the **server environment variable** `PHOTO_CABO_ICE_SERVERS`, a JSON array, for example:

```json
[
  { "urls": "stun:stun.example.com:3478" },
  { "urls": ["turn:turn.example.com:3478", "turns:turn.example.com:5349"], "username": "<provider username>", "credential": "<provider credential>" }
]
```

This replaces the default list. Use provider-issued, limited-scope browser TURN credentials, preferably short-lived, and rotate them as appropriate; never supply a provider administration key or commit credentials. Authenticated seated clients receive this configuration when joining video. Restart the Node server after changing it. `[]` allows host-only candidates for a controlled local test; it is not a cross-network configuration. No relay service or paid account is provisioned automatically.

## Hidden information and room protocol

The server holds the deck, every card value, and all scoring. Each socket gets its own `game.view(seat)`; unknown `hands[].face` values are `null`. A deck draw and an active private reveal are returned only to their owner. Initial peeks stop appearing after that player confirms readiness. Full hands appear only at round end.

The public album is intentionally shared, because everyone can know a value's card design. Never send a hidden slot's photo URL or value merely to render a back. Slot UUIDs represent table positions, not card identities; swapping them must not permit tracking unknown card contents.

Client events (all acknowledge `{ok, error?}`):

| Event | Payload | Purpose |
|---|---|---|
| `create` | `name` | Create the shared two-seat table only if none exists |
| `join` | `name` | Claim the shared table's unoccupied guest seat before the match |
| `resume` | `code, token` | Reclaim an existing seat, replacing only its prior namespace connection |
| `start` | empty object | Host starts after both players connect |
| `action` | `id, roundId, turnNumber, action` | Validated player move |
| `camera` | `type, session`, plus type-specific fields | Private video setup/status; requires both seated players connected in a started game |
| `leave` | empty object | Leave a waiting guest seat, or close a running table |

The public `table` event reports only availability (`empty`, `waiting`, `full`, or `playing`) and the host's name. It is sent on connection and whenever availability changes. Non-players receive no game state and cannot spectate, start a second table, or take an occupied/offline seat.

Private `state.album` contains the prepared waiting-room image URLs before dealing. During play, `state.game.album` holds the current mapping; `state.game.nextAlbum` contains the prepared rematch mapping only after the match finishes. These fields contain no card positions or hidden values. They are never included in public `table` messages.

Other server events: private `state`, `room-closed`, and `session-replaced`. Reconnect tokens are cryptographically random and appear only in the owning request acknowledgement, never broadcasts, URLs, logs, or another player's state. An internal table identifier (`code`) remains in saved reconnect credentials for compatibility with existing seats, but it is never entered, displayed, or needed to join. Credentials are saved locally for reload/reconnect. Duplicate action IDs are ignored; old round/turn contexts are rejected. The socket's assigned seat, never a submitted seat field, controls authorization.

Play pauses while a player is offline. Their seat is reserved for up to 15 minutes, subject to the idle reset below. A second tab reclaiming a seat disconnects only that old Photo Cabo namespace, not unrelated games. Requests have a per-socket event-rate limit.

### Idle reset

The table resets after **15 minutes without an accepted game action**, even if both players are connected. Creating, joining, starting, making a move (including initial peeks and next-round/rematch votes), or a guest leaving a waiting table refreshes activity. Reconnects, page loads, duplicate actions, invalid requests, and background socket traffic do not. This applies to waiting lobbies, active rounds, and finished matches.

Cleanup runs every 30 seconds, and every new connection/request also checks expiry before allowing changes. Resetting ends the match, clears both seats, notifies connected players, and makes Create available to everyone again. The UI explains the timeout in the welcome screen, lobby, table footer, and rules.

## Design decisions and regressions to avoid

- **One shared table, not a room-code workflow.** Code sharing was unnecessary friction for this two-person game. Discovery may broadcast availability and the host's name, but never per-player game state. Reject a second create or a third join on the server as well as hiding the UI controls.
- **Cute presentation must not obscure the outcome.** Generic headings such as "Every picture tells a story" and a result card below both hands made the winner easy to miss. Keep the explicit winner headline and both card totals together above the board. Preserve the soft palette rather than compensating with loud colors.
- **Celebrate the actual winner, not only a zero score.** A player can win with nonzero awarded points when their opponent misses Cabo. Use the same winner calculation for the headline, score highlight, and celebration, and use the server's winner list for completed matches.
- **Reconnect must survive an interrupted request.** An old in-flight callback must not keep the client busy and block automatic resume. `operationId` invalidates stale operations on disconnect; old acknowledgements cannot overwrite newer UI state.
- **Idle means no accepted actions, not no connection.** Socket heartbeats and automatic reconnects must not keep an abandoned table alive. Reset also closes stale confirmation dialogs so an old confirmation cannot act on a fresh table.

## Validation

`npm run photo-cabo:test` covers private initial peeks/draws/powers, discard restrictions, matching/mismatching group exchanges, last-card resolution, blind swaps, Cabo scoring and ties, Moonshot, once-only 100 resets, next-round voting, invalid-action atomicity, single-table discovery/capacity, code-free joining, spectator rejection, guest departure, duplicate/stale requests, reconnect credentials, offline pauses, and idle/disconnect expiration.

Client result tests also cover explicit winners/ties, both card totals versus awarded points, final match winners, nonzero-score celebrations, once-only focus/scroll, reduced motion, and deferral until dialogs close.

Tabletop tests cover public/private movement faces for both seats, actual source piles, lowest-numbered-slot placement independent of click order, stable positions and cleared spots, failed groups and unseen penalties, blind-swap endpoints, bounded move history, Cabo alerts/final-turn prompts, duplicate-state suppression, reconnect snapshots, reset/reduced-motion cancellation and rapid-update backlog compaction.

Camera tests cover partner-only signaling, outsiders/replaced sockets, invalid and stale sessions, bounded descriptions/candidates, video-only explicit permission, early ICE candidates, guest video transmission, track release on off/cancel/disconnect/page exit, permission denial, unsupported origins, failed-peer retries and idle expiry. Isolated two-player Edge checks with synthetic cameras exercised actual bidirectional WebRTC, unchanged card widths and non-overlapping thumbnails at 320px/390px/1280px, opening peeks and normal turns while streaming, independent camera off/on, expansion/collapse, reconnect, simultaneous starts and complete cleanup on leaving. Synthetic local video does not verify physical phone cameras or TURN traversal across real networks.

Photo-loading tests cover waiting-room album reuse/privacy, stable round albums, pre-vote rematch preparation, complete derivative coverage and content hashes, large transfer-size regressions, two background jobs, immediate visible-card priority, decoded/blob reuse, failure retry, obsolete request cancellation and resource cleanup.

For changes that touch shared photo behavior, run the focused combined suite:
```powershell
node --test tools\photo-cabo.test.js tools\tiles-renderer.test.js
```

For browser checks use disposable profiles and an isolated server, never a running shared table. Exercise two player contexts and a third non-player context at phone and desktop widths. Confirm:

- Create/join availability updates live, only the host can start, and the third browser receives neither a seat nor game state.
- Unknown hand values are absent from both DOM and socket payloads; a disconnect/reload preserves the same hand and private partial peeks.
- A complete round names the same winner on both phones, shows the raw card totals separately from awarded points, and supports mutual next-round/rematch votes.
- A nonzero-score winner is highlighted and celebrated; readiness updates do not refocus/re-scroll; an open dialog defers the announcement until closed.
- A waiting or connected active table resets after the idle deadline and becomes creatable again. Use an isolated test clock for expiry checks, not a shared live table.
- Reduced motion and narrow screens work, and the original photo-selection state is unchanged.
- Both phones see Cabo called, the correct final-turn instruction, and the eventual reveal. Both can follow Mystery/Discard replacements and blind swaps; outgoing group cards are public, but mystery arrivals and penalty cards remain backs. A reverse-order group selection still previews and uses the lowest-numbered selected slot, with no renumbering or unintended card sliding.
