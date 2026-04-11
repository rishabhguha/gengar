import { createContext, useContext, useReducer } from 'react';
import {
  PHASES, REVEAL_SUB, CALL_SUB, HR_SUB,
  FACTIONS, FREQ, MAX_ROUNDS,
} from '../game/constants.js';
import { getRoleDef, effectiveRole, initialCharges } from '../game/roles.js';
import { assignRoles, getFinalStateThreshold } from '../game/playerCount.js';
import { resolveRound, majorityThreshold } from '../game/resolution.js';

// ── Initial state ────────────────────────────────────────────────────────────

const initialRound = {
  number:          1,
  phase:           PHASES.SETUP,

  // Reveal
  revealIndex:     0,
  revealSubPhase:  REVEAL_SUB.LOBBY,

  // Call phase
  callOrder:       [],  // array of player IDs, randomized each round
  callIndex:       0,
  callSubPhase:    CALL_SUB.LOBBY,
  powerResultData: null, // { type: 'cfo'|'cos', result: 'Yes'|'No'|'Same'|'Different' }

  // Round inputs
  threatVotes:      {},  // { [voterId]: targetId | null }
  powerTargets:     {},  // { [actorId]: targetId | [id,id] }
  liveThreatCounts: {},  // { [targetId]: count } — updated in real-time during CALL

  // HR final vote phase
  hrSubPhase: HR_SUB.PROMPT,
  hrVoterId:  null,        // which HR player is currently voting (private)
  hrVotes:    {},          // { [voterId]: targetId | null }

  // Delayed messages (incoming from last round)
  incomingEA: null,  // { usedPower: bool, powerTargetName: string | null }

  // Resolution outputs (public-facing only)
  resolvedHighRiskThreat:     null,
  resolvedHighRiskFC:         null,
  resolvedLoanSharkTriggered: null,
  resolvedRestored:           null,
  resolvedJealousInheritance: null,
  threatCounts:               {}, // final counts after modifiers (for results display)
};

