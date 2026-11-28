import React from 'react';
import { ArrowRight, FileText, Mic, Volume2 } from 'lucide-react';
import { AudioWave } from './AudioWave.tsx';
import { InterviewerAvatar } from './InterviewerAvatar.tsx';

interface WelcomeScreenProps {
  aiConfigured: boolean | null;
  speechRecognitionSupported: boolean;
  onStartInterview: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  aiConfigured,
  speechRecognitionSupported,
  onStartInterview,
}) => {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12 md:py-20">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-7">
          <div className="text-sm font-medium text-slate-400 flex flex-wrap items-center gap-2.5">
            <span className="text-teal-300">For Indian students &amp; fresh graduates</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              {aiConfigured === true
                ? 'AI Interviewer ready'
                : aiConfigured === false
                  ? 'Demo Mode ready'
                  : 'Voice interview studio'}
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-50 leading-[1.12] text-balance">
            Practise real interviews by speaking, not filling out forms.
          </h1>

          <p className="text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
            VoiceMock listens to your target role, conducts a spoken one-on-one round with
            adaptive follow-up questions, and delivers structured coaching so you walk into
            placements and hiring loops ready.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onStartInterview}
              className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3.5 text-base font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 active:bg-teal-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>Start Interview</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="text-sm text-slate-400">
              {speechRecognitionSupported
                ? 'Mic & voice readout ready'
                : 'Keyboard input ready if voice is unavailable'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div className="flex items-center gap-3.5">
                <InterviewerAvatar
                  isSpeaking={true}
                  isListening={false}
                  isPaused={false}
                  size="md"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-100">VoiceMock Studio</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Spoken placement &amp; technical rounds
                  </p>
                </div>
              </div>
              <AudioWave active={true} tone="teal" bars={7} />
            </div>

            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700/70 text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    01. Describe your role by voice
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5 leading-relaxed">
                    State your target role, experience level, topics, and difficulty—plus
                    optionally attach your PDF resume.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700/70 text-violet-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    02. Live spoken conversation
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5 leading-relaxed">
                    Hear one focused question at a time, speak your answer, and respond to
                    adaptive follow-up probes.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700/70 text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    03. Actionable coaching report
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5 leading-relaxed">
                    Review concrete strengths, gaps to tighten, and sharper ways to phrase
                    your answers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
