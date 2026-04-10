import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { FACTIONS, FACTION_COLOR } from '../game/constants.js';
import FactionBadge from '../components/FactionBadge.jsx';
import { PRE_FINAL_VOTE, WIN_FOUNDING_TEAM, WIN_VULTURES, WIN_VANILLA } from '../game/gengar.js';

const WIN_TEXT = {
  [FACTIONS.FOUNDING]: WIN_FOUNDING_TEAM,
  [FACTIONS.VULTURES]: WIN_VULTURES,
  [FACTIONS.VANILLA]:  WIN_VANILLA,
};

export default function FinalVoteView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const { players, winResult } = state;
  const activePlayers = players.filter(p => !p.isHighRisk);

  const ft  = activePlayers.filter(p => p.faction === FACTIONS.FOUNDING).length;
  const vt  = activePlayers.filter(p => p.faction === FACTIONS.VULTURES).length;
  const vm  = activePlayers.filter(p => p.faction === FACTIONS.VANILLA).length;

  // Compute winner if not already set
  const winner = winResult?.winner ?? (() => {
    if (vm >= 1 && ft === vt) return FACTIONS.VANILLA;
    if (ft > vt + vm)         return FACTIONS.FOUNDING;
    if (vt + vm > ft)         return FACTIONS.VULTURES;
    return null;
  })();

  useEffect(() => {
    async function announce() {
      await speak(PRE_FINAL_VOTE);
      if (winner) await speak(WIN_TEXT[winner] ?? '');
    }
    announce();
  }, []);

  const winnerColor = winner ? FACTION_COLOR[winner] : '#888';

  return (
    <div className="view">
      <div className="round-badge">Midnight</div>

      <div className="card" style={{ textAlign: 'center', marginBottom: 16 }}>
        <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: 8 }}>
          Active players at final state
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 12 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: FACTION_COLOR[FACTIONS.FOUNDING] }}>{ft}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Founding</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: FACTION_COLOR[FACTIONS.VULTURES] }}>{vt}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Vultures</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: FACTION_COLOR[FACTIONS.VANILLA] }}>{vm}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Vanilla</div>
          </div>
        </div>

        {winner && (
          <div style={{ marginTop: 16 }}>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: 4 }}>Winner</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: winnerColor }}>
              {winner}
            </div>
          </div>
        )}
        {!winner && (
          <div style={{ color: 'var(--text-dim)' }}>No winner determined.</div>
        )}
      </div>

      <div style={{ marginTop: 8 }}>
        <p style={{ color: 'var(--text-dim)', fontSize: '0.82rem', marginBottom: 8 }}>Active players</p>
        {activePlayers.map(p => (
          <div key={p.id} style={{
            display: 'flex', justifyContent: 'space-between', padding: '6px 0',
            borderBottom: '1px solid var(--border)',
          }}>
            <span>{p.name}</span>
            <FactionBadge faction={p.faction} size="sm" />
          </div>
        ))}
      </div>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'END_GAME' })}>
          See Full Results →
        </button>
      </div>
    </div>
  );
}
