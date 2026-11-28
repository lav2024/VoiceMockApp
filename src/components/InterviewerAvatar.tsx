import React from 'react';
import { AudioLines } from 'lucide-react';

interface InterviewerAvatarProps {
  isSpeaking: boolean;
  isListening: boolean;
  isPaused: boolean;
  size?: 'md' | 'lg';
}

export const InterviewerAvatar: React.FC<InterviewerAvatarProps> = ({
  isSpeaking,
  isListening,
  isPaused,
  size = 'lg',
}) => {
  const outerSize = size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';
  const innerSize = size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
  const iconSize = size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const ringGradient = isPaused
    ? 'from-amber-500/25 via-slate-700/20 to-slate-800/30 border-amber-500/40'
    : isSpeaking
      ? 'from-violet-500/35 via-teal-400/25 to-violet-500/20 border-violet-400/60'
      : isListening
        ? 'from-teal-500/30 via-emerald-400/20 to-teal-500/15 border-teal-400/50'
        : 'from-slate-800/80 via-slate-800/60 to-slate-900 border-slate-700/80';

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${outerSize}`}>
      {/* Soft breathing outer ring strictly when actively speaking or listening */}
      {(isSpeaking || isListening) && !isPaused && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border ai-halo-active ${
            isSpeaking
              ? 'border-violet-400/40 bg-violet-500/10'
              : 'border-teal-400/40 bg-teal-500/10'
          }`}
        />
      )}

      {/* Subtle architectural concentric frame */}
      <div
        className={`relative rounded-full bg-gradient-to-br border flex items-center justify-center transition-colors duration-300 ${innerSize} ${ringGradient}`}
      >
        <AudioLines
          className={`transition-colors duration-200 ${iconSize} ${
            isPaused
              ? 'text-amber-300'
              : isSpeaking
                ? 'text-violet-200'
                : isListening
                  ? 'text-teal-300'
                  : 'text-slate-300'
          }`}
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
