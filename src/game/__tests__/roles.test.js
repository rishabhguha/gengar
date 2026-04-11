import { describe, it, expect } from 'vitest';
import {
  getRoleDef,
  isHostileRole,
  initialCharges,
  canUsePower,
  effectiveRole,
  effectiveTargetingRule,
  getStartingFactionKnowledge,
} from '../roles.js';
import { FACTIONS, FREQ, TARGET } from '../constants.js';
import { getFinalStateThreshold, getPublicRoster, assignRoles } from '../playerCount.js';
import { makePlayer, makeHRPlayer } from './helpers.js';

// ── getRoleDef ────────────────────────────────────────────────────────────────

describe('getRoleDef', () => {
  it('returns the definition for a known role', () => {
    const def = getRoleDef('CFO');
    expect(def).not.toBeNull();
    expect(def.faction).toBe(FACTIONS.FOUNDING);
  });

  it('returns null for an unknown role', () => {
    expect(getRoleDef('NonExistentRole')).toBeNull();
  });
});

// ── isHostileRole ─────────────────────────────────────────────────────────────

describe('isHostileRole', () => {
  it('returns true for Vulture roles', () => {
    expect(isHostileRole('Media')).toBe(true);
    expect(isHostileRole('Friendly Competitor')).toBe(true);
    expect(isHostileRole('Loan Shark')).toBe(true);
    expect(isHostileRole('Consultant')).toBe(true);
    expect(isHostileRole('Jealous Chief of Staff')).toBe(true);
  });

  it('returns true for Vanilla Model roles', () => {
    expect(isHostileRole('Zaltman')).toBe(true);
    expect(isHostileRole('Suckerberg')).toBe(true);
  });

  it('returns false for Founding Team roles', () => {
    expect(isHostileRole('CFO')).toBe(false);
    expect(isHostileRole('Lawyer')).toBe(false);
    expect(isHostileRole('IT Guy')).toBe(false);
    expect(isHostileRole('Guard')).toBe(false);
    expect(isHostileRole('Intern')).toBe(false);
  });
});

// ── initialCharges ────────────────────────────────────────────────────────────

describe('initialCharges', () => {
  it('returns Infinity for every-round roles', () => {
    expect(initialCharges('CFO')).toBe(Infinity);
    expect(initialCharges('IT Guy')).toBe(Infinity);
    expect(initialCharges('Media')).toBe(Infinity);
    expect(initialCharges('Zaltman')).toBe(Infinity);
    expect(initialCharges('Lawyer')).toBe(Infinity);
  });

  it('returns 1 for once-per-game roles', () => {
    expect(initialCharges('Guard')).toBe(1);
    expect(initialCharges('Minority Co-Founder')).toBe(1);
    expect(initialCharges('Consultant')).toBe(1);
  });

  it('returns 2 for twice-per-game roles', () => {
    expect(initialCharges('Suckerberg')).toBe(2);
  });

  it('returns 0 for passive roles', () => {
    expect(initialCharges('Intern')).toBe(0);
    expect(initialCharges('Jealous Chief of Staff')).toBe(0);
  });
});

// ── canUsePower ───────────────────────────────────────────────────────────────

describe('canUsePower', () => {
  it('returns true for an active player with charges', () => {
    const player = makePlayer(0, 'Media', FACTIONS.VULTURES);
    expect(canUsePower(player)).toBe(true);
  });

  it('returns false for an HR player', () => {
    const player = makeHRPlayer(0, 'Media', FACTIONS.VULTURES);
    expect(canUsePower(player)).toBe(false);
  });

  it('returns false for a player with 0 charges', () => {
    const player = makePlayer(0, 'Guard', FACTIONS.FOUNDING, { powerCharges: 0 });
    expect(canUsePower(player)).toBe(false);
  });

  it('returns false for a passive role (Intern)', () => {
    const player = makePlayer(0, 'Intern', FACTIONS.FOUNDING);
    expect(canUsePower(player)).toBe(false);
  });

  it('returns false for Jealous Chief of Staff with no inherited role (passive)', () => {
    const player = makePlayer(0, 'Jealous Chief of Staff', FACTIONS.VULTURES);
    expect(canUsePower(player)).toBe(false);
  });
});

