import React from 'react';

const TONE_CLASSES = {
  neutral: 'bg-graphite-800 text-ink-secondary border-graphite-600',
  crimson: 'bg-signal-wash text-signal-bright border-signal-red/50',
  iconic: 'bg-[#D4A843]/10 text-[#E5BE62] border-[#D4A843]/45',
  tech: 'bg-[#4DA8C7]/10 text-[#6BC2DF] border-[#4DA8C7]/45',
  smart: 'bg-[#7B8CDE]/10 text-[#9AA8ED] border-[#7B8CDE]/45',
  success: 'bg-[#3BA577]/10 text-[#5EC799] border-[#3BA577]/45',
  warning: 'bg-[#D98C2B]/10 text-[#ECA84E] border-[#D98C2B]/45',
};

export default function TagBadge({ children, tone = 'neutral', mono = false, className = '' }) {
  const styles = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium leading-5 border tracking-wide whitespace-nowrap ${
        mono ? 'font-mono' : 'font-sans'
      } ${styles} ${className}`}
    >
      {children}
    </span>
  );
}
