import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Target,
  Wrench,
} from 'lucide-react';
import type {
  EngineMode,
  InterviewFeedback,
  InterviewProfile,
  QATurn,
} from '../types/interview.ts';

interface FeedbackScreenProps {
  profile: InterviewProfile;
  engineMode: EngineMode;
  history: QATurn[];
  feedback: InterviewFeedback;
  onPracticeAgain: () => void;
}

export const FeedbackScreen: React.FC<FeedbackScreenProps> = ({
  profile,
  engineMode,
  history,
  feedback,
  onPracticeAgain,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);

  const answeredTurns = history.filter((t) => t.answer.trim().length > 0);
  const totalWords = answeredTurns.reduce(
    (sum, t) => sum + t.answer.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const avgWords = answeredTurns.length > 0 ? Math.round(totalWords / answeredTurns.length) : 0;
  const totalSeconds = history.reduce((sum, t) => sum + (t.durationSeconds || 0), 0);
  const durationLabel =
    totalSeconds >= 60
      ? `${Math.floor(totalSeconds / 60)}m ${totalSeconds % 60}s`
      : `${totalSeconds}s`;

  const competencies = feedback.competencies || {
    communication: 'Evaluated based on your recorded interview responses.',
    technicalUnderstanding: 'Evaluated based on concepts discussed during the round.',
    problemSolving: 'Evaluated based on reasoning and trade-offs shared in your answers.',
  };

  const handleDownloadSummary = () => {
    const lines = [
      `VoiceMock Interview Assessment Report`,
      `Role: ${profile.role}`,
      `Experience Level: ${profile.experienceLevel}`,
      `Difficulty: ${profile.difficulty}`,
      `Topics: ${profile.topics.join(', ')}`,
      `Mode: ${engineMode === 'ai' ? 'AI Interviewer' : 'Demo Mode'}`,
      ``,
      `Overall Summary:`,
      feedback.overallSummary,
      ``,
      `Core Competencies (Based on Your Responses):`,
      `- Communication: ${competencies.communication}`,
      `- Technical Understanding: ${competencies.technicalUnderstanding}`,
      `- Problem-Solving: ${competencies.problemSolving}`,
      ``,
      `Strengths:`,
      ...feedback.strengths.map((s) => `- ${s}`),
      ``,
      `Areas to Improve:`,
      ...feedback.areasToImprove.map((a) => `- ${a}`),
      ``,
      `Actionable Suggestions for Better Answers:`,
      ...feedback.suggestions.flatMap((item, idx) => [
        `${idx + 1}. Question: ${item.questionAsked}`,
        `   What you covered: ${item.yourFocus}`,
        `   Stronger approach: ${item.betterApproach}`,
        ``,
      ]),
      `Interview Transcript:`,
      ...history.flatMap((turn) => [
        `Q${turn.questionNumber} (${turn.focusArea}): ${turn.question}`,
        `Your Answer: ${turn.answer || '(No response recorded)'}`,
        ``,
      ]),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voicemock-assessment-${profile.role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-8 md:py-12 space-y-8">
      {/* Assessment Report Header */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
            <span className="text-teal-300">Interview Assessment Report</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{profile.role}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{profile.experienceLevel}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{profile.difficulty} difficulty</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{engineMode === 'ai' ? 'AI Interviewer' : 'Demo Mode'}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50 text-balance">
            Post-Interview Evaluation &amp; Coaching
          </h1>

          <p className="text-base text-slate-300 leading-relaxed max-w-3xl">
            {feedback.overallSummary}
          </p>
        </div>

        {/* Factual Session Totals (No Invented Scores) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-slate-800">
          <div>
            <p className="text-xs text-slate-400">Questions Answered</p>
            <p className="text-xl font-semibold text-slate-50 font-mono tabular-nums mt-1">
              {answeredTurns.length} of {profile.totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Average Response Length</p>
            <p className="text-xl font-semibold text-slate-50 font-mono tabular-nums mt-1">
              {avgWords} words
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Recorded Practice Time</p>
            <p className="text-xl font-semibold text-slate-50 font-mono tabular-nums mt-1">
              {durationLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Competency Assessment Grid: Communication, Technical Understanding, Problem-Solving */}
      <section aria-labelledby="competency-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="competency-heading" className="text-lg font-semibold text-slate-100">
            Core Competency Assessment
          </h2>
          <p className="text-xs text-slate-400">
            Observed directly from your spoken and written responses
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <article className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/80 text-teal-300 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-100">Communication</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {competencies.communication}
            </p>
          </article>

          <article className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/80 text-violet-300 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-100">
                Technical Understanding
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {competencies.technicalUnderstanding}
            </p>
          </article>

          <article className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/80 text-teal-300 flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-100">Problem-Solving</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {competencies.problemSolving}
            </p>
          </article>
        </div>
      </section>

      {/* Strengths & Areas to Improve */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Strengths</h2>
          </div>

          <ul className="space-y-3.5 text-sm text-slate-300 leading-relaxed">
            {feedback.strengths.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono text-xs text-teal-400 mt-1 shrink-0 tabular-nums">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Target className="w-5 h-5 text-violet-400 shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Areas to Improve</h2>
          </div>

          <ul className="space-y-3.5 text-sm text-slate-300 leading-relaxed">
            {feedback.areasToImprove.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono text-xs text-violet-400 mt-1 shrink-0 tabular-nums">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Actionable Suggestions for Better Answers */}
      {feedback.suggestions.length > 0 && (
        <section className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Lightbulb className="w-5 h-5 text-teal-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Actionable Suggestions for Better Answers
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Concrete ways to sharpen your phrasing on the questions from this round
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800">
            {feedback.suggestions.map((item, idx) => (
              <div key={idx} className="py-5 first:pt-1 last:pb-0 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-slate-400 tabular-nums">
                    Question 0{idx + 1}
                  </p>
                  <p className="text-sm font-semibold text-slate-100 leading-snug">
                    {item.questionAsked}
                  </p>
                </div>

                <p className="text-xs text-slate-400">
                  Observed focus:{' '}
                  <span className="text-slate-300">{item.yourFocus}</span>
                </p>

                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-teal-300">Stronger approach</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {item.betterApproach}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collapsible Conversational Transcript */}
      {history.length > 0 && (
        <section className="bg-slate-900/75 border border-slate-800 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            aria-expanded={showTranscript}
            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Full Interview Transcript
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Review every question and your recorded answer
              </p>
            </div>
            {showTranscript ? (
              <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showTranscript && (
            <div className="px-6 pb-6 divide-y divide-slate-800 border-t border-slate-800">
              {history.map((turn) => (
                <div key={turn.id} className="py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      Question {turn.questionNumber} · {turn.focusArea}
                    </span>
                    {typeof turn.durationSeconds === 'number' && (
                      <span className="font-mono tabular-nums">
                        {turn.durationSeconds}s
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-violet-200">{turn.question}</p>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {turn.answer || 'No spoken or typed response recorded.'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={handleDownloadSummary}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium text-slate-200 bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Assessment Report</span>
        </button>

        <button
          type="button"
          onClick={onPracticeAgain}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm md:text-base font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Start New Interview</span>
        </button>
      </div>
    </main>
  );
};
