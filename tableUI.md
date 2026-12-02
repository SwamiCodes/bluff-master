# Bluff Master — Table UI & Gameplay HUD

**Document:** tableUI.md  
**Scope:** Targeted gameplay arena UI/UX upgrade for Antigravity  
**Visual direction:** Emerald Luxury, restrained premium 2.5D gaming UI  
**Gameplay reference:** New_Game_rules.md  
**Status:** Proposed UI implementation specification; local review required before deployment.

## 1. Objective

Make the existing gameplay arena feel like a professional native card game rather than a website. Players must immediately understand whose turn it is, the remaining time, the current rank, the latest claim, the total pile count, and their available actions.

The existing screenshot shows duplicate Your Turn indicators, a disconnected horizontal timer, small player identity panels, small rank/pile badges, and outdated FREE ARENA table branding. Improve these elements without rebuilding the arena.

## 2. Strict preservation requirements

- Preserve existing oval emerald table geometry, dimensions, position, felt texture and rim.
- Preserve approved playing-card SVG faces and backs, hand size, overlap, bottom anchoring, selection, sorting and scrolling behavior.
- Preserve existing responsive seating solver, contextual action tray positions and orientation behavior.
- Preserve existing CPU, multiplayer, audio, animation, reconnection, PWA and networking architecture.
- Do not change gameplay rules, turn deadlines, deck configuration, card privacy or server authority.
- Use `New_Game_rules.md` as the gameplay reference. If actual engine behavior conflicts with it, report the mismatch; do not silently modify the engine in this UI task.
- Do not redesign Home, CPU setup, create/join or lobby screens.
- Do not deploy or push to production.

## 3. Inspect existing implementation first

Locate the actual files and reuse existing components wherever practical. Inspect `GameArena`, `OvalTable`, `PlayerSeat`, `FanHand`, `CenterPile`, `ActionTray`, timer and claim display, `PresentationCoordinator`, `MotionLayer`, `AudioService`, responsive layout solver, `OfflineSessionAdapter`, `OnlineSessionAdapter`, and shared state/event contracts. Names are inspection targets, not instructions to create duplicate components. Document current behavior and any conflicts before editing.

## 4. Desktop text wireframe — two players

```text
+--------------------------------------------------------------------------+
| VS CPU · HARD                                [History] [Settings] [Exit] |
|                                                                          |
|                         [ AL | Alex | 23 cards ]                        |
|           .--------------------------------------------------.           |
|        .-'                                                    '-.        |
|       /                    CURRENT RANK                          \       |
|      |                          8                                 |      |
|      |                                                            |      |
|      |                       +------+                             |      |
|      |                      [| BACK |                             |      |
|      |                       +------+                             |      |
|      |                       4 EIGHTS                             |      |
|      |                     Claimed by Alex                        |      |
|      |                     4 cards in pile                        |      |
|       \                    BLUFF MASTER                          /       |
|        '-.____________________________________________________.-'        |
|                                                                          |
| [ (18s) YOU ]                                          [ Select cards ] |
| [ YOUR TURN ]   / A  A  2  3  4  5  6  7  9  J  Q  K \ [ CALL BLUFF   ] |
| [ 25 cards  ]  /       EXISTING OVERLAPPING HAND       \[ PASS         ] |
| [Sort][Clear]                                                            |
+--------------------------------------------------------------------------+
```

The `(18s)` notation represents a circular timer, not literal text decoration. Illustrative card counts and nicknames are not hardcoded values. Show difficulty only when applicable. The table may extend behind the hand as it does now; preserve the current geometry rather than interpreting this sketch as fixed coordinates.

## 5. Mobile landscape text wireframe

