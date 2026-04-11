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

const WINNER_KEY = {
  [FACTIONS.FOUNDING]: 'founding',
  [FACTIONS.VULTURES]: 'vultures',
  [FACTIONS.VANILLA]:  'vanilla',
};

export default function FinalVoteView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const { players, winResult } = state;
  const activePlayers = players.filter(p => !p.isHighRisk);

  const ft  = activePlayers.filter(p => p.faction === FACTIONS.FOUNDING).length;
  const vt  = activePlayers.filter(p => p.faction === FACTIONS.VULTURES).length;
  const vm  = activePlayers.filter(p => p.faction === FACTIONS.VANILLA).length;

  // Always resolves — pure tie goes to founding (status quo holds)
  const winner = winResult?.winner ?? (() => {
    if (vm >= 1 && ft === vt) return FACTIONS.VANILLA;
    if (ft > vt + vm)         return FACTIONS.FOUNDING;
    if (vt + vm > ft)         return FACTIONS.VULTURES;
    return FACTIONS.FOUNDING; // exact tie, no vanilla — defending team holds
  })();

  const winnerColor = FACTION_COLOR[winner] ?? 'var(--electric-lilac)';
  const winnerKey   = WINNER_KEY[winner] ?? 'founding';

  useEffect(() => {
    async function announce() {
      await speak(PRE_FINAL_VOTE);
      if (winner) await speak(WIN_TEXT[winner] ?? '');
    }
    announce();
  }, []);

  return (
    <div className="final-vote-view">

      {/* ── Winner banner ── */}
      <div className={`final-winner-banner final-winner-banner--${winnerKey}`}>
        <div className="final-winner-eyebrow">Winner</div>
        <div className="final-winner-name" style={{ color: winnerColor }}>
          {winner}
        </div>
        <div className="final-winner-counts">
          <span style={{ color: FACTION_COLOR[FACTIONS.FOUNDING] }}>{ft}F</span>
          <span className="final-winner-counts__sep"> · </span>
          <span style={{ color: FACTION_COLOR[FACTIONS.VULTURES] }}>{vt}V</span>
          <span className="final-winner-counts__sep"> · </span>
          <span style={{ color: FACTION_COLOR[FACTIONS.VANILLA] }}>{vm}VM</span>
          <span className="final-winner-counts__label"> at midnight</span>
        </div>
      </div>

      {/* ── Active players ── */}
      <div className="final-vote-players">
        <div className="final-vote-players__label">At the table</div>
        <div className="final-vote-players__list">
          {activePlayers.map(p => (
            <div key={p.id} className="final-vote-player-row">
              <span className="final-vote-player-row__name">{p.name}</span>
              <FactionBadge faction={p.faction} size="sm" />
            </div>
          ))}
          {players.filter(p => p.isHighRisk).map(p => (
            <div key={p.id} className="final-vote-player-row final-vote-player-row--hr">
              <span className="final-vote-player-row__name">{p.name}</span>
              <span className="badge badge--hr" style={{ fontSize: '0.58rem' }}>OUT</span>
            </div>
          ))}
        </div>
      </div>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'END_GAME' })}>
          Reveal All Roles →
        </button>
      </div>
    </div>
  );
}
