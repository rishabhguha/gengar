// ── Phases ──────────────────────────────────────────────────────────────────
export const PHASES = {
  SETUP:      'setup',
  INTRO:      'intro',
  REVEAL:     'reveal',
  RULES:      'rules',
  DISCUSSION: 'discussion',
  CALL:       'call',
  HR_VOTE:    'hr_vote',
  RESOLUTION: 'resolution',
  RESULTS:    'results',
  FINAL_VOTE: 'final_vote',
  GAME_OVER:  'game_over',
};

export const REVEAL_SUB = { LOBBY: 'lobby', CARD: 'card' };
export const CALL_SUB = {
  LOBBY: 'lobby',
  THREAT: 'threat',
  POWER: 'power',
  POWER_RESULT: 'power_result',
};
export const HR_SUB = {
  PROMPT: 'prompt',
  SELECTING: 'selecting',
  DONE: 'done',
};

// ── Factions ─────────────────────────────────────────────────────────────────
export const FACTIONS = {
  FOUNDING: 'Founding Team',
  VULTURES: 'Vultures',
  VANILLA: 'Vanilla Models',
};

// ── Power frequencies ────────────────────────────────────────────────────────
export const FREQ = {
  EVERY_ROUND: 'every_round',
  ONCE: 'once',
  TWICE: 'twice',
  PASSIVE: 'passive',
};

// ── Targeting rules ──────────────────────────────────────────────────────────
export const TARGET = {
  ANY_ACTIVE: 'any_active', // any non-HR active player, not self
  SELF_OR_ACTIVE: 'self_or_active', // active players + self (Lawyer, Manager)
  ANY_HR: 'any_hr', // only HR players (Guard)
  TWO_ACTIVE: 'two_active', // pick 2 active non-HR players, not self (CFO, CoS, Suckerberg)
  TWO_ACTIVE_INCL_SELF: 'two_active_incl_self', // Suckerberg can target self? No — keep TWO_ACTIVE
  NONE: 'none', // passive — no target needed (Intern)
};

// ── Game config ───────────────────────────────────────────────────────────────
export const MAX_ROUNDS = 6;
export const DISCUSSION_DURATION = 8 * 60; // seconds

// ── Voice defaults (override these to skip the Setup UI fields) ───────────────
export const DEFAULT_API_KEY =
  'sk_7d35799fbe941806164ba81fe6fdce14d9a62d5023bed62b'; // paste your ElevenLabs API key here
export const DEFAULT_VOICE_ID = 'TxGEqnHWrfWFTfGW9XjX'; // paste a voice ID here, or leave blank to use the dropdown

// ── Voice / localStorage ──────────────────────────────────────────────────────
export const LOCAL_STORAGE_KEYS = {
  API_KEY: 'sd_api_key',
  VOICE_ID: 'sd_voice_id',
  LAST_PLAYERS: 'sd_last_players',
};

export const PRESET_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (calm, female)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi (assertive, female)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (expressive, female)' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (warm, male)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (deep, male)' },
  { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold (harsh, male)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (neutral, male)' },
  { id: 'custom', name: 'Custom Voice ID...' },
];

export const ELEVENLABS_MODEL = 'eleven_multilingual_v2';

// ── Faction colors (used in CSS variables too) ────────────────────────────────
export const FACTION_COLOR = {
  [FACTIONS.FOUNDING]: '#4fc3f7',
  [FACTIONS.VULTURES]: '#e63946',
  [FACTIONS.VANILLA]: '#9d4edd',
};