```text
+------------------------------------------------------------------+
| VS CPU                                   [History] [Settings] [X] |
|                        [AL Alex · 23]                            |
|          .--------------------------------------------.          |
|        /                 CURRENT RANK                   \         |
|       |                       8                         |        |
|       |                    [BACK]                       |        |
|       |                   4 EIGHTS                      |        |
|       |                  Alex · Pile 4                  |        |
|        \                BLUFF MASTER                   /         |
|          '--------------------------------------------'          |
|  (18s)                                              [PLAY      ] |
| YOUR TURN   / A  2  3  4  5  6  7  9  J  Q  K \    [CALL BLUFF] |
| 25 cards   /      EXISTING OVERLAPPING HAND      \   [PASS      ] |
| Sort Clear                                                       |
+------------------------------------------------------------------+
```

Use a compact center hierarchy and compact player HUDs. Preserve the bottom hand anchor, existing action placement and safe areas. Do not globally scale down the desktop UI until text becomes unreadable. The Play button label/state must reflect actual legal actions and selection.

## 6. Four-player seating wireframe

```text
+--------------------------------------------------------------------------+
| MULTIPLAYER · 4 PLAYERS                       [History] [Settings] [Exit] |
|                            [JM James · 8]                                |
|          .----------------------------------------------------.          |
|        /                    CURRENT RANK                       \         |
| [AL Alex · 9]                    K                  [SM Sam · 11]        |
|      |                        [BACK]                             |       |
|      |                        2 KINGS                            |       |
|      |                     Claimed by Sam                        |       |
|      |                     6 cards in pile                       |       |
|        \                   BLUFF MASTER                        /         |
|          '----------------------------------------------------'          |
|  (24s) YOU                                              [PLAY 2 KINGS]  |
|  YOUR TURN     / A  3  4  6  8  9  J  Q  K  K \         [CALL BLUFF  ]  |
|  10 cards     /       EXISTING PLAYER HAND      \        [PASS        ]  |
|  Sort Clear                                                              |
+--------------------------------------------------------------------------+
```

Use the existing solver for 2–8 players online and 2–4 players offline. All opponent seats reuse the same adaptive identity component. The diagrams convey hierarchy, not mandatory pixel coordinates. No hardcoded seat placement that only works for two or four players.

## 7. Player identity HUD

### Active opponent

```text
+--------------------------+
| ( AL )  Alex             |
|  18s    23 cards         |
|         THINKING...      |
+--------------------------+
```

- Initials avatar, actual nickname, actual remaining card count, CPU indicator where applicable and existing connection state.
- Active avatar has a restrained gold circular progress ring and readable seconds.
- CPU active status: `THINKING...`; human opponent active status: `PLAYING...`.
- Inactive seat: neutral emerald surface, muted border, nickname and count; no timer or constant Waiting badge.
- Long nicknames truncate gracefully without moving seats. Keep full identity accessible where practical.

### Local identity

```text
Active                 Inactive
+----------------+     +----------------+
|     (18s)      |     |      YOU       |
|   YOUR TURN    |     |    25 cards    |
|    25 cards    |     +----------------+
+----------------+
```

Position near bottom-left of existing hand. Include the local identity and count once; avoid duplicating count with a nearby badge. Keep Sort/Clear usable. Use compact layouts when space is limited rather than shrinking or covering the existing hand.

## 8. Circular authoritative turn timer

Replace the disconnected top-left horizontal timer and duplicate Your Turn badges with one integrated active-seat countdown. A temporary turn announcement may supplement, not duplicate, the persistent active state.

| Remaining time | Appearance |
|---|---|
| 30–16 seconds | Gold |
| 15–6 seconds | Amber |
| 5–1 seconds | Red with restrained urgency pulse |
| Deadline reached | Follow authoritative timeout event |
| Inactive seat / no active deadline | No countdown |

- Use the existing authoritative deadline and existing clock synchronization online; local authority offline.
- Derive seconds and ring progress from remaining time, not a fresh client-side 30-second countdown. Clamp visual progress to the valid range.
- Do not reset timer on selection, rerenders, history, settings, tab visibility change or reconnect.
- Respect existing dealing, reveal, collection and other phases where no deadline exists. Never invent or extend a deadline to accommodate animation.
- Restore accurate remaining time from current snapshot on reconnect.
- No additional server requests or per-second network broadcasts.
- Isolate timer rendering from hand/card layout updates. Use lightweight SVG/CSS and reduced-motion support.

