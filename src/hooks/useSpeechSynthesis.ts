import { useCallback, useEffect, useRef, useState } from 'react';

function pickPreferredVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const enIn = voices.find((v) => v.lang.toLowerCase().startsWith('en-in'));
  if (enIn) return enIn;
  const enGb = voices.find((v) => v.lang.toLowerCase().startsWith('en-gb'));
  if (enGb) return enGb;
  const enUs = voices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
  if (enUs) return enUs;
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
}

export function useSpeechSynthesis() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
    setIsPaused(false);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, forceSpeak = false) => {
      if (!isSupported) {
        setTtsNotice('Text-to-speech is not supported in this browser. Read the question on screen.');
        return;
      }
      if (isMuted && !forceSpeak) {
        return;
      }
      const clean = text.trim();
      if (!clean) return;

      setTtsNotice(null);
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = pickPreferredVoice(voicesRef.current);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = 'en-IN';
      }
      utterance.rate = 0.98;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };

      utterance.onerror = (event) => {
        setIsSpeaking(false);
        setIsPaused(false);
        if (event.error === 'not-allowed') {
          setTtsNotice('Autoplay audio was blocked. Click "Repeat Question" to hear it aloud.');
        }
      };

      utteranceRef.current = utterance;
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setTtsNotice('Unable to start audio playback. Read the question above.');
      }
    },
    [isMuted, isSupported]
  );

  const pause = useCallback(() => {
    if (!isSupported) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isSupported]);

  const resume = useCallback(() => {
    if (!isSupported) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, [isSupported]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && isSupported) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        setIsPaused(false);
      }
      return next;
    });
  }, [isSupported]);

  return {
    isSupported,
    isSpeaking,
    isPaused,
    isMuted,
    ttsNotice,
    speak,
    stop,
    pause,
    resume,
    toggleMute,
  };
}
