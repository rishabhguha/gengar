import { useGame } from '../context/GameContext.jsx';

export default function Overlay() {
  const { state, dispatch } = useGame();
  if (!state.overlay) return null;

  const { message, type = 'info', subtext, dismissable = false } = state.overlay;

  return (
    <div className="overlay-backdrop" onClick={dismissable ? () => dispatch({ type: 'HIDE_OVERLAY' }) : undefined}>
      <div className={`overlay-box ${type}`}>
        <h3>{message}</h3>
        {subtext && <p>{subtext}</p>}
        {dismissable && (
          <button
            className="btn-outline btn-small"
            style={{ marginTop: 16, width: 'auto', padding: '8px 24px' }}
            onClick={() => dispatch({ type: 'HIDE_OVERLAY' })}
          >
            OK
          </button>
        )}
      </div>
    </div>
  );
}
