import { FACTIONS, FREQ } from './constants.js';
import { getRoleDef, initialCharges, effectiveRole } from './roles.js';

// ── Helpers ────────────────────────────────────────────────────────────────

export function majorityThreshold(activeCount) {
  return Math.floor(activeCount / 2) + 1;
}

// ── Win condition check ────────────────────────────────────────────────────
// Call after resolution applies state changes.
// Returns { winner, details } | null

export function checkWinCondition(players, finalStateThreshold, roundNumber) {
  const activePlayers = players.filter(p => !p.isHighRisk);
  const activeCount = activePlayers.length;

  const hitThreshold = activeCount <= finalStateThreshold;
  const isRound6End = roundNumber >= 6;

  if (!hitThreshold && !isRound6End) return null;

  const foundingCount  = activePlayers.filter(p => p.faction === FACTIONS.FOUNDING).length;
  const vultureCount   = activePlayers.filter(p => p.faction === FACTIONS.VULTURES).length;
  const vanillaCount   = activePlayers.filter(p => p.faction === FACTIONS.VANILLA).length;

  // Vanilla deadlock: FT count = Vulture count AND at least 1 Vanilla alive
  if (vanillaCount >= 1 && foundingCount === vultureCount) {
    return { winner: FACTIONS.VANILLA, details: { foundingCount, vultureCount, vanillaCount } };
  }

  // Founding majority
  if (foundingCount > vultureCount + vanillaCount) {
    return { winner: FACTIONS.FOUNDING, details: { foundingCount, vultureCount, vanillaCount } };
  }

  // Vultures + Vanilla majority
  if (vultureCount + vanillaCount > foundingCount) {
    return { winner: FACTIONS.VULTURES, details: { foundingCount, vultureCount, vanillaCount } };
  }

  // Exact tie with no Vanilla — edge case, treat as no result yet
  return null;
}

// ── Main resolution function ───────────────────────────────────────────────
// Pure function: same inputs → same outputs. No side effects.
//
// players        — current player array (before this round's changes)
// round          — { threatVotes, powerTargets, hrVotes }
//   threatVotes  — { [voterId]: targetId | null }    null = "No one"
//   powerTargets — { [actorId]: targetId | [id,id] } array for TWO_ACTIVE roles
//   hrVotes      — { [voterId]: targetId | null }    HR players' final votes
// gameState      — { permanentlyProtectedId, jealousCoSHeldRole }
//
// Returns resolutionResult (see bottom of function)

