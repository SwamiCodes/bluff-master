# Free Arena — Bluff Game Rules

> Document: GAME-RULES.md | Version: 1.2 | Status: Approved gameplay decisions (synced with New_Game_rules.md v1.2)
> Companion documents: PROJECT.md v1.2 and TECH-STACK.md v1.1

## 1. Purpose and precedence

Deliver the feeling of playing Bluff with friends at a real table, with simple controls, fair challenges and satisfying consequences. Offline CPU and online multiplayer must use the same rules, legal actions and outcomes. This document describes Free Arena's chosen variant, not a universal rulebook for all Bluff variants.

Rules marked **Approved** reflect explicit user decisions. Rules marked **Proposed** require approval before authoritative engine implementation. UI prototypes may demonstrate proposed rules only as clearly labeled scenarios. Do not silently invent missing behavior.

## 2. Approved baseline

| Rule | Requirement |
|---|---|
| Online players | 2–8 |
| Offline players | One human and 1–3 CPU opponents |
| Objective | Empty your hand and survive the final claim's challenge opportunity |
| Claim rank | Fixed throughout a round; actual cards may differ |
| Challenge | Only the current next eligible player may challenge the latest claim |
| Pass | Transfers eligibility to the next player; latest claim remains challengeable |
| True claim | Claimant wins the challenge; challenger collects the entire center pile |
| False claim | Challenger wins the challenge; claimant collects the entire center pile |
| New round after challenge | Challenge winner starts and chooses the next rank, unless the match has ended |
| Default turn time | 30 seconds |
| Timeout | Auto-pass when legal |
| Privacy | Reveal only the challenged batch, never the whole pile or private hands |
| Audio | Sound effects ON; music OFF by default |

## 3. Deck and match setup

**Approved deck selection:** standard 52-card deck without jokers; one deck recommended for 2–4 players, two for 5–8. Allow host to select one or two decks before the match (CPU setup may also select either). No deck changes mid-match. Ranks: A, 2–10, J, Q, K; suits: spades, hearts, clubs, diamonds. Identical faces from two decks have different immutable IDs.

Shuffle fairly. Online shuffle is server-controlled using unbiased secure randomness. Deal every card face-down in clockwise seat order, one card at a time, until exhausted. For N players and D cards, each receives floor(D/N) or one more; hand sizes differ by at most one. No undealt reserve. **Proposed:** randomly select opening seat; deal starting at that seat. Rematch reshuffles and selects opening seat again. No player sees another player's actual hand.

Examples: 52 cards / 4 players = 13 each; 52 / 3 = 18, 17, 17; 104 / 8 = 13 each. These are examples, not fixed hand sizes.

## 4. Match and round lifecycle

A match continues until one valid winner remains determined or the match is terminated. A round is the interval from choosing a rank until a challenge or an all-pass reset. A turn belongs to exactly one eligible seat.

```text
LOBBY / CPU SETUP
  -> COUNTDOWN -> SHUFFLE_AND_DEAL
  -> ROUND_OPEN (choose rank and play)
  -> TURN_ACTIVE (play / pass / challenge)
      -> PLAY: replace latest claim, reset pass streak, advance turn
      -> PASS: preserve latest claim, advance eligibility
      -> CHALLENGE: reveal latest batch, loser collects pile, winner opens if match continues
      -> ALL_PASS: approved discard and latest claimant opens
      -> FINAL_CLAIM_PENDING: next eligible player only: challenge/pass
  -> ROUND_OPEN or MATCH_FINISHED
```

Countdown, dealing and challenge resolution are explicit phases, not extra playable turns. Do not accept game actions during these transitions. Authoritative timing must not depend on a particular client's animation finishing. Reduced-motion users receive identical outcomes.

## 5. Opening a round

The opening player chooses one rank from the 13 ranks and selects actual cards from their own hand. The selected quantity is the claimed quantity. Cards are placed face-down, and the chosen rank becomes the active rank.

Example: choose Q while selecting K of hearts and K of clubs. Public claim: `2 Queens`. This is a legal bluff. The player is not required to hold the chosen rank.

**Derived opening constraint:** at least one card is required. Passing and challenging are unavailable on an empty pile at round opening. The opener's rank is not committed until a valid play is accepted. Canceling the claim popup does not change game state or restart the timer.

## 6. Playing in an active round (Approved fixed rank)

Select any legal batch of owned cards, matching or not matching the active rank. The rank remains locked. Quantity comes from the selected card IDs, not a separate input.

