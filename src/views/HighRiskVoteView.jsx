import { useState } from 'react';
import { useGame, getHRPlayersWithUnusedVote } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { HR_SUB } from '../game/constants.js';
import { HR_VOTE_PROMPT, HR_VOTE_NONE, HR_VOTE_CAST, threatAcknowledged } from '../game/gengar.js';

export default function HighRiskVoteView() {
  const { state, dispatch } = useGame();
  const { speak } = useVoiceContext();

  const { hrSubPhase, hrVoterId } = state.round;
  const eligible = getHRPlayersWithUnusedVote(state);

  const [voterId,   setVoterId]   = useState(null);
  const [targetId,  setTargetId]  = useState(undefined); // undefined = not chosen

  // Valid threat targets for HR voter: active non-HR (excluding self)
  const hrVoter   = hrVoterId != null ? state.players.find(p => p.id === hrVoterId) : null;
  const hrTargets = state.players.filter(p => !p.isHighRisk && p.id !== hrVoterId);

  function handleWishToVote() {
    setVoterId(null);
    setTargetId(undefined);
    dispatch({ type: 'HR_VOTE_START' });
  }

  function handleSelectVoter(id) {
    setVoterId(id);
    dispatch({ type: 'HR_VOTE_SELECT_VOTER', payload: { voterId: id } });
  }

  function handleSelectTarget(id) {
    setTargetId(id); // null = "No one"
    speak(threatAcknowledged(true));
  }

  function handleSubmitVote() {
    if (targetId === undefined) return;
    speak(HR_VOTE_CAST);
    dispatch({ type: 'SUBMIT_HR_VOTE', payload: { targetId } });
    setVoterId(null);
    setTargetId(undefined);
  }

  function handleNoVotes() {
    speak(HR_VOTE_NONE);
    dispatch({ type: 'HR_VOTE_DONE' });
  }

  // ── Selecting sub-phase ─────────────────────────────────────────────────────
  if (hrSubPhase === HR_SUB.SELECTING) {
    // Step 1: voter hasn't identified themselves yet
    if (hrVoterId == null) {
      return (
        <div className="view">
          <div className="round-badge">Final Voice</div>
          <h2 className="view-title">Identify yourself</h2>
          <p className="info-text" style={{ marginBottom: 16 }}>
            Select your name from the list below.
          </p>
          <div className="target-list">
            {eligible.map(p => (
              <button
                key={p.id}
                className="target-btn"
                onClick={() => handleSelectVoter(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      );
    }

    // Step 2: voter selects their target
    return (
      <div className="view">
        <div className="round-badge">Final Voice — {hrVoter?.name}</div>
        <h2 className="view-title">Name your threat.</h2>
        <p className="info-text" style={{ marginBottom: 16 }}>
          This vote is cast anonymously.
        </p>
        <div className="target-list">
          {hrTargets.map(t => (
            <button
              key={t.id}
              className={`target-btn ${targetId === t.id ? 'target-btn--selected' : ''}`}
              onClick={() => handleSelectTarget(t.id)}
            >
              {t.name}
            </button>
          ))}
          <button
            className={`target-btn target-btn--none ${targetId === null ? 'target-btn--selected' : ''}`}
            onClick={() => handleSelectTarget(null)}
          >
            No one
          </button>
        </div>
        <div className="spacer" />
        <div className="sticky-bottom">
          <button
            className="btn-primary"
            disabled={targetId === undefined}
            onClick={handleSubmitVote}
          >
            Cast Final Voice
          </button>
        </div>
      </div>
    );
  }

  // ── Prompt sub-phase ────────────────────────────────────────────────────────
  return (
    <div className="view" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="round-badge">High Risk Final Vote</div>

      <div style={{ maxWidth: 360, margin: '32px auto' }}>
        <p style={{ fontSize: '1rem', lineHeight: 1.6, color: 'var(--text-main)' }}>
          {HR_VOTE_PROMPT}
        </p>
      </div>

      <div className="spacer" />
      <div className="sticky-bottom" style={{ gap: 10, display: 'flex', flexDirection: 'column' }}>
        {eligible.length > 0 && (
          <button className="btn-outline" onClick={handleWishToVote}>
            I am High Risk and wish to vote
          </button>
        )}
        <button className="btn-primary" onClick={handleNoVotes}>
          {eligible.length === 0 ? 'Continue' : 'No final voices'}
        </button>
      </div>
    </div>
  );
}
