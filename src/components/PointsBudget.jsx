import React from 'react';

function Counter({ label, used, total }) {
  const free = total - used;
  return (
    <div className="flex-1">
      <dt className="text-sm text-ink-secondary">{label}</dt>
      <dd className={`mt-0.5 text-2xl font-semibold tabular-nums ${free < 0 ? 'text-signal-bright' : 'text-ink-primary'}`}>
        {used}<span className="text-base font-normal text-ink-muted"> з {total}</span>
      </dd>
      <dd className={`text-sm ${free < 0 ? 'text-signal-bright' : 'text-ink-muted'}`}>
        {free < 0 ? `забагато на ${-free}` : `вільно ${free}`}
      </dd>
    </div>
  );
}

/** Два окремі гаманці: очки атрибутів і очки перків. */
export default function PointsBudget({ attributesUsed, attributesTotal, perksUsed, perksTotal }) {
  return (
    <dl className="flex gap-6" aria-live="polite">
      <Counter label="Очки атрибутів" used={attributesUsed} total={attributesTotal} />
      <Counter label="Очки перків" used={perksUsed} total={perksTotal} />
    </dl>
  );
}