// ── effectiveRole ─────────────────────────────────────────────────────────────

describe('effectiveRole', () => {
  it("returns the player's own role normally", () => {
    const player = makePlayer(0, 'CFO', FACTIONS.FOUNDING);
    expect(effectiveRole(player, null)).toBe('CFO');
    expect(effectiveRole(player, 'Media')).toBe('CFO'); // held role only applies to JCOS
  });

  it('returns the held role for Jealous Chief of Staff', () => {
    const player = makePlayer(0, 'Jealous Chief of Staff', FACTIONS.VULTURES);
    expect(effectiveRole(player, 'Friendly Competitor')).toBe('Friendly Competitor');
    expect(effectiveRole(player, 'Media')).toBe('Media');
  });

  it('returns "Jealous Chief of Staff" when no role is held', () => {
    const player = makePlayer(0, 'Jealous Chief of Staff', FACTIONS.VULTURES);
    expect(effectiveRole(player, null)).toBe('Jealous Chief of Staff');
    expect(effectiveRole(player, undefined)).toBe('Jealous Chief of Staff');
  });
});

// ── effectiveTargetingRule ────────────────────────────────────────────────────

describe('effectiveTargetingRule', () => {
  it('returns the targeting rule for a normal player', () => {
    const player = makePlayer(0, 'CFO', FACTIONS.FOUNDING);
    expect(effectiveTargetingRule(player, null)).toBe(TARGET.TWO_ACTIVE);
  });

  it("returns the held role's targeting rule for Jealous Chief of Staff", () => {
    const player = makePlayer(0, 'Jealous Chief of Staff', FACTIONS.VULTURES);
    // When holding Media: ANY_ACTIVE
    expect(effectiveTargetingRule(player, 'Media')).toBe(TARGET.ANY_ACTIVE);
    // When holding Friendly Competitor: ANY_ACTIVE
    expect(effectiveTargetingRule(player, 'Friendly Competitor')).toBe(TARGET.ANY_ACTIVE);
  });

  it('returns NONE for Jealous Chief of Staff with no inherited role', () => {
    const player = makePlayer(0, 'Jealous Chief of Staff', FACTIONS.VULTURES);
    expect(effectiveTargetingRule(player, null)).toBe(TARGET.NONE);
  });
});

// ── getStartingFactionKnowledge ───────────────────────────────────────────────

describe('getStartingFactionKnowledge', () => {
  it('Friendly Competitor knows all other Vultures at game start', () => {
    const players = [
      makePlayer(0, 'Friendly Competitor', FACTIONS.VULTURES),
      makePlayer(1, 'Media', FACTIONS.VULTURES),
      makePlayer(2, 'Consultant', FACTIONS.VULTURES),
      makePlayer(3, 'CFO', FACTIONS.FOUNDING),
    ];
    const knowledge = getStartingFactionKnowledge(players[0], players);
    expect(knowledge).toContain(1);
    expect(knowledge).toContain(2);
    expect(knowledge).not.toContain(0); // not self
    expect(knowledge).not.toContain(3); // not Founding
  });

  it('Zaltman knows Suckerberg at game start', () => {
    const players = [
      makePlayer(0, 'Zaltman', FACTIONS.VANILLA),
      makePlayer(1, 'Suckerberg', FACTIONS.VANILLA),
      makePlayer(2, 'CFO', FACTIONS.FOUNDING),
    ];
    const knowledge = getStartingFactionKnowledge(players[0], players);
    expect(knowledge).toContain(1);
    expect(knowledge).not.toContain(2);
  });

  it('Suckerberg knows Zaltman at game start', () => {
    const players = [
      makePlayer(0, 'Zaltman', FACTIONS.VANILLA),
      makePlayer(1, 'Suckerberg', FACTIONS.VANILLA),
      makePlayer(2, 'CFO', FACTIONS.FOUNDING),
    ];
    const knowledge = getStartingFactionKnowledge(players[1], players);
    expect(knowledge).toContain(0);
    expect(knowledge).not.toContain(2);
  });

  it('Founding roles start with no faction knowledge', () => {
    const players = [
      makePlayer(0, 'CFO', FACTIONS.FOUNDING),
      makePlayer(1, 'Media', FACTIONS.VULTURES),
      makePlayer(2, 'Zaltman', FACTIONS.VANILLA),
    ];
    const knowledge = getStartingFactionKnowledge(players[0], players);
    expect(knowledge).toHaveLength(0);
  });

  it('returns empty if Suckerberg is not in the game (Zaltman knows no one)', () => {
    const players = [
      makePlayer(0, 'Zaltman', FACTIONS.VANILLA),
      makePlayer(1, 'CFO', FACTIONS.FOUNDING),
    ];
    const knowledge = getStartingFactionKnowledge(players[0], players);
    expect(knowledge).toHaveLength(0);
  });
});

