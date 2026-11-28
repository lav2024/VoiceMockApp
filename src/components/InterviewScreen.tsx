import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.ts';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.ts';
import type { EngineMode, InterviewProfile, QATurn } from '../types/interview.ts';
import { AudioWave } from './AudioWave.tsx';
import { InterviewerAvatar } from './InterviewerAvatar.tsx';

interface InterviewScreenProps {
  profile: InterviewProfile;
  engineMode: EngineMode;
  questionNumber: number;
  currentQuestion: string;
  currentFocusArea: string;
  history: QATurn[];
  isSubmitting: boolean;
  apiError: { message: string; canUseDemoFallback?: boolean } | null;
  onSubmitAnswer: (answer: string, durationSeconds: number, forceDemo?: boolean) => void;
  onEndInterview: (currentDraftAnswer: string, durationSeconds: number) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const InterviewScreen: React.FC<InterviewScreenProps> = ({
  profile,
  engineMode,
  questionNumber,
  currentQuestion,
  currentFocusArea,
  history,
  isSubmitting,
  apiError,
  onSubmitAnswer,
  onEndInterview,
}) => {
  const [answerText, setAnswerText] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [showPreviousTurns, setShowPreviousTurns] = useState(false);

  const lastSpokenQuestionRef = useRef<string>('');

  const {
    isSupported: ttsSupported,
    isSpeaking,
    isMuted,
    ttsNotice,
    speak,
    stop: stopSpeaking,
    pause: pauseTts,
    resume: resumeTts,
    toggleMute,
  } = useSpeechSynthesis();

  const handleFinalSegment = useCallback((segment: string) => {
    setAnswerText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return segment;
      return `${trimmed} ${segment}`;
    });
  }, []);

  const {
    isSupported: micSupported,
    isListening,
    isSpeechDetected,
    interimText,
    errorMessage: micError,
    startListening,
    stopListening,
    clearError: clearMicError,
  } = useSpeechRecognition({
    lang: 'en-IN',
    onFinalSegment: handleFinalSegment,
  });

  useEffect(() => {
    if (!currentQuestion || currentQuestion === lastSpokenQuestionRef.current) return;
    lastSpokenQuestionRef.current = currentQuestion;
    setAnswerText('');
    setElapsedSeconds(0);
    setConfirmEndOpen(false);
    clearMicError();
    if (!isPaused) {
      speak(currentQuestion);
    }
  }, [clearMicError, currentQuestion, isPaused, speak]);

  useEffect(() => {
    if (isPaused || isSubmitting) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaused, isSubmitting]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const handleToggleMic = () => {
    if (isPaused) return;
    if (isListening) {
      stopListening();
    } else {
      if (isSpeaking) {
        stopSpeaking();
      }
      startListening();
    }
  };

  const handleRepeatQuestion = () => {
    if (isListening) {
      stopListening();
    }
    if (isPaused) {
      setIsPaused(false);
    }
    speak(currentQuestion, true);
  };

  const handleTogglePause = () => {
    if (isPaused) {
      setIsPaused(false);
      resumeTts();
    } else {
      setIsPaused(true);
      if (isListening) {
        stopListening();
      }
      pauseTts();
    }
  };

  const handleSubmit = (forceDemo = false) => {
    if (isListening) {
      stopListening();
    }
    stopSpeaking();
    const combined = [answerText.trim(), interimText.trim()].filter(Boolean).join(' ');
    onSubmitAnswer(combined, elapsedSeconds, forceDemo);
  };

  const handleEndClick = () => {
    const hasCurrentDraft = answerText.trim().length > 0 || interimText.trim().length > 0;
    if (history.length === 0 && !hasCurrentDraft) {
      setConfirmEndOpen(true);
      return;
    }
    if (isListening) stopListening();
    stopSpeaking();
    const combined = [answerText.trim(), interimText.trim()].filter(Boolean).join(' ');
    onEndInterview(combined, elapsedSeconds);
  };

  const isLastQuestion = questionNumber >= profile.totalQuestions;
  const combinedAnswer = [answerText.trim(), interimText.trim()].filter(Boolean).join(' ');
  const progressPercent = Math.min(
    100,
    Math.round((questionNumber / profile.totalQuestions) * 100)
  );

  const liveStatusLabel = isPaused
    ? 'Interview paused'
    : isSubmitting
      ? 'Preparing next question'
      : isSpeaking
        ? 'AI Interviewer speaking'
        : isListening
          ? isSpeechDetected
            ? 'Listening — capturing speech'
            : 'Listening — speak now'
          : 'Interview in progress';

  const progressWidthClass =
    progressPercent >= 95
      ? 'w-full'
      : progressPercent >= 75
        ? 'w-4/5'
        : progressPercent >= 55
          ? 'w-3/5'
          : progressPercent >= 35
            ? 'w-2/5'
            : 'w-1/5';

  return (
    <main className="max-w-4xl mx-auto px-6 py-8 md:py-10 space-y-6">
      {/* Subtle Session Progress Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-slate-400">
            <span className="font-mono font-semibold text-slate-100 tabular-nums">
              Question {questionNumber} of {profile.totalQuestions}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-teal-300">{liveStatusLabel}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{profile.role}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{engineMode === 'ai' ? 'AI Interviewer' : 'Demo Mode'}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-slate-300 tabular-nums">
              {formatDuration(elapsedSeconds)}
            </span>
            {ttsSupported && (
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute interviewer voice' : 'Mute interviewer voice'}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-700/80 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-teal-400" aria-hidden="true" />
                    <span>Voice On</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Minimal thin progress track */}
        <div className="h-1 w-full bg-slate-800/90 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r from-teal-400 to-violet-400 transition-all duration-300 ${progressWidthClass}`}
          />
        </div>
      </div>

      {/* Collapsible Previous Conversational Turns */}
      {history.length > 0 && (
        <div className="bg-slate-900/50 border border-slate-800/90 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPreviousTurns((prev) => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 transition-colors cursor-pointer"
          >
            <span>
              Previous conversation ({history.length}{' '}
              {history.length === 1 ? 'exchange' : 'exchanges'})
            </span>
            {showPreviousTurns ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showPreviousTurns && (
            <div className="px-4 pb-4 space-y-3 border-t border-slate-800/80 pt-3 max-h-60 overflow-y-auto">
              {history.map((turn) => (
                <div key={turn.id} className="space-y-1.5 text-xs">
                  <p className="text-violet-300 font-medium">
                    Interviewer (Q{turn.questionNumber}):{' '}
                    <span className="text-slate-300 font-normal">{turn.question}</span>
                  </p>
                  <p className="text-teal-300 font-medium">
                    You:{' '}
                    <span className="text-slate-300 font-normal">
                      {turn.answer || '(No response recorded)'}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Paused Banner */}
      {isPaused && (
        <div className="bg-amber-950/40 border border-amber-500/35 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-base font-semibold text-amber-200">Interview paused</p>
            <p className="text-sm text-amber-300/90 mt-0.5">
              Take a moment to gather your thoughts. Resume whenever you are ready.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Resume Interview</span>
          </button>
        </div>
      )}

      {/* AI Interviewer Stage Card */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <InterviewerAvatar
              isSpeaking={isSpeaking}
              isListening={isListening}
              isPaused={isPaused}
              size="lg"
            />
            <div>
              <p className="text-sm font-semibold text-slate-100">AI Interviewer</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Focus: <span className="text-violet-300">{currentFocusArea}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            {isSpeaking && !isPaused && (
              <span className="text-xs font-medium text-violet-300">Speaking aloud</span>
            )}
            <AudioWave active={isSpeaking && !isPaused} tone="violet" bars={8} />
          </div>
        </div>

        <h1 className="text-xl md:text-2xl font-semibold text-slate-50 leading-relaxed">
          {currentQuestion}
        </h1>

        {ttsNotice && (
          <p className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
            {ttsNotice}
          </p>
        )}

        {/* Session Controls */}
        <div className="pt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={handleRepeatQuestion}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4 text-slate-300" aria-hidden="true" />
            <span>Repeat Question</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isPaused ? (
              <>
                <Play className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4 text-slate-300" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleEndClick}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-500/30 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ml-auto disabled:opacity-50"
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>End Interview</span>
          </button>
        </div>

        {confirmEndOpen && (
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-300">
              You haven&apos;t answered a question yet. End now and view summary anyway?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmEndOpen(false)}
                className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-lg cursor-pointer"
              >
                Keep Practising
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isListening) stopListening();
                  stopSpeaking();
                  onEndInterview('', elapsedSeconds);
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-950 bg-rose-400 hover:bg-rose-300 rounded-lg cursor-pointer"
              >
                Yes, End Interview
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Candidate Conversational Response Card */}
      <section className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5">
        {/* Prominent Microphone Control Bar */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={!micSupported || isPaused || isSubmitting}
              aria-pressed={isListening}
              className={`inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 text-sm md:text-base font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                !micSupported || isPaused
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : isListening
                    ? 'bg-rose-500 hover:bg-rose-400 text-slate-950'
                    : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-5 h-5" aria-hidden="true" />
                  <span>Stop Speaking</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" aria-hidden="true" />
                  <span>{answerText ? 'Continue Speaking' : 'Answer by Voice'}</span>
                </>
              )}
            </button>

            <div>
              <p className="text-sm font-semibold text-slate-100">
                {!micSupported
                  ? 'Voice input unavailable — type below'
                  : isPaused
                    ? 'Microphone paused'
                    : isListening
                      ? isSpeechDetected
                        ? 'Listening — hearing your answer'
                        : 'Listening — speak clearly'
                      : 'Tap microphone to speak your answer'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Live transcript updates below; edit any words before submitting.
              </p>
            </div>
          </div>

          <AudioWave
            active={isListening && !isPaused}
            tone={isSpeechDetected ? 'emerald' : 'teal'}
            bars={10}
          />
        </div>

        {(!micSupported || micError) && (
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
                {micError ||
                  'Speech recognition is not supported in this browser. Type your answer in the conversation box below.'}
              </p>
              {micError && (
                <button
                  type="button"
                  onClick={clearMicError}
                  className="text-xs font-medium underline cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Conversational Candidate Transcript Area */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="candidate-answer" className="text-sm font-semibold text-slate-200">
              Your spoken response
            </label>
            {answerText.length > 0 && (
              <button
                type="button"
                onClick={() => setAnswerText('')}
                disabled={isSubmitting}
                className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Clear response
              </button>
            )}
          </div>

          <textarea
            id="candidate-answer"
            rows={5}
            value={answerText}
            disabled={isPaused || isSubmitting}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Your answer will appear here in real time as you speak—or type directly if your mic is off..."
            className="w-full rounded-xl border border-slate-700/90 bg-slate-950/70 px-4 py-3.5 text-sm md:text-base text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none leading-relaxed disabled:opacity-50"
          />

          {interimText && (
            <p className="text-xs text-teal-300/90 italic">
              Live speech: &ldquo;{interimText}&rdquo;
            </p>
          )}
        </div>

        {apiError && (
          <div
            role="alert"
            className="border border-rose-500/30 bg-rose-950/40 rounded-xl p-4 space-y-2.5 text-sm text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{apiError.message}</span>
            </div>
            {apiError.canUseDemoFallback && (
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-slate-100 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Continue in Demo Mode
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {combinedAnswer
              ? `${combinedAnswer.split(/\s+/).filter(Boolean).length} words ready`
              : 'Speak or type your answer to continue'}
          </span>

          <button
            type="button"
            disabled={!combinedAnswer || isPaused || isSubmitting}
            onClick={() => handleSubmit(false)}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm md:text-base font-semibold text-slate-950 bg-violet-400 hover:bg-violet-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>
                  {isLastQuestion ? 'Generating feedback...' : 'Interviewer thinking...'}
                </span>
              </>
            ) : (
              <>
                <span>
                  {isLastQuestion ? 'Finish & View Feedback' : 'Submit & Next Question'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </section>
    </main>
  );
};
