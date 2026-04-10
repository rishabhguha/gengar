import { FACTIONS, FREQ } from './constants.js';
import { ROLE_DEFS, initialCharges, getStartingFactionKnowledge } from './roles.js';

// ── Role sets per player count ──────────────────────────────────────────────
// inPlay: exact roles dealt this game
// publicRosterExtras: additional roles shown on public board (bluff space)
// finalStateThreshold: active-player count that triggers Final Vote early

export const ROLE_SETS = {
  9: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Head HR', 'Guard',
      'Friendly Competitor', 'Media',
      'Zaltman',
    ],
    publicRosterExtras: ['Chief of Staff', 'Lawyer'],
    finalStateThreshold: 3,
  },
  10: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Head HR', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant',
      'Zaltman',
    ],
    publicRosterExtras: ['Chief of Staff', 'Lawyer'],
    finalStateThreshold: 3,
  },
  11: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Head HR', 'Lawyer', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant',
      'Zaltman',
    ],
    publicRosterExtras: ['Chief of Staff'],
    finalStateThreshold: 3,
  },
  12: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Head HR', 'Lawyer', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant',
      'Zaltman',
    ],
    publicRosterExtras: ['Chief of Staff'],
    finalStateThreshold: 3,
  },
  13: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Head HR', 'Lawyer', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant',
      'Zaltman', 'Suckerberg',
    ],
    publicRosterExtras: ['Chief of Staff'],
    finalStateThreshold: 5,
  },
  14: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Head HR',
      'Lawyer', 'Chief of Staff', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant',
      'Zaltman', 'Suckerberg',
    ],
    publicRosterExtras: ['Manager'],
    finalStateThreshold: 5,
  },
  15: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Head HR',
      'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman',
    ],
    publicRosterExtras: ['Suckerberg'],
    finalStateThreshold: 5,
  },
  16: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Intern',
      'Head HR', 'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman',
    ],
    publicRosterExtras: ['Suckerberg'],
    finalStateThreshold: 5,
  },
  17: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Intern',
      'Head HR', 'Lawyer', 'Chief of Staff', 'Manager', 'Guard',
      'Friendly Competitor', 'Media', 'Consultant', 'Jealous Chief of Staff',
      'Zaltman', 'Suckerberg',
    ],
    publicRosterExtras: [],
    finalStateThreshold: 5,
  },
  18: {
    inPlay: [
      'Minority Co-Founder', 'EA Who Is In Love', 'IT Guy', 'CFO', 'Peon', 'Intern',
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
      permanentlyProtected: false,   // set by Minority Co-Founder power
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