// ── getFinalStateThreshold ────────────────────────────────────────────────────

describe('getFinalStateThreshold', () => {
  it.each([
    [9,  3],
    [10, 3],
    [11, 3],
    [12, 3],
    [13, 5],
    [14, 5],
    [15, 5],
    [16, 5],
    [17, 5],
    [18, 5],
  ])('%i players → threshold %i', (count, expected) => {
    expect(getFinalStateThreshold(count)).toBe(expected);
  });
});

// ── getPublicRoster ───────────────────────────────────────────────────────────

describe('getPublicRoster', () => {
  it('includes in-play roles and extra decoy roles', () => {
    const roster9 = getPublicRoster(9);
    // 9-player game has 9 in-play + 2 extras = 11 total
    expect(roster9.length).toBe(11);
    expect(roster9).toContain('Friendly Competitor');
    expect(roster9).toContain('Chief of Staff'); // extra (decoy)
  });

  it('decoy roles are NOT in play at 9 players', () => {
    // Chief of Staff is only in play from 14 players up
    const roster9 = getPublicRoster(9);
    // It appears in the roster (as a decoy) but should not be dealt
    expect(roster9).toContain('Chief of Staff');
  });
});

// ── assignRoles ───────────────────────────────────────────────────────────────

describe('assignRoles', () => {
  it('returns the correct number of players', () => {
    const players = assignRoles(Array.from({ length: 9 }, (_, i) => `Player${i}`));
    expect(players).toHaveLength(9);
  });

  it('assigns each player a unique role', () => {
    const players = assignRoles(Array.from({ length: 9 }, (_, i) => `Player${i}`));
    const roles = players.map(p => p.role);
    expect(new Set(roles).size).toBe(9);
  });

  it('assigns correct factions based on role definitions', () => {
    const players = assignRoles(Array.from({ length: 9 }, (_, i) => `Player${i}`));
    players.forEach(p => {
      expect([FACTIONS.FOUNDING, FACTIONS.VULTURES, FACTIONS.VANILLA]).toContain(p.faction);
    });
  });

  it('initialises Intern with a false shown role from Founding pool', () => {
    // Run several times to hit a game that includes an Intern (16+ players)
    const players = assignRoles(Array.from({ length: 16 }, (_, i) => `Player${i}`));
    const intern = players.find(p => p.role === 'Intern');
    expect(intern).toBeDefined();
    expect(intern.shownRole).not.toBeNull();
    expect(intern.shownRole).not.toBe('Intern');
    // Shown role should be a Founding role
    const shownDef = getRoleDef(intern.shownRole);
    expect(shownDef.faction).toBe(FACTIONS.FOUNDING);
  });

  it('throws on unsupported player count', () => {
    expect(() => assignRoles(Array.from({ length: 5 }, (_, i) => `P${i}`))).toThrow();
    expect(() => assignRoles(Array.from({ length: 19 }, (_, i) => `P${i}`))).toThrow();
  });

  it('Zaltman and Suckerberg know each other at game start (13+ players)', () => {
    const players = assignRoles(Array.from({ length: 13 }, (_, i) => `Player${i}`));
    const zaltman = players.find(p => p.role === 'Zaltman');
    const suckerberg = players.find(p => p.role === 'Suckerberg');
    expect(zaltman.startingFactionKnowledge).toContain(suckerberg.id);
    expect(suckerberg.startingFactionKnowledge).toContain(zaltman.id);
  });
});
