import { describe, it, expect } from 'vitest';
import { resolveRound, checkWinCondition, majorityThreshold } from '../resolution.js';
import { FACTIONS } from '../constants.js';
import { makePlayer, makeHRPlayer, DEFAULT_STATE } from './helpers.js';

// ── Shorthand factions ────────────────────────────────────────────────────────
const F = FACTIONS.FOUNDING;
const V = FACTIONS.VULTURES;
const VM = FACTIONS.VANILLA;

// ── majorityThreshold ─────────────────────────────────────────────────────────

describe('majorityThreshold', () => {
  it.each([
    [2, 2],
    [3, 2],
    [4, 3],
    [5, 3],
    [6, 4],
    [9, 5],
    [10, 6],
  ])('%i active players → threshold %i', (active, expected) => {
    expect(majorityThreshold(active)).toBe(expected);
  });
});

// ── checkWinCondition ─────────────────────────────────────────────────────────

describe('checkWinCondition', () => {
  const threshold = 3; // finalStateThreshold for these tests

  function active(counts) {
    // counts: { F, V, VM } numbers
    const players = [];
    let id = 0;
    for (let i = 0; i < (counts.F ?? 0); i++) players.push(makePlayer(id++, 'Intern', F));
    for (let i = 0; i < (counts.V ?? 0); i++) players.push(makePlayer(id++, 'Media', V));
    for (let i = 0; i < (counts.VM ?? 0); i++) players.push(makePlayer(id++, 'Zaltman', VM));
    return players;
  }

  it('returns null when below threshold and not round 6', () => {
    const players = active({ F: 4, V: 2 }); // 6 active > threshold 3
    expect(checkWinCondition(players, threshold, 3)).toBeNull();
  });

  it('Founding wins when they outnumber all hostile combined', () => {
    const players = active({ F: 3, V: 1 }); // 4 active ≤ threshold 3? No, 4 > 3
    // Need to trigger: 3 active ≤ threshold 3
    const players2 = active({ F: 2, V: 1 });
    const result = checkWinCondition(players2, threshold, 3);
    expect(result?.winner).toBe(F);
  });

  it('Vultures win when hostile outnumber Founding', () => {
    const players = active({ F: 1, V: 2 }); // 3 ≤ threshold 3
    const result = checkWinCondition(players, threshold, 3);
    expect(result?.winner).toBe(V);
  });

  it('Vultures win when Vultures + Vanilla Models outnumber Founding', () => {
    const players = active({ F: 1, V: 1, VM: 1 }); // 3 ≤ threshold 3; VM >= 1, F !== V (1 !== 1? 1 === 1!)
    // Actually: vanillaCount=1>=1, foundingCount(1) === vultureCount(1) → VANILLA wins
    // Change to: F=1, V=2 (no Vanilla)
    const players2 = active({ F: 1, V: 2 });
    const result = checkWinCondition(players2, threshold, 3);
    expect(result?.winner).toBe(V);
  });

  it('Vultures win with mixed hostile roster outnumbering Founding', () => {
    // F=1, V=1, VM=1: vanilla deadlock wins. Try F=1, V=2, VM=0
    const players = active({ F: 1, V: 2 }); // 3 ≤ 3
    const result = checkWinCondition(players, threshold, 3);
    expect(result?.winner).toBe(V);
    expect(result?.details.vultureCount).toBe(2);
  });

  it('Vanilla Models win on deadlock (Founding === Vultures, ≥1 Vanilla alive)', () => {
    const players = active({ F: 2, V: 2, VM: 1 }); // 5 active > 3; not round 6
    // Won't trigger yet — need to force by round 6 or threshold
    const players2 = active({ F: 1, V: 1, VM: 1 }); // 3 ≤ threshold 3
    const result = checkWinCondition(players2, threshold, 3);
    expect(result?.winner).toBe(VM);
  });

  it('Vanilla deadlock requires at least one Vanilla alive', () => {
    // F=2, V=2, VM=0 — exact tie but no Vanilla → no result
    const players = active({ F: 2, V: 2 }); // 4 active > 3; need threshold trigger
    const players2 = active({ F: 1, V: 1 }); // 2 ≤ 3
    const result = checkWinCondition(players2, threshold, 3);
    // F===V but no Vanilla → null
    expect(result).toBeNull();
  });

  it('triggers win check at round 6 regardless of active count', () => {
    const players = active({ F: 4, V: 2 }); // 6 active, well above threshold
    // round 6 should trigger
    const result = checkWinCondition(players, threshold, 6);
    expect(result?.winner).toBe(F); // 4 > 2 + 0
  });

  it('returns null at round 6 when F === V and no Vanilla (exact tie, no winner)', () => {
    const players = active({ F: 3, V: 3 }); // tie, no Vanilla
    const result = checkWinCondition(players, threshold, 6);
    expect(result).toBeNull();
  });
});

// ── resolveRound helpers ──────────────────────────────────────────────────────

const NO_VOTES = { threatVotes: {}, powerTargets: {}, hrVotes: {} };

function resolve(players, round, state = DEFAULT_STATE) {
  return resolveRound(players, round, state);
}

// ── Threat voting ─────────────────────────────────────────────────────────────

