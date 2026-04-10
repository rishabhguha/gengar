// PlayerCard — used in VotingActionView as a target card
// Props:
//   player        — the target player object
//   canVote       — boolean (always true in current design)
//   canUsePower   — boolean (current voter has a power to use)
//   powerLabel    — label for the power button (e.g. "Protect", "Kill", "Investigate")
//   isVoteSelected  — boolean
//   isPowerSelected — boolean
//   onVote        — () => void
//   onPower       — () => void

export default function PlayerCard({
  player,
  canUsePower,
  powerLabel,
  isVoteSelected,
  isPowerSelected,
  onVote,
  onPower,
}) {
  const cls = [
    'player-target-card',
    isVoteSelected && isPowerSelected ? 'selected-both'
      : isVoteSelected ? 'selected-vote'
      : isPowerSelected ? 'selected-power'
      : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <div className="player-name">{player.name}</div>
      <div className="action-btns">
        <button
          className={`btn-vote ${isVoteSelected ? 'active' : ''}`}
          onClick={onVote}
          type="button"
        >
          {isVoteSelected ? '✓ Voted' : 'Vote Out'}
        </button>
        {canUsePower && (
          <button
            className={`btn-power ${isPowerSelected ? 'active' : ''}`}
            onClick={onPower}
            type="button"
          >
            {isPowerSelected ? `✓ ${powerLabel}` : powerLabel}
          </button>
        )}
      </div>
    </div>
  );
}
