import {
  RANKS,
  type GameCommand,
  type Rank,
  type SanitizedMatchView,
  type VisibleCard,
} from '@free-arena/contracts';
import type { CpuDecisionInput, CpuRandomSource } from './types.js';

function groupHandByRank(hand: readonly VisibleCard[]): Map<Rank, VisibleCard[]> {
  const map = new Map<Rank, VisibleCard[]>();
  for (const card of hand) {
    const list = map.get(card.rank);
    if (list) list.push(card);
    else map.set(card.rank, [card]);
  }
  return map;
}

function makeActionId(view: SanitizedMatchView, tag: string, rng: CpuRandomSource): string {
  return `cpu-${view.localPlayerId}-v${view.stateVersion}-${tag}-${rng.nextInt(100_000)}`;
}

/**
 * Estimate an opponent's public bluff rate from accepted public history entries ONLY.
 */
function estimateOpponentBluffRate(view: SanitizedMatchView, claimantName: string): number {
  let caught = 0;
  let truthful = 0;
  for (const entry of view.history) {
    if (entry.kind === 'challenge_false' && entry.summary.includes(claimantName)) {
      caught += 1;
    } else if (entry.kind === 'challenge_true' && entry.summary.includes(claimantName)) {
      truthful += 1;
    }
  }
  // Laplace-smoothed prior around 0.38
  return (caught + 1.5) / (caught + truthful + 4.0);
}

/**
 * Compute probability-based suspicion score for the latest public claim using ONLY
 * own hand + public deck size + public card counts + public history.
 */
function evaluateClaimSuspicion(view: SanitizedMatchView): {
  impossible: boolean;
  suspicion: number;
} {
  const claim = view.latestClaim;
  if (!claim) return { impossible: false, suspicion: 0 };

  const maxRankCopies = view.deckCount * 4;
  const ownCopies = view.localHand.filter((c) => c.rank === claim.rank).length;
  const maxRemainingUnknown = maxRankCopies - ownCopies;

  // Mathematically impossible claim given CPU's own hand!
  if (claim.count > maxRemainingUnknown) {
    return { impossible: true, suspicion: 1.0 };
  }

  const ratio = claim.count / Math.max(1, maxRemainingUnknown);
  const bluffHistoryBias = estimateOpponentBluffRate(view, claim.claimantName);
  const pilePressure = Math.min(0.2, view.pileCount / 40);
  const finalBonus = claim.isFinalClaim ? 0.22 : 0;

  // Higher ratio of claimed count to remaining copies => dramatically higher bluff likelihood
  const raw = ratio * 0.62 + bluffHistoryBias * 0.34 + finalBonus - pilePressure * 0.45;
  return {
    impossible: false,
    suspicion: Math.max(0.05, Math.min(0.95, raw)),
  };
}

function chooseOpeningCards(
  view: SanitizedMatchView,
  preferLargestGroup: boolean,
  bluffChance: number,
  rng: CpuRandomSource,
): { cardIds: string[]; claimedRank: Rank } {
  const groups = groupHandByRank(view.localHand);
  const entries = Array.from(groups.entries());
  const maxPlay = view.legalActions.maxPlayCount;

  // Sort groups by count descending (shed largest truthful sets faster on Medium/Hard)
  entries.sort((a, b) => b[1].length - a[1].length);

  // If CPU can legally finish with a single truthful group, always take it!
  if (entries.length === 1 && entries[0] && entries[0][1].length <= maxPlay) {
    return {
      cardIds: entries[0][1].map((c) => c.id),
      claimedRank: entries[0][0],
    };
  }

  const shouldBluff = rng.nextFloat() < bluffChance && view.localHand.length > 2;
  if (shouldBluff) {
    // Shed 1-2 singleton/weak cards while claiming a plausible rank
    const singletons = entries.filter(([, cards]) => cards.length === 1).flatMap(([, cards]) => cards);
    const pool = singletons.length > 0 ? singletons : [...view.localHand];
    const count = Math.min(pool.length, maxPlay, 1 + rng.nextInt(2));
    const chosen = pool.slice(0, count);
    const claimedRank = RANKS[rng.nextInt(RANKS.length)] ?? 'K';
    return { cardIds: chosen.map((c) => c.id), claimedRank };
  }

  const chosenGroup = preferLargestGroup
    ? entries[0]
    : entries[rng.nextInt(entries.length)] ?? entries[0];

  if (!chosenGroup) {
    const first = view.localHand[0];
    if (!first) {
      return { cardIds: [], claimedRank: 'A' };
    }
    return { cardIds: [first.id], claimedRank: first.rank };
  }

  const [rank, cards] = chosenGroup;
  const playCards = cards.slice(0, maxPlay);
  return { cardIds: playCards.map((c) => c.id), claimedRank: rank };
}

