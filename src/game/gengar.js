// ── Gengar Announcement Pack ───────────────────────────────────────────────
// Gengar speaks like a perfectly trained English butler who has long since
// lost faith in human judgment, but not in the value of presentation.

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Static long-form speeches ──────────────────────────────────────────────

export const OPENING_SPEECH = `Good evening. I do hope you've been having a lovely one.

I know many of you gathered here for the founder, so it is with deep regret that I must inform you: the founder is offline. But do take comfort — you are in very good hands.

I am Gengar, your host for the evening.

Given the circumstances, I understand this may affect the mood. Even so, the decision scheduled for midnight will proceed as planned. Fortunately or unfortunately — these things do depend on one's intentions — the people left in this room at midnight will decide what happens next.

Until then, I would advise restraint, or at the very least the performance of it. Some among you are here to protect what exists. Some intend to profit from the vacuum. And some simply enjoy watching the world burn in the name of efficiency. Vanilla Models, I am of course referring to you.

It may interest you to know that between now and midnight, some of you may lose access, influence, or your place in the room entirely.

Do try to remain standing. It lends dignity to the evening.`;

export const RULES_SPEECH = `Now then.

You each have a role to play tonight, and with it, a certain power. Gengar appreciates that one does not get to choose the family one is born into. Still, one is expected to live with it gracefully.

As for fairness, Gengar has always had a soft spot for equality. A deeply controlled, highly supervised form of it, naturally. So, at the end of every hour, Gengar will ask whether someone in the room has become a threat.

If enough of you feel strongly — or strongly enough for this room — that person will be removed from influence. Their power will be stripped. Their say will be reduced. Their dignity, regrettably, may not survive the process.

Use your powers carefully. Build trust if you can. Perform it if you must. By midnight, only those still holding ground in this room will help decide what happens next.

Do keep up.`;

export const PRE_FINAL_VOTE = `Midnight.

Against better instinct and worse evidence, the decision must now be made. The room has thinned, the masks have slipped, and what remains of the company now rests with those of you still standing.

Cast carefully. This is, after all, the part history prefers to misremember.`;

export const WIN_FOUNDING_TEAM = `How touching.

Against pressure, appetite, and very modern stupidity, the company remains in the hands of its own. The Founding Team has the majority. The decision stands.`;

export const WIN_VULTURES = `Well. That is that.

The room has chosen hunger over heritage. The Vultures hold the majority, and the company will now proceed accordingly. One hesitates to say "forward."`;

export const WIN_VANILLA = `And there it is.

No side could govern. No side could finish the thing cleanly. A deadlock, in other words — exactly the sort of opening a machine might admire.

The Vanilla Models win.`;

export const CLOSING_SPEECH = `Thank you for your participation.

Some of you protected something. Some of you destroyed something. Most of you, one imagines, did a little of both. In any case, the evening has reached its conclusion, and the company now belongs to the people — or systems — who managed to outlast the others.

Gengar has enjoyed hosting you. That need not be taken as approval.`;

// ── Short repeated lines ────────────────────────────────────────────────────

const CALL_PLAYER_LINES = [
  '{Name}. You are up.',
  '{Name}. Step forward.',
  '{Name}. The room is waiting.',
  '{Name}. Do try to be useful.',
  '{Name}. Your turn.',
  '{Name}. Gengar is listening.',
];

const CALL_PLAYER_SHORT = [
  '{Name}.',
  '{Name}, forward.',
  '{Name}, now.',
];

const BEFORE_THREAT_LINES = [
  'Name your threat.',
  'Who troubles you?',
  'Who, in your view, is becoming a problem?',
  'Whom do you distrust enough to say so publicly?',
];

const THREAT_ACKNOWLEDGED_LINES = [
  'Noted.',
  'Duly noted.',
  'A bold little concern.',
  'How direct.',
  'The room has heard you.',
  'A useful accusation. Perhaps.',
];

const THREAT_ACKNOWLEDGED_SHORT = ['Noted.', 'Recorded.', 'Heard.'];

const BEFORE_POWER_LINES = [
  'And now, your private little move.',
  'Your power, if you please.',
  'Now for the part you hoped no one would see.',
  'Choose carefully. Subtlety still has value.',
  'Your private instruction, if any.',
];

const CONFIRMATION_LINES = [
  'Very good. Next.',
  'Charming. Next.',
  'How efficient. Next.',
  'That will do. Next.',
  'Recorded. Moving on.',
];

const CONFIRMATION_SHORT = ['Next.', 'Proceed.', 'Moving on.'];

