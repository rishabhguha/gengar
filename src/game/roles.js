import { FACTIONS, FREQ, TARGET } from './constants.js';

// ── Role definitions ──────────────────────────────────────────────────────────
// powerChargesStart: Infinity = every_round, 1 = once, 2 = twice, 0 = passive
export const ROLE_DEFS = {

  // ── FOUNDING TEAM ────────────────────────────────────────────────────────

  'Minority Co-Founder': {
    faction: FACTIONS.FOUNDING,
    strength: 'Strong',
    frequency: FREQ.EVERY_ROUND,
    powerChargesStart: Infinity,
    targetingRule: TARGET.SELF_OR_ACTIVE,
    canTargetSelf: true,
    canTargetHR: false,
    immediateResult: false,
    delayedResult: false,
    description: 'You are the Minority Co-Founder. You built this company too.',
    powerDescription: 'Pick 1 active player, or yourself. If they cast a Threat vote this round, it counts as 2.',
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
    powerDescription: 'Pick 1 player. Next round, Gengar will tell you whether they used their power this round — and if yes, who they used it on.',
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
    powerDescription: 'Pick 1 player. Their role power does nothing this round.',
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
    powerDescription: 'Pick 2 players. You immediately learn: is at least one of them on a hostile team? Yes or No.',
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
    powerDescription: 'Passive. You were shown a role at the start. It was not your real one. Your actions do nothing.',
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
    powerDescription: 'Pick 1 player. They need 1 more Threat vote than usual to become High Risk this round.',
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
    powerDescription: 'Pick 1 player, or yourself. No hostile power can touch them this round.',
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
    powerDescription: 'Pick 2 players. You immediately learn: are they on the same team, or different teams?',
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
    powerDescription: 'Pick 1 active player, or yourself. If they cast a Threat vote this round, it counts as 2.',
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
    powerDescription: 'Pick 1 High Risk player. They return to active status and get their power back.',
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
    powerDescription: 'Pick 1 player. If they become High Risk this round, they also lose their final Threat vote.',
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
    powerDescription: 'Pick 1 player. They are labelled High Risk this round, regardless of vote count.',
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
    powerDescription: 'Passive. The first time an information role checks you, you appear as Founding Team.',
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
    powerDescription: 'Pick 1 player. After all votes are counted, they receive +1 Threat.',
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
    powerDescription: 'Passive. Whenever a Vulture becomes High Risk, you inherit their power from the next round.',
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
    powerDescription: 'Pick 1 player. If they receive any Threat votes this round, their total is reduced by 1.',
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
    powerDescription: 'Pick 2 players. Their power targets are swapped this round.',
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