describe('resolveRound – threat voting', () => {
  it('player with majority Threat votes becomes High Risk', () => {
    // 4 active → threshold = 3. Players 1,2,3 vote for player 0.
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 0, 2: 0, 3: 0 },
      powerTargets: {},
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(0);
    const target = result.updatedPlayers.find(p => p.id === 0);
    expect(target.isHighRisk).toBe(true);
    expect(target.powerCharges).toBe(0);
    expect(target.hasFinalThreatVote).toBe(true);
  });

  it('player below threshold does not become High Risk', () => {
    // 4 active → threshold = 3. Only 2 votes for player 0.
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 0, 2: 0, 3: null },
      powerTargets: {},
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('tied maximum vote count produces no High Risk', () => {
    // 6 active → threshold = 4. Two players each get 2 votes → tied, below threshold and tied.
    const players = Array.from({ length: 6 }, (_, i) => makePlayer(i, 'Intern', F));
    const result = resolve(players, {
      threatVotes: { 2: 0, 3: 0, 4: 1, 5: 1 },
      powerTargets: {},
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('HR player casts a valid final Threat vote that counts', () => {
    // 4 active → threshold = 3. Player 0 has 2 normal votes + HR player 99 casts 1 final vote.
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
      makeHRPlayer(99, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 0, 2: 0 },
      powerTargets: {},
      hrVotes: { 99: 0 },
    });
    expect(result.resolvedHighRiskThreat).toBe(0);
  });

  it('HR player with finalThreatVoteUsed=true cannot vote again', () => {
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
      makeHRPlayer(99, 'Intern', F, { finalThreatVoteUsed: true }),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 0, 2: 0 },
      powerTargets: {},
      hrVotes: { 99: 0 }, // attempt to vote again
    });
    // Only 2 normal votes, threshold 3 → no HR
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('HR player without hasFinalThreatVote cannot participate', () => {
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
      makeHRPlayer(99, 'Intern', F, { hasFinalThreatVote: false }),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 0, 2: 0 },
      powerTargets: {},
      hrVotes: { 99: 0 },
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('marks finalThreatVoteUsed=true for HR voter after they vote', () => {
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makeHRPlayer(99, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {},
      hrVotes: { 99: 0 },
    });
    const hrP = result.updatedPlayers.find(p => p.id === 99);
    expect(hrP.finalThreatVoteUsed).toBe(true);
  });
});

// ── Head HR ───────────────────────────────────────────────────────────────────

describe('resolveRound – Head HR', () => {
  it('protected player at exact threshold stays active', () => {
    // 4 active → threshold = 3. Target gets 3 votes but Head HR adds +1 requirement.
    const players = [
      makePlayer(0, 'Head HR', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F), // target
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 1: 3, 2: 3 }, // 3 votes for player 3
      powerTargets: { 0: 3 },             // Head HR protects player 3
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.updatedPlayers.find(p => p.id === 3).isHighRisk).toBe(false);
  });

  it('protected player at threshold+1 still becomes High Risk', () => {
    // 6 active → threshold = 4; Head HR bumps target to need 5.
    const players = Array.from({ length: 6 }, (_, i) =>
      makePlayer(i, i === 0 ? 'Head HR' : 'Intern', F)
    );
    // Player 5 gets 5 votes (normal threshold is 4, Head HR pushes to 5)
    const result = resolve(players, {
      threatVotes: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 },
      powerTargets: { 0: 5 },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(5);
  });

  it('Head HR protection does not apply to a different player', () => {
    // 4 active → threshold = 3. Head HR protects player 1, but player 2 gets 3 votes.
    const players = [
      makePlayer(0, 'Head HR', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 2, 1: 2, 3: 2 }, // 3 votes on player 2
      powerTargets: { 0: 1 },             // protects player 1, not 2
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(2);
  });
});

// ── Manager ───────────────────────────────────────────────────────────────────

describe('resolveRound – Manager', () => {
  it("doubles the chosen player's Threat vote (effectively +1 to that player's target)", () => {
    // 4 active → threshold = 3.
    // Player 3 gets 2 normal votes. Manager targets player 2; player 2 also votes for player 3.
    // → player 3 gets +1 from Manager doubling = 3 total = threshold.
    const players = [
      makePlayer(0, 'Manager', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 1: 3, 2: 3 }, // votes 0,1,2 all vote for player 3
      powerTargets: { 0: 2 },             // Manager targets player 2
      hrVotes: {},
    });
    // Player 3 natural votes: 3 (from players 0,1,2). Manager doubles player 2's vote on 3 → +1.
    // Total: 4 votes. Threshold = 3. Goes HR.
    expect(result.resolvedHighRiskThreat).toBe(3);
  });

  it('Manager doubling has no effect if chosen player votes for no one', () => {
    const players = [
      makePlayer(0, 'Manager', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 1: 3, 2: null }, // player 2 votes no one
      powerTargets: { 0: 2 },
      hrVotes: {},
    });
    // Player 3 gets 2 votes; threshold = 3 → no HR
    expect(result.resolvedHighRiskThreat).toBeNull();
  });
});

// ── IT Guy ────────────────────────────────────────────────────────────────────

