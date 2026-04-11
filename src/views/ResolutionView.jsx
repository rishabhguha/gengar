import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { calculationFiller } from '../game/gengar.js';

export default function ResolutionView() {
  const { dispatch } = useGame();
  const { speak, cancelCurrent } = useVoiceContext();

  useEffect(() => {
    const line = calculationFiller();
    speak(line);
    const timer = setTimeout(() => {
      dispatch({ type: 'RESOLVE_ROUND' });
    }, 3000);
    return () => { clearTimeout(timer); cancelCurrent(); };
  }, []);

  return (
    <div className="view" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          border: '3px solid var(--text-dim)',
          borderTopColor: 'var(--accent-blue)',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 24px',
        }} />
        <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>
          Do give Gengar a moment.
        </p>
      </div>
    </div>
  );
}
