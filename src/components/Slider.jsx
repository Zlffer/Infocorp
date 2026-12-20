import React, { useId } from 'react';

export default function Slider({ label, hint, value, min, max, onChange, marks, invalid }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium text-ink-primary">{label}</label>
        <span className={`font-semibold tabular-nums ${invalid ? 'text-signal-bright' : 'text-ink-primary'}`}>
          {value}<span className="font-normal text-ink-muted"> / {max}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="signal-slider mt-1"
        style={{ '--fill': `${((value - min) / (max - min)) * 100}%` }}
      />
      {marks && (
        <div className="relative h-5 text-xs text-ink-muted" aria-hidden="true">
          {marks.map((m) => (
            <span
              key={m}
              className={`absolute -translate-x-1/2 tabular-nums ${value >= m ? 'text-ink-primary' : ''}`}
              style={{ left: `calc(8px + (100% - 16px) * ${(m - min) / (max - min)})` }}
            >
              {m}
            </span>
          ))}
        </div>
      )}
      {hint && <p className="text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}