## 9. Central claim HUD

```text
       CURRENT RANK
             K

      [FACE-DOWN PILE]

          2 KINGS
       Claimed by Alex
       6 cards in pile
```

Rank, latest claimed quantity and total pile quantity are separate concepts. All values must come from authoritative state; do not show actual hidden ranks. Use actual nickname, sensible singular/plural text, and preserve the existing face-down pile rendering. Avoid large opaque panels covering the felt. The existing center stack can receive restrained visual emphasis, but preserve its artwork and avoid unnecessary changes to geometry.

Opening round:

```text
         NEW ROUND
      Choose any rank
```

Show rank selection instruction only to the active opener; others see the opener's name/turn. Clear stale rank, latest claim and pile information on authoritative reset. Do not reveal prior batches.

## 10. Dynamic turn announcements

Use a small transient center announcement layer plus persistent active-seat state. A turn-change announcement may last approximately 600–900 ms, automatically disappear, and must not obscure card selection or controls. Use real player names, not hardcoded Alex/Sam.

| Event | Main copy | Supporting copy example |
|---|---|---|
| Local turn | YOUR TURN | Select your cards |
| Opponent turn | ALEX'S TURN | Waiting for Alex |
| Accepted play | 2 KINGS | Claimed by Alex |
| Pass | ALEX PASSED | Next player's turn |
| Challenge | BLUFF CALLED! | Sam challenges Alex |
| Truthful result | TRUE CLAIM! | Alex told the truth |
| False result | BLUFF CAUGHT! | Alex was bluffing |
| Collection | +8 CARDS | Sam takes 8 cards |
| All pass | ALL PASSED! | Pile discarded |
| New round | NEW ROUND | Alex starts |
| Timeout | TIME'S UP! | Actual automatic action |
| Final response | FINAL CLAIM | Call Bluff or Pass (responder only) |
| Victory | VICTORY! | You won the match |
| Defeat | GAME OVER | Actual winner's name |
| Neutral termination | MATCH ENDED | Not enough players, if applicable |

Announcements must originate from accepted events/state transitions. Never trigger repeatedly on rerender or predict a challenge result. Deduplicate presentation events using existing event identity/version mechanisms; respect reconnect snapshots. Keep animations non-blocking, reduced-motion compatible and consistent with actual legal action phases.

## 11. Challenge result UX

Approved rule reference: `New_Game_rules.md`. Ordinary challenge winner opens the new round; challenge loser collects the entire pile. Only the latest accepted batch is evaluated/revealed, even after passes. Earlier batches remain hidden.

### TRUE claim

```text
              TRUE CLAIM!
             [ K♠ ] [ K♥ ]
          Alex told the truth.
           Sam takes 8 cards.

               NEW ROUND
              ALEX'S TURN
```

### FALSE claim

```text
             BLUFF CAUGHT!
             [ K♠ ] [ Q♥ ]
           Alex was bluffing.
           Alex takes 8 cards.

               NEW ROUND
               SAM'S TURN
```

Illustrative identities/counts only. In both examples Alex is claimant and Sam is challenger. Use actual event values and the approved existing card artwork. Optional perspective-based supporting copy: `You take 8 cards`, `WRONG CALL!`, `YOU GOT CAUGHT!`, `YOUR TURN` when applicable. Do not confuse claim truth with challenge success.

Presentation sequence:
1. Accepted Call Bluff announcement; highlight participants.
2. Reveal only latest challenged batch.
3. Show TRUE CLAIM or BLUFF CAUGHT.
4. Animate the entire pile toward the authoritative collector using existing animation infrastructure.
5. Show NEW ROUND and actual active player if the match continues; otherwise show terminal result.

Final Claim Option A remains unchanged except for the already approved false-challenge opener rule in the game rules document. Never show a new round after an authoritative win. Do not assume collector and next opener are the same person. If engine output contradicts the approved document, report the mismatch as a blocker; do not fake the result or change game logic in this UI task.

## 12. Table branding

