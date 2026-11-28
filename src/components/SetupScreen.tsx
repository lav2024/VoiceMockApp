import React, { useCallback, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.ts';
import type { ParsedResume } from '../types/interview.ts';
import { AudioWave } from './AudioWave.tsx';

interface SetupScreenProps {
  initialRequirements: string;
  initialResume: ParsedResume | null;
  aiConfigured: boolean | null;
  isStarting: boolean;
  startError: { message: string; canUseDemoFallback?: boolean } | null;
  onBack: () => void;
  onStart: (requirementsText: string, resume: ParsedResume | null, forceDemo?: boolean) => void;
}

const SAMPLE_PROMPTS = [
  {
    label: 'SDE Fresher · React & DSA',
    text: 'I am a final-year B.Tech student preparing for a Software Engineer fresher role. Focus on React, JavaScript, and DSA at medium difficulty.',
  },
  {
    label: 'Data Analyst · SQL & KPIs',
    text: 'I am a recent graduate targeting an entry-level Data Analyst role. Ask me SQL queries, data cleaning, and business metrics questions at medium difficulty.',
  },
  {
    label: 'Campus HR & Behavioral',
    text: 'I want to practise an HR and behavioral campus placement round for a fresher role, focusing on teamwork, project ownership, and communication at easy difficulty.',
  },
];

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialRequirements,
  initialResume,
  aiConfigured,
  isStarting,
  startError,
  onBack,
  onStart,
}) => {
  const [requirementsText, setRequirementsText] = useState(initialRequirements);
  const [speechLang, setSpeechLang] = useState<'en-IN' | 'en-US'>('en-IN');
  const [resume, setResume] = useState<ParsedResume | null>(initialResume);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFinalSegment = useCallback((segment: string) => {
    setRequirementsText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return segment;
      return `${trimmed} ${segment}`;
    });
  }, []);

  const {
    isSupported,
    isListening,
    isSpeechDetected,
    interimText,
    errorMessage,
    startListening,
    stopListening,
    clearError,
  } = useSpeechRecognition({
    lang: speechLang,
    onFinalSegment: handleFinalSegment,
  });

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleResumeFile = async (file: File | undefined) => {
    if (!file) return;
    setResumeError(null);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setResumeError('Please upload a valid PDF file (.pdf).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeError('PDF file size must be 5 MB or less.');
      return;
    }

    setIsUploadingResume(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const base64Data = btoa(binary);

      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, base64Data }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResumeError(data.error || 'Could not read this PDF file.');
        return;
      }

      setResume({
        fileName: data.fileName,
        pageCount: data.pageCount,
        text: data.text,
        highlights: data.highlights || [],
      });
    } catch {
      setResumeError('Failed to upload and read the PDF. You can continue without it.');
    } finally {
      setIsUploadingResume(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleBeginClick = (forceDemo = false) => {
    if (isListening) {
      stopListening();
    }
    const combined = [requirementsText.trim(), interimText.trim()].filter(Boolean).join(' ');
    onStart(combined, resume, forceDemo);
  };

  const canBegin =
    (requirementsText.trim().length > 0 || interimText.trim().length > 0) && !isStarting;

  return (
    <main className="max-w-5xl mx-auto px-6 py-8 md:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            if (isListening) stopListening();
            onBack();
          }}
          className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 text-sm font-medium text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="text-xs font-mono text-slate-400 tabular-nums">
          Step 1 of 2 · Speak your brief &amp; optional resume
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Voice Requirements Panel */}
        <section className="lg:col-span-7 bg-slate-900/75 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50 text-balance">
              Tell VoiceMock what you want to practise
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              Tap the microphone and speak naturally about your target role, experience
              level, topics, and difficulty. You can edit the recognised text anytime.
            </p>
          </div>

          {/* Primary Microphone Control */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={!isSupported || isStarting}
                aria-pressed={isListening}
                className={`inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !isSupported
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : isListening
                      ? 'bg-rose-500 hover:bg-rose-400 text-slate-950'
                      : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" aria-hidden="true" />
                    <span>Stop Listening</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>{requirementsText ? 'Speak More' : 'Speak Requirements'}</span>
                  </>
                )}
              </button>

              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-100">
                  {!isSupported
                    ? 'Voice input unavailable'
                    : isListening
                      ? isSpeechDetected
                        ? 'Hearing your voice...'
                        : 'Listening — speak now'
                      : 'Tap to describe by voice'}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Accent:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSpeechLang((l) => (l === 'en-IN' ? 'en-US' : 'en-IN'))
                    }
                    disabled={isListening}
                    className="text-teal-300 underline hover:text-teal-200 cursor-pointer disabled:opacity-50"
                  >
                    {speechLang === 'en-IN' ? 'English (India)' : 'English (US)'}
                  </button>
                </div>
              </div>
            </div>

            <div className="self-start sm:self-center">
              <AudioWave active={isListening} tone={isSpeechDetected ? 'emerald' : 'teal'} />
            </div>
          </div>

          {(!isSupported || errorMessage) && (
            <div
              role="alert"
              className="border border-amber-500/30 bg-amber-950/40 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-200"
            >
              <AlertCircle
                className="w-5 h-5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 flex-1">
                <p className="font-medium">
                  {errorMessage ||
                    'Browser speech recognition is unavailable here. Please type or pick a quick example below.'}
                </p>
                {errorMessage && (
                  <button
                    type="button"
                    onClick={clearError}
                    className="text-xs font-medium underline hover:text-amber-100 cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Editable Transcript */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="requirements-input"
                className="text-sm font-semibold text-slate-200"
              >
                Recognised requirements (editable)
              </label>
              {requirementsText.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRequirementsText('')}
                  className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Clear text
                </button>
              )}
            </div>

            <textarea
              id="requirements-input"
              rows={4}
              value={requirementsText}
              onChange={(e) => setRequirementsText(e.target.value)}
              placeholder='Example: "I am a final-year B.Tech student preparing for a Frontend Developer role. Focus on React, JavaScript, and DSA at medium difficulty."'
              className="w-full rounded-xl border border-slate-700/90 bg-slate-950/70 px-4 py-3 text-sm md:text-base text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none leading-relaxed"
            />

            {interimText && (
              <p className="text-xs text-teal-300/90 italic">
                Hearing: &ldquo;{interimText}&rdquo;
              </p>
            )}
          </div>

          {/* Quick Sample Prompts */}
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-medium text-slate-400">
              Or test quickly with a sample brief:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    clearError();
                    setRequirementsText(sample.text);
                  }}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 hover:text-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Optional Resume & Start Panel */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Optional: Upload PDF Resume
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                VoiceMock uses your projects and skills to tailor follow-up questions.
              </p>
            </div>

            {!resume ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => handleResumeFile(e.target.files?.[0])}
                  className="sr-only"
                  id="resume-upload"
                />
                <label
                  htmlFor="resume-upload"
                  className="flex flex-col items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-teal-400/70 bg-slate-950/60 hover:bg-slate-900/80 rounded-xl px-4 py-7 text-center cursor-pointer transition-colors"
                >
                  {isUploadingResume ? (
                    <>
                      <Loader2 className="w-6 h-6 text-teal-400 animate-spin" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-200">
                        Reading PDF resume...
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-slate-400" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-200">
                        Choose PDF resume
                      </span>
                      <span className="text-xs text-slate-500">PDF up to 5 MB</span>
                    </>
                  )}
                </label>
              </div>
            ) : (
              <div className="border border-slate-700/80 bg-slate-950/60 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText
                      className="w-5 h-5 text-teal-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">
                        {resume.fileName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {resume.pageCount} {resume.pageCount === 1 ? 'page' : 'pages'} parsed
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResume(null)}
                    aria-label="Remove resume"
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {resume.highlights.length > 0 && (
                  <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-slate-800">
                    <p className="font-medium text-slate-300">Detected lines:</p>
                    {resume.highlights.slice(0, 3).map((line, i) => (
                      <p key={i} className="truncate">
                        {line}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {resumeError && (
              <div
                role="alert"
                className="border border-rose-500/30 bg-rose-950/40 rounded-xl p-3 flex items-start gap-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{resumeError}</span>
              </div>
            )}
          </div>

          {/* Launch Action */}
          <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
            {startError && (
              <div
                role="alert"
                className="border border-rose-500/30 bg-rose-950/40 rounded-xl p-3.5 space-y-2.5 text-sm text-rose-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{startError.message}</span>
                </div>
                {startError.canUseDemoFallback && (
                  <button
                    type="button"
                    onClick={() => handleBeginClick(true)}
                    disabled={!canBegin}
                    className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-slate-100 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-lg cursor-pointer"
                  >
                    Continue in Demo Mode
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={!canBegin}
              onClick={() => handleBeginClick(false)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-base font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {isStarting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Connecting interviewer...</span>
                </>
              ) : (
                <>
                  <span>Begin Interview</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-xs text-slate-400 text-center">
              {aiConfigured === false
                ? 'Running in Demo Mode (no API key required)'
                : 'Questions will be read aloud automatically'}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
};
