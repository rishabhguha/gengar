import { useEffect } from 'react';
import { useGame, getCurrentCallPlayer } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { callPlayer, BEGIN_SUBMISSIONS } from '../game/gengar.js';

export default function CallLobbyView() {
  const { state, dispatch } = useGame();
  const { speak, cancelCurrent } = useVoiceContext();

  const player   = getCurrentCallPlayer(state);
  const position = state.round.callIndex + 1;
  const total    = state.round.callOrder.length;

  useEffect(() => {
    if (!player) return;
    const line = position === 1
      ? BEGIN_SUBMISSIONS + ' ' + callPlayer(player.name)
      : callPlayer(player.name);
    speak(line);
    return () => cancelCurrent();
  }, [player?.id]);

  if (!player) return null;

  return (
    <div className="call-lobby-view">
      <div className="call-lobby-content">
        <p className="call-lobby-counter">{position} of {total}</p>
        <div className="call-lobby-name">{player.name}</div>
        <p className="call-lobby-hint">Come to the screen. Don't show anyone.</p>
        <button
          className="btn-primary call-lobby-btn"
          onClick={() => dispatch({ type: 'CALL_READY' })}
        >
          I can see the screen
        </button>
      </div>
    </div>
  );
}
