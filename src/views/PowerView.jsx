import { useState } from 'react';
import { useGame, getCurrentCallPlayer } from '../context/GameContext.jsx';
import { TARGET } from '../game/constants.js';
import { getRoleDef, effectiveRole, effectiveTargetingRule } from '../game/roles.js';

export default function PowerView() {
  const { state, dispatch } = useGame();
  const actor = getCurrentCallPlayer(state);
  if (!actor) return null;

  // Intern sees their false-role's power but can still submit
  const isIntern     = actor.role === 'Intern';
  const displayRole  = isIntern ? (actor.shownRole ?? actor.role)
                     : effectiveRole(actor, state.jealousCoSHeldRole);
  const def          = getRoleDef(displayRole);
  const rule         = isIntern
    ? (getRoleDef(actor.shownRole ?? actor.role)?.targetingRule ?? TARGET.NONE)
    : effectiveTargetingRule(actor, state.jealousCoSHeldRole);

  const isPassive    = rule === TARGET.NONE;
  const isTwoTarget  = rule === TARGET.TWO_ACTIVE;

  // Compute valid targets
  const validTargets = (() => {
    if (isPassive) return [];
    if (rule === TARGET.ANY_HR)        return state.players.filter(p => p.isHighRisk);
    if (rule === TARGET.ANY_ACTIVE)    return state.players.filter(p => !p.isHighRisk && p.id !== actor.id);
    if (rule === TARGET.SELF_OR_ACTIVE) return state.players.filter(p => !p.isHighRisk);
    if (rule === TARGET.TWO_ACTIVE)    return state.players.filter(p => !p.isHighRisk && p.id !== actor.id);
    return [];
  })();

  const [singleTarget, setSingleTarget] = useState(null);
  const [twoTargets,   setTwoTargets]   = useState([]);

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

  function handleSkip() {
    dispatch({ type: 'SUBMIT_POWER', payload: { targets: null } });
  }

  const canSubmit = isPassive || (isTwoTarget ? twoTargets.length === 2 : singleTarget != null);

  return (
    <div className="view">
      <div className="round-badge">Private Move</div>
      <h2 className="view-title" style={{ marginBottom: 4 }}>Your private little move.</h2>
      <p className="info-text" style={{ marginBottom: 12 }}>
        {actor.name} · {displayRole}
      </p>

      {def?.powerDescription && (
        <div className="power-box" style={{ marginBottom: 16 }}>
          <div className="power-label">Your power</div>
          <p>{def.powerDescription}</p>
        </div>
      )}

      {isPassive ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
          Your role is passive. No power to submit.
        </div>
      ) : isTwoTarget ? (
        <div>
          <p className="info-text" style={{ marginBottom: 8 }}>Choose exactly 2 players:</p>
          <div className="target-list">
            {validTargets.map(t => (
              <button
                key={t.id}
                className={`target-btn ${twoTargets.includes(t.id) ? 'target-btn--selected' : ''} ${
                  !twoTargets.includes(t.id) && twoTargets.length >= 2 ? 'target-btn--disabled' : ''
                }`}
                onClick={() => toggleTwo(t.id)}
                disabled={!twoTargets.includes(t.id) && twoTargets.length >= 2}
              >
                {t.name}
                {twoTargets.includes(t.id) && <span style={{ marginLeft: 8 }}>✓</span>}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="target-list">
          {validTargets.map(t => (
            <button
              key={t.id}
              className={`target-btn ${singleTarget === t.id ? 'target-btn--selected' : ''}`}
              onClick={() => setSingleTarget(t.id)}
            >
              {t.name}
            </button>
          ))}
          {validTargets.length === 0 && (
            <p className="info-text" style={{ textAlign: 'center' }}>No valid targets right now.</p>
          )}
        </div>
      )}

      <div className="spacer" />
      <div className="sticky-bottom" style={{ display: 'flex', gap: 10 }}>
        {!isPassive && (
          <button className="btn-ghost" style={{ flex: '0 0 auto', padding: '0 20px' }} onClick={handleSkip}>
            Skip
          </button>
        )}
        <button
          className="btn-primary"
          style={{ flex: 1 }}
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {isPassive ? 'Continue' : canSubmit ? 'Confirm Power' : 'Choose target'}
        </button>
      </div>
    </div>
  );
}
