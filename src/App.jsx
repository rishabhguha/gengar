import { useState } from 'react';
import { useGame } from './context/GameContext.jsx';
import { PHASES, REVEAL_SUB, CALL_SUB, HR_SUB, FACTION_COLOR } from './game/constants.js';
import Overlay from './components/Overlay.jsx';
import StatusBar from './components/StatusBar.jsx';

import SetupView         from './views/SetupView.jsx';
import IntroView         from './views/IntroView.jsx';
import RevealLobbyView   from './views/RevealLobbyView.jsx';
import RoleCardView      from './views/RoleCardView.jsx';
import RulesView         from './views/RulesView.jsx';
import DiscussionView    from './views/DiscussionView.jsx';
import CallLobbyView     from './views/CallLobbyView.jsx';
import ThreatView        from './views/ThreatView.jsx';
import PowerView         from './views/PowerView.jsx';
import PowerResultView   from './views/PowerResultView.jsx';
import HighRiskVoteView  from './views/HighRiskVoteView.jsx';
import ResolutionView    from './views/ResolutionView.jsx';
import RoundResultsView  from './views/RoundResultsView.jsx';
import FinalVoteView     from './views/FinalVoteView.jsx';
import GameOverView      from './views/GameOverView.jsx';

function ActiveView() {
  const { state } = useGame();
  const { phase, revealSubPhase, callSubPhase, hrSubPhase } = state.round;

  switch (phase) {
    case PHASES.SETUP:
      return <SetupView />;

    case PHASES.INTRO:
      return <IntroView />;

    case PHASES.REVEAL:
      return revealSubPhase === REVEAL_SUB.CARD
        ? <RoleCardView />
        : <RevealLobbyView />;

    case PHASES.RULES:
      return <RulesView />;

    case PHASES.DISCUSSION:
      return <DiscussionView />;

    case PHASES.CALL:
      switch (callSubPhase) {
        case CALL_SUB.THREAT:        return <ThreatView />;
        case CALL_SUB.POWER:         return <PowerView />;
        case CALL_SUB.POWER_RESULT:  return <PowerResultView />;
        default:                     return <CallLobbyView />;
      }

    case PHASES.HR_VOTE:
      return <HighRiskVoteView />;

    case PHASES.RESOLUTION:
      return <ResolutionView />;

    case PHASES.RESULTS:
      return <RoundResultsView />;

    case PHASES.FINAL_VOTE:
      return <FinalVoteView />;

    case PHASES.GAME_OVER:
      return <GameOverView />;

    default:
      return <SetupView />;
  }
}

const PHASES_WITH_STATUSBAR = new Set([
  PHASES.RULES, PHASES.DISCUSSION, PHASES.HR_VOTE,
  PHASES.RESOLUTION, PHASES.RESULTS, PHASES.FINAL_VOTE,
]);

const PHASES_WITH_MOD_BTN = new Set([
  PHASES.RULES, PHASES.DISCUSSION, PHASES.CALL, PHASES.HR_VOTE,
  PHASES.RESOLUTION, PHASES.RESULTS, PHASES.FINAL_VOTE, PHASES.GAME_OVER,
]);

