import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export type RecognitionErrorKind =
  | 'unsupported'
  | 'permission'
  | 'no-mic'
  | 'no-speech'
  | 'network'
  | 'unknown'
  | null;

interface UseSpeechRecognitionOptions {
  lang?: string;
  onFinalSegment: (segment: string) => void;
}

export function useSpeechRecognition({
  lang = 'en-IN',
  onFinalSegment,
}: UseSpeechRecognitionOptions) {
  const [isSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [isListening, setIsListening] = useState(false);
  const [isSpeechDetected, setIsSpeechDetected] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<RecognitionErrorKind>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const manualStopRef = useRef(false);
  const receivedAnyResultRef = useRef(false);
  const onFinalRef = useRef(onFinalSegment);
  onFinalRef.current = onFinalSegment;

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    setIsSpeechDetected(false);
    setInterimText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop calls when already inactive
      }
    }
    setIsListening(false);
  }, []);

  const clearError = useCallback(() => {
    setErrorMessage(null);
    setErrorKind(null);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorKind('unsupported');
      setErrorMessage(
        'Voice recognition is unavailable in this browser. You can type or edit your text directly below.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup failure
      }
    }

    clearError();
    manualStopRef.current = false;
    receivedAnyResultRef.current = false;
    setInterimText('');

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onspeechstart = () => {
      setIsSpeechDetected(true);
    };

    recognition.onspeechend = () => {
      setIsSpeechDetected(false);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalChunk += transcript + ' ';
        } else {
          interim += transcript;
        }
      }

      if (finalChunk.trim()) {
        receivedAnyResultRef.current = true;
        onFinalRef.current(finalChunk.trim());
      }
      if (interim.trim()) {
        receivedAnyResultRef.current = true;
      }
      setInterimText(interim.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      const code = event.error;
      if (code === 'aborted' && manualStopRef.current) {
        return;
      }

      setIsListening(false);
      setIsSpeechDetected(false);
      setInterimText('');

      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setErrorKind('permission');
        setErrorMessage(
          'Microphone permission was denied. Allow microphone access in your browser address bar, or type your response below.'
        );
      } else if (code === 'audio-capture') {
        setErrorKind('no-mic');
        setErrorMessage(
          'No working microphone was detected. Check your headset or mic settings, or type your response below.'
        );
      } else if (code === 'no-speech') {
        setErrorKind('no-speech');
        setErrorMessage(
          'No clear speech was detected. Try speaking slightly louder closer to your mic, or type directly below.'
        );
      } else if (code === 'network') {
        setErrorKind('network');
        setErrorMessage(
          'Speech recognition hit a temporary network issue. Please try clicking the mic again or type your response.'
        );
      } else {
        setErrorKind('unknown');
        setErrorMessage(
          'Voice capture stopped unexpectedly. You can try the microphone again or edit the text below.'
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setIsSpeechDetected(false);
      setInterimText('');
      if (!manualStopRef.current && !receivedAnyResultRef.current && !errorKind) {
        // Gentle nudge if browser ended session silently without speech
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setErrorKind('unknown');
      setErrorMessage(
        'Could not start microphone capture. Please check browser permissions or type below.'
      );
      setIsListening(false);
    }
  }, [clearError, errorKind, lang]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup error
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    isSpeechDetected,
    interimText,
    errorMessage,
    errorKind,
    startListening,
    stopListening,
    clearError,
  };
}
