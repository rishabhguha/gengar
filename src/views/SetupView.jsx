import { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useVoiceContext } from '../context/VoiceContext.jsx';
import { getPublicRoster } from '../game/playerCount.js';
import {
  PRESET_VOICES,
  LOCAL_STORAGE_KEYS,
  DEFAULT_API_KEY,
  DEFAULT_VOICE_ID,
} from '../game/constants.js';

const FACTION_SPLITS = {
  9: '6 Founding · 2 Vultures · 1 Vanilla',
  10: '6 Founding · 3 Vultures · 1 Vanilla',
  11: '7 Founding · 3 Vultures · 1 Vanilla',
  12: '8 Founding · 3 Vultures · 1 Vanilla',
  13: '8 Founding · 3 Vultures · 2 Vanilla',
  14: '9 Founding · 3 Vultures · 2 Vanilla',
  15: '10 Founding · 4 Vultures · 1 Vanilla',
  16: '11 Founding · 4 Vultures · 1 Vanilla',
  17: '11 Founding · 4 Vultures · 2 Vanilla',
  18: '11 Founding · 5 Vultures · 2 Vanilla',
};

export default function SetupView() {
  const { dispatch } = useGame();
  const voice = useVoiceContext();

  const [names, setNames] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LOCAL_STORAGE_KEYS.LAST_PLAYERS),
      );
      if (Array.isArray(saved) && saved.length >= 9) return saved;
    } catch {
      /* ignore */
    }
    return Array(9).fill('');
  });
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(LOCAL_STORAGE_KEYS.API_KEY) || DEFAULT_API_KEY,
  );
  const [voiceId, setVoiceId] = useState(
    () => localStorage.getItem(LOCAL_STORAGE_KEYS.VOICE_ID) || DEFAULT_VOICE_ID,
  );
  const [customVoice, setCustomVoice] = useState('');
  const [showVoice, setShowVoice] = useState(false);
  const [error, setError] = useState('');

  const filledNames = names.map((n) => n.trim()).filter(Boolean);
  const count = filledNames.length;
  const isValid = count >= 9 && count <= 18;
  const rolePool = isValid ? [...getPublicRoster(count)].sort() : [];

  function updateName(i, val) {
    const next = [...names];
    next[i] = val;
    if (i === next.length - 1 && val.trim() && next.length < 18) next.push('');
    setNames(next);
  }

  function removeName(i) {
    if (names.length <= 9) return;
    setNames(names.filter((_, idx) => idx !== i));
  }

  function handleStart() {
    const playerNames = names.map((n) => n.trim()).filter(Boolean);
    if (playerNames.length < 9 || playerNames.length > 18) {
      setError(`Need 9–18 players (you have ${playerNames.length}).`);
      return;
    }
    const dupes = playerNames.filter((n, i) => playerNames.indexOf(n) !== i);
    if (dupes.length) {
      setError(`Duplicate name: "${dupes[0]}"`);
      return;
    }
    setError('');

    const effectiveVoice = voiceId === 'custom' ? customVoice : voiceId;
    localStorage.setItem(LOCAL_STORAGE_KEYS.API_KEY, apiKey);
    localStorage.setItem(LOCAL_STORAGE_KEYS.VOICE_ID, effectiveVoice);
    localStorage.setItem(
      LOCAL_STORAGE_KEYS.LAST_PLAYERS,
      JSON.stringify(playerNames),
    );

    voice.setConfig(apiKey, effectiveVoice);
    dispatch({
      type: 'SET_CONFIG',
      payload: { elevenLabsApiKey: apiKey, selectedVoiceId: effectiveVoice },
    });
    dispatch({ type: 'START_GAME', payload: { playerNames } });
  }

  return (
    <div className='view'>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <h1 className='game-title'>Founder Is Offline</h1>
        <p
          style={{
            color: 'var(--text-dim)',
            fontSize: '0.88rem',
            marginTop: 4,
          }}
        >
          Drinks at 8. Decision at midnight.
        </p>
      </div>

      <div className='form-group'>
        <div className='section-header'>
          <h3>Players ({count} / 18)</h3>
          {!isValid && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
              min 9
            </span>
          )}
        </div>

        <ul className='player-list'>
          {names.map((name, i) => (
            <li key={i} className='player-list-item'>
              <span className='player-num'>{i + 1}</span>
              <input
                type='text'
                placeholder={`Player ${i + 1}`}
                value={name}
                onChange={(e) => updateName(i, e.target.value)}
                maxLength={24}
              />
              {names.length > 9 && (
                <button className='remove-btn' onClick={() => removeName(i)}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>

        {names.length < 18 && (
          <button
            className='btn-ghost'
            style={{ marginTop: 8 }}
            onClick={() => setNames([...names, ''])}
          >
            + Add player
          </button>
        )}
      </div>

      {isValid && rolePool.length > 0 && (
        <div className='role-pool'>
          <div className='role-pool__label'>
            Role pool · {rolePool.length} possible · {count} will be assigned
          </div>
          <div className='role-pool__chips'>
            {rolePool.map((r) => (
              <span key={r} className='role-pool__chip'>
                {r}
              </span>
            ))}
          </div>
        </div>
      )}

      <hr className='divider' />

      <button
        className='btn-ghost'
        style={{ alignSelf: 'flex-start', padding: '4px 0' }}
        onClick={() => setShowVoice((v) => !v)}
      >
        {showVoice ? '▲' : '▼'} Voice Settings (ElevenLabs)
      </button>

      {showVoice && (
        <div className='card' style={{ marginTop: 8, marginBottom: 16 }}>
          <div className='form-group'>
            <label>ElevenLabs API Key</label>
            <input
              type='password'
              placeholder='Paste API key (optional)'
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-dim)',
                marginTop: 4,
              }}
            >
              Without a key, device built-in voice is used.
            </p>
          </div>
          <div className='form-group' style={{ marginBottom: 0 }}>
            <label>Gengar Voice</label>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
            >
              <option value=''>— No voice —</option>
              {PRESET_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          {voiceId === 'custom' && (
            <div
              className='form-group'
              style={{ marginTop: 12, marginBottom: 0 }}
            >
              <label>Custom Voice ID</label>
              <input
                type='text'
                placeholder='ElevenLabs Voice ID'
                value={customVoice}
                onChange={(e) => setCustomVoice(e.target.value)}
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <p className='info-text' style={{ color: 'var(--accent-red)' }}>
          {error}
        </p>
      )}

      <div className='spacer' />
      <div className='sticky-bottom'>
        <button
          className='btn-primary'
          disabled={!isValid}
          onClick={handleStart}
        >
          Start Game{isValid ? ` (${count} players)` : ''}
        </button>
      </div>
    </div>
  );
}
