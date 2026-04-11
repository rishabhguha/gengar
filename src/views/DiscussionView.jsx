import { useEffect, useState } from 'react';
import { useGame, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { useTimer } from '../hooks/useTimer.js';
import TimerDisplay from '../components/TimerDisplay.jsx';
import ScoreBoard from '../components/ScoreBoard.jsx';
import { DISCUSSION_DURATION, MAX_ROUNDS } from '../game/constants.js';
import { roundStart, roundStartWithMessages, eaPositive, EA_NEGATIVE } from '../game/gengar.js';

export default function DiscussionView() {
  const { state, dispatch } = useGame();
  const { speak, cancelCurrent } = useVoiceContext();
  const { remaining, start, stop } = useTimer();
  const [logOpen, setLogOpen] = useState(false);

  const { round, players } = state;
  const { incomingEA } = round;
  const threshold = getLiveMajorityThreshold(state);
  const mins      = Math.ceil(DISCUSSION_DURATION / 60);
  const hrPlayers = players.filter(p => p.isHighRisk);

  const eaMsg = incomingEA
    ? (incomingEA.usedPower ? eaPositive(incomingEA.powerTargetName) : EA_NEGATIVE)
    : null;

  useEffect(() => {
    const text = eaMsg
      ? roundStartWithMessages(round.number, mins, eaMsg)
      : roundStart(round.number, mins);
    speak(text);
    start(DISCUSSION_DURATION, () => {});
    return () => { stop(); cancelCurrent(); };
  }, [round.number]);

  function handleStartCall() {
    stop();
    dispatch({ type: 'START_CALL' });
  }

  return (
    <div className="view">
      <div className="round-badge">Round {round.number} of {MAX_ROUNDS} · Discussion</div>

      <TimerDisplay remaining={remaining} total={DISCUSSION_DURATION} warningAt={120} criticalAt={30} />

      {eaMsg && (
        <div className="card card--glow" style={{ marginBottom: 16 }}>
          <div className="power-label" style={{ marginBottom: 8 }}>Message from last round</div>
          <p style={{ margin: '4px 0', color: 'var(--ghost-lavender)' }}>{eaMsg}</p>
        </div>
      )}

      {hrPlayers.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div className="power-label" style={{ marginBottom: 8 }}>High Risk</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {hrPlayers.map(p => (
              <span key={p.id} className="alive-chip alive-chip--hr">{p.name}</span>
            ))}
          </div>
        </div>
      )}

      <div className="section-header" style={{ marginBottom: 8 }}>
        <h3>Threat counts</h3>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
          majority: {threshold}
        </span>
      </div>
      <ScoreBoard />

      {state.roundLog.length > 0 && (
        <div className="event-log">
          <button className="event-log__toggle" onClick={() => setLogOpen(o => !o)}>
            Round Log {logOpen ? '▲' : '▼'}
          </button>
          {logOpen && state.roundLog.map(entry => (
            <div key={entry.round} className="event-log__round">
              <span className="event-log__round-label">Round {entry.round}</span>
              {entry.events.map((e, i) => (
                <span key={i} className="event-log__event">{e}</span>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={handleStartCall}>
          Begin Declarations
        </button>
      </div>
    </div>
  );
}
