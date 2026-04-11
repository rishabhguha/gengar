import { useGame, getLiveMajorityThreshold } from '../context/GameContext.jsx';
import { PHASES, MAX_ROUNDS } from '../game/constants.js';

export default function StatusBar() {
  const { state } = useGame();
  const { round, players } = state;
  const { phase, callIndex, callOrder, number, liveThreatCounts } = round;

  const activePlayers = players.filter(p => !p.isHighRisk).length;
  const majority      = getLiveMajorityThreshold(state);
  const isCallPhase   = phase === PHASES.CALL;

  // Build sorted threat chips (only players with votes > 0)
  const threatChips = isCallPhase
    ? Object.entries(liveThreatCounts ?? {})
        .map(([id, count]) => ({ id: Number(id), count, name: players.find(p => p.id === Number(id))?.name ?? '?' }))
        .filter(x => x.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    : [];

  return (
    <div className="status-bar">
      <div className="status-bar__left">
        <div className="status-bar__item">
          <span className="status-bar__label">Round</span>
          <span className="status-bar__value">{number} / {MAX_ROUNDS}</span>
        </div>
        <div className="status-bar__item">
          <span className="status-bar__label">Active</span>
          <span className="status-bar__value">{activePlayers}</span>
        </div>
        <div className="status-bar__item">
          <span className="status-bar__label">Majority</span>
          <span className="status-bar__value status-bar__value--accent">{majority}</span>
        </div>
        {isCallPhase && (
          <div className="status-bar__item">
            <span className="status-bar__label">Turn</span>
            <span className="status-bar__value">{callIndex + 1} / {callOrder.length}</span>
          </div>
        )}
      </div>

      {threatChips.length > 0 && (
        <div className="status-bar__threats">
          {threatChips.map(({ id, name, count }) => (
            <span key={id} className="threat-chip">
              {name} <strong>{count}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
