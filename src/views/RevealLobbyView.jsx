import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { callPlayer } from '../game/gengar.js';

export default function RevealLobbyView() {
  const { state, dispatch } = useGame();
  const { speak, cancelCurrent } = useVoiceContext();

  const player   = state.players[state.round.revealIndex];
  const current  = state.round.revealIndex + 1;
  const total    = state.players.length;

  useEffect(() => {
    if (player) speak(callPlayer(player.name));
    return () => cancelCurrent();
  }, [player?.id]);

  if (!player) return null;

  return (
    <div className="view" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="round-badge">Role Reveal · {current} of {total}</div>

      <div style={{ fontSize: '3rem', margin: '32px 0 8px' }}>👤</div>

      <p style={{ color: 'var(--text-dim)', marginBottom: 8 }}>Next up</p>
      <div className="big-player-name">{player.name}</div>

      <p className="info-text" style={{ marginTop: 12 }}>
        {player.name}, come to the screen.<br />
        Do not show anyone.
      </p>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'SHOW_ROLE_CARD' })}>
          Show My Role
        </button>
      </div>
    </div>
  );
}
