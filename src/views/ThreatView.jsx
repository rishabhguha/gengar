import { useState } from 'react';
import { useGame, getCurrentCallPlayer, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { threatAcknowledged } from '../game/gengar.js';

export default function ThreatView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const actor     = getCurrentCallPlayer(state);
  const threshold = getLiveMajorityThreshold(state);
  const live      = state.round.liveThreatCounts ?? {};

  const [selected, setSelected] = useState(undefined); // undefined = nothing chosen yet

  // Valid threat targets: active non-HR players except self
  const targets = state.players.filter(p => !p.isHighRisk && p.id !== actor?.id);

  function handleSelect(targetId) {
    setSelected(targetId); // null = "No one"
    const name = targetId != null
      ? state.players.find(p => p.id === targetId)?.name
      : 'No one';
    speak(threatAcknowledged());
  }

  function handleConfirm() {
    if (selected === undefined) return;
    dispatch({ type: 'SUBMIT_THREAT', payload: { targetId: selected } });
  }

  if (!actor) return null;

  return (
    <div className="view">
      <div className="round-badge">Threat Declaration</div>
      <h2 className="view-title" style={{ marginBottom: 4 }}>Name your threat.</h2>
      <p className="info-text" style={{ marginBottom: 16 }}>
        {actor.name} — majority needed: {threshold}
      </p>

      <div className="target-list">
        {targets.map(t => (
          <button
            key={t.id}
            className={`target-btn ${selected === t.id ? 'target-btn--selected' : ''}`}
            onClick={() => handleSelect(t.id)}
          >
            <span className="target-name">{t.name}</span>
            {live[t.id] > 0 && (
              <span className="threat-pill">{live[t.id]}</span>
            )}
          </button>
        ))}
        <button
          className={`target-btn target-btn--none ${selected === null ? 'target-btn--selected' : ''}`}
          onClick={() => handleSelect(null)}
        >
          No one
        </button>
      </div>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button
          className="btn-primary"
          disabled={selected === undefined}
          onClick={handleConfirm}
        >
          {selected === undefined ? 'Choose a threat' : selected === null ? 'Confirm: No one' : `Confirm: ${state.players.find(p => p.id === selected)?.name}`}
        </button>
      </div>
    </div>
  );
}
