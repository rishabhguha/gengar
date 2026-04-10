import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { FACTIONS, FACTION_COLOR } from '../game/constants.js';
import FactionBadge from '../components/FactionBadge.jsx';
import { CLOSING_SPEECH } from '../game/gengar.js';

export default function GameOverView() {
  const { state, dispatch } = useGame();
  const { speak, clearCache } = useVoiceContext();

  const { players, winResult } = state;
  const winner = winResult?.winner;
  const winnerColor = winner ? FACTION_COLOR[winner] : '#888';

  useEffect(() => {
    speak(CLOSING_SPEECH);
    return () => clearCache();
  }, []);

  return (
    <div className="view">
      <div className="round-badge">Game Over</div>

      {winner && (
        <div style={{ textAlign: 'center', margin: '24px 0' }}>
          <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Winner</p>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: winnerColor, marginTop: 4 }}>
            {winner}
          </div>
          {winResult?.details && (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginTop: 8 }}>
              {winResult.details.foundingCount}F · {winResult.details.vultureCount}V · {winResult.details.vanillaCount}VM at final state
            </p>
          )}
        </div>
      )}

      <div className="results-section">
        <h3 style={{ marginBottom: 12 }}>All Roles Revealed</h3>
        <table className="final-roles-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Role</th>
              <th>Faction</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {players.map(p => (
              <tr key={p.id} className={p.isHighRisk ? 'hr-row' : ''}>
                <td>{p.name}</td>
                <td style={{ color: FACTION_COLOR[p.faction], fontWeight: 600 }}>{p.role}</td>
                <td><FactionBadge faction={p.faction} size="sm" /></td>
                <td style={{ fontSize: '0.82rem' }}>
                  {p.isHighRisk
                    ? <span style={{ color: 'var(--accent-amber)' }}>High Risk</span>
                    : <span style={{ color: 'var(--accent-green)' }}>Active</span>
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'RESET_GAME' })}>
          Play Again
        </button>
      </div>
    </div>
  );
}