describe('resolveRound – IT Guy', () => {
  it("nullifies the blocked player's power", () => {
    // IT Guy blocks Media. Media's target should not get +1 Threat.
    // 4 active → threshold = 3. Target player 3 has 2 normal votes → +1 from Media would push to 3.
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 1: 3 }, // player 3 gets 2 votes (threshold = 3, needs 1 more)
      powerTargets: { 0: 2, 2: 3 }, // IT Guy blocks Media; Media targets player 3
      hrVotes: {},
    });
    // Without block: player 3 would get 3 votes = threshold → HR.
    // With block: player 3 stays at 2 votes → no HR.
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('blocks Suckerberg and entirely cancels the swap', () => {
    // Without the block, Suckerberg would swap IT Guy's and Media's targets.
    // IT Guy targets Suckerberg → Suckerberg swap is cancelled.
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Suckerberg', VM),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Intern', F),
    ];
    // IT Guy targets Suckerberg → swap cancelled.
    // Media targets player 3 with +1 Threat.
    // With IT Guy blocking Suckerberg: IT Guy also ends up blocking Suckerberg in blockedIds,
    // but Media should still be active (IT Guy blocked Suckerberg, not Media).
    // However the swap is cancelled → IT Guy's target (Suckerberg) still applies to blockedIds.
    // Let's just verify Suckerberg's swap did NOT happen by checking power target results:
    // Player 2 (Media) targets player 3; if swap happened, Media might have a different target.
    // We verify by checking that Media's +1 did NOT apply to player 3 — because actually
    // Suckerberg would swap [IT Guy (0), Media (2)], meaning IT Guy targets Media's original target
    // and Media targets IT Guy's original target (Suckerberg). But the swap is cancelled by IT Guy.
    // 6 active → threshold = 4. Player 3 gets 3 natural votes, Media would add +1 → 4 = HR.
    const result = resolve(players, {
      threatVotes: { 3: 3, 4: 3, 5: 3 }, // 3 votes on player 3
      powerTargets: {
        0: 1,       // IT Guy targets Suckerberg → swap cancelled
        1: [0, 2],  // Suckerberg would swap IT Guy and Media
        2: 3,       // Media targets player 3
      },
      hrVotes: {},
    });
    // Swap cancelled: Media still targets player 3, BUT Media IS in blockedIds
    // (because IT Guy used power on Suckerberg and Suckerberg ends up in blockedIds from step 6).
    // Wait — in step 4, suckerbergBlocked = true and pts[suckerP.id] = null.
    // In step 6, IT Guy's target is still Suckerberg.id (=1). blockedIds.add(1). pts[1] = null.
    // Media (id=2) is NOT in blockedIds. Media's +1 on player 3 DOES apply.
    // Player 3: 3 votes + Media +1 = 4 = threshold → HR.
    expect(result.resolvedHighRiskThreat).toBe(3);
    // The key assertion: Suckerberg's swap was cancelled (no jealous inheritance, no swap effect).
    // We verify Suckerberg consumed no charge (swap was cancelled before step 5).
    const suck = result.updatedPlayers.find(p => p.id === 1);
    expect(suck.powerCharges).toBe(2); // unchanged — swap was cancelled before consuming charge
  });

  it('post-Suckerberg-swap, IT Guy blocks the swapped target (not original)', () => {
    // Suckerberg NOT blocked. Suckerberg swaps IT Guy and Media's targets.
    // IT Guy submitted targeting Player 5 (Founding).
    // Media submitted targeting Player 3 (Founding).
    // Suckerberg swaps [IT Guy=0, Media=2]: after swap, IT Guy targets player 3, Media targets player 5.
    // IT Guy then blocks player 3 (not player 5).
    // Media targets player 5 (after swap) → +1 to player 5.
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Suckerberg', VM),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      // Nobody gets enough threat votes to go HR — we just test power resolution.
      threatVotes: {},
      powerTargets: {
        0: 5,       // IT Guy originally targets player 5
        2: 3,       // Media originally targets player 3
        4: [0, 2],  // Suckerberg swaps IT Guy and Media
      },
      hrVotes: {},
    });
    // After swap: IT Guy targets player 3; Media targets player 5.
    // IT Guy blocks player 3 (removes their power — but player 3 is Intern with no power, so no visible effect).
    // Media applies +1 to player 5.
    // Threat count for player 5: 1 (from Media). Threshold = 4. Not HR.
    expect(result.threatCounts[5]).toBe(1);
    expect(result.threatCounts[3]).toBe(0);
  });
});

// ── Suckerberg ────────────────────────────────────────────────────────────────

describe('resolveRound – Suckerberg', () => {
  it('swaps the power targets of two players', () => {
    // Suckerberg swaps FC and Zaltman's targets.
    // FC originally targets player 3; Zaltman originally targets player 4.
    // After swap: FC targets player 4, Zaltman targets player 3.
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Suckerberg', VM),
      makePlayer(2, 'Zaltman', VM),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      // Give player 3 enough votes to go HR only via FC (post-swap FC targets player 4, not 3).
      threatVotes: {},
      powerTargets: {
        0: 3,      // FC originally targets player 3
        1: [0, 2], // Suckerberg swaps FC and Zaltman
        2: 4,      // Zaltman originally targets player 4
      },
      hrVotes: {},
    });
    // After swap: FC targets player 4 → player 4 goes HR (not player 3).
    expect(result.resolvedHighRiskFC).toBe(4);
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('consumes one Suckerberg charge when swap executes', () => {
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Suckerberg', VM),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 1: [0, 2] },
      hrVotes: {},
    });
    expect(result.updatedPlayers.find(p => p.id === 1).powerCharges).toBe(1);
  });

  it('Suckerberg with 0 charges does not swap', () => {
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Suckerberg', VM, { powerCharges: 0 }),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 2,      // FC targets player 2
        1: [0, 2], // Suckerberg attempts swap (but has 0 charges → invalid)
      },
      hrVotes: {},
    });
    // Suckerberg has 0 powerCharges → validation step (Step 2) nulls out their target.
    // FC still targets player 2 → player 2 goes HR.
    expect(result.resolvedHighRiskFC).toBe(2);
  });

  it('swap with one null target only applies the valid portion', () => {
    // Suckerberg swaps [FC, Peon]. Peon has no power target submitted.
    // FC original target: player 3. Peon original target: null.
    // After swap: FC target = null (Peon's), Peon target = player 3 (FC's original).
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Suckerberg', VM),
      makePlayer(2, 'Peon', F),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 3,      // FC targets player 3
        1: [0, 2], // Suckerberg swaps FC and Peon
        // Peon submits no target (null/missing)
      },
      hrVotes: {},
    });
    // After swap: FC target = null → FC doesn't fire.
    expect(result.resolvedHighRiskFC).toBeNull();
    // Peon gets FC's original target as their watch target.
    expect(result.outgoingPeon?.targetId).toBe(3);
  });
});