const initialState = {
  config: {
    elevenLabsApiKey: '',
    selectedVoiceId:  '',
  },

  players: [],

  // Game-wide persistent (survive round transitions)
  jealousCoSHeldRole:  null,
  startingPlayerCount: 0,    // set once at START_GAME for threshold lookups

  round: { ...initialRound },

  winResult: null,  // { winner: string, details: { foundingCount, vultureCount, vanillaCount } }
  overlay:   null,  // { message, type: 'info'|'warning'|'danger' }
  roundLog:  [],    // [{ round: number, events: string[] }]  — narrative, shown in discussion
  modLog:    [],    // [{ round, threatVoteLogs, hrVoteLogs, powerLogs, finalCounts, outcomes }] — full audit
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function fisherYates(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Compute immediate result for CFO or Chief of Staff.
// Mutates a draft players array to apply Consultant false register.
function computeImmediateResult(role, targets, players) {
  if (!Array.isArray(targets) || targets.length !== 2) return { result: null, updatedPlayers: players };

  let draft = players.map(p => ({ ...p }));

  const checkFaction = (targetId) => {
    const p = draft.find(pp => pp.id === targetId);
    if (!p) return null;
    if (p.role === 'Consultant' && !p.consultantFalseRegUsed) {
      draft = draft.map(pp =>
        pp.id === p.id ? { ...pp, consultantFalseRegUsed: true } : pp
      );
      return FACTIONS.FOUNDING; // false register
    }
    return p.faction;
  };

  const f1 = checkFaction(targets[0]);
  const f2 = checkFaction(targets[1]);

  let result;
  if (role === 'CFO') {
    const isHostile = (f) => f === FACTIONS.VULTURES || f === FACTIONS.VANILLA;
    result = (isHostile(f1) || isHostile(f2)) ? 'Yes' : 'No';
  } else {
    result = (f1 === f2) ? 'Same' : 'Different';
  }

  return { result, updatedPlayers: draft };
}

// Advance callIndex and transition phase when all players have gone.
function advanceCall(state, newPlayers, newPowerTargets) {
  const nextIndex = state.round.callIndex + 1;
  const allDone   = nextIndex >= state.round.callOrder.length;

  if (allDone) {
    // Round 1: skip directly to RESOLUTION (no HR players yet)
    const goHR = state.round.number >= 2;
    return {
      ...state,
      players: newPlayers,
      round: {
        ...state.round,
        powerTargets:  newPowerTargets,
        callIndex:     nextIndex,
        callSubPhase:  CALL_SUB.LOBBY,
        phase:         goHR ? PHASES.HR_VOTE : PHASES.RESOLUTION,
        hrSubPhase:    HR_SUB.PROMPT,
      },
    };
  }

  return {
    ...state,
    players: newPlayers,
    round: {
      ...state.round,
      powerTargets: newPowerTargets,
      callIndex:    nextIndex,
      callSubPhase: CALL_SUB.LOBBY,
    },
  };
}

// Build a full audit log entry for the moderator after each round resolves.
// Uses raw round inputs + resolveRound result — no assumptions needed.
function buildModLogEntry(round, players, threatVotes, powerTargets, hrVotes, jealousCoSHeldRole, result) {
  const getName = (id) => (id != null ? (players.find(p => p.id === id)?.name ?? `#${id}`) : 'No one');
  const getRole = (id) => {
    const p = players.find(pp => pp.id === id);
    return p ? effectiveRole(p, jealousCoSHeldRole) : '?';
  };

  // Threat votes (all active players)
  const threatVoteLogs = Object.entries(threatVotes).map(([vId, targetId]) => ({
    voter:     getName(Number(vId)),
    voterRole: getRole(Number(vId)),
    target:    getName(targetId),
  }));

  // HR final votes
  const hrVoteLogs = Object.entries(hrVotes).map(([vId, targetId]) => ({
    voter:  getName(Number(vId)),
    target: getName(targetId),
  }));

  const blockedSet = new Set(result.blockedPowerIds ?? []);

  // Power uses — declared target + effect
  const powerLogs = [];
  for (const [actorIdStr, target] of Object.entries(powerTargets)) {
    const actorId = Number(actorIdStr);
    const player  = players.find(p => p.id === actorId);
    if (!player) continue;

    // Show Intern's true nature + shown role for full transparency
    const effR = player.role === 'Intern' ? null : effectiveRole(player, jealousCoSHeldRole);
    const roleLabel = player.role === 'Intern'
      ? `Intern (shown: ${player.shownRole ?? '?'})`
      : effectiveRole(player, jealousCoSHeldRole);

    const declaredStr = Array.isArray(target)
      ? target.map(getName).join(' + ')
      : getName(target);

    let note = '';
    if (blockedSet.has(actorId)) {
      note = 'blocked by IT Guy';
    } else if (result.suckerSwap && [result.suckerSwap.t1, result.suckerSwap.t2].includes(actorId)) {
      note = 'target swapped by Suckerberg';
    }

    let effect = '';
    if (!blockedSet.has(actorId) && effR) {
      if (effR === 'CFO' && result.cfoResult != null) {
        effect = `scan → ${result.cfoResult}`;
      } else if (effR === 'Chief of Staff' && result.cosResult != null) {
        effect = `scan → ${result.cosResult}`;
      } else if (effR === 'EA Who Is In Love' && result.outgoingEA?.watcherId === actorId) {
        const watchedName = getName(result.outgoingEA.targetId);
        effect = result.outgoingEA.usedPower
          ? `watched ${watchedName} — used power on ${result.outgoingEA.powerTargetName}`
          : `watched ${watchedName} — did not use power`;
      } else if (effR === 'Friendly Competitor' && result.resolvedHighRiskFC != null) {
        effect = `sent ${getName(result.resolvedHighRiskFC)} to High Risk`;
      } else if (effR === 'Guard' && result.resolvedRestored != null) {
        effect = `restored ${getName(result.resolvedRestored)}`;
      } else if (effR === 'Loan Shark') {
        effect = result.resolvedLoanSharkTriggered != null
          ? `${getName(result.resolvedLoanSharkTriggered)} lost final vote`
          : 'target not eliminated this round';
      } else if (effR === 'Suckerberg' && result.suckerSwap) {
        effect = `swapped targets of ${getName(result.suckerSwap.t1)} ↔ ${getName(result.suckerSwap.t2)}`;
      }
    }

    powerLogs.push({ actor: getName(actorId), role: roleLabel, declared: declaredStr, note, effect });
  }

  // Final threat counts (all players, sorted descending)
  const finalCounts = Object.entries(result.threatCounts)
    .map(([id, count]) => ({ name: getName(Number(id)), count }))
    .sort((a, b) => b.count - a.count);

  // Outcomes — mechanical facts, not narrative
  const outcomes = [];
  if (result.resolvedHighRiskThreat != null) {
    const cnt = result.threatCounts[result.resolvedHighRiskThreat] ?? '?';
    outcomes.push(`${getName(result.resolvedHighRiskThreat)} → High Risk (${cnt} threat votes)`);
  }
  if (result.resolvedHighRiskFC != null) {
    outcomes.push(`${getName(result.resolvedHighRiskFC)} → High Risk (Friendly Competitor)`);
  }
  if (result.resolvedRestored != null) {
    outcomes.push(`${getName(result.resolvedRestored)} restored to active (Guard)`);
  }
  if (result.resolvedLoanSharkTriggered != null) {
    outcomes.push(`${getName(result.resolvedLoanSharkTriggered)} lost final vote (Loan Shark)`);
  }
  if (result.resolvedJealousInheritance) {
    const jcos = players.find(p => p.role === 'Jealous Chief of Staff');
    outcomes.push(`${jcos?.name ?? 'Jealous CoS'} inherited ${result.resolvedJealousInheritance}`);
  }
  if (result.suckerSwap) {
    outcomes.push(`Suckerberg (${getName(result.suckerSwap.actorId)}) swapped targets of ${getName(result.suckerSwap.t1)} ↔ ${getName(result.suckerSwap.t2)}`);
  }
  if (blockedSet.size > 0) {
    const names = [...blockedSet].map(id => `${getName(id)}(${getRole(id)})`).join(', ');
    outcomes.push(`IT Guy blocked: ${names}`);
  }
  if (outcomes.length === 0) outcomes.push('No changes this round');

  return { round, threatVoteLogs, hrVoteLogs, powerLogs, finalCounts, outcomes };
}

// ── Reducer ───────────────────────────────────────────────────────────────────

function gameReducer(state, action) {
  switch (action.type) {

    // ── Config ──────────────────────────────────────────────────────────────
    case 'SET_CONFIG': {
      return { ...state, config: { ...state.config, ...action.payload } };
    }

    // ── Game start ──────────────────────────────────────────────────────────
    case 'START_GAME': {
      const { playerNames } = action.payload;
      const players = assignRoles(playerNames);

      // Initialise liveThreatCounts to 0 for all players
      const liveThreatCounts = {};
      players.forEach(p => { liveThreatCounts[p.id] = 0; });

      return {
        ...initialState,
        config: { ...state.config },
        players,
        startingPlayerCount: playerNames.length,
        round: {
          ...initialRound,
          phase:            PHASES.INTRO,
          liveThreatCounts,
        },
      };
    }

    // ── Intro / Rules phases ──────────────────────────────────────────────────
    case 'NEXT_INTRO': {
      return { ...state, round: { ...state.round, phase: PHASES.REVEAL } };
    }

    case 'NEXT_RULES': {
      return { ...state, round: { ...state.round, phase: PHASES.DISCUSSION } };
    }

    // ── Reveal phase ─────────────────────────────────────────────────────────
    case 'SHOW_ROLE_CARD': {
      return { ...state, round: { ...state.round, revealSubPhase: REVEAL_SUB.CARD } };
    }

    case 'NEXT_REVEAL': {
      const nextIndex = state.round.revealIndex + 1;
      if (nextIndex >= state.players.length) {
        return {
          ...state,
          round: {
            ...state.round,
            phase:          PHASES.RULES,
            revealIndex:    0,
            revealSubPhase: REVEAL_SUB.LOBBY,
          },
        };
      }
      return {
        ...state,
        round: {
          ...state.round,
          revealIndex:    nextIndex,
          revealSubPhase: REVEAL_SUB.LOBBY,
        },
      };
    }

    // ── Discussion → Call ────────────────────────────────────────────────────
    case 'START_CALL': {
      const activePlayers = state.players.filter(p => !p.isHighRisk);
      const callOrder = fisherYates(activePlayers.map(p => p.id));

      // Reset liveThreatCounts for new call phase
      const liveThreatCounts = {};
      state.players.filter(p => !p.isHighRisk).forEach(p => { liveThreatCounts[p.id] = 0; });

      return {
        ...state,
        round: {
          ...state.round,
          phase:            PHASES.CALL,
          callOrder,
          callIndex:        0,
          callSubPhase:     CALL_SUB.LOBBY,
          threatVotes:      {},
          powerTargets:     {},
          hrVotes:          {},
          liveThreatCounts,
          powerResultData:  null,
          hrVoterId:        null,
          // carry incomingEA from prior round (set during NEXT_ROUND)
        },
      };
    }

    // ── Call sub-phases ───────────────────────────────────────────────────────

    // Player taps "Ready" in CallLobbyView
    case 'CALL_READY': {
      return { ...state, round: { ...state.round, callSubPhase: CALL_SUB.THREAT } };
    }

    // Player selects a Threat target (null = "No one")
    case 'SUBMIT_THREAT': {
      const { targetId } = action.payload; // number | null
      const voterId = state.round.callOrder[state.round.callIndex];

      const newThreatVotes = { ...state.round.threatVotes, [voterId]: targetId };

      // Update live counts
      const newLive = { ...state.round.liveThreatCounts };
      if (targetId != null) {
        newLive[targetId] = (newLive[targetId] ?? 0) + 1;
      }

      return {
        ...state,
        round: {
          ...state.round,
          threatVotes:      newThreatVotes,
          liveThreatCounts: newLive,
          callSubPhase:     CALL_SUB.POWER,
        },
      };
    }

    // Player submits power target (null for passive / skip)
    case 'SUBMIT_POWER': {
      const { targets } = action.payload; // number | number[] | null
      const actorId  = state.round.callOrder[state.round.callIndex];
      const actor    = state.players.find(p => p.id === actorId);

      const isIntern = actor.role === 'Intern';
      // Intern plays through their shown role's UX. Their submitted targets are stored
      // but have no mechanical effect in resolution (powerCharges = 0 → nulled in resolveRound).
      const curRole  = isIntern
        ? (actor.shownRole ?? 'Intern')
        : effectiveRole(actor, state.jealousCoSHeldRole);
      const roleDef  = getRoleDef(curRole);

      let newPowerTargets = { ...state.round.powerTargets };
      if (targets != null) newPowerTargets[actorId] = targets;

      // Consume charge for once/twice per game roles.
      // Skip for Intern — their actions have no mechanical effect.
      let newPlayers = state.players;
      if (!isIntern && targets != null && roleDef) {
        if (roleDef.frequency === FREQ.ONCE || roleDef.frequency === FREQ.TWICE) {
          newPlayers = newPlayers.map(p =>
            p.id === actorId ? { ...p, powerCharges: Math.max(0, p.powerCharges - 1) } : p
          );
        }
      }

      // CFO and Chief of Staff (including Intern shown as these roles) get immediate result.
      const needsImmediateResult =
        (curRole === 'CFO' || curRole === 'Chief of Staff') &&
        Array.isArray(targets) && targets.length === 2;

      if (needsImmediateResult) {
        let result, playersToSave;
        if (isIntern) {
          // Intern gets a random result — they do not actually scan factions.
          // This preserves the deception: the Intern can't tell if their result is real.
          result = curRole === 'CFO'
            ? (Math.random() < 0.5 ? 'Yes' : 'No')
            : (Math.random() < 0.5 ? 'Same' : 'Different');
          playersToSave = newPlayers;
        } else {
          const computed = computeImmediateResult(curRole, targets, newPlayers);
          result = computed.result;
          playersToSave = computed.updatedPlayers;
        }
        const powerResultData = { type: curRole === 'CFO' ? 'cfo' : 'cos', result };
        return {
          ...state,
          players: playersToSave,
          round: {
            ...state.round,
            powerTargets:    newPowerTargets,
            callSubPhase:    CALL_SUB.POWER_RESULT,
            powerResultData,
          },
        };
      }

      return advanceCall(state, newPlayers, newPowerTargets);
    }

    // CFO / CoS dismisses immediate result popup
    case 'DISMISS_POWER_RESULT': {
      return advanceCall(
        { ...state, round: { ...state.round, powerResultData: null } },
        state.players,
        state.round.powerTargets,
      );
    }

    // ── HR final vote phase ───────────────────────────────────────────────────

    // "I am High Risk and wish to vote" — enter selecting sub-phase
    case 'HR_VOTE_START': {
      return { ...state, round: { ...state.round, hrSubPhase: HR_SUB.SELECTING } };
    }

    // HR player privately identifies themselves
    case 'HR_VOTE_SELECT_VOTER': {
      const { voterId } = action.payload;
      return { ...state, round: { ...state.round, hrVoterId: voterId } };
    }

    // HR player submits their final Threat vote
    case 'SUBMIT_HR_VOTE': {
      const { targetId } = action.payload; // number | null
      const voterId = state.round.hrVoterId;
      if (voterId == null) return state;

      const newHRVotes = { ...state.round.hrVotes, [voterId]: targetId };

      // Update live counts
      const newLive = { ...state.round.liveThreatCounts };
      if (targetId != null) {
        newLive[targetId] = (newLive[targetId] ?? 0) + 1;
      }

      return {
        ...state,
        round: {
          ...state.round,
          hrVotes:          newHRVotes,
          liveThreatCounts: newLive,
          hrSubPhase:       HR_SUB.PROMPT, // back to prompt for another HR player
          hrVoterId:        null,
        },
      };
    }

    // "No final voices" — proceed to RESOLUTION
    case 'HR_VOTE_DONE': {
      return { ...state, round: { ...state.round, phase: PHASES.RESOLUTION } };
    }

    // ── Resolution ────────────────────────────────────────────────────────────

    case 'RESOLVE_ROUND': {
      const result = resolveRound(
        state.players,
        {
          threatVotes:  state.round.threatVotes,
          powerTargets: state.round.powerTargets,
          hrVotes:      state.round.hrVotes,
        },
        {
          jealousCoSHeldRole: state.jealousCoSHeldRole,
        }
      );

      // Determine win condition
      const threshold  = getFinalStateThreshold(state.startingPlayerCount);
      const hitFinal   = result.activeCount <= threshold;
      const isRound6   = state.round.number >= MAX_ROUNDS;
      let winResult    = null;

      if (hitFinal || isRound6) {
        const activePlayers = result.updatedPlayers.filter(p => !p.isHighRisk);
        const ft = activePlayers.filter(p => p.faction === FACTIONS.FOUNDING).length;
        const vt = activePlayers.filter(p => p.faction === FACTIONS.VULTURES).length;
        const vm = activePlayers.filter(p => p.faction === FACTIONS.VANILLA).length;

        if (vm >= 1 && ft === vt) {
          winResult = { winner: FACTIONS.VANILLA, details: { foundingCount: ft, vultureCount: vt, vanillaCount: vm } };
        } else if (ft > vt + vm) {
          winResult = { winner: FACTIONS.FOUNDING, details: { foundingCount: ft, vultureCount: vt, vanillaCount: vm } };
        } else if (vt + vm > ft) {
          winResult = { winner: FACTIONS.VULTURES, details: { foundingCount: ft, vultureCount: vt, vanillaCount: vm } };
        } else {
          // Pure tie (ft === vt, no vanilla) — status quo: founding team holds
          winResult = { winner: FACTIONS.FOUNDING, details: { foundingCount: ft, vultureCount: vt, vanillaCount: vm } };
        }
      }

      // Intern-as-EA: compute their watch result independently (real info, no side effects).
      // Delivered next round alongside (or instead of) the real EA's result.
      let internOutgoingEA = null;
      const internEAP = state.players.find(
        p => p.role === 'Intern' && !p.isHighRisk && p.shownRole === 'EA Who Is In Love'
      );
      if (internEAP) {
        const internTarget = state.round.powerTargets[internEAP.id];
        if (typeof internTarget === 'number') {
          const theirTarget  = state.round.powerTargets[internTarget];
          const usedPower    = theirTarget != null;
          let powerTargetName = null;
          if (usedPower) {
            const finalTargetId = Array.isArray(theirTarget) ? theirTarget[0] : theirTarget;
            powerTargetName = state.players.find(p => p.id === finalTargetId)?.name ?? null;
          }
          internOutgoingEA = { watcherId: internEAP.id, targetId: internTarget, usedPower, powerTargetName };
        }
      }

      // Build detailed mod log entry
      const modEntry = buildModLogEntry(
        state.round.number,
        state.players,
        state.round.threatVotes,
        state.round.powerTargets,
        state.round.hrVotes,
        state.jealousCoSHeldRole,
        result
      );

      // Build round log entry
      const logEvents = [];
      if (result.resolvedHighRiskThreat != null) {
        const p = state.players.find(x => x.id === result.resolvedHighRiskThreat);
        if (p) logEvents.push(`The room turned on ${p.name}.`);
      }
      if (result.resolvedHighRiskFC != null) {
        const p = state.players.find(x => x.id === result.resolvedHighRiskFC);
        if (p) logEvents.push(`${p.name} was pushed out.`);
      }
      if (result.resolvedRestored != null) {
        const p = state.players.find(x => x.id === result.resolvedRestored);
        if (p) logEvents.push(`${p.name} was cleared.`);
      }
      if (result.resolvedLoanSharkTriggered != null) {
        const p = state.players.find(x => x.id === result.resolvedLoanSharkTriggered);
        if (p) logEvents.push(`${p.name} lost their final voice.`);
      }
      if (logEvents.length === 0) logEvents.push('The round passed quietly.');

      return {
        ...state,
        players:            result.updatedPlayers,
        jealousCoSHeldRole: result.newJealousCoSHeldRole,
        winResult,
        roundLog: [...state.roundLog, { round: state.round.number, events: logEvents }],
        modLog:   [...state.modLog,   modEntry],
        round: {
          ...state.round,
          phase:                      PHASES.RESULTS,
          resolvedHighRiskThreat:     result.resolvedHighRiskThreat,
          resolvedHighRiskFC:         result.resolvedHighRiskFC,
          resolvedLoanSharkTriggered: result.resolvedLoanSharkTriggered,
          resolvedRestored:           result.resolvedRestored,
          resolvedJealousInheritance: result.resolvedJealousInheritance,
          threatCounts:               result.threatCounts,
          outgoingEA:                 result.outgoingEA,
          internOutgoingEA,
        },
      };
    }

    // ── Next round ────────────────────────────────────────────────────────────

    case 'NEXT_ROUND': {
      // Deliver this round's outgoing EA as next round's incoming.
      // Real EA result takes priority; Intern-as-EA result is the fallback.
      const eaResult = state.round.outgoingEA ?? state.round.internOutgoingEA ?? null;
      const incomingEA = eaResult
        ? { usedPower: eaResult.usedPower, powerTargetName: eaResult.powerTargetName }
        : null;

      const newJealousCoSHeldRole = state.jealousCoSHeldRole;

      // Reset per-round power charges; update Jealous CoS if they have an inherited role
      const resetPlayers = state.players.map(p => {
        const curRole  = effectiveRole(p, newJealousCoSHeldRole);
        const roleDef  = getRoleDef(curRole);
        if (!roleDef) return p;
        // Only reset EVERY_ROUND charges; leave ONCE/TWICE charges as-is
        const newCharges = roleDef.frequency === FREQ.EVERY_ROUND ? Infinity : p.powerCharges;
        return { ...p, powerCharges: newCharges };
      });

      const liveThreatCounts = {};
      resetPlayers.filter(p => !p.isHighRisk).forEach(p => { liveThreatCounts[p.id] = 0; });

      return {
        ...state,
        players: resetPlayers,
        round: {
          ...initialRound,
          number:          state.round.number + 1,
          phase:           PHASES.DISCUSSION,
          incomingEA,
          liveThreatCounts,
        },
      };
    }

    // ── Final vote / game over ─────────────────────────────────────────────────

    case 'START_FINAL_VOTE': {
      return { ...state, round: { ...state.round, phase: PHASES.FINAL_VOTE } };
    }

    case 'END_GAME': {
      return { ...state, round: { ...state.round, phase: PHASES.GAME_OVER } };
    }

    // ── Overlay ───────────────────────────────────────────────────────────────

    case 'SHOW_OVERLAY': {
      return { ...state, overlay: action.payload };
    }

    case 'HIDE_OVERLAY': {
      return { ...state, overlay: null };
    }

    // ── Reset ─────────────────────────────────────────────────────────────────

    case 'RESET_GAME': {
      return { ...initialState, config: { ...state.config } };
    }

    default:
      return state;
  }
}

// ── Context & provider ────────────────────────────────────────────────────────

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}

// ── Selectors ─────────────────────────────────────────────────────────────────

export function getCurrentCallPlayer(state) {
  const id = state.round.callOrder[state.round.callIndex];
  return state.players.find(p => p.id === id) ?? null;
}

export function getActivePlayers(state) {
  return state.players.filter(p => !p.isHighRisk);
}

export function getHRPlayers(state) {
  return state.players.filter(p => p.isHighRisk);
}

export function getHRPlayersWithUnusedVote(state) {
  return state.players.filter(
    p => p.isHighRisk && p.hasFinalThreatVote && !p.finalThreatVoteUsed
  );
}

export function getLiveMajorityThreshold(state) {
  return majorityThreshold(state.players.filter(p => !p.isHighRisk).length);
}

export function shouldTriggerFinalVote(state) {
  const threshold   = getFinalStateThreshold(state.startingPlayerCount);
  const activeCount = state.players.filter(p => !p.isHighRisk).length;
  return activeCount <= threshold || state.round.number >= MAX_ROUNDS;
}
