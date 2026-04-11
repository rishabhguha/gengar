import { useRef, useCallback } from 'react';
import {
  ELEVENLABS_MODEL,
  LOCAL_STORAGE_KEYS,
  DEFAULT_API_KEY,
  DEFAULT_VOICE_ID,
} from '../game/constants.js';

export function useVoice() {
  const cacheRef = useRef(new Map()); // text → blob URL
  const currentAudioRef = useRef(null);
  const _apiKey =
    localStorage.getItem(LOCAL_STORAGE_KEYS.API_KEY) || DEFAULT_API_KEY;
  const _voiceId =
    localStorage.getItem(LOCAL_STORAGE_KEYS.VOICE_ID) || DEFAULT_VOICE_ID;
  const configRef = useRef({
    apiKey: _apiKey,
    voiceId: _voiceId,
    useElevenLabs: !!(_apiKey && _voiceId && _voiceId !== 'custom'),
  });

  const setConfig = useCallback((apiKey, voiceId) => {
    configRef.current = {
      apiKey,
      voiceId,
      useElevenLabs: !!(apiKey && voiceId && voiceId !== 'custom'),
    };
  }, []);

  const cancelCurrent = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    window.speechSynthesis?.cancel();
  }, []);

  const speakWebSpeech = useCallback((text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }

      // Split into paragraphs — each gets its own utterance with a 350ms gap
      const paragraphs = text
        .split(/\n\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const getVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        return (
          voices.find((v) =>
            /Daniel|Samantha|Google UK English Male|Alex/.test(v.name),
          ) ?? null
        );
      };

      let idx = 0;
      function speakNext() {
        if (idx >= paragraphs.length) {
          resolve();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(paragraphs[idx++]);
        utterance.rate = 0.73;
        utterance.pitch = 0.95;
        const v = getVoice();
        if (v) utterance.voice = v;
        utterance.onend = () => setTimeout(speakNext, 500);
        utterance.onerror = () => setTimeout(speakNext, 500);
        window.speechSynthesis.speak(utterance);
      }

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        speakNext();
      } else {
        window.speechSynthesis.addEventListener('voiceschanged', speakNext, {
          once: true,
        });
      }
    });
  }, []);

  const speakElevenLabs = useCallback(async (text) => {
    const { apiKey, voiceId } = configRef.current;

    // Check cache
    if (cacheRef.current.has(text)) {
      return new Promise((resolve) => {
        const audio = new Audio(cacheRef.current.get(text));
        currentAudioRef.current = audio;
        audio.onended = resolve;
        audio.onerror = resolve;
        audio.play().catch(resolve);
      });
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: ELEVENLABS_MODEL,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`ElevenLabs error ${response.status}: ${body}`);
    }

    const buffer = await response.arrayBuffer();
    const blob = new Blob([buffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    cacheRef.current.set(text, url);

    return new Promise((resolve) => {
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      audio.onended = resolve;
      audio.onerror = resolve;
      audio.play().catch(resolve);
    });
  }, []);

  const speak = useCallback(
    async (text) => {
      if (!text) return;
      cancelCurrent();

      if (configRef.current.useElevenLabs) {
        try {
          await speakElevenLabs(text);
          return;
        } catch (err) {
          console.error(
            'ElevenLabs failed, falling back to Web Speech API:',
            err,
          );
          configRef.current.useElevenLabs = false;
        }
      }

      await speakWebSpeech(text);
    },
    [cancelCurrent, speakElevenLabs, speakWebSpeech],
  );

  const preloadAnnouncements = useCallback(
    async (playerNames) => {
      if (!configRef.current.useElevenLabs) return;
      const texts = playerNames.map(
        (name) => `${name}, please come to the screen.`,
      );
      await Promise.allSettled(
        texts.map((text) => speakElevenLabs(text).catch(() => {})),
      );
    },
    [speakElevenLabs],
  );

  const clearCache = useCallback(() => {
    cacheRef.current.forEach((url) => URL.revokeObjectURL(url));
    cacheRef.current.clear();
  }, []);

  return { speak, setConfig, preloadAnnouncements, cancelCurrent, clearCache };
}
