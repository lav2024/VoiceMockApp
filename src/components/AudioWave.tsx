import React from 'react';

interface AudioWaveProps {
  active: boolean;
  tone?: 'teal' | 'violet' | 'emerald' | 'slate';
  bars?: number;
}

const DELAY_CLASSES = [
  '',
  'voice-bar-delay-1',
  'voice-bar-delay-2',
  'voice-bar-delay-3',
  'voice-bar-delay-4',
  'voice-bar-delay-5',
  'voice-bar-delay-6',
  'voice-bar-delay-7',
  'voice-bar-delay-8',
  'voice-bar-delay-9',
];

export const AudioWave: React.FC<AudioWaveProps> = ({
  active,
  tone = 'teal',
  bars = 10,
}) => {
  const colorClass =
    tone === 'violet'
      ? 'bg-violet-400'
      : tone === 'emerald'
        ? 'bg-emerald-400'
        : tone === 'slate'
          ? 'bg-slate-500'
          : 'bg-teal-400';

  return (
    <div className="flex items-center gap-1 h-6" aria-hidden="true">
      {Array.from({ length: bars }).map((_, index) => {
        const delayClass = DELAY_CLASSES[index % DELAY_CLASSES.length];
        return (
          <span
            key={index}
            className={`w-1 h-6 rounded-full origin-center transition-transform duration-200 ${
              active ? `${colorClass} voice-bar-active ${delayClass}` : 'bg-slate-700 voice-bar'
            }`}
          />
        );
      })}
    </div>
  );
};
