import { FACTIONS, FREQ } from './constants.js';
import { ROLE_DEFS, initialCharges, getStartingFactionKnowledge } from './roles.js';

// ── Role sets per player count ──────────────────────────────────────────────
// inPlay: exact roles dealt this game
// publicRosterExtras: additional roles shown on public board (bluff space)
// finalStateThreshold: active-player count that triggers Final Vote early

export const ROLE_SETS = {
  // 9–15: superseding strategy doc (2025)
  // Ladder: EA, IT Guy, CFO, Lawyer, Minority Co-Founder, Intern, FC, Jealous CoS, Suckerberg
  //   +10 Loan Shark  +11 Guard  +12 Head HR  +13 Zaltman  +14 Chief of Staff  +15 Media
  9: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern',
      'Friendly Competitor', 'Jealous Chief of Staff',
      'Suckerberg',
    ],
    publicRosterExtras: ['Guard', 'Head HR'],       // hint: ~11 possible characters
    finalStateThreshold: 3,
  },
  10: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark',
      'Suckerberg',
    ],
    publicRosterExtras: ['Guard', 'Head HR'],       // hint: ~12 possible characters
    finalStateThreshold: 3,
  },
  11: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern', 'Guard',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark',
      'Suckerberg',
    ],
    publicRosterExtras: ['Head HR', 'Chief of Staff'], // hint: ~13 possible characters
    finalStateThreshold: 4,
  },
  12: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern', 'Guard', 'Head HR',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark',
      'Suckerberg',
    ],
    publicRosterExtras: ['Zaltman', 'Chief of Staff', 'Media'], // hint: ~15 possible characters
    finalStateThreshold: 4,
  },
  13: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern', 'Guard', 'Head HR',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark',
      'Suckerberg', 'Zaltman',
    ],
    publicRosterExtras: ['Chief of Staff', 'Media', 'Manager'], // hint: ~16 possible characters
    finalStateThreshold: 5,
  },
  14: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern',
      'Guard', 'Head HR', 'Chief of Staff',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark',
      'Suckerberg', 'Zaltman',
    ],
    publicRosterExtras: ['Media', 'Manager', 'Consultant'], // hint: ~17 possible characters
    finalStateThreshold: 5,
  },
  15: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Lawyer', 'Intern',
      'Guard', 'Head HR', 'Chief of Staff',
      'Friendly Competitor', 'Jealous Chief of Staff', 'Loan Shark', 'Media',
      'Suckerberg', 'Zaltman',
    ],
    publicRosterExtras: ['Loan Shark', 'Consultant', 'Manager'], // hint: ~18 possible characters
    finalStateThreshold: 5,
  },
  16: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Loan Shark', 'Intern',
      'Head HR', 'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman',
    ],
    publicRosterExtras: ['Suckerberg'],
    finalStateThreshold: 5,
  },
  17: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Loan Shark', 'Intern',
      'Head HR', 'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman', 'Suckerberg',
    ],
    publicRosterExtras: [],
    finalStateThreshold: 5,
  },
  18: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Manager', 'Intern',
      'Head HR', 'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Loan Shark', 'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman', 'Suckerberg',
    ],
    publicRosterExtras: [],
    finalStateThreshold: 5,
  },
};

// ── Helpers ────────────────────────────────────────────────────────────────

function fisherYates(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getFinalStateThreshold(playerCount) {
  return ROLE_SETS[playerCount]?.finalStateThreshold ?? 3;
}

export function getPublicRoster(playerCount) {
  const set = ROLE_SETS[playerCount];
  if (!set) return [];
  return [...set.inPlay, ...set.publicRosterExtras];
}

// ── Main assignment function ───────────────────────────────────────────────
// Returns an array of player objects ready for GameContext state.

export function assignRoles(playerNames) {
  const count = playerNames.length;
  const set = ROLE_SETS[count];
  if (!set) throw new Error(`Unsupported player count: ${count}. Must be 9–18.`);

  const shuffledRoles = fisherYates(set.inPlay);

  const players = playerNames.map((name, i) => {
    const role = shuffledRoles[i];
    const def = ROLE_DEFS[role];
    return {
      id: i,
      name,
      role,
      faction: def.faction,
      isHighRisk: false,
      powerCharges: initialCharges(role),
      hasFinalThreatVote: false,
      finalThreatVoteUsed: false,
      consultantFalseRegUsed: false, // tracks once-per-game Consultant false register
      shownRole: null,               // Intern only — false role shown at reveal
      startingFactionKnowledge: [],  // filled in below
    };
  });

  // Compute faction knowledge for each player
  players.forEach(p => {
    p.startingFactionKnowledge = getStartingFactionKnowledge(p, players);
  });

  // Assign Intern's false shown role
  const internPlayer = players.find(p => p.role === 'Intern');
  if (internPlayer) {
    const publicRoster = getPublicRoster(count);
    const foundingPool = publicRoster.filter(r => {
      const def = ROLE_DEFS[r];
      return def && def.faction === FACTIONS.FOUNDING && r !== 'Intern';
    });
    const shuffledPool = fisherYates(foundingPool);
    internPlayer.shownRole = shuffledPool[0] ?? null;
  }

  return players;
}