Replace visible `FREE ARENA` felt branding with `BLUFF MASTER` in the existing lower-table branding region. Use restrained letter spacing, muted gold, low opacity and an embossed/printed felt appearance. Branding must never compete with claim text, seats or cards. Preserve table texture and geometry. No casino chips, betting features or excessive decorative elements.

## 13. Typography and colors

| Element | Font | Weight |
|---|---|---|
| Table branding | Montserrat | 900 |
| Current rank | Montserrat | 800 |
| Turn announcements | Barlow Condensed | 800 |
| Opponent turn / timer digits / latest claim | Barlow Condensed | 700 |
| Player names / card count | Inter | 600 |
| Supporting text | Inter | 400–600 |

Reuse existing local fonts where practical. If needed, use properly licensed optimized WOFF2 assets, preserve offline precache, avoid external requests during play and unnecessary weights. Do not alter the typography embedded in card SVGs.

| Token | Color |
|---|---|
| Active gold | `#D6B77B` |
| Timer warning | `#E5A84B` |
| Critical timer | `#E56754` |
| True claim | `#73C99A` |
| Bluff caught | `#F08373` |
| Primary text | `#FFF8E7` |
| Secondary text | `#A9BCB0` |
| HUD background | `#0B2117` |
| Inactive border | `#365440` |

Integrate with existing design tokens. Use restrained metallic accents, subtle depth, readable contrast and text/icon cues in addition to color. Avoid excessive glow, large shadows and expensive blur.

## 14. Responsive and performance requirements

- Desktop: retain the large table, full-width overlapping hand, balanced seats and existing controls.
- Mobile landscape: compact HUDs, readable timer/name/count, no overlap with cards/action tray, safe-area support, no page-level horizontal scrolling or clipped critical information.
- Keep existing local hand scrolling and selection for very large hands; do not introduce new page scrolling.
- Use existing responsive layout solver for all supported player counts, adapting HUD density as needed.
- Test landscape CSS viewport sizes: 480×270, 568×320, 640×360, 667×375, 740×360, 844×390 and 932×430; also tablet and desktop.
- Preserve portrait rotate prompt and existing orientation/fullscreen handling.
- Target smooth 60 FPS where hardware permits. Prefer transform/opacity; isolate timer updates, clean up animations/subscriptions on unmount and preserve responsive card selection.
- No additional backend/database load. Preserve offline CPU behavior.

## 15. Validation checklist

Verify local/human opponent/CPU turns, timer progression and warning thresholds, no timer outside applicable phases, opening round, fixed-rank play, pass, all-pass, true/false challenges, correct collector and opener, final claim, terminal result, reconnect, long names, large hands, 2–8 seats, reduced motion, offline CPU and mobile touch behavior. Test accepted event deduplication and no stale HUD after reset. Check card privacy and actual legal action availability.

Run existing typecheck, lint, unit tests, Playwright tests and production build. Do not weaken tests. Distinguish actual executed tests from untested physical devices or browser configurations. Capture actual before/after screenshots where possible:

- Desktop: 2 and 4 players.
- Mobile landscape: 2, 4 and 8 players (online for 8).
- Local active, opponent active, low timer.
- Truthful and false challenge outcomes.

If a rule mismatch prevents correct outcome verification, report the blocker rather than changing the engine or declaring success.

## 16. Antigravity execution and handoff

1. Read this file and the approved `New_Game_rules.md` in full.
2. Inspect current code and identify the smallest UI-only changes.
3. Implement the integrated player HUD and authoritative circular timer, then center claim HUD, announcements, challenge feedback and table branding.
4. Validate responsive behavior and run existing tests/build.
5. Report modified files, reused/refined components, before/after screenshots, viewport results, test results, performance observations, any limitations and any gameplay discrepancies left untouched.
6. Stop for owner review. Do not deploy, push to production or proceed to unrelated redesigns.

**Acceptance principle:** Players should immediately understand whose turn it is, how much time remains, the current claim and their available actions, without searching around the screen. Achieve this while preserving the existing table, cards, rules and architecture.
