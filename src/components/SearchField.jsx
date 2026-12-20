import React from 'react';
import { Search, X } from 'lucide-react';
import { buildTrigrams } from '../utils/trigramSearch';

export function TrigramHint({ query, className = '' }) {
  const grams = buildTrigrams(query);
  if (grams.length === 0) return null;
  return (
    <p className={`flex flex-wrap items-center gap-1.5 text-sm text-ink-secondary ${className}`}>
      <span className="mr-1">Шукаю за тріадами:</span>
      {grams.slice(0, 14).map((g) => (
        <span key={g} className="border border-graphite-600 bg-graphite-800 px-1.5 font-mono text-ink-primary">{g}</span>
      ))}
      {grams.length > 14 && <span>і ще {grams.length - 14}</span>}
    </p>
  );
}

/** Поле пошуку трійками з показом тріад, на які розбито запит. */
export default function SearchField({ value, onChange, placeholder, label = 'Пошук', hint = true }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="field pl-9 pr-11"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Очистити пошук"
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {hint && <TrigramHint query={value} className="mt-2" />}
    </div>
  );
}

export function MatchBadge({ match }) {
  if (!match || match.queryGrams.length === 0) return null;
  return <span className="text-sm text-signal-bright tabular-nums">збіг {match.percent}%</span>;
}