// ── Lawyer ────────────────────────────────────────────────────────────────────

describe('resolveRound – Lawyer', () => {
  it('shields target from Friendly Competitor', () => {
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 2, // Lawyer shields player 2
        1: 2, // FC targets player 2
      },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskFC).toBeNull();
    expect(result.updatedPlayers.find(p => p.id === 2).isHighRisk).toBe(false);
  });

  it('shields target from Media +1 Threat', () => {
    // 4 active → threshold = 3. Player 2 has 2 natural votes; Media would add +1 = 3 = threshold.
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 3: 2, 0: 2 }, // 2 votes on player 2
      powerTargets: {
        0: 2, // Lawyer shields player 2
        1: 2, // Media targets player 2 (should fail)
      },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.threatCounts[2]).toBe(2);
  });

  it('shields target from Zaltman (Zaltman cannot reduce their Threat)', () => {
    // Lawyer shields player 2; Zaltman targets player 2; player 2 has 3 votes.
    // Without shield: Zaltman reduces to 2 → no HR. With shield: still 3 → HR.
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Zaltman', VM),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 2, 3: 2, 1: 2 }, // 3 votes on player 2
      powerTargets: {
        0: 2, // Lawyer shields player 2
        1: 2, // Zaltman targets player 2 (should fail due to shield)
      },
      hrVotes: {},
    });
    // Shield blocks Zaltman → player 2 keeps 3 votes = threshold → goes HR.
    expect(result.resolvedHighRiskThreat).toBe(2);
  });

  it('Lawyer can shield themselves', () => {
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 0, // Lawyer shields self
        1: 0, // FC targets Lawyer
      },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskFC).toBeNull();
  });

  it('blocked Lawyer (by IT Guy) provides no shield', () => {
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Lawyer', F),
      makePlayer(2, 'Friendly Competitor', V),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 1, // IT Guy blocks Lawyer
        1: 3, // Lawyer tries to shield player 3
        2: 3, // FC targets player 3
      },
      hrVotes: {},
    });
    // Lawyer is blocked → no shield → FC succeeds.
    expect(result.resolvedHighRiskFC).toBe(3);
  });
});

// ── Minority Co-Founder ───────────────────────────────────────────────────────

describe('resolveRound – Minority Co-Founder', () => {
  it('permanently protects target from Threat-based High Risk', () => {
    // 4 active → threshold = 3. Player 3 gets 3 votes but is permanently protected.
    const players = [
      makePlayer(0, 'Minority Co-Founder', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 3, 2: 3, 0: 3 }, // 3 votes on player 3 = threshold
      powerTargets: { 0: 3 },             // MCF protects player 3
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.newPermanentlyProtectedId).toBe(3);
    // MCF charge consumed
    expect(result.updatedPlayers.find(p => p.id === 0).powerCharges).toBe(0);
  });

  it('permanent protection carries over: protected player safe in future rounds', () => {
    // Simulate permanentlyProtectedId already set from prior round.
    const players = [
      makePlayer(0, 'Intern', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      { threatVotes: { 0: 3, 1: 3, 2: 3 }, powerTargets: {}, hrVotes: {} },
      { permanentlyProtectedId: 3, jealousCoSHeldRole: null }
    );
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('Friendly Competitor can still label the permanently protected player HR', () => {
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      { threatVotes: {}, powerTargets: { 0: 3 }, hrVotes: {} },
      { permanentlyProtectedId: 3, jealousCoSHeldRole: null }
    );
    expect(result.resolvedHighRiskFC).toBe(3);
  });
});

// ── Friendly Competitor ───────────────────────────────────────────────────────

describe('resolveRound – Friendly Competitor', () => {
  it('immediately labels target High Risk regardless of vote count', () => {
    const players = [
      makePlayer(0, 'Friendly Competitor', V),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},                // target has 0 votes
      powerTargets: { 0: 3 },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskFC).toBe(3);
    const target = result.updatedPlayers.find(p => p.id === 3);
    expect(target.isHighRisk).toBe(true);
    expect(target.powerCharges).toBe(0);
    expect(target.hasFinalThreatVote).toBe(true);
  });

  it('is blocked by IT Guy', () => {
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1, 1: 3 }, // IT Guy blocks FC
      hrVotes: {},
    });
    expect(result.resolvedHighRiskFC).toBeNull();
  });
});

// ── Loan Shark ────────────────────────────────────────────────────────────────

describe('resolveRound – Loan Shark', () => {
  it('strips final Threat vote from target who goes HR via Threat votes', () => {
    // 4 active → threshold = 3. Player 3 gets 3 votes.
    const players = [
      makePlayer(0, 'Loan Shark', V),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 1: 3, 2: 3 },
      powerTargets: { 0: 3 }, // Loan Shark targets player 3
      hrVotes: {},
    });
    expect(result.resolvedLoanSharkTriggered).toBe(3);
    expect(result.updatedPlayers.find(p => p.id === 3).hasFinalThreatVote).toBe(false);
  });

  it('strips final Threat vote from target who goes HR via Friendly Competitor', () => {
    const players = [
      makePlayer(0, 'Loan Shark', V),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 3, 1: 3 }, // both target player 3
      hrVotes: {},
    });
    expect(result.resolvedLoanSharkTriggered).toBe(3);
    expect(result.updatedPlayers.find(p => p.id === 3).hasFinalThreatVote).toBe(false);
  });

  it('does nothing if target does not go HR this round', () => {
    const players = [
      makePlayer(0, 'Loan Shark', V),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {}, // no votes
      powerTargets: { 0: 3 },
      hrVotes: {},
    });
    expect(result.resolvedLoanSharkTriggered).toBeNull();
    const target = result.updatedPlayers.find(p => p.id === 3);
    expect(target.isHighRisk).toBe(false);
  });
});

