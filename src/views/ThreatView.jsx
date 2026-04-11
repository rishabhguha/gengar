import { useState } from 'react';
import { useGame, getCurrentCallPlayer, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { FREQ } from '../game/constants.js';
import { getRoleDef, effectiveRole } from '../game/roles.js';
import { threatAcknowledged, threatNamed } from '../game/gengar.js';
import { MAX_ROUNDS } from '../game/constants.js';

function freqLabel(freq) {
  switch (freq) {
    case FREQ.EVERY_ROUND: return 'Every round';
    case FREQ.ONCE:        return 'Once per game';
    case FREQ.TWICE:       return 'Twice per game';
    case FREQ.PASSIVE:     return 'Passive';
    default:               return '';
  }
}

export default function ThreatView() {
  const { state, dispatch } = useGame();
  const { speak }           = useVoiceContext();

  const actor        = getCurrentCallPlayer(state);
  const threshold    = getLiveMajorityThreshold(state);
  const live         = state.round.liveThreatCounts ?? {};
  const activePlayers = state.players.filter(p => !p.isHighRisk).length;

  const [selected, setSelected] = useState(undefined);
  const [showInfo, setShowInfo] = useState(false);

  const isIntern   = actor?.role === 'Intern';
  const shownRole  = isIntern
    ? (actor.shownRole ?? actor.role)
    : effectiveRole(actor, state.jealousCoSHeldRole);
  const roleDef    = getRoleDef(shownRole);

  const targets = state.players.filter(p => !p.isHighRisk && p.id !== actor?.id);
  const hrPlayers = state.players.filter(p => p.isHighRisk);

  function handleConfirm() {
    if (selected === undefined) return;
    const targetName = selected !== null
      ? state.players.find(p => p.id === selected)?.name
      : null;
    speak(targetName ? threatNamed(targetName) : threatAcknowledged());
    dispatch({ type: 'SUBMIT_THREAT', payload: { targetId: selected } });
  }

  if (!actor) return null;

  return (
    <div className="layout-call">
      {/* ── Left panel ── */}
      <div className="panel-left">
        <div className="panel-left__stats">
          <div className="panel-left__stat-row">
            <span className="panel-left__stat-label">Round</span>
            <span className="panel-left__stat-value">{state.round.number} / {MAX_ROUNDS}</span>
          </div>
          <div className="panel-left__stat-row">
            <span className="panel-left__stat-label">Active</span>
            <span className="panel-left__stat-value">{activePlayers}</span>
          </div>
          <div className="panel-left__stat-row">
            <span className="panel-left__stat-label">Majority</span>
            <span className="panel-left__stat-value panel-left__stat-value--accent">{threshold}</span>
          </div>
          <div className="panel-left__stat-row">
            <span className="panel-left__stat-label">Turn</span>
            <span className="panel-left__stat-value">{state.round.callIndex + 1} / {state.round.callOrder.length}</span>
          </div>
        </div>
        <div className="panel-left__name">{actor.name}</div>
        <div className="panel-left__role">{shownRole}</div>
        {roleDef && <div className="panel-left__freq">{freqLabel(roleDef.frequency)}</div>}
        <button className="panel-left__info-btn" onClick={() => setShowInfo(true)}>
          View power
        </button>
      </div>

      {/* ── Right panel ── */}
      <div className="panel-right panel-right--threat">
        <div className="phase-banner phase-banner--threat">Threat Declaration</div>
        <div className="panel-right__header">
          <span className="panel-right__label">Who threatens you?</span>
          <span className="panel-right__sub">Majority: {threshold}</span>
        </div>

        <div className="target-grid">
          {targets.map(t => (
            <button
              key={t.id}
              className={`target-btn ${selected === t.id ? 'target-btn--selected' : ''}`}
              onClick={() => setSelected(t.id)}
            >
              <span className="target-btn__name">{t.name}</span>
              {live[t.id] > 0 && <span className="threat-pill">{live[t.id]}</span>}
            </button>
          ))}
          {hrPlayers.map(t => (
            <button key={t.id} className="target-btn target-btn--hr-disabled" disabled>
              <span className="target-btn__name">{t.name}</span>
              <span className="threat-pill threat-pill--hr">HR</span>
            </button>
          ))}
          <button
            className={`target-btn target-btn--none ${selected === null ? 'target-btn--selected' : ''}`}
            onClick={() => setSelected(null)}
          >
            No one
          </button>
        </div>

        <div className="panel-right__confirm">
          <button
            className="btn-primary"
            disabled={selected === undefined}
            onClick={handleConfirm}
          >
            {selected === undefined
              ? 'Choose a threat'
              : selected === null
                ? 'Confirm: No one'
                : `Confirm: ${state.players.find(p => p.id === selected)?.name}`}
          </button>
        </div>
      </div>

      {/* ── Info modal ── */}
      {showInfo && roleDef && (
        <div className="info-modal-overlay" onClick={() => setShowInfo(false)}>
          <div className="info-modal" onClick={e => e.stopPropagation()}>
            <div className="info-modal__role">{shownRole}</div>
            <p className="info-modal__text">{roleDef.powerDescription}</p>
            <button className="btn-primary" onClick={() => setShowInfo(false)}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}
