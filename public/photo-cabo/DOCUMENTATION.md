# Photo Cabo

Two players on separate phones share one discoverable table, like Ludo. The first player creates it; the second opens Photo Cabo and taps Join; the host starts when both are connected. No room codes, invitations, or spectators. The existing photos are the actual numbered card faces, not a board background or a memory quiz. The interface and card backs are original; no commercial Cabo illustrations, logos, or rulebook text are copied.

## Files and integration

- `lib/photoCabo/game.js`: authoritative, transport-independent game engine and player-specific views.
- `lib/photoCabo/rooms.js`: single shared table, public availability, reconnect credentials, Socket.IO validation, cleanup, and private delivery.
- `public/photo-cabo/index.html`, `style.css`, `app.js`: mobile-first lobby, photo cards, prompts, actions, results, original rules summary, and optional synthesized sounds.
- `tools/photo-cabo.test.js`: dependency-free engine and room tests. Run `npm run photo-cabo:test`.
- `server.js`: attaches the `/photo-cabo` namespace. There are no changes to the older Ludo or Deal game engines.
- `public/index.html`: game-room entry.

The server must be restarted after backend changes. Like the other multiplayer games, the table exists only in this Node process; a Render restart loses it. Static client assets use the existing Express static server and Socket.IO browser bundle; no new dependencies, build step, external fonts, AI image generation, or image duplication are required.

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
- A cumulative score of exactly 100 resets to 50, once per player per match.
- Someone exceeding 100 ends the match. Lowest cumulative score wins; tied totals use the latest round's points, with a remaining exact tie shared.
- Both players confirm the next round or rematch. A rematch resets scores and selects a fresh photo album.

## Photo design and performance

At match creation, 14 distinct existing manifest-listed photos are randomly assigned to values 0–13. Each value keeps its photo throughout that match, including repeated cards in the deck. This gives pictures the same recognition/memory role as repeated numbered illustrations without assigning personal meaning, quality, or preference to a number.

Faces use edge-to-edge photos, a quiet dark contrast gradient, large opposing corner numbers, and small power labels. Hidden backs are identical rose/cream patterns with an H/F heart; they contain no photo, value-specific style, or revealing accessible label. The table uses soft blush, sage, and lilac, plain-language next-step prompts, visible selection states, a confirmation before calling Cabo, gentle optional audio, and reduced-motion-aware celebrations.

Round results appear above the cards with an explicit named winner (or tie) and a highlighted winning player. Both players' raw card totals are large and labeled; awarded round points, Cabo penalties, and cumulative match totals are separate. The lowest awarded round points determine the round winner; a finished match uses the server's cumulative-score winner instead. Each new result is brought into view and its heading focused once, waiting for any open dialog to close and never repeating on readiness updates. Reduced motion disables smooth scrolling and heart animations. Both revealed hands remain below for inspection.

Only authorized visible faces trigger photo loads. Compressed-image blob URLs are shared by URL and backed by `fetch(..., {cache: 'force-cache'})`; re-rendering a turn does not repeat large photo downloads. New albums retain intersecting photos, abort obsolete loads, and revoke unused blob URLs. Photos are decoded only when shown. An unavailable photo never hides the card's number or prevents play.

The Tiles photo API and photo-selection state are not used or changed.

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
| `leave` | empty object | Leave a waiting guest seat, or close a running table |

The public `table` event reports only availability (`empty`, `waiting`, `full`, or `playing`) and the host's name. It is sent on connection and whenever availability changes. Non-players receive no game state and cannot spectate, start a second table, or take an occupied/offline seat.

Other server events: private `state`, `room-closed`, and `session-replaced`. Reconnect tokens are cryptographically random and appear only in the owning request acknowledgement, never broadcasts, URLs, logs, or another player's state. An internal table identifier (`code`) remains in saved reconnect credentials for compatibility with existing seats, but it is never entered, displayed, or needed to join. Credentials are saved locally for reload/reconnect. Duplicate action IDs are ignored; old round/turn contexts are rejected. The socket's assigned seat, never a submitted seat field, controls authorization.

Play pauses while a player is offline. Their seat is reserved for up to 15 minutes, subject to the idle reset below. A second tab reclaiming a seat disconnects only that old Photo Cabo namespace, not unrelated games. Requests have a per-socket event-rate limit.

### Idle reset

The table resets after **15 minutes without an accepted game action**, even if both players are connected. Creating, joining, starting, making a move (including initial peeks and next-round/rematch votes), or a guest leaving a waiting table refreshes activity. Reconnects, page loads, duplicate actions, invalid requests, and background socket traffic do not. This applies to waiting lobbies, active rounds, and finished matches.

Cleanup runs every 30 seconds, and every new connection/request also checks expiry before allowing changes. Resetting ends the match, clears both seats, notifies connected players, and makes Create available to everyone again. The UI explains the timeout in the welcome screen, lobby, table footer, and rules.

## Validation

`npm run photo-cabo:test` covers private initial peeks/draws/powers, discard restrictions, matching/mismatching group exchanges, last-card resolution, blind swaps, Cabo scoring and ties, Moonshot, once-only 100 resets, next-round voting, invalid-action atomicity, single-table discovery/capacity, code-free joining, spectator rejection, guest departure, duplicate/stale requests, reconnect credentials, offline pauses, and idle/disconnect expiration.

Client result tests also cover explicit winners/ties, both card totals versus awarded points, final match winners, nonzero-score celebrations, once-only focus/scroll, reduced motion, and deferral until dialogs close.

For browser checks use disposable browser profiles and an isolated server, never a running shared table. Exercise two separate browser contexts with mobile and desktop sizes. Confirm the DOM and each socket's state lack unknown faces, a disconnect/resume preserves the hand, both players can finish a round and vote onward, and the original photo state is unchanged.