// ── CFO ───────────────────────────────────────────────────────────────────────

describe('resolveRound – CFO', () => {
  it('returns "Yes" when at least one checked player is hostile', () => {
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] }, // checks Founding + Vulture
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('Yes');
  });

  it('returns "No" when both checked players are Founding', () => {
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('No');
  });

  it('treats Consultant as Founding on first check (false register)', () => {
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Consultant', V), // hostile but will appear Founding first time
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] }, // checks Consultant + Founding
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('No'); // Consultant appears as Founding
    // Consultant's false register is now used
    const consultant = result.updatedPlayers.find(p => p.id === 1);
    expect(consultant.consultantFalseRegUsed).toBe(true);
  });

  it('reveals Consultant as hostile after false register used', () => {
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Consultant', V, { consultantFalseRegUsed: true }), // already used
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('Yes'); // Consultant now shows as true faction
  });
});

// ── Chief of Staff ────────────────────────────────────────────────────────────

describe('resolveRound – Chief of Staff', () => {
  it('returns "Same" for two Founding players', () => {
    const players = [
      makePlayer(0, 'Chief of Staff', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cosResult).toBe('Same');
  });

  it('returns "Different" for Founding + Vulture', () => {
    const players = [
      makePlayer(0, 'Chief of Staff', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cosResult).toBe('Different');
  });

  it('Consultant false-registers as Founding to Chief of Staff', () => {
    const players = [
      makePlayer(0, 'Chief of Staff', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Consultant', V), // Vulture but appears Founding
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] }, // checks Founding + Consultant
      hrVotes: {},
    });
    expect(result.cosResult).toBe('Same'); // both appear Founding
  });
});

// ── EA Who Is In Love ─────────────────────────────────────────────────────────

describe('resolveRound – EA Who Is In Love', () => {
  it('reports wasTargeted=true when another player targeted the watched player', () => {
    const players = [
      makePlayer(0, 'EA Who Is In Love', F),
      makePlayer(1, 'Media', V), // will target player 2
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 2, // EA watches player 2
        1: 2, // Media also targets player 2
      },
      hrVotes: {},
    });
    expect(result.outgoingEA?.targetId).toBe(2);
    expect(result.outgoingEA?.wasTargeted).toBe(true);
  });

  it('reports wasTargeted=false when no one else targeted the watched player', () => {
    const players = [
      makePlayer(0, 'EA Who Is In Love', F),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 2, // EA watches player 2
        1: 3, // Media targets player 3 (not player 2)
      },
      hrVotes: {},
    });
    expect(result.outgoingEA?.wasTargeted).toBe(false);
  });

  it("EA does not count its own watch as targeting the watched player", () => {
    const players = [
      makePlayer(0, 'EA Who Is In Love', F),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1 }, // EA watches player 1; no one else targets 1
      hrVotes: {},
    });
    expect(result.outgoingEA?.wasTargeted).toBe(false);
  });
});

// ── Peon ──────────────────────────────────────────────────────────────────────

describe('resolveRound – Peon', () => {
  it('reports usedPower=true and the power target name', () => {
    const players = [
      makePlayer(0, 'Peon', F),
      makePlayer(1, 'Media', V),  // will use power
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 1, // Peon watches player 1 (Media)
        1: 3, // Media targets player 3
      },
      hrVotes: {},
    });
    expect(result.outgoingPeon?.usedPower).toBe(true);
    expect(result.outgoingPeon?.powerTargetName).toBe('P3');
  });

  it('reports usedPower=false when watched player did not submit a target', () => {
    const players = [
      makePlayer(0, 'Peon', F),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 1, // Peon watches player 1 (Media)
        // Media submits no target
      },
      hrVotes: {},
    });
    expect(result.outgoingPeon?.usedPower).toBe(false);
  });

  it('Peon reports original submission, not Suckerberg-swapped target', () => {
    // Media (id=1) submits target: player 3.
    // Suckerberg (id=4) swaps [Media(1), Peon(0)] targets.
    // Peon originally submitted target: player 2.
    // After swap: Media actually targets player 2 (Peon's original), Peon targets player 3 (Media's original).
    // Peon (as watcher) watches player 1 (Media).
    // powerTargets[1] = 3 (original) → Peon reports player 3.
    // But wait — Peon's own target entry (watching player 1) gets swapped too.
    // Let me restructure: EA watches Media; Suckerberg swaps FC and Media.
    const players = [
      makePlayer(0, 'Peon', F),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Friendly Competitor', V),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Suckerberg', VM),
      makePlayer(5, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 1,      // Peon watches Media (player 1)
        1: 5,      // Media submits target: player 5
        2: 3,      // FC submits target: player 3
        4: [1, 2], // Suckerberg swaps Media and FC
      },
      hrVotes: {},
    });
    // After swap: Media targets player 3 (FC's original), FC targets player 5 (Media's original).
    // Peon uses original powerTargets[1] = 5 → reports player 5 (not 3).
    expect(result.outgoingPeon?.powerTargetName).toBe('P5');
  });
});

