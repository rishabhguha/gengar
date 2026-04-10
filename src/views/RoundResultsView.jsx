import { useEffect } from 'react';
import { useGame, getLiveMajorityThreshold, shouldTriggerFinalVote } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { FACTION_COLOR } from '../game/constants.js';
import {
  NO_HIGH_RISK as NO_HR, highRisk, restored, loanSharkTrigger, roundEndStatus,
  EA_POSITIVE, EA_NEGATIVE, PEON_NEGATIVE, peonPositive,
} from '../game/gengar.js';

export default function RoundResultsView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const { round, players, winResult } = state;
  const {
    resolvedHighRiskThreat, resolvedHighRiskFC,
    resolvedLoanSharkTriggered, resolvedRestored,
    incomingEA, incomingPeon,
  } = round;

  const activeCount = players.filter(p => !p.isHighRisk).length;
  const threshold   = getLiveMajorityThreshold(state);
  const isFinalVote = shouldTriggerFinalVote(state);

  const hrNames = [resolvedHighRiskThreat, resolvedHighRiskFC]
    .filter(id => id != null)
    .map(id => players.find(p => p.id === id)?.name)
    .filter(Boolean);

  const restoredName = resolvedRestored != null
    ? players.find(p => p.id === resolvedRestored)?.name : null;
  const loanSharkName = resolvedLoanSharkTriggered != null
    ? players.find(p => p.id === resolvedLoanSharkTriggered)?.name : null;

  const eaMsg   = incomingEA   ? (incomingEA.wasTargeted   ? EA_POSITIVE : EA_NEGATIVE) : null;
  const peonMsg = incomingPeon ? (incomingPeon.usedPower ? peonPositive(incomingPeon.powerTargetName) : PEON_NEGATIVE) : null;

  useEffect(() => {
    async function announce() {
      if (eaMsg)   await speak(eaMsg);
      if (peonMsg) await speak(peonMsg);

      if (hrNames.length === 0 && !restoredName) {
        await speak(NO_HR);
      } else {
        for (const name of hrNames) await speak(highRisk(name));
        if (loanSharkName)  await speak(loanSharkTrigger(loanSharkName));
        if (restoredName)   await speak(restored(restoredName));
      }

      await speak(roundEndStatus(activeCount, threshold));
    }
    announce();
  }, []);

  return (
    <div className="view">
      <div className="round-badge">Round {round.number} Results</div>

      {(eaMsg || peonMsg) && (
        <div className="card" style={{ borderColor: 'var(--accent-blue)', marginBottom: 16 }}>
          <div className="power-label" style={{ marginBottom: 8 }}>Delayed messages</div>
          {eaMsg   && <p style={{ color: 'var(--accent-blue)', margin: '4px 0' }}>{eaMsg}</p>}
          {peonMsg && <p style={{ color: 'var(--accent-blue)', margin: '4px 0' }}>{peonMsg}</p>}
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        {hrNames.length === 0 && !restoredName ? (
          <p style={{ color: 'var(--text-dim)', textAlign: 'center' }}>{NO_HR}</p>
        ) : (
          <>
            {hrNames.map(name => (
              <div key={name} className="results-event results-event--hr">
                <span className="badge badge--hr">HIGH RISK</span>
                <span>{name}</span>
              </div>
            ))}
            {loanSharkName && (
              <div className="results-event" style={{ color: 'var(--accent-red)', fontSize: '0.88rem' }}>
                {loanSharkName} will not receive a final voice.
              </div>
            )}
            {restoredName && (
              <div className="results-event results-event--restore">
                <span className="badge badge--restore">RESTORED</span>
                <span>{restoredName}</span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-dim)' }}>Active players</span>
          <strong>{activeCount}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <span style={{ color: 'var(--text-dim)' }}>Majority needed</span>
          <strong>{threshold}</strong>
        </div>
      </div>

      {/* Full player status */}
      <div style={{ marginTop: 16 }}>
        {players.map(p => (
          <div key={p.id} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '6px 0', borderBottom: '1px solid var(--border)',
          }}>
            <span>{p.name}</span>
            {p.isHighRisk
              ? <span className="badge badge--hr">HIGH RISK</span>
              : <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', display: 'inline-block' }} />
            }
          </div>
        ))}
      </div>

      <div className="spacer" />
      <div className="sticky-bottom">
        {isFinalVote || winResult ? (
          <button className="btn-primary" onClick={() => dispatch({ type: 'START_FINAL_VOTE' })}>
            Final Vote →
          </button>
        ) : (
          <button className="btn-primary" onClick={() => dispatch({ type: 'NEXT_ROUND' })}>
            Round {round.number + 1} →
          </button>
        )}
      </div>
    </div>
  );
}
