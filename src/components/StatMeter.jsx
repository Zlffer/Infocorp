import React from 'react';

export default function StatMeter({ label, value, max = 100, color = '#E1262D', displayValue }) {
  const pct = Math.max(0, Math.min(100, ((Number(value) || 0) / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink-secondary">{label}</span>
        <span className="font-semibold tabular-nums text-ink-primary">{displayValue ?? value}</span>
      </div>
      <div className="h-1.5 bg-graphite-700">
        <div className="h-full origin-left transition-transform duration-300 ease-out" style={{ transform: `scaleX(${pct / 100})`, backgroundColor: color }} />
      </div>
    </div>
  );
}