- If the rank is K, a player can play two Queens and claim two Kings.
- If the rank is K, a player cannot claim two Queens, even if holding two Kings.
- A mixed batch is also legal as a play, but any mismatch makes the entire claim false if challenged.
- Only the latest accepted play can be challenged; earlier batches remain face-down.

**Approved play limit:** 1–4 cards per move with one deck, 1–8 with two decks, capped by hand size. The limit matches the number of copies of a rank in the deck and avoids unrealistic quantity claims. Do not require actual rank availability. A valid play removes the selected IDs from the hand, appends them to the pile, records claimant/rank/count/batch, resets consecutive passes, and advances clockwise to the next eligible seat (unless entering final-claim state).

UI: opening turn uses the compact 13-rank claim popup. Active rounds use a direct button such as `Play 2 Kings`; no editable rank selector. No separate Truth or Bluff play buttons. `Call Bluff` is a challenge action, never a declaration of one's own bluff.

## 7. Passing

**Approved:** passing skips the player's action, keeps all cards in their hand, preserves the latest claim and transfers challenge eligibility. It does not change the active rank or add cards to the pile.

Example: P1 plays 2 Kings, P2 passes, P3 may challenge P1 or play Kings or pass. P4 cannot interrupt P3. If P3 plays, only P3's new batch is challengeable.

**Approved all-pass rule:** when every other eligible player has passed consecutively since the latest play, close the round before returning to the claimant. Move the center pile into a face-down retired/discard zone, without revealing it or returning it to any hand. The latest claimant starts a new round and chooses a fresh rank. Reset pass streak and latest claim. A new accepted play always resets the streak. Retired cards remain tracked for card conservation and are never reused during that match. In a two-player game, one pass closes an ordinary round. Final-claim handling is governed separately by Section 10.

## 8. Calling Bluff (Approved)

Only the current eligible player can challenge the latest claim, even after preceding passes. The claimant cannot challenge their own play. No simultaneous challenges, no out-of-turn calls, no challenge of an older batch.

Upon accepted challenge:
1. Freeze ordinary turn actions and timer.
2. Reveal exactly the latest played batch to all participants.
3. Compare every actual rank with the declared rank. Suits do not matter.
4. If all match, the claim was true; the claimant wins the challenge and the challenger takes the entire pile.
5. If any differs, the claim was false; the challenger wins the challenge and the claimant takes the entire pile.
6. Move all pile IDs to the collector's hand, clear pile and latest claim, clear round rank and pass streak.
7. Unless the match has ended, the challenge winner opens the new round and chooses a new rank. Normal clockwise rotation resumes from that opener. The pile collector is the challenge loser, not the new round opener.

Example: pile contains 14 cards, including two claimed Kings. If the latest two are Kings, claimant wins and opens the next round while challenger collects 14. If they are one King and one Queen, challenger wins and opens the next round while claimant collects 14. Do not expose the other 12 faces. Only the collector sees their resulting private hand. Publish the result, winner, collector, pile count, and next opener, not the hidden cards.

## 9. Turn timer and input handling

**Approved:** default 30 seconds and auto-pass when legal. Use one authoritative deadline per eligible turn. The server owns online time; the local adapter owns offline time. Opening the claim selector, settings or history must not reset the clock. During challenge resolution and dealing, normal turn timers are inactive.

**Approved opening timeout fallback:** if passing is illegal because the pile is empty, automatically play one randomly selected owned card and claim its actual rank (truthful forced move). This keeps the match moving without revealing the hand beyond the public claim. Inform players of this behavior in How to Play. Do not use a stale partially selected batch. CPU decisions obey the same deadline. A final-claim response timeout counts as a pass under the approved policy below.

**Proposed race policy:** serialize all actions per match; at or after deadline, timeout takes precedence over an unaccepted action. Use server receipt/processing policy consistently with a monotonic clock; test the exact deadline boundary. Duplicate action IDs must not produce duplicate plays. Rejected actions preserve cards and current valid selection when possible.

## 10. Final card and winning

**Approved baseline:** zero cards is provisional until the final claim's challenge opportunity resolves.

**Approved exact policy:** When a player plays their final card(s), pause normal playing. Only the next eligible player clockwise may `Call Bluff` or `Pass`. No other player receives a final-claim response turn. The responder has the normal 30-second deadline; timeout counts as Pass. New card plays are unavailable. A Pass immediately confirms the provisional winner. A true challenge confirms the winner after the challenger collects the entire pile. A false challenge returns the pile to the provisional winner, cancels provisional victory, and the challenger (challenge winner) starts a new round.

