import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FeedbackScreen } from './components/FeedbackScreen.tsx';
import { InterviewScreen } from './components/InterviewScreen.tsx';
import { SetupScreen } from './components/SetupScreen.tsx';
import { WelcomeScreen } from './components/WelcomeScreen.tsx';
import {
  buildDemoProfile,
  generateDemoFeedback,
  generateDemoNextQuestion,
  generateDemoOpeningQuestion,
} from './lib/demoEngine.ts';
import type {
  AppStage,
  EngineMode,
  InterviewFeedback,
  InterviewProfile,
  ParsedResume,
  QATurn,
} from './types/interview.ts';

function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

interface PostResult<T> {
  ok: boolean;
  status: number;
  data?: T & { error?: string; canUseDemoFallback?: boolean };
  networkError?: string;
}

async function postJsonWithRetry<T>(
  url: string,
  payload: unknown,
  retries = 1
): Promise<PostResult<T>> {
  let lastError = 'Connection interrupted. Please try again.';

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      const rawText = await res.text();
      let parsed: (T & { error?: string; canUseDemoFallback?: boolean }) | undefined;
      try {
        parsed = rawText ? JSON.parse(rawText) : undefined;
      } catch {
        parsed = undefined;
      }

      // Retry transient proxy/gateway glitches (502/503/504) or empty/HTML responses
      if ((res.status === 502 || res.status === 503 || res.status === 504 || !parsed) && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 750));
        continue;
      }

      if (!parsed) {
        return {
          ok: false,
          status: res.status,
          networkError: `Server returned an unexpected response (HTTP ${res.status}).`,
        };
      }

      return {
        ok: res.ok,
        status: res.status,
        data: parsed,
      };
    } catch (err) {
      window.clearTimeout(timer);
      lastError =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'The request took too long to respond.'
          : 'Unable to reach the interview server.';
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 750));
        continue;
      }
    }
  }

  return {
    ok: false,
    status: 0,
    networkError: lastError,
  };
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('welcome');
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [engineMode, setEngineMode] = useState<EngineMode>('demo');
  const [forceDemoSession, setForceDemoSession] = useState(false);

  const [requirementsText, setRequirementsText] = useState('');
  const [resume, setResume] = useState<ParsedResume | null>(null);

  const [profile, setProfile] = useState<InterviewProfile | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [currentFocusArea, setCurrentFocusArea] = useState('');
  const [history, setHistory] = useState<QATurn[]>([]);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);

  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [startError, setStartError] = useState<{
    message: string;
    canUseDemoFallback?: boolean;
  } | null>(null);
  const [interviewError, setInterviewError] = useState<{
    message: string;
    canUseDemoFallback?: boolean;
  } | null>(null);

  const speechSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const res = await fetch('/api/health');
          if (res.ok) {
            const data = await res.json();
            if (active) setAiConfigured(Boolean(data?.aiConfigured));
            return;
          }
        } catch {
          // Retry briefly in case server is warming up
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
      if (active) setAiConfigured(false);
    };
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const handleStartFromSetup = async (
    nextRequirements: string,
    nextResume: ParsedResume | null,
    forceDemo = false
  ) => {
    setRequirementsText(nextRequirements);
    setResume(nextResume);
    setStartError(null);
    setIsStarting(true);
    setForceDemoSession(forceDemo);

    // If user explicitly chose Demo Mode, guarantee instant local execution even if network fails
    if (forceDemo) {
      const demoProfile = buildDemoProfile(nextRequirements, nextResume?.text || '');
      const opening = generateDemoOpeningQuestion(demoProfile, nextResume?.text || '');
      setEngineMode('demo');
      setProfile(demoProfile);
      setCurrentQuestion(opening.question);
      setCurrentFocusArea(opening.focusArea);
      setHistory([]);
      setFeedback(null);
      setInterviewError(null);
      setIsStarting(false);
      setStage('interview');
      return;
    }

    const result = await postJsonWithRetry<{
      mode: EngineMode;
      profile: InterviewProfile;
      question: string;
      focusArea: string;
    }>('/api/interview/start', {
      requirementsText: nextRequirements,
      resumeText: nextResume?.text || '',
      forceDemo: false,
    });

    setIsStarting(false);

    if (!result.ok || !result.data) {
      setStartError({
        message:
          result.data?.error ||
          `${result.networkError || 'Network error while preparing the interview.'} You can retry or continue in Demo Mode.`,
        canUseDemoFallback: result.data?.canUseDemoFallback ?? true,
      });
      return;
    }

    setEngineMode(result.data.mode === 'ai' ? 'ai' : 'demo');
    setProfile(result.data.profile);
    setCurrentQuestion(result.data.question);
    setCurrentFocusArea(result.data.focusArea);
    setHistory([]);
    setFeedback(null);
    setInterviewError(null);
    setStage('interview');
  };

  const requestFeedback = async (
    activeProfile: InterviewProfile,
    fullHistory: QATurn[],
    forceDemo: boolean
  ) => {
    setIsGeneratingFeedback(true);

    if (forceDemo) {
      const demoFeedback = generateDemoFeedback(activeProfile, fullHistory);
      setHistory(fullHistory);
      setEngineMode('demo');
      setFeedback(demoFeedback);
      setIsGeneratingFeedback(false);
      setStage('feedback');
      return;
    }

    const result = await postJsonWithRetry<{
      mode: EngineMode;
      feedback: InterviewFeedback;
    }>('/api/interview/feedback', {
      profile: activeProfile,
      resumeText: resume?.text || '',
      history: fullHistory,
      forceDemo: false,
    });

    setIsGeneratingFeedback(false);

    if (!result.ok || !result.data) {
      setInterviewError({
        message:
          result.data?.error ||
          `${result.networkError || 'Unable to reach the server for feedback.'} You can generate feedback in Demo Mode.`,
        canUseDemoFallback: true,
      });
      return;
    }

    setHistory(fullHistory);
    setEngineMode(result.data.mode === 'ai' ? 'ai' : 'demo');
    setFeedback(result.data.feedback);
    setStage('feedback');
  };

  const handleSubmitAnswer = async (
    answer: string,
    durationSeconds: number,
    forceDemo = false
  ) => {
    if (!profile) return;
    const useDemo = forceDemo || forceDemoSession;
    if (forceDemo) {
      setForceDemoSession(true);
    }

    setInterviewError(null);
    setIsSubmitting(true);

    const completedTurn: QATurn = {
      id: `q-${history.length + 1}`,
      questionNumber: history.length + 1,
      question: currentQuestion,
      focusArea: currentFocusArea,
      answer,
      durationSeconds,
    };
    const updatedHistory = [...history, completedTurn];

    if (updatedHistory.length >= profile.totalQuestions) {
      setIsSubmitting(false);
      await requestFeedback(profile, updatedHistory, useDemo);
      return;
    }

    if (useDemo) {
      const next = generateDemoNextQuestion(profile, updatedHistory);
      setHistory(updatedHistory);
      setEngineMode('demo');
      setIsSubmitting(false);
      if (next.isComplete || !next.question) {
        await requestFeedback(profile, updatedHistory, true);
      } else {
        setCurrentQuestion(next.question);
        setCurrentFocusArea(next.focusArea);
      }
      return;
    }

    const result = await postJsonWithRetry<{
      mode: EngineMode;
      isComplete: boolean;
      question: string;
      focusArea: string;
    }>('/api/interview/next', {
      profile,
      resumeText: resume?.text || '',
      history: updatedHistory,
      forceDemo: false,
    });

    setIsSubmitting(false);

    if (!result.ok || !result.data) {
      setInterviewError({
        message:
          result.data?.error ||
          `${result.networkError || 'Connection issue while fetching the next question.'} You can retry or continue in Demo Mode.`,
        canUseDemoFallback: result.data?.canUseDemoFallback ?? true,
      });
      return;
    }

    setHistory(updatedHistory);
    setEngineMode(result.data.mode === 'ai' ? 'ai' : 'demo');

    if (result.data.isComplete || !result.data.question) {
      await requestFeedback(profile, updatedHistory, useDemo);
    } else {
      setCurrentQuestion(result.data.question);
      setCurrentFocusArea(result.data.focusArea || 'Follow-Up');
    }
  };

  const handleEndInterviewEarly = async (
    currentDraftAnswer: string,
    durationSeconds: number
  ) => {
    if (!profile) {
      setStage('setup');
      return;
    }

    let finalHistory = [...history];
    if (currentDraftAnswer.trim()) {
      finalHistory = [
        ...finalHistory,
        {
          id: `q-${finalHistory.length + 1}`,
          questionNumber: finalHistory.length + 1,
          question: currentQuestion,
          focusArea: currentFocusArea,
          answer: currentDraftAnswer.trim(),
          durationSeconds,
        },
      ];
    } else if (finalHistory.length === 0) {
      finalHistory = [
        {
          id: 'q-1',
          questionNumber: 1,
          question: currentQuestion,
          focusArea: currentFocusArea,
          answer: '',
          durationSeconds,
        },
      ];
    }

    await requestFeedback(profile, finalHistory, forceDemoSession);
  };

  const handleResetToSetup = () => {
    setProfile(null);
    setCurrentQuestion('');
    setCurrentFocusArea('');
    setHistory([]);
    setFeedback(null);
    setStartError(null);
    setInterviewError(null);
    setForceDemoSession(false);
    setStage('setup');
  };

  return (
    <div className="min-h-screen app-backdrop text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="bg-slate-950/75 backdrop-blur-md border-b border-slate-800/80 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setStage('welcome')}
            className="text-lg font-bold tracking-tight text-slate-50 hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 font-[var(--font-display)]"
          >
            VoiceMock
          </button>

          <nav
            aria-label="Interview stages"
            className="hidden md:flex items-center gap-6 text-sm text-slate-400"
          >
            <span
              className={`whitespace-nowrap shrink-0 ${
                stage === 'welcome' ? 'text-teal-300 font-semibold' : ''
              }`}
            >
              Welcome
            </span>
            <span
              className={`whitespace-nowrap shrink-0 ${
                stage === 'setup' ? 'text-teal-300 font-semibold' : ''
              }`}
            >
              Voice Setup
            </span>
            <span
              className={`whitespace-nowrap shrink-0 ${
                stage === 'interview' ? 'text-teal-300 font-semibold' : ''
              }`}
            >
              Live Interview
            </span>
            <span
              className={`whitespace-nowrap shrink-0 ${
                stage === 'feedback' ? 'text-teal-300 font-semibold' : ''
              }`}
            >
              Feedback
            </span>
          </nav>

          <div className="shrink-0">
            {stage === 'welcome' ? (
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Start Interview
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetToSetup}
                className="px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Session
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1">
        {isGeneratingFeedback ? (
          <main className="max-w-3xl mx-auto px-6 py-24 flex flex-col items-center text-center space-y-4">
            <Loader2 className="w-8 h-8 text-teal-400 animate-spin" aria-hidden="true" />
            <h1 className="text-xl font-semibold text-slate-50">
              Wrapping up your interview...
            </h1>
            <p className="text-sm text-slate-400">
              Reviewing your responses to prepare strengths, improvement areas, and
              tailored answer suggestions.
            </p>
          </main>
        ) : stage === 'welcome' ? (
          <WelcomeScreen
            aiConfigured={aiConfigured}
            speechRecognitionSupported={speechSupported}
            onStartInterview={() => setStage('setup')}
          />
        ) : stage === 'setup' ? (
          <SetupScreen
            initialRequirements={requirementsText}
            initialResume={resume}
            aiConfigured={aiConfigured}
            isStarting={isStarting}
            startError={startError}
            onBack={() => setStage('welcome')}
            onStart={handleStartFromSetup}
          />
        ) : stage === 'interview' && profile ? (
          <InterviewScreen
            profile={profile}
            engineMode={engineMode}
            questionNumber={history.length + 1}
            currentQuestion={currentQuestion}
            currentFocusArea={currentFocusArea}
            history={history}
            isSubmitting={isSubmitting}
            apiError={interviewError}
            onSubmitAnswer={handleSubmitAnswer}
            onEndInterview={handleEndInterviewEarly}
          />
        ) : stage === 'feedback' && profile && feedback ? (
          <FeedbackScreen
            profile={profile}
            engineMode={engineMode}
            history={history}
            feedback={feedback}
            onPracticeAgain={handleResetToSetup}
          />
        ) : null}
      </div>

      <footer className="border-t border-slate-800/80 bg-slate-950/60">
        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>VoiceMock · Spoken interview practice for students &amp; fresh graduates</span>
          <span>Browser speech recognition &amp; text-to-speech</span>
        </div>
      </footer>
    </div>
  );
}
