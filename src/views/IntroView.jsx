import { useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { OPENING_SPEECH } from '../game/gengar.js';

export default function IntroView() {
  const { dispatch } = useGame();
  const { speak }    = useVoiceContext();

  useEffect(() => {
    speak(OPENING_SPEECH);
  }, []);

  return (
    <div className="intro-view">
      <div className="intro-content">
        <div className="intro-eyebrow">Good evening.</div>
        <h1 className="intro-title">Founder Is Offline</h1>
        <div className="intro-speech">
          {OPENING_SPEECH.split('\n\n').map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <button
          className="btn-primary intro-cta"
          onClick={() => dispatch({ type: 'NEXT_INTRO' })}
        >
          Begin Role Assignment
        </button>
      </div>
    </div>
  );
}
