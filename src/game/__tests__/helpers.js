// Shared test helpers — player factories and default game state.
// Not a test file itself; imported by the actual test suites.

import { FACTIONS } from '../constants.js';
import { initialCharges } from '../roles.js';

export const DEFAULT_STATE = {
  permanentlyProtectedId: null,
  jealousCoSHeldRole: null,
};

/**
 * Create a minimal player object.
 * powerCharges defaults to the role's starting charges from initialCharges().
 */
export function makePlayer(id, role, faction = FACTIONS.FOUNDING, overrides = {}) {
  return {
    id,
    name: `P${id}`,
    role,
    faction,
    isHighRisk: false,
    powerCharges: initialCharges(role),
    hasFinalThreatVote: false,
    finalThreatVoteUsed: false,
    consultantFalseRegUsed: false,
    permanentlyProtected: false,
    shownRole: null,
    startingFactionKnowledge: [],
    ...overrides,
  };
}

/** Make a High-Risk player (powerCharges forced to 0, hasFinalThreatVote set). */
export function makeHRPlayer(id, role, faction = FACTIONS.FOUNDING, overrides = {}) {
  return makePlayer(id, role, faction, {
    isHighRisk: true,
    powerCharges: 0,
    hasFinalThreatVote: true,
    ...overrides,
  });
}

/**
 * Build a minimal 4-player active roster with a specific power-user at id=0
 * and three inert fillers (Intern, passive, Founding) at ids 1-3.
 * 4 active players → majorityThreshold = 3.
 */
export function rosterWith(powerPlayer, ...extras) {
  const fillers = [1, 2, 3]
    .slice(0, 3 - extras.length)
    .map(i => makePlayer(i + 1, 'Intern', FACTIONS.FOUNDING));
  return [powerPlayer, ...extras, ...fillers];
}
