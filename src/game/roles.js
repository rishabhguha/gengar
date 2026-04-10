import { FACTIONS, FREQ, TARGET } from './constants.js';

// ── Role definitions ──────────────────────────────────────────────────────────
// powerChargesStart: Infinity = every_round, 1 = once, 2 = twice, 0 = passive
export const ROLE_DEFS = {

  // ── FOUNDING TEAM ────────────────────────────────────────────────────────

  'Minority Co-Founder': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.ONCE,
    powerChargesStart: 1,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Minority Co-Founder. You built this company too.',
    powerDescription: 'Choose 1 other player. That player can never be labelled High Risk through Threat votes for the rest of the game. Does not stop Friendly Competitor.',
    factionReveal: [],
  },

  'EA Who Is In Love': {
    faction: FACTIONS.FOUNDING,
    strength: 'Medium',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: true,
    description: 'You are the EA Who Is In Love. You notice everything.',
    powerDescription: 'Choose 1 player. At the start of next round, learn whether that player was targeted by any power this round. Result may be announced publicly by Gengar.',
    factionReveal: [],
  },

  'IT Guy': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the IT Guy. Nothing works unless you allow it to.',
    powerDescription: 'Choose 1 player. Their role power fails completely this round. Special: if you block Suckerberg, Suckerberg\'s swap is cancelled entirely.',
    factionReveal: [],
  },

  'CFO': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.TWO_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: true,
    delayedResult: false,
    description: 'You are the CFO. You know what the numbers are hiding.',
    powerDescription: 'Choose 2 players. You immediately learn: is at least one of them hostile? (Vulture or Vanilla Model counts as hostile.) Result shown privately on screen.',
    factionReveal: [],
  },

  'Peon': {
    faction: FACTIONS.FOUNDING,
    strength: 'Weak-Medium',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: true,
    description: 'You are the Peon. You watch who everyone else pretends not to be watching.',
    powerDescription: 'Choose 1 player. Next round, you learn: did they use their power? If yes, Gengar announces who they used it on. Result may be public.',
    factionReveal: [],
  },

  'Intern': {
    faction: FACTIONS.FOUNDING,
    strength: 'Weak',
    frequency: FREQ.PASSIVE,
    powerChargesStart: 0,
    targetingRule: TARGET.NONE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Intern. You were shown a role at the start of the evening. It was not your real role.',
    powerDescription: 'Passive. Your actions do nothing. Any information you receive may be false.',
    factionReveal: [],
  },

  'Head HR': {
    faction: FACTIONS.FOUNDING,
    strength: 'Medium',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are Head HR. You have always been very good at making people feel safe.',
    powerDescription: 'Choose 1 player. They require +1 extra Threat vote beyond the normal majority threshold to be labelled High Risk this round.',
    factionReveal: [],
  },

  'Lawyer': {
    faction: FACTIONS.FOUNDING,
    strength: 'Medium-Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.SELF_OR_ACTIVE,
    canTargetSelf: true,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Lawyer. You have read the terms and conditions. All of them.',
    powerDescription: 'Choose 1 player (or yourself). That player cannot be targeted by any hostile power (Vulture or Vanilla Model) this round.',
    factionReveal: [],
  },

  'Chief of Staff': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.TWO_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: true,
    delayedResult: false,
    description: 'You are the Chief of Staff. You have always known who belongs here and who does not.',
    powerDescription: 'Choose 2 players. You immediately learn: are they on the same faction, or different factions? You are never told the exact faction names.',
    factionReveal: [],
  },

  'Manager': {
    faction: FACTIONS.FOUNDING,
    strength: 'Medium',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.SELF_OR_ACTIVE,
    canTargetSelf: true,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Manager. When you tell people their voice matters, it does.',
    powerDescription: 'Choose 1 active player (or yourself). If they cast a valid Threat vote this round, it counts as 2 votes instead of 1.',
    factionReveal: [],
  },

  'Guard': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.ONCE,
    powerChargesStart: 1,
    targetingRule: TARGET.ANY_HR,
    canTargetSelf: false,
    canTargetHR: true,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Guard. You have the only key that opens that door.',
    powerDescription: 'Choose 1 High Risk player. They are restored to full active status: they regain their role power and normal voting rights. Spent once-per-game charges and a spent final Threat vote are not restored.',
    factionReveal: [],
  },

  // ── VULTURES ─────────────────────────────────────────────────────────────

  'Loan Shark': {
    faction: FACTIONS.VULTURES,
    strength: 'Medium-Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Loan Shark. Debts are collected at the worst possible moments.',
    powerDescription: 'Choose 1 player. If that player becomes High Risk this round (by any means), they also lose their one final Threat vote.',
    factionReveal: [],
    isHostile: true,
  },

  'Friendly Competitor': {
    faction: FACTIONS.VULTURES,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Friendly Competitor. You know exactly who is in the room with you.',
    powerDescription: 'Choose 1 player. They are immediately labelled High Risk this round, regardless of Threat count. Their submitted power for this round still resolves. Bypasses Minority Co-Founder protection. Blocked by Lawyer.',
    factionReveal: ['all_vultures'],
    isHostile: true,
  },

  'Consultant': {
    faction: FACTIONS.VULTURES,
    strength: 'Medium',
    frequency: FREQ.ONCE,  // once/game false register
    powerChargesStart: 1,
    targetingRule: TARGET.NONE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Consultant. You have always been very good at appearing to belong.',
    powerDescription: 'Passive. The first time any information role checks you, you register as Founding Team. After that, you appear as your true faction.',
    factionReveal: [],
    isHostile: true,
  },

  'Media': {
    faction: FACTIONS.VULTURES,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are Media. The narrative is yours.',
    powerDescription: 'Choose 1 player. After all Threat votes are counted, add +1 Threat to that player\'s total. Fails if you are blocked or if the target is Lawyer-shielded.',
    factionReveal: [],
    isHostile: true,
  },

  'Jealous Chief of Staff': {
    faction: FACTIONS.VULTURES,
    strength: 'Medium-Strong',
    frequency: FREQ.PASSIVE,
    powerChargesStart: 0,
    targetingRule: TARGET.NONE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Jealous Chief of Staff. You have been watching. You have been waiting.',
    powerDescription: 'Passive. Whenever any Vulture becomes High Risk, you inherit their role power from the next round onward. If Friendly Competitor is ever lost, you become the new Friendly Competitor regardless of any previously inherited role.',
    factionReveal: [],
    isHostile: true,
  },

  // ── VANILLA MODELS ────────────────────────────────────────────────────────

  'Zaltman': {
    faction: FACTIONS.VANILLA,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.ANY_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are Zaltman. You prefer that things remain unresolved.',
    powerDescription: 'Choose 1 player. If they receive any Threat votes this round, reduce their final Threat count by 1 (minimum 0).',
    factionReveal: ['suckerberg'],
    isHostile: true,
  },

  'Suckerberg': {
    faction: FACTIONS.VANILLA,
    strength: 'Strong',
    frequency: FREQ.TWICE,
    powerChargesStart: 2,
    targetingRule: TARGET.TWO_ACTIVE,
    canTargetSelf: false,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are Suckerberg. You find that the most elegant solution is usually the most chaotic one.',
    powerDescription: 'Choose 2 players. Their power targets are swapped this round. If one has no valid target, only the valid portion applies. Fails completely if blocked by IT Guy.',
    factionReveal: ['zaltman'],
    isHostile: true,
  },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

