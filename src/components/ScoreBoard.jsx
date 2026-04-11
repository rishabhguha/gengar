import { useGame, getLiveMajorityThreshold } from '../context/GameContext.jsx';

export default function ScoreBoard() {
  const { state } = useGame();
  const { players, round } = state;
  const threshold  = getLiveMajorityThreshold(state);
  const activeCnt  = players.filter(p => !p.isHighRisk).length;
  const liveCounts = round.liveThreatCounts ?? {};

  return (
    <div className="scoreboard">
      <div className="scoreboard__header">
        <span className="scoreboard__count">{activeCnt} active</span>
        <span className="scoreboard__threshold">majority: {threshold}</span>
      </div>
      <ul className="scoreboard__list">
        {players.map(p => (
          <li key={p.id} className={`scoreboard__item ${p.isHighRisk ? 'scoreboard__item--hr' : ''}`}>
            <span className="scoreboard__name">{p.name}</span>
            {p.isHighRisk
              ? <span className="badge badge--hr">HIGH RISK</span>
              : <span className={`scoreboard__votes ${(liveCounts[p.id] ?? 0) > 0 ? 'has-votes' : ''}`}>
                  {(liveCounts[p.id] ?? 0) > 0 ? liveCounts[p.id] : ''}
                </span>
            }
          </li>
        ))}
      </ul>
    </div>
  );
}
