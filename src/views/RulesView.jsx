import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { RULES_SPEECH } from '../game/gengar.js';

const RULES_BULLETS = [
  'Each round, every active player makes 2 decisions',
  'Your Threat choice is public — the room sees it',
  'Your power choice is private — only you know',
  'If enough players point at one person, they become High Risk',
  'High Risk players lose their power and their normal vote',
  'High Risk players keep one final Threat vote — used once, gone forever',
  'The game ends after 6 rounds, or when the player threshold is reached',
  'The faction holding majority at the end wins',
];

export default function RulesView() {
  const { dispatch } = useGame();
  const { speak }    = useVoiceContext();

  useEffect(() => {
    speak(RULES_SPEECH);
  }, []);

  return (
    <div className="intro-view">
      <div className="intro-content">
        <div className="intro-eyebrow">How this works</div>
        <h2 className="intro-title" style={{ fontSize: '2.2rem' }}>The Rules</h2>
        <div className="intro-speech" style={{ marginBottom: 28 }}>
          {RULES_SPEECH.split('\n\n').map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <ul className="rules-bullets">
          {RULES_BULLETS.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
        <button
          className="btn-primary intro-cta"
          onClick={() => dispatch({ type: 'NEXT_RULES' })}
        >
          Start Round 1
        </button>
      </div>
    </div>
  );
}
