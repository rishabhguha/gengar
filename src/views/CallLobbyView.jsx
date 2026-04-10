import { useEffect } from 'react';
import { useGame, getCurrentCallPlayer } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import ScoreBoard from '../components/ScoreBoard.jsx';
import { callPlayer, BEGIN_SUBMISSIONS } from '../game/gengar.js';

export default function CallLobbyView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const player   = getCurrentCallPlayer(state);
  const position = state.round.callIndex + 1;
  const total    = state.round.callOrder.length;

  useEffect(() => {
    if (!player) return;
    const line = position === 1
      ? BEGIN_SUBMISSIONS + ' ' + callPlayer(player.name)
      : callPlayer(player.name);
    speak(line);
  }, [player?.id]);

  if (!player) return null;

  return (
    <div className="view">
      <div className="round-badge">Round {state.round.number} · Call {position} of {total}</div>

      <div style={{ textAlign: 'center', margin: '32px 0' }}>
        <p style={{ color: 'var(--text-dim)', marginBottom: 8 }}>Now up:</p>
        <div className="big-player-name">{player.name}</div>
        <p className="info-text" style={{ marginTop: 8 }}>
          {player.name}, take the device.<br />
          Press Ready when no one can see the screen.
        </p>
      </div>

      <ScoreBoard />

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'CALL_READY' })}>
          Ready
        </button>
      </div>
    </div>
  );
}
