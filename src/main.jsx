import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/globals.css';
import App from './App.jsx';
import { GameProvider } from './context/GameContext.jsx';
import { VoiceProvider } from './context/VoiceContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GameProvider>
      <VoiceProvider>
        <App />
      </VoiceProvider>
    </GameProvider>
  </StrictMode>
);