If the responder is removed before resolving the final claim, the replacement-response policy remains pending; do not treat removal itself as Pass or automatically award a win. The approved minimum-participant termination rule takes precedence if fewer than two players remain. The UI must clearly say `Final claim — Call Bluff or Pass`. Only one response window is permitted in normal connected play.

## 11. Connection, exit and room lifecycle

Approved reconnect target: 30-second grace, same seat and private hand restored if possible. Online authority continues on server; normal deadlines remain valid. Offline CPU does not require server connectivity. No joining an active match as a new player (proposed).

**Approved removal baseline and proposed supporting policies:**
- During grace, reserve seat; auto-pass or opening fallback on turn timeout as applicable. No double timers. A valid reconnect restores the latest personalized snapshot, never stale animations.
- **Approved:** On expiry or confirmed voluntary leave, remove seat and move its remaining hand to the hidden retired zone. Never reveal or distribute its hand to other players.
- **Proposed:** If the departing seat owns the latest claim, close the round without revealing the pile; retire the pile and select the next remaining clockwise seat as opener. If it was provisional winner, cancel that provisional win. If a challenge was already accepted, resolve it atomically before processing departure; retire a departing collector's resulting hand.
- **Proposed:** If another seat leaves, preserve the existing claim and adjust eligible turn order and pass tracking. Reevaluate all-pass completion using remaining eligible seats; final responder removal remains pending under Section 10. If the active seat leaves, advance to the next remaining seat; if an opener leaves, the next seat opens. Do not skip an eligible responder.
- **Approved:** With fewer than two remaining participants, terminate as `Match ended — not enough players`, without a normal gameplay victory. No invented CPU replacement in online V1.
- **Proposed:** Host departure transfers host role to earliest joined connected remaining player; if none connected, assign when someone reconnects. Host cannot change rules or manipulate turns during play.

Proposed room lifecycle: cleanup finished or abandoned rooms after 2 hours; bounded memory and scheduler. Server restart can lose memory-only matches; show clear Room Lost state. Do not claim persistence. Rematch requires a new readiness/start flow and fresh shuffle; offline replay resets all match state.

## 12. CPU behavior

All CPU levels use the same legal actions and public information as humans. Each receives only its own hand, active rank, counts, latest claim and public history. No hidden-card access, predictable forced losses or fabricated challenge results.

| Difficulty | Proposed behavior |
|---|---|
| Easy | Simple randomized legal choices; occasional bluff and challenge |
| Medium | Considers own rank copies, public claims, pile size and hand counts |
| Hard | Stronger probabilistic inference, risk management and opponent tendencies from public history |

Use short natural decision pauses and the same dealing, claim, challenge and collection effects as online mode. Never let CPU actions block the rendering thread. No need for external AI services.

## 13. UI action matrix

| State | Play | Call Bluff | Pass |
|---|---|---|---|
| Opening turn | Select cards and rank | Unavailable | Unavailable |
| Active turn | Locked-rank play | Available if valid latest claim | Available |
| Other player's turn | Unavailable | Unavailable | Unavailable |
| Final response (next eligible player only) | Unavailable | Available | Available |
| Countdown/deal/reveal/collection | Unavailable | Unavailable | Unavailable |
| Disconnected or terminal | Unavailable | Unavailable | Unavailable |

Use contextual controls; disabled actions must not be accepted by engine. Local card selection can remain responsive independently of server acknowledgement. Show public claim text, current actor, remaining time, pile count and each opponent's hand count. Final results provide winner and accurate match summary. Do not announce that a player is lying until a challenge proves it.

## 14. Authority and invariants

- Each unique card ID exists in exactly one zone: undealt, a private hand, center pile or retired zone. Latest batch references pile cards; it is not an additional card zone.
- Total cards across zones always equals the configured deck size. No duplicate IDs, negative counts or phantom cards.
- Only current eligible actor may submit legal action; validate identity, ownership, nonempty unique selection, max quantity, rank and state version.
- Public views never contain unchallenged private card faces, future shuffle order or opponents' session tokens. Public history contains claims, passes, revealed batches and outcomes only.
- Every accepted transition increments version; command retries are idempotent. UI animation is not authoritative state.
- No moves after terminal state. Winner cannot be committed before final claim resolution. All-pass reset and departure handling must conserve cards.

## 15. Acceptance test scenarios

