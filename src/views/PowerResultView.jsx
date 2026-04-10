import { useGame, getCurrentCallPlayer } from '../context/GameContext.jsx';

export default function PowerResultView() {
  const { state, dispatch } = useGame();
  const actor = getCurrentCallPlayer(state);
  const { powerResultData } = state.round;

  if (!powerResultData || !actor) return null;

  const isCFO = powerResultData.type === 'cfo';
  const label = isCFO ? 'Hostile among your two?' : 'Your two chosen players are:';
  const result = powerResultData.result;

  const resultColor = isCFO
    ? result === 'Yes' ? 'var(--accent-red)' : 'var(--accent-green)'
    : result === 'Same' ? 'var(--accent-blue)' : 'var(--accent-orange)';

  return (
    <div className="view" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="round-badge">Private Result — {actor.name}</div>

      <div className="role-card" style={{ marginTop: 32, width: '100%', maxWidth: 360 }}>
        <p style={{ color: 'var(--text-dim)', marginBottom: 12 }}>{label}</p>
        <div style={{
          fontSize: '3rem',
          fontWeight: 700,
          color: resultColor,
          letterSpacing: '0.05em',
          margin: '16px 0',
        }}>
          {result}
        </div>
        {isCFO && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
            Yes = at least one is Vulture or Vanilla Model
          </p>
        )}
        {!isCFO && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
            Same or Different faction — exact factions not revealed
          </p>
        )}
      </div>

      <p className="info-text" style={{ marginTop: 24 }}>
        Remember this result. Pass the device back.
      </p>

      <div className="spacer" />
      <div className="sticky-bottom">
        <button className="btn-primary" onClick={() => dispatch({ type: 'DISMISS_POWER_RESULT' })}>
          I understand — pass device back
        </button>
      </div>
    </div>
  );
}
