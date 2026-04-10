import { useEffect } from 'react';
import { useGame, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { useTimer } from '../hooks/useTimer.js';
import TimerDisplay from '../components/TimerDisplay.jsx';
import ScoreBoard from '../components/ScoreBoard.jsx';
import { DISCUSSION_DURATION } from '../game/constants.js';
import { roundStart, EA_POSITIVE, EA_NEGATIVE, PEON_NEGATIVE, peonPositive } from '../game/gengar.js';

export default function DiscussionView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();
  const { remaining, start, stop } = useTimer();

  const { round } = state;
  const { incomingEA, incomingPeon } = round;
  const threshold = getLiveMajorityThreshold(state);
  const mins = Math.ceil(DISCUSSION_DURATION / 60);

  const eaMsg   = incomingEA   ? (incomingEA.wasTargeted   ? EA_POSITIVE : EA_NEGATIVE)   : null;
  const peonMsg = incomingPeon ? (incomingPeon.usedPower    ? peonPositive(incomingPeon.powerTargetName) : PEON_NEGATIVE) : null;

  useEffect(() => {
    const text = roundStart(round.number, mins);
    speak(text);
    start(DISCUSSION_DURATION, () => {});
    return () => stop();
  }, [round.number]);

  function handleStartCall() {
    stop();
    dispatch({ type: 'START_CALL' });
  }

  return (
    <div className="view">
      <div className="round-badge">Round {round.number} · Discussion</div>

      <TimerDisplay remaining={remaining} total={DISCUSSION_DURATION} warningAt={120} criticalAt={30} />

      {(eaMsg || peonMsg) && (
        <div className="card" style={{ marginBottom: 16, borderColor: 'var(--accent-blue)' }}>
          <div className="power-label" style={{ marginBottom: 8 }}>Messages from last round</div>
          {eaMsg   && <p style={{ margin: '4px 0', color: 'var(--accent-blue)' }}>{eaMsg}</p>}
          {peonMsg && <p style={{ margin: '4px 0', color: 'var(--accent-blue)' }}>{peonMsg}</p>}
        </div>
      )}

      <div className="section-header" style={{ marginBottom: 8 }}>
        <h3>Scoreboard</h3>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
          majority: {threshold}
        </span>
      </div>
      <ScoreBoard />

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={handleStartCall}>
          Begin Calling ›
        </button>
      </div>
    </div>
  );
}
