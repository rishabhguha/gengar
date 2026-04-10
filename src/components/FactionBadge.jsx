import { FACTION_COLOR } from '../game/constants.js';

export default function FactionBadge({ faction, size = 'md' }) {
  const color = FACTION_COLOR[faction] ?? '#888';
  return (
    <span
      className={`faction-badge faction-badge--${size}`}
      style={{ '--badge-color': color }}
    >
      {faction}
    </span>
  );
}