export default function App() {
  const { state } = useGame();
  const { phase, callSubPhase } = state.round;
  const [modState,   setModState]   = useState('hidden'); // 'hidden' | 'password' | 'open'
  const [modPwd,     setModPwd]     = useState('');
  const [modPwdErr,  setModPwdErr]  = useState(false);

  // Show status bar for non-CALL phases that warrant it, plus the CALL lobby
  const showBar = PHASES_WITH_STATUSBAR.has(phase)
    || (phase === PHASES.CALL && callSubPhase === CALL_SUB.LOBBY);

  const showModBtn = PHASES_WITH_MOD_BTN.has(phase) && modState === 'hidden';

  return (
    <div className="app">
      <Overlay />
      {showBar && <StatusBar />}
      <ActiveView />

      {/* Mod button */}
      {showModBtn && (
        <button className="mod-btn" onClick={() => { setModState('password'); setModPwd(''); setModPwdErr(false); }}>M</button>
      )}

      {/* Mod password prompt */}
      {modState === 'password' && (
        <div className="overlay-backdrop" onClick={() => { setModState('hidden'); setModPwd(''); setModPwdErr(false); }}>
          <div className="overlay-box warning" onClick={e => e.stopPropagation()}>
            <h3>Moderator Access</h3>
            <p style={{ marginTop: 8, marginBottom: 16 }}>
              Enter the moderator password to reveal all roles and round history.
            </p>
            <input
              type="password"
              placeholder="Password"
              value={modPwd}
              autoFocus
              onChange={e => { setModPwd(e.target.value); setModPwdErr(false); }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  if (modPwd === '090807') { setModState('open'); setModPwd(''); setModPwdErr(false); }
                  else setModPwdErr(true);
                }
              }}
              style={{ marginBottom: modPwdErr ? 6 : 16 }}
            />
            {modPwdErr && (
              <p style={{ color: 'var(--hot-magenta)', fontSize: '0.82rem', marginBottom: 16 }}>
                Incorrect password.
              </p>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-outline" style={{ flex: 1 }} onClick={() => { setModState('hidden'); setModPwd(''); setModPwdErr(false); }}>
                Cancel
              </button>
              <button className="btn-danger" style={{ flex: 1 }} onClick={() => {
                if (modPwd === '090807') { setModState('open'); setModPwd(''); setModPwdErr(false); }
                else setModPwdErr(true);
              }}>
                Enter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mod overlay */}
      {modState === 'open' && (
        <div className="overlay-backdrop" onClick={() => setModState('hidden')}>
          <div
            className="overlay-box"
            style={{ maxWidth: 600, maxHeight: '85vh', overflowY: 'auto', textAlign: 'left', padding: '20px 18px' }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ marginBottom: 16 }}>Moderator View</h3>

            {/* ── Players table ── */}
            <div className="mod-section-title">Players</div>
            <table className="final-roles-table" style={{ marginBottom: 6 }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>True Role</th>
                  <th>Faction</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {state.players.map(p => (
                  <tr key={p.id} className={p.isHighRisk ? 'high-risk' : ''}>
                    <td>{p.name}</td>
                    <td>
                      {p.role}
                      {p.shownRole && (
                        <span style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>
                          {' '}(shown: {p.shownRole})
                        </span>
                      )}
                    </td>
                    <td style={{ color: FACTION_COLOR[p.faction] }}>{p.faction}</td>
                    <td style={{ color: p.isHighRisk ? 'var(--hot-magenta)' : 'var(--text-muted)' }}>
                      {p.isHighRisk ? 'High Risk' : 'Active'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* ── Per-round audit logs ── */}
            {state.modLog.map(entry => (
              <div key={entry.round} className="mod-round">
                <div className="mod-round-title">Round {entry.round}</div>

                {/* Threat votes */}
                <div className="mod-subsection">
                  <div className="mod-sub-title">Threat Votes</div>
                  {entry.threatVoteLogs.length === 0
                    ? <div className="mod-line" style={{ color: 'var(--text-dim)' }}>—</div>
                    : entry.threatVoteLogs.map((v, i) => (
                      <div key={i} className="mod-line">
                        <span className="mod-actor">{v.voter}</span>
                        <span className="mod-role"> ({v.voterRole})</span>
                        <span className="mod-arrow"> → </span>
                        <span>{v.target}</span>
                      </div>
                    ))
                  }
                  {entry.hrVoteLogs.map((v, i) => (
                    <div key={`hr-${i}`} className="mod-line">
                      <span className="mod-actor">{v.voter}</span>
                      <span className="mod-role"> (HR final vote)</span>
                      <span className="mod-arrow"> → </span>
                      <span>{v.target}</span>
                    </div>
                  ))}
                </div>

                {/* Powers */}
                <div className="mod-subsection">
                  <div className="mod-sub-title">Powers Used</div>
                  {entry.powerLogs.length === 0
                    ? <div className="mod-line" style={{ color: 'var(--text-dim)' }}>—</div>
                    : entry.powerLogs.map((p, i) => (
                      <div key={i} className="mod-line">
                        <span className="mod-actor">{p.actor}</span>
                        <span className="mod-role"> ({p.role})</span>
                        <span className="mod-arrow"> → </span>
                        <span>{p.declared}</span>
                        {p.note   && <span className="mod-blocked"> [{p.note}]</span>}
                        {p.effect && <span className="mod-effect"> · {p.effect}</span>}
                      </div>
                    ))
                  }
                </div>

                {/* Threat counts */}
                {entry.finalCounts.some(c => c.count > 0) && (
                  <div className="mod-subsection">
                    <div className="mod-sub-title">Final Threat Counts</div>
                    <div className="mod-counts">
                      {entry.finalCounts.filter(c => c.count > 0).map((c, i) => (
                        <span key={i} className="mod-count-chip">{c.name}: {c.count}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Outcomes */}
                <div className="mod-subsection" style={{ marginBottom: 0 }}>
                  <div className="mod-sub-title">Outcomes</div>
                  {entry.outcomes.map((o, i) => (
                    <div key={i} className="mod-outcome">{o}</div>
                  ))}
                </div>
              </div>
            ))}

            <button className="btn-primary" style={{ marginTop: 20 }} onClick={() => setModState('hidden')}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