function chooseActiveBluffCards(
  view: SanitizedMatchView,
  count: number,
  smartDisposal: boolean,
): string[] {
  const locked = view.legalActions.lockedRank;
  const nonMatching = view.localHand.filter((c) => c.rank !== locked);
  const pool = nonMatching.length >= count ? nonMatching : [...view.localHand];

  if (smartDisposal) {
    // Prefer shedding singleton ranks first to keep strong pairs/triples for opening rounds
    const counts = new Map<Rank, number>();
    for (const c of view.localHand) {
      counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
    }
    pool.sort((a, b) => (counts.get(a.rank) ?? 0) - (counts.get(b.rank) ?? 0));
  }

  return pool.slice(0, Math.min(count, view.legalActions.maxPlayCount)).map((c) => c.id);
}

/**
 * Easy CPU — beginner-friendly, legal, occasional bluffs, low challenge aggression.
 */
function decideEasy(
  view: SanitizedMatchView,
  rng: CpuRandomSource,
  turnId?: string,
): GameCommand {
  const { legalActions } = view;

  // Final Claim Option A response
  if (legalActions.isFinalResponse) {
    const { impossible } = evaluateClaimSuspicion(view);
    if (legalActions.canCallBluff && (impossible || rng.nextFloat() < 0.35)) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'easy-fchal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
    return {
      type: 'PASS',
      actionId: makeActionId(view, 'easy-fpass', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // Opening turn
  if (legalActions.canChooseOpeningRank) {
    const { cardIds, claimedRank } = chooseOpeningCards(view, false, 0.22, rng);
    return {
      type: 'PLAY_CARDS',
      cardIds,
      claimedRank,
      actionId: makeActionId(view, 'easy-open', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // Active fixed-rank turn
  const locked = legalActions.lockedRank;
  if (legalActions.canCallBluff) {
    const { impossible } = evaluateClaimSuspicion(view);
    if (impossible || rng.nextFloat() < 0.14) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'easy-chal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
  }

  const matching = locked ? view.localHand.filter((c) => c.rank === locked) : [];
  if (legalActions.canPlay && locked && matching.length > 0) {
    const count = Math.min(matching.length, legalActions.maxPlayCount);
    return {
      type: 'PLAY_CARDS',
      cardIds: matching.slice(0, count).map((c) => c.id),
      claimedRank: locked,
      actionId: makeActionId(view, 'easy-play', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // Occasional simple 1-card bluff if no matching cards
  const fallbackCard = view.localHand[0];
  if (legalActions.canPlay && locked && fallbackCard && rng.nextFloat() < 0.38) {
    return {
      type: 'PLAY_CARDS',
      cardIds: [fallbackCard.id],
      claimedRank: locked,
      actionId: makeActionId(view, 'easy-bluff', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  return {
    type: 'PASS',
    actionId: makeActionId(view, 'easy-pass', rng),
    expectedVersion: view.stateVersion,
    turnId,
  };
}

/**
 * Medium CPU — balanced probability-based challenge heuristics, hand-aware shedding & bluffing.
 */
function decideMedium(
  view: SanitizedMatchView,
  rng: CpuRandomSource,
  turnId?: string,
): GameCommand {
  const { legalActions } = view;
  const { impossible, suspicion } = evaluateClaimSuspicion(view);

  if (legalActions.isFinalResponse) {
    // Calling bluff on final claim has high upside (losing only costs nothing since Pass loses immediately!)
    if (legalActions.canCallBluff && (impossible || suspicion > 0.38 || rng.nextFloat() < 0.65)) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'med-fchal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
    return {
      type: 'PASS',
      actionId: makeActionId(view, 'med-fpass', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  if (legalActions.canChooseOpeningRank) {
    const { cardIds, claimedRank } = chooseOpeningCards(view, true, 0.14, rng);
    return {
      type: 'PLAY_CARDS',
      cardIds,
      claimedRank,
      actionId: makeActionId(view, 'med-open', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  const locked = legalActions.lockedRank;
  const claimant = view.seats.find((s) => s.id === view.latestClaim?.claimantId);
  const claimantLow = (claimant?.cardCount ?? 99) <= 2;

  if (legalActions.canCallBluff) {
    if (impossible || suspicion > 0.68 || (claimantLow && suspicion > 0.45 && rng.nextFloat() < 0.6)) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'med-chal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
  }

  const matching = locked ? view.localHand.filter((c) => c.rank === locked) : [];
  if (legalActions.canPlay && locked && matching.length > 0) {
    const count = Math.min(matching.length, legalActions.maxPlayCount);
    return {
      type: 'PLAY_CARDS',
      cardIds: matching.slice(0, count).map((c) => c.id),
      claimedRank: locked,
      actionId: makeActionId(view, 'med-play', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // Tactical bluff when pile is small or hand is small
  if (
    legalActions.canPlay &&
    locked &&
    view.localHand.length > 0 &&
    view.pileCount <= 6 &&
    rng.nextFloat() < 0.32
  ) {
    const cardIds = chooseActiveBluffCards(view, 1, true);
    return {
      type: 'PLAY_CARDS',
      cardIds,
      claimedRank: locked,
      actionId: makeActionId(view, 'med-bluff', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  return {
    type: 'PASS',
    actionId: makeActionId(view, 'med-pass', rng),
    expectedVersion: view.stateVersion,
    turnId,
  };
}

/**
 * Hard CPU — public card-count tracking, impossibility detection, EV-aware challenge vs pass,
 * strategic singleton disposal, and optimal Final Claim Option A response.
 * Strictly zero access to hidden opponent cards or unrevealed pile faces.
 */
function decideHard(
  view: SanitizedMatchView,
  rng: CpuRandomSource,
  turnId?: string,
): GameCommand {
  const { legalActions } = view;
  const { impossible, suspicion } = evaluateClaimSuspicion(view);

  // Final Claim Option A: Passing GUARANTEES opponent wins! Calling Bluff is strictly dominant.
  if (legalActions.isFinalResponse) {
    if (legalActions.canCallBluff) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'hard-fchal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
    return {
      type: 'PASS',
      actionId: makeActionId(view, 'hard-fpass', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  if (legalActions.canChooseOpeningRank) {
    const groups = groupHandByRank(view.localHand);
    const entries = Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
    const topGroup = entries[0];
    // If largest truthful group has >= 2 cards (or finishes hand), play it truthfully (0% risk).
    // If stuck with only singletons (> 2 cards left), shed 2 singletons as a plausible rank for tempo!
    if (topGroup && (topGroup[1].length >= 2 || view.localHand.length <= 2)) {
      const count = Math.min(topGroup[1].length, legalActions.maxPlayCount);
      return {
        type: 'PLAY_CARDS',
        cardIds: topGroup[1].slice(0, count).map((c) => c.id),
        claimedRank: topGroup[0],
        actionId: makeActionId(view, 'hard-open', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
    const twoSingletons = view.localHand.slice(0, Math.min(2, legalActions.maxPlayCount));
    const claimedRank = twoSingletons[0]?.rank ?? 'K';
    return {
      type: 'PLAY_CARDS',
      cardIds: twoSingletons.map((c) => c.id),
      claimedRank,
      actionId: makeActionId(view, 'hard-open-tempo', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  const locked = legalActions.lockedRank;
  const matching = locked ? view.localHand.filter((c) => c.rank === locked) : [];

  // 1. Always catch mathematically impossible claims
  if (legalActions.canCallBluff && impossible) {
    return {
      type: 'CALL_BLUFF',
      actionId: makeActionId(view, 'hard-imp', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // 2. If we have truthful matching cards AND can finish cleanly right now, play them immediately!
  if (
    legalActions.canPlay &&
    locked &&
    matching.length > 0 &&
    matching.length === view.localHand.length &&
    matching.length <= legalActions.maxPlayCount
  ) {
    return {
      type: 'PLAY_CARDS',
      cardIds: matching.map((c) => c.id),
      claimedRank: locked,
      actionId: makeActionId(view, 'hard-finish', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // 3. EV-aware challenge evaluation BEFORE playing when opponent is low or suspicion is strong
  if (legalActions.canCallBluff) {
    const claimant = view.seats.find((s) => s.id === view.latestClaim?.claimantId);
    const claimantCount = claimant?.cardCount ?? 10;
    const riskAdjustedThreshold =
      claimantCount <= 3
        ? 0.50
        : view.pileCount >= 10
          ? 0.78
          : 0.66;

    if (suspicion >= riskAdjustedThreshold) {
      return {
        type: 'CALL_BLUFF',
        actionId: makeActionId(view, 'hard-chal', rng),
        expectedVersion: view.stateVersion,
        turnId,
      };
    }
  }

  // 4. Play truthful matching cards (shedding all legal copies accelerates depletion safely)
  if (legalActions.canPlay && locked && matching.length > 0) {
    const count = Math.min(matching.length, legalActions.maxPlayCount);
    return {
      type: 'PLAY_CARDS',
      cardIds: matching.slice(0, count).map((c) => c.id),
      claimedRank: locked,
      actionId: makeActionId(view, 'hard-play', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  // 5. Disciplined tempo bluff when pile is small (shed 1-2 singletons)
  if (
    legalActions.canPlay &&
    locked &&
    view.localHand.length > 1 &&
    view.pileCount <= 6 &&
    rng.nextFloat() < 0.42
  ) {
    const bluffCount = view.pileCount <= 2 && view.localHand.length >= 4 ? 2 : 1;
    const cardIds = chooseActiveBluffCards(view, bluffCount, true);
    return {
      type: 'PLAY_CARDS',
      cardIds,
      claimedRank: locked,
      actionId: makeActionId(view, 'hard-bluff', rng),
      expectedVersion: view.stateVersion,
      turnId,
    };
  }

  return {
    type: 'PASS',
    actionId: makeActionId(view, 'hard-pass', rng),
    expectedVersion: view.stateVersion,
    turnId,
  };
}

/**
 * Computes a legal Bluff command for a CPU seat using strictly sanitized public + own-hand state.
 */
export function decideCpuCommand(
  input: CpuDecisionInput,
  rng: CpuRandomSource,
): GameCommand {
  switch (input.difficulty) {
    case 'easy':
      return decideEasy(input.view, rng, input.turnId);
    case 'medium':
      return decideMedium(input.view, rng, input.turnId);
    case 'hard':
      return decideHard(input.view, rng, input.turnId);
  }
}