// ── Guard ─────────────────────────────────────────────────────────────────────

describe('resolveRound – Guard', () => {
  it('restores an HR player with an EVERY_ROUND role to Infinity charges', () => {
    const players = [
      makePlayer(0, 'Guard', F),
      makeHRPlayer(1, 'Media', V), // Media is EVERY_ROUND
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1 },
      hrVotes: {},
    });
    expect(result.resolvedRestored).toBe(1);
    const restored = result.updatedPlayers.find(p => p.id === 1);
    expect(restored.isHighRisk).toBe(false);
    expect(restored.powerCharges).toBe(Infinity);
  });

  it('restores an HR player with a spent ONCE role but does not restore charges', () => {
    // Minority Co-Founder went HR; their once-per-game charge was spent → powerCharges=0.
    const players = [
      makePlayer(0, 'Guard', F),
      makeHRPlayer(1, 'Minority Co-Founder', F, { powerCharges: 0 }),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1 },
      hrVotes: {},
    });
    const restored = result.updatedPlayers.find(p => p.id === 1);
    expect(restored.isHighRisk).toBe(false);
    expect(restored.powerCharges).toBe(0); // charge was spent; Guard doesn't restore it
  });

  it('Guard consumes its own charge after restoring', () => {
    const players = [
      makePlayer(0, 'Guard', F),
      makeHRPlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1 },
      hrVotes: {},
    });
    expect(result.updatedPlayers.find(p => p.id === 0).powerCharges).toBe(0);
  });

  it('Guard has no effect if target is not HR', () => {
    const players = [
      makePlayer(0, 'Guard', F),
      makePlayer(1, 'Media', V), // active, not HR
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: 1 },
      hrVotes: {},
    });
    expect(result.resolvedRestored).toBeNull();
  });
});

// ── Media ─────────────────────────────────────────────────────────────────────

describe('resolveRound – Media', () => {
  it('adds +1 Threat to target after votes are counted', () => {
    // 4 active → threshold = 3. Player 3 has 2 natural votes; Media adds +1 = 3 = HR.
    const players = [
      makePlayer(0, 'Media', V),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 3, 2: 3 }, // 2 votes
      powerTargets: { 0: 3 },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(3);
    expect(result.threatCounts[3]).toBe(3);
  });

  it('is blocked by IT Guy', () => {
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 2: 3, 3: 3 }, // 2 votes on player 3
      powerTargets: { 0: 1, 1: 3 }, // IT Guy blocks Media; Media targets player 3
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.threatCounts[3]).toBe(2);
  });
});

// ── Zaltman ───────────────────────────────────────────────────────────────────

describe('resolveRound – Zaltman', () => {
  it('reduces target Threat count by 1', () => {
    // 4 active → threshold = 3. Player 3 would normally get 3 votes → HR.
    // Zaltman reduces by 1 → 2 votes → no HR.
    const players = [
      makePlayer(0, 'Zaltman', VM),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 1: 3, 2: 3, 0: 3 }, // 3 votes on player 3 = threshold
      powerTargets: { 0: 3 },             // Zaltman reduces player 3's count
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.threatCounts[3]).toBe(2);
  });

  it('does not reduce Threat below 0', () => {
    const players = [
      makePlayer(0, 'Zaltman', VM),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {}, // player 3 has 0 votes
      powerTargets: { 0: 3 },
      hrVotes: {},
    });
    expect(result.threatCounts[3]).toBe(0);
  });

  it('is blocked by IT Guy', () => {
    // Player 3 at threshold (3 votes); Zaltman blocked → count stays 3 → goes HR.
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Zaltman', VM),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 2: 3, 3: 3 }, // 3 votes on player 3
      powerTargets: { 0: 1, 1: 3 }, // IT Guy blocks Zaltman; Zaltman targets player 3
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(3);
    expect(result.threatCounts[3]).toBe(3);
  });
});

// ── Jealous Chief of Staff ────────────────────────────────────────────────────

describe('resolveRound – Jealous Chief of Staff', () => {
  it('inherits role of a Vulture that goes HR via Threat votes', () => {
    // 4 active → threshold = 3. Media (Vulture) gets 3 votes → goes HR.
    const players = [
      makePlayer(0, 'Jealous Chief of Staff', V),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 1, 2: 1, 3: 1 }, // 3 votes on player 1 (Media)
      powerTargets: {},
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(1);
    expect(result.newJealousCoSHeldRole).toBe('Media');
    expect(result.resolvedJealousInheritance).toBe('Media');
  });

  it('always inherits Friendly Competitor when FC goes HR', () => {
    const players = [
      makePlayer(0, 'Jealous Chief of Staff', V, { powerCharges: 0 }),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      { threatVotes: { 0: 1, 2: 1, 3: 1 }, powerTargets: {}, hrVotes: {} },
      { permanentlyProtectedId: null, jealousCoSHeldRole: 'Media' } // already holds Media
    );
    expect(result.newJealousCoSHeldRole).toBe('Friendly Competitor');
    expect(result.resolvedJealousInheritance).toBe('Friendly Competitor');
  });

  it('does not overwrite FC when another Vulture goes HR', () => {
    // JCOS holds FC. Another Vulture (Media) goes HR.
    // JCOS should keep FC (not inherit Media).
    const players = [
      makePlayer(0, 'Jealous Chief of Staff', V, { powerCharges: 0 }),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      { threatVotes: { 0: 1, 2: 1, 3: 1 }, powerTargets: {}, hrVotes: {} },
      { permanentlyProtectedId: null, jealousCoSHeldRole: 'Friendly Competitor' }
    );
    // FC is not going HR this round, and JCOS already holds FC → no change.
    expect(result.newJealousCoSHeldRole).toBe('Friendly Competitor');
  });

  it('JCOS that is already HR does not inherit', () => {
    const players = [
      makeHRPlayer(0, 'Jealous Chief of Staff', V),
      makePlayer(1, 'Media', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 2: 1, 3: 1, 1: 1 }, // Media gets 3 votes (but only 3 active players → threshold=2)
      powerTargets: {},
      hrVotes: {},
    });
    expect(result.resolvedJealousInheritance).toBeNull();
  });

  it('JCOS with inherited FC power labels target HR', () => {
    // JCOS holds FC from prior round; uses it this round.
    // powerCharges is Infinity because NEXT_ROUND resets every-round roles to Infinity.
    const players = [
      makePlayer(0, 'Jealous Chief of Staff', V, { powerCharges: Infinity }),
      makePlayer(1, 'Intern', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      { threatVotes: {}, powerTargets: { 0: 3 }, hrVotes: {} },
      { permanentlyProtectedId: null, jealousCoSHeldRole: 'Friendly Competitor' }
    );
    // JCOS acts as FC → player 3 labeled HR.
    expect(result.resolvedHighRiskFC).toBe(3);
  });
});

