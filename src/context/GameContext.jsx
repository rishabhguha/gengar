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
  incomingEA:   null,  // { wasTargeted: bool }
  incomingPeon: null,  // { usedPower: bool, powerTargetName: string | null }

  // Resolution outputs (public-facing only)
  resolvedHighRiskThreat:    null,
  resolvedHighRiskFC:        null,
  resolvedLoanSharkTriggered: null,
  resolvedRestored:          null,
  resolvedJealousInheritance: null,
  threatCounts:              {}, // final counts after modifiers (for results display)
};

const initialState = {
  config: {
    elevenLabsApiKey: '',
    selectedVoiceId:  '',
  },

  players: [],

  // Game-wide persistent (survive round transitions)
  permanentlyProtectedId: null,
  jealousCoSHeldRole:     null,
  startingPlayerCount:    0,    // set once at START_GAME for threshold lookups

  round: { ...initialRound },

  winResult: null, // { winner: string, details: { foundingCount, vultureCount, vanillaCount } }
  overlay:   null, // { message, type: 'info'|'warning'|'danger' }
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
          phase:            PHASES.REVEAL,
          liveThreatCounts,
        },
      };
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
            phase:          PHASES.DISCUSSION,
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
          // carry incomingEA / incomingPeon from prior round (set during NEXT_ROUND)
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
      const curRole  = effectiveRole(actor, state.jealousCoSHeldRole);
      const roleDef  = getRoleDef(curRole);

      let newPowerTargets = { ...state.round.powerTargets };
      if (targets != null) newPowerTargets[actorId] = targets;

      // Consume charge for once/twice per game roles (not every_round — those don't deplete)
      let newPlayers = state.players;
      if (targets != null && roleDef) {
        if (roleDef.frequency === FREQ.ONCE || roleDef.frequency === FREQ.TWICE) {
          newPlayers = newPlayers.map(p =>
            p.id === actorId ? { ...p, powerCharges: Math.max(0, p.powerCharges - 1) } : p
          );
        }
      }

      // CFO and Chief of Staff get an immediate private result
      const needsImmediateResult =
        (curRole === 'CFO' || curRole === 'Chief of Staff') &&
        Array.isArray(targets) && targets.length === 2;

      if (needsImmediateResult) {
        const { result, updatedPlayers } = computeImmediateResult(curRole, targets, newPlayers);
        const powerResultData = { type: curRole === 'CFO' ? 'cfo' : 'cos', result };
        return {
          ...state,
          players: updatedPlayers,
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
          permanentlyProtectedId: state.permanentlyProtectedId,
          jealousCoSHeldRole:     state.jealousCoSHeldRole,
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
        }
      }

      return {
        ...state,
        players:                result.updatedPlayers,
        permanentlyProtectedId: result.newPermanentlyProtectedId,
        jealousCoSHeldRole:     result.newJealousCoSHeldRole,
        winResult,
        round: {
          ...state.round,
          phase:                      PHASES.RESULTS,
          resolvedHighRiskThreat:     result.resolvedHighRiskThreat,
          resolvedHighRiskFC:         result.resolvedHighRiskFC,
          resolvedLoanSharkTriggered: result.resolvedLoanSharkTriggered,
          resolvedRestored:           result.resolvedRestored,
          resolvedJealousInheritance: result.resolvedJealousInheritance,
          threatCounts:               result.threatCounts,
          // outgoing EA/Peon stored for delivery next round
          outgoingEA:                 result.outgoingEA,
          outgoingPeon:               result.outgoingPeon,
        },
      };
    }

    // ── Next round ────────────────────────────────────────────────────────────

    case 'NEXT_ROUND': {
      // Deliver this round's outgoing EA/Peon as next round's incoming
      const incomingEA   = state.round.outgoingEA
        ? { wasTargeted: state.round.outgoingEA.wasTargeted }
        : null;
      const incomingPeon = state.round.outgoingPeon
        ? { usedPower: state.round.outgoingPeon.usedPower, powerTargetName: state.round.outgoingPeon.powerTargetName }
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
          number:           state.round.number + 1,
          phase:            PHASES.DISCUSSION,
          incomingEA,
          incomingPeon,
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
