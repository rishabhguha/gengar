import { useState } from 'react';
import { useGame, getCurrentCallPlayer, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { TARGET, FREQ, MAX_ROUNDS } from '../game/constants.js';
import { getRoleDef, effectiveRole, effectiveTargetingRule } from '../game/roles.js';

function freqLabel(freq) {
  switch (freq) {
    case FREQ.EVERY_ROUND: return 'Every round';
    case FREQ.ONCE:        return 'Once per game';
    case FREQ.TWICE:       return 'Twice per game';
    case FREQ.PASSIVE:     return 'Passive';
    default:               return '';
  }
}

export default function PowerView() {
  const { state, dispatch } = useGame();
  const actor = getCurrentCallPlayer(state);
  const threshold     = getLiveMajorityThreshold(state);
  const activePlayers = state.players.filter(p => !p.isHighRisk).length;
  if (!actor) return null;

  const isIntern    = actor.role === 'Intern';
  const displayRole = isIntern
    ? (actor.shownRole ?? actor.role)
    : effectiveRole(actor, state.jealousCoSHeldRole);
  const def  = getRoleDef(displayRole);
  const rule = isIntern
    ? (getRoleDef(actor.shownRole ?? actor.role)?.targetingRule ?? TARGET.NONE)
    : effectiveTargetingRule(actor, state.jealousCoSHeldRole);

  const isPassive   = rule === TARGET.NONE;
  const isTwoTarget = rule === TARGET.TWO_ACTIVE;
  const canSave     = !isPassive && (def?.frequency === FREQ.ONCE || def?.frequency === FREQ.TWICE);

  const validTargets = (() => {
    if (isPassive) return [];
    if (rule === TARGET.ANY_HR)         return state.players.filter(p => p.isHighRisk);
    if (rule === TARGET.ANY_ACTIVE)     return state.players.filter(p => !p.isHighRisk && p.id !== actor.id);
    if (rule === TARGET.SELF_OR_ACTIVE) return state.players.filter(p => !p.isHighRisk);
    if (rule === TARGET.TWO_ACTIVE)     return state.players.filter(p => !p.isHighRisk && p.id !== actor.id);
    return [];
  })();

  const [singleTarget, setSingleTarget] = useState(null);
  const [twoTargets,   setTwoTargets]   = useState([]);
  const [showInfo,     setShowInfo]     = useState(false);

  function toggleTwo(id) {
    setTwoTargets(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 2 ? [...prev, id] : prev
    );
  }

  function handleSubmit() {
    let targets = null;
    if (!isPassive) {
      if (isTwoTarget) {
        if (twoTargets.length !== 2) return;
        targets = twoTargets;
      } else {
        if (singleTarget == null) return;
        targets = singleTarget;
      }
    }
    dispatch({ type: 'SUBMIT_POWER', payload: { targets } });
  }

  function handleSave() {
    dispatch({ type: 'SUBMIT_POWER', payload: { targets: null } });
  }

  const canSubmit = isPassive || (isTwoTarget ? twoTargets.length === 2 : singleTarget != null);

  const confirmLabel = (() => {
    if (isPassive)   return 'Continue';
    if (!canSubmit)  return isTwoTarget ? `Choose 2 (${twoTargets.length}/2)` : 'Choose a target';
    if (isTwoTarget) return 'Confirm';
    return `Use on ${state.players.find(p => p.id === singleTarget)?.name}`;
  })();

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
        <div className="panel-left__badge">Private move</div>
        <div className="panel-left__name">{actor.name}</div>
        <div className="panel-left__role">{displayRole}</div>
        {def && <div className="panel-left__freq">{freqLabel(def.frequency)}</div>}
        {def?.powerDescription && (
          <button className="panel-left__info-btn" onClick={() => setShowInfo(true)}>
            View power
          </button>
        )}
      </div>

      {/* ── Right panel ── */}
      <div className="panel-right panel-right--power">
        <div className="phase-banner phase-banner--power">Private Move</div>
        <div className="panel-right__header">
          <span className="panel-right__label">
            {isPassive ? 'No power to use' : isTwoTarget ? 'Choose 2 players' : 'Choose your target'}
          </span>
          {isTwoTarget && (
            <span className="panel-right__sub">{twoTargets.length} / 2 selected</span>
          )}
        </div>

        {isPassive ? (
          <div className="panel-right__empty">Your role is passive. Nothing to do this round.</div>
        ) : validTargets.length === 0 ? (
          <div className="panel-right__empty">No valid targets available.</div>
        ) : isTwoTarget ? (
          <div className="target-grid">
            {validTargets.map(t => (
              <button
                key={t.id}
                className={`target-btn ${twoTargets.includes(t.id) ? 'target-btn--selected-power' : ''} ${
                  !twoTargets.includes(t.id) && twoTargets.length >= 2 ? 'target-btn--disabled' : ''
                }`}
                onClick={() => toggleTwo(t.id)}
                disabled={!twoTargets.includes(t.id) && twoTargets.length >= 2}
              >
                <span className="target-btn__name">{t.name}</span>
                {twoTargets.includes(t.id) && <span className="target-btn__check">✓</span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="target-grid">
            {validTargets.map(t => (
              <button
                key={t.id}
                className={`target-btn ${singleTarget === t.id ? 'target-btn--selected-power' : ''}`}
                onClick={() => setSingleTarget(t.id)}
              >
                <span className="target-btn__name">{t.name}</span>
              </button>
            ))}
          </div>
        )}

        <div className="panel-right__confirm">
          {canSave && (
            <button className="btn-ghost" onClick={handleSave}>
              Save for later
            </button>
          )}
          <button
            className="btn-primary"
            style={{ flex: 1 }}
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            {confirmLabel}
          </button>
        </div>
      </div>

      {/* ── Info modal ── */}
      {showInfo && def && (
        <div className="info-modal-overlay" onClick={() => setShowInfo(false)}>
          <div className="info-modal" onClick={e => e.stopPropagation()}>
            <div className="info-modal__role">{displayRole}</div>
            <p className="info-modal__text">{def.powerDescription}</p>
            <button className="btn-primary" onClick={() => setShowInfo(false)}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}
