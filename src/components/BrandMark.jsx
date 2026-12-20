import React from 'react';
import { BRAND } from '../config/brand';

export default function BrandMark({ showTagline = true }) {
  return (
    <span className="flex items-center gap-3">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <path d="M.75.75h24l6.500 6.500v24h-24L.75 24.750z" className="fill-graphite-900 stroke-graphite-500" strokeWidth="1.500" />
        <path d="M11 6.500h10V12H11z" className="fill-signal-red" />
        <path d="M11 14.500h10v11H11z" className="fill-ink-primary" />
      </svg>
      <span className="leading-tight">
        <span className="block font-display text-lg font-bold tracking-wide text-ink-primary">{BRAND.name}</span>
        {showTagline && <span className="block text-xs text-ink-muted">{BRAND.tagline}</span>}
      </span>
    </span>
  );
}