| ID | Scenario | Expected behavior |
|---|---|---|
| R01 | Opening play claims Q with two Kings | Legal bluff, active rank Q |
| R02 | Active K round, attempt claim Q | Reject without mutation |
| R03 | Active K round, play two Queens as Kings | Accept, faces hidden |
| R04 | True claim challenged, pile 14 | Challenger takes all 14; claimant opens |
| R05 | Mixed-rank claim challenged, pile 14 | Claimant takes all 14; challenger opens |
| R06 | P2 passes after P1 play | P3 can challenge P1; P4 cannot interrupt |
| R07 | P3 plays after P2 pass | Previous claim replaced; streak resets |
| R08 | Everyone else passes | Retire pile, latest claimant opens |
| R09 | Opening timeout | One truthful forced play |
| R10 | Active turn timeout | Auto-pass when legal |
| R11 | Last card challenged false | No win; claimant collects; challenger opens |
| R12 | Last card challenged true | Challenger collects; provisional winner wins |
| R13 | Next eligible final responder passes | Confirm winner; no intervening play |
| R14 | Uneven deal and two identical card faces | Unique IDs, correct total, fair deal |
| R15 | Duplicate/out-of-turn/late command | No duplicate or invalid mutation |
| R16 | Reconnect inside grace | Restore seat and private hand |
| R17 | Expired disconnect, latest claimant leaves (proposed) | Retire hand and pile; next seat opens |
| R18 | Fewer than two players remain | End match without gameplay victory |
| R19 | Identical scripted CPU/online actions | Same rules, events and UI feedback |
| R20 | Full deck in one hand | All cards accessible, no overflow or lost selection |
| R21 | Wrong challenge by non-current seat | Reject without reveal |
| R22 | All-pass/final response and removal overlap (pending removal details) | Atomic transition; no double winner or card loss |
| R23 | One deck: attempt 5 cards; two decks: attempt 9 | Reject without mutation |
| R24 | Final claim: non-responder challenges or plays | Reject; only next eligible responder may challenge or pass |
| R25 | Final responder times out | Auto-pass; confirm winner |
| R26 | Player leaves or reconnect grace expires | Remove seat; retire remaining hand face-down |
| R27 | Host selects deck count before match | Default 1 for 2–4, 2 for 5–8; allow override |
| R28 | Owner example C01 (4P) | P3 collects 3; P2 opens |
| R29 | Owner example C02 (4P) | P2 collects 3; P3 opens |
| R30 | Owner example C03 (4P) | P2 collects 3; P4 opens |
| R31 | Owner example C04 (4P) | P4 collects 3; P2 opens; earlier false claim stays hidden |
| R32 | All 336 ordinary challenge pairs across 2–8P | Loser collects pile; winner opens across all lobby sizes |
| R33 | Challenge across clockwise wrap-around | Same role-based rule; rotation resumes from winner |
| R34 | Challenge resolution UI & public view | Accurate `TRUE CLAIM!` / `BLUFF CAUGHT!`, collector, count, opener; latest batch only |
| R35 | False final claim challenged | Claimant collects pile; challenger opens fresh round |
| R36 | Truthful final claim challenged | Challenger collects pile; claimant wins match; no new round |

## 16. Approval checklist

All core and supporting gameplay decisions are approved:
- Revised challenge resolution (`New_Game_rules.md` v1.2): only the latest accepted batch is evaluated; the challenge loser collects the entire center pile and the challenge winner opens the next round if the match continues. A false final claim cancels provisional victory and the challenger opens; a truthful final claim confirmed by challenge ends the match.
- All-pass discard face-down and latest claimant opens; truthful single-card opening timeout (randomly selected from opening player's hand via injected RNG); configurable deck defaults (1 for 2–4, 2 for 5–8, host override); maximum 4/8 cards per play; next-player-only final response (Option A); departing hand retired face-down; insufficient-player (< 2 eligible) neutral termination without victory.
- Random first seat at match start; clockwise one-at-a-time dealing starting from the first seat until deck exhaustion (hand sizes differ by at most 1).
- Latest claimant permanent removal retires the pending center pile face-down and starts a fresh round with the next eligible seat clockwise.
- Disconnected final responder retains the sole challenge opportunity until the original deadline or permanent removal; permanent removal resolves as Auto Pass when >= 2 eligible players remain, or neutral termination if < 2 remain.
- Strict 30-second authoritative turn deadline (commands at or after deadline rejected; no network grace period; timeout resolves once).
- Future M7 multiplayer room policies: automatic clockwise host migration to next connected player, no mid-match joins, existing-player reconnect within 30s grace, 2-hour TTL for finished/abandoned rooms, immediate deletion of empty rooms with no reserved reconnecting memberships, rematch returns players to lobby for manual host start (2–8 players).

Card artwork (Option A) and UI/UX (M0–M5) are approved. Do not add public matchmaking, chat, betting, accounts or unnecessary gameplay systems to V1.
