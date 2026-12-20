import React from 'react';

export function PageSkeleton({ cards = 6 }) {
  return (
    <div className="animate-pulse space-y-6" aria-label="Завантаження">
      <div className="h-10 w-72 max-w-full bg-graphite-800" />
      <div className="h-11 bg-graphite-900" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="h-64 bg-graphite-900" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="tactical-panel tactical-panel-accent max-w-xl space-y-4 p-6" role="alert">
      <h2 className="text-lg font-semibold">Дані не завантажилися</h2>
      <p className="text-sm text-ink-secondary">{error.message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn btn-secondary">Спробувати ще раз</button>}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="tactical-panel flex flex-col items-start gap-3 p-6 sm:p-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="max-w-[60ch] text-sm text-ink-secondary">{children}</p>}
      {action}
    </div>
  );
}

/** Повідомлення про результат дії; читач екрана озвучує його одразу. */
export function Notice({ notice }) {
  return (
    <div aria-live="polite">
      {notice && (
        <div
          className={`border p-4 text-sm ${
            notice.type === 'error' ? 'border-signal-red bg-signal-wash' : 'border-tier-success bg-tier-success/10'
          }`}
        >
          <p className="font-medium text-ink-primary">{notice.text}</p>
          {notice.details?.length > 0 && (
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink-secondary">
              {notice.details.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