export function getRoleDef(role) {
  return ROLE_DEFS[role] ?? null;
}

export function isHostileRole(role) {
  return !!ROLE_DEFS[role]?.isHostile;
}

export function initialCharges(role) {
  const def = ROLE_DEFS[role];
  if (!def) return 0;
  switch (def.frequency) {
    case FREQ.EVERY_ROUND: return Infinity;
    case FREQ.ONCE:        return 1;
    case FREQ.TWICE:       return 2;
    case FREQ.PASSIVE:     return 0;
    default:               return 0;
  }
}

// Returns true if this player can currently use their power
export function canUsePower(player) {
  const def = getRoleDef(player.role);
  if (!def || def.frequency === FREQ.PASSIVE) return false;
  if (player.isHighRisk) return false;
  if (player.powerCharges <= 0) return false;
  // Jealous CoS: can use inherited role if set
  return true;
}

// Returns the effective role key for power use (Jealous CoS may hold another role)
export function effectiveRole(player, jealousCoSHeldRole) {
  if (player.role === 'Jealous Chief of Staff' && jealousCoSHeldRole) {
    return jealousCoSHeldRole;
  }
  return player.role;
}

// Get the effective targeting rule for a player (accounting for Jealous CoS inheritance)
export function effectiveTargetingRule(player, jealousCoSHeldRole) {
  const role = effectiveRole(player, jealousCoSHeldRole);
  return getRoleDef(role)?.targetingRule ?? TARGET.NONE;
}

// Faction knowledge revealed to a player at game start
// Returns array of player IDs that this player knows the faction of
export function getStartingFactionKnowledge(player, allPlayers) {
  const def = getRoleDef(player.role);
  if (!def) return [];

  const knowledge = [];

  def.factionReveal.forEach(rule => {
    if (rule === 'all_vultures') {
      allPlayers.forEach(p => {
        if (p.faction === 'Vultures' && p.id !== player.id) knowledge.push(p.id);
      });
    } else if (rule === 'suckerberg') {
      const suck = allPlayers.find(p => p.role === 'Suckerberg');
      if (suck) knowledge.push(suck.id);
    } else if (rule === 'zaltman') {
      const z = allPlayers.find(p => p.role === 'Zaltman');
      if (z) knowledge.push(z.id);
    }
  });

  return knowledge;
}
