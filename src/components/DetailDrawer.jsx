import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';

/** Спливаюче віконце праворуч, спільне для зброї, сюжету, кібервиробів, персонажів і білдів. */
export default function DetailDrawer({ type, id, onClose, label, children }) {
  const ref = useRef(null);
  const { data, error, loading, reload } = useApi(() => api.item(type, id), [type, id]);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
      if (dialog.open) dialog.close();
    };
  }, []);
  useEffect(() => {
    ref.current.scrollTop = 0;
  }, [id]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="min-h-full">
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-graphite-700 bg-graphite-900 pl-5 pr-2">
          <span className="text-sm text-ink-secondary">{label}</span>
          <button type="button" onClick={onClose} aria-label="Закрити" className="btn btn-quiet px-3">
            <X className="h-5 w-5" />
          </button>
        </div>
        {error ? (
          <div className="space-y-4 p-6">
            <p className="text-sm text-ink-primary">{error.message}</p>
            {error.status !== 404 && (
              <button type="button" onClick={reload} className="btn btn-secondary">Спробувати ще раз</button>
            )}
          </div>
        ) : loading || data?.id !== id ? (
          <div className="animate-pulse space-y-4 p-6" aria-label="Завантаження">
            <div className="aspect-video bg-graphite-800" />
            <div className="h-7 w-2/3 bg-graphite-800" />
            <div className="h-24 bg-graphite-800" />
          </div>
        ) : (
          children(data)
        )}
      </div>
    </dialog>
  );
}

export function DrawerSection({ title, children }) {
  return (
    <section className="border-t border-graphite-700 px-5 py-6 sm:px-6">
      <h3 className="mb-3 text-base font-semibold text-ink-primary">{title}</h3>
      {children}
    </section>
  );
}