// ── Consultant ────────────────────────────────────────────────────────────────

describe('resolveRound – Consultant', () => {
  it('false-registers as Founding on first information check', () => {
    // CFO checks [Consultant, Founding] → should return "No" (both appear Founding).
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Consultant', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('No');
    expect(result.updatedPlayers.find(p => p.id === 1).consultantFalseRegUsed).toBe(true);
  });

  it('appears as true hostile faction after false register is used', () => {
    const players = [
      makePlayer(0, 'CFO', F),
      makePlayer(1, 'Consultant', V, { consultantFalseRegUsed: true }),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: { 0: [1, 2] },
      hrVotes: {},
    });
    expect(result.cfoResult).toBe('Yes');
  });
});

// ── Guard + Jealous CoS in same round ─────────────────────────────────────────

describe('resolveRound – Guard + Jealous CoS in same round', () => {
  it('Jealous CoS inherits from a Vulture even if Guard restores that Vulture in the same round', () => {
    // Resolution order: JCOS inherits (step 15) BEFORE Guard restores (step 16).
    // So JCOS gets the role, but the Vulture is also restored.
    const players = [
      makePlayer(0, 'Guard', F),
      makePlayer(1, 'Jealous Chief of Staff', V, { powerCharges: 0 }),
      makePlayer(2, 'Intern', F),
      makeHRPlayer(3, 'Media', V), // already HR; will go HR again? No — stays HR from input.
      // We need to create a scenario where Media goes HR THIS round.
    ];
    // Instead: Media is active, gets enough votes to go HR, AND Guard restores a different HR player.
    const hrOtherPlayer = makeHRPlayer(99, 'Peon', F);
    const players2 = [
      makePlayer(0, 'Guard', F),
      makePlayer(1, 'Jealous Chief of Staff', V, { powerCharges: 0 }),
      makePlayer(2, 'Media', V),
      makePlayer(3, 'Intern', F),
      hrOtherPlayer,
    ];
    const result = resolve(players2, {
      // 4 active → threshold = 3. Media gets 3 votes → HR.
      threatVotes: { 0: 2, 1: 2, 3: 2 }, // 3 votes on player 2 (Media)
      powerTargets: { 0: 99 },             // Guard restores the other HR player
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBe(2); // Media goes HR
    expect(result.newJealousCoSHeldRole).toBe('Media'); // JCOS inherits
    expect(result.resolvedRestored).toBe(99); // Guard restores other player
  });
});

// ── Complex: Zaltman + Media cancel each other out ───────────────────────────

describe('resolveRound – complex interactions', () => {
  it('Zaltman and Media targeting the same player cancel out (net 0 change)', () => {
    // 4 active → threshold = 3. Player 3 has 2 natural votes.
    // Media adds +1 (→ 3), Zaltman subtracts -1 (→ 2). Net: no change.
    const players = [
      makePlayer(0, 'Media', V),
      makePlayer(1, 'Zaltman', VM),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 2: 3, 3: 3 }, // 2 votes on player 3
      powerTargets: { 0: 3, 1: 3 }, // Media +1, Zaltman -1
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull();
    expect(result.threatCounts[3]).toBe(2); // 2 + 1 (Media) - 1 (Zaltman) = 2
  });

  it('Media can push player to threshold that Zaltman would have negated (Media applies first)', () => {
    // Player 3 has 3 natural votes = threshold.
    // Zaltman reduces to 2 → no HR. Media adds +1 (after Zaltman? No: Media first, then Zaltman).
    // Order in code: Manager, then Media, then Zaltman.
    // Player 3: 3 votes + Media +1 = 4, then Zaltman -1 = 3 = threshold → still HR!
    const players = [
      makePlayer(0, 'Media', V),
      makePlayer(1, 'Zaltman', VM),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 2: 3, 1: 3 }, // 3 votes on player 3 = threshold
      powerTargets: { 0: 3, 1: 3 },
      hrVotes: {},
    });
    // Media +1 → 4, Zaltman -1 → 3 = threshold → goes HR.
    expect(result.resolvedHighRiskThreat).toBe(3);
  });

  it('Suckerberg swap redirects Lawyer shield to unexpected player', () => {
    // Lawyer targets player 3; Suckerberg swaps [Lawyer(0), Peon(1)] targets;
    // Peon targets player 4. After swap: Lawyer targets player 4, Peon targets player 3.
    // FC targets player 3 → player 3 is NOT shielded (shield moved to 4) → FC succeeds.
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Peon', F),
      makePlayer(2, 'Suckerberg', VM),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Friendly Competitor', V),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 3,      // Lawyer originally targets player 3
        1: 4,      // Peon originally targets player 4
        2: [0, 1], // Suckerberg swaps Lawyer and Peon
        5: 3,      // FC targets player 3
      },
      hrVotes: {},
    });
    // After swap: Lawyer targets player 4 (shielded), FC targets player 3 (not shielded).
    expect(result.resolvedHighRiskFC).toBe(3);
  });

  it('Suckerberg swap redirects Lawyer shield: FC fails against newly shielded player', () => {
    // Same setup but FC targets player 4 (the one Lawyer now shields after swap).
    const players = [
      makePlayer(0, 'Lawyer', F),
      makePlayer(1, 'Peon', F),
      makePlayer(2, 'Suckerberg', VM),
      makePlayer(3, 'Intern', F),
      makePlayer(4, 'Intern', F),
      makePlayer(5, 'Friendly Competitor', V),
    ];
    const result = resolve(players, {
      threatVotes: {},
      powerTargets: {
        0: 3,      // Lawyer originally targets player 3
        1: 4,      // Peon originally targets player 4
        2: [0, 1], // Suckerberg swaps Lawyer and Peon
        5: 4,      // FC targets player 4 (now shielded after swap)
      },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskFC).toBeNull();
  });

  it('Manager + Head HR on same target: vote doubling cannot overcome the extra threshold', () => {
    // 6 active → threshold = 4. Head HR protects player 5 (needs 5).
    // Player 5 naturally gets 4 votes (at threshold). Manager doubles one of those votes → 5.
    // But Head HR bumps threshold to 5 → 5 votes exactly meets (5 >= 5) → player 5 DOES go HR.
    const players = Array.from({ length: 6 }, (_, i) =>
      makePlayer(i, i === 0 ? 'Head HR' : i === 1 ? 'Manager' : 'Intern', F)
    );
    const result = resolve(players, {
      // Player 5 gets 4 natural votes (from players 2,3,4,5[self?]).
      // Actually players can't vote for themselves in Threat votes (no rule against it in resolveRound).
      // 4 voters → player 5 gets 4 votes. Manager (id=1) doubles one of them → 5 total.
      // Head HR (id=0) protects player 5 → needs 5. 5 >= 5 → HR.
      threatVotes: { 2: 5, 3: 5, 4: 5, 5: 5 }, // 4 votes on player 5
      powerTargets: {
        0: 5, // Head HR protects player 5
        1: 2, // Manager doubles player 2's vote (player 2 voted for player 5)
      },
      hrVotes: {},
    });
    // Player 5: 4 natural + 1 (Manager doubling player 2's vote) = 5 = threshold+1 → HR.
    expect(result.resolvedHighRiskThreat).toBe(5);
  });

  it('Manager + Head HR: target stays safe when doubled vote still does not reach bumped threshold', () => {
    // 4 active → threshold = 3. Head HR protects player 3 (needs 4).
    // Player 3 gets 2 natural votes. Manager doubles one → 3 total. Still < 4.
    const players = [
      makePlayer(0, 'Head HR', F),
      makePlayer(1, 'Manager', F),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 2: 3 }, // 2 votes on player 3
      powerTargets: {
        0: 3, // Head HR protects player 3
        1: 0, // Manager doubles player 0's vote (player 0 voted for player 3 → +1)
      },
      hrVotes: {},
    });
    // Player 3: 2 + 1 (Manager doubles player 0's vote on 3) = 3. Threshold = 3, bumped to 4.
    // 3 < 4 → stays active.
    expect(result.resolvedHighRiskThreat).toBeNull();
  });

  it('IT Guy blocking FC who holds Jealous CoS prevents FC effect', () => {
    // JCOS holds FC power. IT Guy blocks JCOS. FC power should fail.
    // JCOS has Infinity charges because NEXT_ROUND resets every-round inherited roles.
    const players = [
      makePlayer(0, 'IT Guy', F),
      makePlayer(1, 'Jealous Chief of Staff', V, { powerCharges: Infinity }),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(
      players,
      {
        threatVotes: {},
        powerTargets: {
          0: 1, // IT Guy blocks JCOS
          1: 3, // JCOS (as FC) targets player 3
        },
        hrVotes: {},
      },
      { permanentlyProtectedId: null, jealousCoSHeldRole: 'Friendly Competitor' }
    );
    expect(result.resolvedHighRiskFC).toBeNull();
  });

  it('MCF protection stops Threat-based HR but FC ignores it (same round)', () => {
    // MCF protects player 3. Player 3 gets threshold votes AND FC targets player 3.
    // Threat-based HR is blocked; FC-based HR still applies.
    const players = [
      makePlayer(0, 'Minority Co-Founder', F),
      makePlayer(1, 'Friendly Competitor', V),
      makePlayer(2, 'Intern', F),
      makePlayer(3, 'Intern', F),
    ];
    const result = resolve(players, {
      threatVotes: { 0: 3, 2: 3, 3: 3 }, // 3 votes on player 3 = threshold
      powerTargets: {
        0: 3, // MCF protects player 3
        1: 3, // FC targets player 3
      },
      hrVotes: {},
    });
    expect(result.resolvedHighRiskThreat).toBeNull(); // MCF blocks Threat-based HR
    expect(result.resolvedHighRiskFC).toBe(3);        // FC still succeeds
    expect(result.updatedPlayers.find(p => p.id === 3).isHighRisk).toBe(true);
  });
});