export function resolveRound(players, round, gameState) {
  const { threatVotes = {}, powerTargets = {}, hrVotes = {} } = round;
  const { permanentlyProtectedId, jealousCoSHeldRole } = gameState;

  // Mutable working copies
  let pts = {};
  for (const [k, v] of Object.entries(powerTargets)) {
    pts[Number(k)] = v;
  }
  let newPlayers = players.map(p => ({ ...p }));

  const byId = (id) => newPlayers.find(p => p.id === id) ?? null;
  const effRole = (p) => effectiveRole(p, jealousCoSHeldRole);

  // ── Step 2: Validate all power targets ──────────────────────────────────
  for (const actorId of Object.keys(pts)) {
    const id = Number(actorId);
    const actor = byId(id);
    if (!actor || actor.isHighRisk || actor.powerCharges <= 0) {
      pts[id] = null;
    }
  }

  // ── Step 3: Count active players and threshold ───────────────────────────
  const activeBefore = newPlayers.filter(p => !p.isHighRisk);
  const activeCount  = activeBefore.length;
  const threshold    = majorityThreshold(activeCount);

  // ── Locate key role players ───────────────────────────────────────────────
  const find = (roleName) =>
    newPlayers.find(p => !p.isHighRisk && effRole(p) === roleName) ?? null;
  const findByRole = (roleName) =>
    newPlayers.find(p => !p.isHighRisk && p.role === roleName) ?? null;

  const itGuyP    = find('IT Guy');
  const suckerP   = findByRole('Suckerberg');
  const lawyerP   = find('Lawyer');
  const mcfP      = find('Minority Co-Founder');
  const headHRP   = find('Head HR');
  const managerP  = find('Manager');
  const guardP    = find('Guard');
  const cfoP      = find('CFO');
  const cosP      = find('Chief of Staff');
  const eaP       = find('EA Who Is In Love');
  const peonP     = find('Peon');
  const loanP     = findByRole('Loan Shark');
  const fcP       = find('Friendly Competitor');
  const mediaP    = findByRole('Media');
  const zaltmanP  = findByRole('Zaltman');
  const jcosP     = newPlayers.find(p => p.role === 'Jealous Chief of Staff') ?? null;

  // ── Step 4: IT Guy vs Suckerberg special case ────────────────────────────
  let suckerbergBlocked = false;
  if (itGuyP && pts[itGuyP.id] != null && suckerP && pts[itGuyP.id] === suckerP.id) {
    suckerbergBlocked = true;
    pts[suckerP.id] = null;
  }

  // ── Step 5: Suckerberg swap ───────────────────────────────────────────────
  if (suckerP && !suckerbergBlocked && Array.isArray(pts[suckerP.id]) && pts[suckerP.id].length === 2) {
    const [t1, t2] = pts[suckerP.id];
    // Consume one charge
    newPlayers = newPlayers.map(p =>
      p.id === suckerP.id ? { ...p, powerCharges: p.powerCharges - 1 } : p
    );
    const saved1 = pts[t1] ?? null;
    const saved2 = pts[t2] ?? null;
    pts[t1] = saved2;
    pts[t2] = saved1;
  }

  // ── Step 6: Remaining IT Guy blocks ──────────────────────────────────────
  const blockedIds = new Set();
  if (itGuyP && pts[itGuyP.id] != null) {
    const blockTarget = pts[itGuyP.id];
    if (typeof blockTarget === 'number') {
      blockedIds.add(blockTarget);
      pts[blockTarget] = null;
    }
  }

  // ── Step 7: Lawyer shield ─────────────────────────────────────────────────
  let lawyerShieldedId = null;
  if (lawyerP && !blockedIds.has(lawyerP.id) && pts[lawyerP.id] != null) {
    lawyerShieldedId = typeof pts[lawyerP.id] === 'number' ? pts[lawyerP.id] : null;
  }

  // ── Step 8: Non-hostile Founding modifiers ────────────────────────────────

  // Minority Co-Founder — set permanent protection
  let newPermanentlyProtectedId = permanentlyProtectedId;
  if (mcfP && pts[mcfP.id] != null && typeof pts[mcfP.id] === 'number') {
    newPermanentlyProtectedId = pts[mcfP.id];
    newPlayers = newPlayers.map(p =>
      p.id === mcfP.id ? { ...p, powerCharges: 0 } : p
    );
  }

  // Head HR — record target for threshold adjustment
  const headHRTargetId = (headHRP && typeof pts[headHRP.id] === 'number')
    ? pts[headHRP.id] : null;

  // Manager — record target for vote doubling
  const managerTargetId = (managerP && typeof pts[managerP.id] === 'number')
    ? pts[managerP.id] : null;

  // Guard — queue restore, consume charge
  let guardTargetId = null;
  if (guardP && typeof pts[guardP.id] === 'number') {
    const candidate = byId(pts[guardP.id]);
    if (candidate?.isHighRisk) {
      guardTargetId = pts[guardP.id];
      newPlayers = newPlayers.map(p =>
        p.id === guardP.id ? { ...p, powerCharges: 0 } : p
      );
    }
  }

  // ── Step 9: Information roles ─────────────────────────────────────────────

  // Helper to apply Consultant false register (mutates newPlayers)
  const consultantCheck = (targetId) => {
    const p = byId(targetId);
    if (!p) return p?.faction ?? null;
    if (p.role === 'Consultant' && !p.consultantFalseRegUsed) {
      newPlayers = newPlayers.map(pp =>
        pp.id === p.id ? { ...pp, consultantFalseRegUsed: true } : pp
      );
      return FACTIONS.FOUNDING; // false register
    }
    return p.faction;
  };

  // CFO
  let cfoResult = null;
  if (cfoP && Array.isArray(pts[cfoP.id]) && pts[cfoP.id].length === 2) {
    const [c1, c2] = pts[cfoP.id];
    const f1 = consultantCheck(c1);
    const f2 = consultantCheck(c2);
    const isHostile = (faction) => faction === FACTIONS.VULTURES || faction === FACTIONS.VANILLA;
    cfoResult = (isHostile(f1) || isHostile(f2)) ? 'Yes' : 'No';
  }

  // Chief of Staff
  let cosResult = null;
  if (cosP && Array.isArray(pts[cosP.id]) && pts[cosP.id].length === 2) {
    const [s1, s2] = pts[cosP.id];
    const f1 = consultantCheck(s1);
    const f2 = consultantCheck(s2);
    cosResult = f1 === f2 ? 'Same' : 'Different';
  }

  // EA — store outgoing for next round
  const outgoingEABase = (eaP && typeof pts[eaP.id] === 'number')
    ? { watcherId: eaP.id, targetId: pts[eaP.id] } : null;

  // Peon — store outgoing for next round
  const outgoingPeonBase = (peonP && typeof pts[peonP.id] === 'number')
    ? { watcherId: peonP.id, targetId: pts[peonP.id] } : null;

  // Compute EA result: was the target targeted by any power this round?
  let outgoingEA = null;
  if (outgoingEABase) {
    const eaTargetId = outgoingEABase.targetId;
    const wasTargeted = Object.entries(powerTargets).some(([actorIdStr, target]) => {
      if (Number(actorIdStr) === outgoingEABase.watcherId) return false;
      if (Array.isArray(target)) return target.includes(eaTargetId);
      return target === eaTargetId;
    });
    outgoingEA = { ...outgoingEABase, wasTargeted };
  }

  // Compute Peon result: did target use their power? If yes, who was the target?
  let outgoingPeon = null;
  if (outgoingPeonBase) {
    const peonTargetId = outgoingPeonBase.targetId;
    const theirTarget = powerTargets[peonTargetId];
    const usedPower = theirTarget != null;
    let powerTargetName = null;
    if (usedPower) {
      const finalTargetId = Array.isArray(theirTarget) ? theirTarget[0] : theirTarget;
      const targetPlayer = byId(finalTargetId);
      powerTargetName = targetPlayer?.name ?? null;
    }
    outgoingPeon = { ...outgoingPeonBase, usedPower, powerTargetName };
  }

  // ── Step 10: Initialize Threat counts ────────────────────────────────────
  const threatCounts = {};
  newPlayers.filter(p => !p.isHighRisk).forEach(p => { threatCounts[p.id] = 0; });

  // Active player Threat votes
  for (const [voterIdStr, targetId] of Object.entries(threatVotes)) {
    if (targetId == null) continue;
    const voter = byId(Number(voterIdStr));
    if (!voter || voter.isHighRisk) continue;
    const target = byId(targetId);
    if (!target || target.isHighRisk) continue;
    threatCounts[targetId] = (threatCounts[targetId] ?? 0) + 1;
  }

  // HR final Threat votes
  for (const [voterIdStr, targetId] of Object.entries(hrVotes)) {
    if (targetId == null) continue;
    const voter = byId(Number(voterIdStr));
    if (!voter || !voter.isHighRisk || voter.finalThreatVoteUsed || !voter.hasFinalThreatVote) continue;
    const target = byId(targetId);
    if (!target || target.isHighRisk) continue;
    threatCounts[targetId] = (threatCounts[targetId] ?? 0) + 1;
    newPlayers = newPlayers.map(p =>
      p.id === voter.id ? { ...p, finalThreatVoteUsed: true } : p
    );
  }

  // ── Step 11: Apply Threat modifiers ──────────────────────────────────────

  // Manager ×2 — add +1 to their chosen player's Threat target
  if (managerTargetId != null) {
    const boostedVote = threatVotes[managerTargetId];
    if (boostedVote != null) {
      const voteTarget = byId(boostedVote);
      if (voteTarget && !voteTarget.isHighRisk) {
        threatCounts[boostedVote] = (threatCounts[boostedVote] ?? 0) + 1;
      }
    }
  }

  // Media +1
  if (mediaP && !blockedIds.has(mediaP.id) && typeof pts[mediaP.id] === 'number') {
    const mediaTarget = pts[mediaP.id];
    if (mediaTarget !== lawyerShieldedId) {
      const target = byId(mediaTarget);
      if (target && !target.isHighRisk) {
        threatCounts[mediaTarget] = (threatCounts[mediaTarget] ?? 0) + 1;
      }
    }
  }

  // Zaltman -1 (min 0)
  if (zaltmanP && !blockedIds.has(zaltmanP.id) && typeof pts[zaltmanP.id] === 'number') {
    const zTarget = pts[zaltmanP.id];
    if (zTarget !== lawyerShieldedId && threatCounts[zTarget] != null) {
      threatCounts[zTarget] = Math.max(0, threatCounts[zTarget] - 1);
    }
  }

  // ── Step 12: Determine Threat-based High Risk ─────────────────────────────
  let resolvedHighRiskThreat = null;

  const effectiveThreshold = (targetId) =>
    targetId === headHRTargetId ? threshold + 1 : threshold;

  const threatEntries = Object.entries(threatCounts)
    .map(([id, count]) => [Number(id), count])
    .filter(([id]) => { const p = byId(id); return p && !p.isHighRisk; });

  if (threatEntries.length > 0) {
    const maxCount = Math.max(...threatEntries.map(([, c]) => c));
    const atMax    = threatEntries.filter(([, c]) => c === maxCount);

    if (atMax.length === 1) {
      const [targetId] = atMax[0];
      if (maxCount >= effectiveThreshold(targetId) && targetId !== newPermanentlyProtectedId) {
        resolvedHighRiskThreat = targetId;
      }
    }
    // Tie → no Threat-based HR
  }

  // ── Step 13: Friendly Competitor ─────────────────────────────────────────
  let resolvedHighRiskFC = null;
  if (fcP && !blockedIds.has(fcP.id) && typeof pts[fcP.id] === 'number') {
    const fcTarget = pts[fcP.id];
    if (fcTarget !== lawyerShieldedId) {
      const target = byId(fcTarget);
      if (target && !target.isHighRisk) {
        resolvedHighRiskFC = fcTarget;
      }
    }
  }

  // ── Step 14: Loan Shark ───────────────────────────────────────────────────
  let resolvedLoanSharkTriggered = null;
  if (loanP && !blockedIds.has(loanP.id) && typeof pts[loanP.id] === 'number') {
    const lsTarget = pts[loanP.id];
    if (lsTarget === resolvedHighRiskThreat || lsTarget === resolvedHighRiskFC) {
      resolvedLoanSharkTriggered = lsTarget;
    }
  }

  // ── Step 15: Jealous CoS inheritance ─────────────────────────────────────
  let newJealousCoSHeldRole = jealousCoSHeldRole;
  let resolvedJealousInheritance = null;

  if (jcosP && !jcosP.isHighRisk) {
    const newlyHRVultures = [resolvedHighRiskThreat, resolvedHighRiskFC].filter(id => {
      if (id == null) return false;
      const p = byId(id);
      return p && p.faction === FACTIONS.VULTURES;
    });

    if (newlyHRVultures.length > 0) {
      // FC always takes priority
      const fcGoingHR = newlyHRVultures.find(id => {
        const p = byId(id);
        return p && (p.role === 'Friendly Competitor' ||
          (p.role === 'Jealous Chief of Staff' && jealousCoSHeldRole === 'Friendly Competitor'));
      });

      if (fcGoingHR != null) {
        newJealousCoSHeldRole = 'Friendly Competitor';
        resolvedJealousInheritance = 'Friendly Competitor';
      } else if (newJealousCoSHeldRole !== 'Friendly Competitor') {
        // Inherit first newly-HR Vulture's effective role
        const inheritFrom = byId(newlyHRVultures[0]);
        if (inheritFrom) {
          const inherited = effectiveRole(inheritFrom, jealousCoSHeldRole);
          newJealousCoSHeldRole = inherited;
          resolvedJealousInheritance = inherited;
        }
      }
    }
  }

  // ── Step 16: Apply final state changes ────────────────────────────────────
  const newlyHRIds = [resolvedHighRiskThreat, resolvedHighRiskFC].filter(id => id != null);

  newPlayers = newPlayers.map(p => {
    if (!newlyHRIds.includes(p.id)) return p;
    return {
      ...p,
      isHighRisk: true,
      powerCharges: 0,
      hasFinalThreatVote: p.id !== resolvedLoanSharkTriggered,
    };
  });

  // Guard restore
  let resolvedRestored = null;
  if (guardTargetId != null) {
    const original = players.find(p => p.id === guardTargetId);
    if (original?.isHighRisk) {
      resolvedRestored = guardTargetId;
      const def = getRoleDef(original.role);
      // Restore powerCharges for every_round roles; keep spent charges for once/twice
      const restoredCharges = (() => {
        if (!def) return 0;
        if (def.frequency === FREQ.EVERY_ROUND) return Infinity;
        if (def.frequency === FREQ.PASSIVE)     return 0;
        // Once/twice per game: do not restore spent charges
        return original.powerCharges;
      })();
      newPlayers = newPlayers.map(p =>
        p.id === guardTargetId
          ? { ...p, isHighRisk: false, powerCharges: restoredCharges }
          : p
      );
    }
  }

  // ── Steps 17–18: Delayed messages + public output ─────────────────────────
  const postActive    = newPlayers.filter(p => !p.isHighRisk).length;
  const postThreshold = majorityThreshold(postActive);

  return {
    updatedPlayers:           newPlayers,
    newPermanentlyProtectedId,
    newJealousCoSHeldRole,
    resolvedHighRiskThreat,
    resolvedHighRiskFC,
    resolvedLoanSharkTriggered,
    resolvedRestored,
    resolvedJealousInheritance,
    outgoingEA,
    outgoingPeon,
    cfoResult,
    cosResult,
    activeCount: postActive,
    threshold:   postThreshold,
    threatCounts: { ...threatCounts }, // for post-round display
  };
}