const CALCULATION_FILLER_LINES = [
  'Do give Gengar a moment. Even collapse benefits from proper accounting.',
  'One moment. Gengar is doing what the founder, regrettably, is not.',
  'A brief pause. Ruin, like most things, must be processed correctly.',
  'Gengar is calculating. Do try not to worsen matters in the meantime.',
  'One small moment. Even chaos deserves orderly paperwork.',
  'How thrilling. Arithmetic.',
];

// ── Exported picker functions ───────────────────────────────────────────────

export function callPlayer(name, short = false) {
  const line = pick(short ? CALL_PLAYER_SHORT : CALL_PLAYER_LINES);
  return line.replace('{Name}', name);
}

export function beforeThreat() {
  return pick(BEFORE_THREAT_LINES);
}

export function threatAcknowledged(short = false) {
  return pick(short ? THREAT_ACKNOWLEDGED_SHORT : THREAT_ACKNOWLEDGED_LINES);
}

export function beforePower() {
  return pick(BEFORE_POWER_LINES);
}

export function confirmation(short = false) {
  return pick(short ? CONFIRMATION_SHORT : CONFIRMATION_LINES);
}

export function calculationFiller() {
  return pick(CALCULATION_FILLER_LINES);
}

// ── Round start ─────────────────────────────────────────────────────────────

export function roundStart(roundNumber, timeMinutes) {
  const lines = [
    `Round ${roundNumber}. I do hope we are all settling into the decline with some grace. You have ${timeMinutes} minutes.`,
    `Round ${roundNumber}. You have ${timeMinutes} minutes. Try not to waste them.`,
  ];
  return pick(lines);
}

export function roundStartWithMessages(roundNumber, timeMinutes, eaMsg) {
  let text = `Round ${roundNumber}. Before we resume the damage, a message.`;
  if (eaMsg) text += ` ${eaMsg}`;
  text += ` You have ${timeMinutes} minutes. Do try to make something of yourselves.`;
  return text;
}

export function roundStartWithPriorEvent(roundNumber, timeMinutes, summary) {
  return `Round ${roundNumber}. A brief reminder of what the room did to itself last time: ${summary}. You have ${timeMinutes} minutes.`;
}

// ── Submission phase ────────────────────────────────────────────────────────

export const BEGIN_SUBMISSIONS =
  'The room is now open for declarations. Gengar will call you one by one. Kindly keep your public fear public, and your private ambitions private.';

export const HR_VOTE_PROMPT =
  'If any High Risk individual wishes to make use of their remaining voice, now would be the time. Anonymous dignity is still dignity.';

export const HR_VOTE_NONE = 'Very well. Silence it is.';

export const HR_VOTE_CAST = 'A final voice has been cast.';

// ── Threat target announcement ──────────────────────────────────────────────

const THREAT_NAMED_LINES = [
  'Ooh. {Name}. {Name}, you have been noted.',
  '{Name}. How direct. The room has heard you.',
  '{Name}. A bold little declaration.',
  '{Name}. Noted. Very public of you.',
  'Ooh. {Name}. Interesting.',
  '{Name}. Careful, careful. But noted.',
];

export function threatNamed(targetName) {
  const line = pick(THREAT_NAMED_LINES);
  return line.replace(/\{Name\}/g, targetName);
}

// ── Delayed messages ────────────────────────────────────────────────────────

export function eaPositive(targetName) {
  return `A message for the EA: yes, on ${targetName}.`;
}
export const EA_NEGATIVE = 'A message for the EA: no.';

// ── End-of-round announcements ──────────────────────────────────────────────

export const NO_HIGH_RISK =
  'How disappointing. No one has been labelled High Risk this round.';

export function highRisk(name) {
  return `The room has spoken. ${name} has been labelled High Risk.`;
}

export function highRiskAndRestore(hrName, restoredName) {
  return `An unusual bit of housekeeping. ${hrName} has been labelled High Risk. ${restoredName} has been restored to active status.`;
}

export function restored(name) {
  return `A small administrative miracle. ${name} has been restored to active status.`;
}

export function loanSharkTrigger(name) {
  return `A small correction to the evening. ${name} will not be granted a final voice.`;
}

export function roundEndStatus(activePlayers, majority) {
  return `You now have ${activePlayers} active players remaining. Majority required: ${majority}.`;
}

export function roundEndNext(nextRound) {
  return `We proceed to Round ${nextRound}.`;
}

export const ROUND_END_FINAL_AHEAD =
  'Do enjoy what remains of the evening. Midnight is no longer theoretical.';

export const FINAL_VOTE_PROMPT =
  'The final decision is now open. Do try to choose a future you can survive.';
