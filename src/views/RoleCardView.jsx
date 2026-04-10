import { useGame } from '../context/GameContext.jsx';
import { ROLE_DEFS } from '../game/roles.js';
import { FACTION_COLOR } from '../game/constants.js';
import FactionBadge from '../components/FactionBadge.jsx';

export default function RoleCardView() {
  const { state, dispatch } = useGame();
  const player = state.players[state.round.revealIndex];
  if (!player) return null;

  const isIntern = player.role === 'Intern';
  // Intern is shown their false role; everyone else sees their real role
  const displayRole = isIntern ? (player.shownRole ?? 'Intern') : player.role;
  const def = ROLE_DEFS[displayRole] ?? ROLE_DEFS[player.role];
  if (!def) return null;

  const isLast    = state.round.revealIndex === state.players.length - 1;
  const roleColor = FACTION_COLOR[def.faction] ?? '#888';

  // Faction knowledge for this player
  const knownPlayers = (player.startingFactionKnowledge ?? [])
    .map(id => state.players.find(p => p.id === id))
    .filter(Boolean);

  return (
    <div className="view" style={{ justifyContent: 'flex-start', paddingTop: 32 }}>
      <div className="role-card">
        <FactionBadge faction={def.faction} />

        <div className="role-name" style={{ color: roleColor }}>
          {displayRole}
        </div>

        <p className="role-description">{def.description}</p>

        {def.powerDescription && (
          <div className="power-box">
            <div className="power-label">
              Your Power
              {def.frequency === 'once'  ? ' (Once per game)' :
               def.frequency === 'twice' ? ' (Twice per game)' :
               def.frequency === 'passive' ? ' (Passive)' : ' (Each round)'}
            </div>
            <p>{def.powerDescription}</p>
          </div>
        )}

        {knownPlayers.length > 0 && (
          <div className="power-box" style={{ marginTop: 8, borderColor: roleColor }}>
            <div className="power-label">You know:</div>
            {knownPlayers.map(kp => (
              <p key={kp.id} style={{ margin: '2px 0' }}>
                <strong>{kp.name}</strong>
                {' '}— <span style={{ color: FACTION_COLOR[kp.faction] }}>{kp.faction}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <p className="info-text" style={{ marginTop: 16, textAlign: 'center' }}>
        Remember your role. Hand the device back.
      </p>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'NEXT_REVEAL' })}>
          {isLast ? 'All done — Begin Game' : 'Got it — pass the device'}
        </button>
      </div>
    </div>
  );
}
