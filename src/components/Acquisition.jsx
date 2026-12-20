import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { LOCKS, SOURCES } from '../config/acquisition';
import TagBadge from './TagBadge';
import { useLinker } from './Mentions';

export function LockBadge({ weapon }) {
  const lock = LOCKS[weapon.lock.kind];
  return (
    <TagBadge tone={lock.tone}>
      <lock.icon className="h-3.5 w-3.5" aria-hidden="true" />
      {lock.short}
    </TagBadge>
  );
}

/** Коротко для картки: спосіб і місце. */
export function SourceLine({ weapon }) {
  const [first] = weapon.sources;
  const { icon: Icon, label } = SOURCES[first.type];
  return (
    <p className="flex items-start gap-2 text-sm text-ink-secondary">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
      <span className="line-clamp-2"><span className="text-ink-primary">{label}:</span> {first.where}</span>
    </p>
  );
}

/** Повний блок «Як отримати» для вікна зброї. */
export default function Acquisition({ weapon }) {
  const lock = LOCKS[weapon.lock.kind];
  const link = useLinker(weapon.id);
  const [lockNote, lockChoice] = link([weapon.lock.note, weapon.lock.choice || '']);
  return (
    <div className="space-y-4">
      <div className={`border p-4 ${lock.tone === 'warning' ? 'border-tier-warning/60 bg-tier-warning/10' : 'border-graphite-600 bg-graphite-850'}`}>
        <p className="flex items-center gap-2 font-semibold text-ink-primary">
          <lock.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {lock.label}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{lockNote}</p>
        {weapon.lock.choice && (
          <p className="mt-2 text-sm text-ink-primary">Потрібний вибір: «{lockChoice}»</p>
        )}
        {weapon.lock.missable && (
          <p className="mt-2 flex items-center gap-2 text-sm text-[#ECA84E]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Можна пропустити назавжди
          </p>
        )}
        {weapon.lock.quest && (
          <Link to={`/story?item=${weapon.lock.quest.id}`} className="mt-2 inline-flex min-h-[40px] items-center text-sm font-semibold text-signal-bright underline decoration-signal-red/50 underline-offset-4 hover:decoration-signal-bright">
            Відкрити завдання «{weapon.lock.quest.titleUa}»
          </Link>
        )}
      </div>
      <ul className="space-y-4">
        {weapon.sources.map((s) => {
          const { icon: Icon, label } = SOURCES[s.type];
          const [where, note] = link([s.where, s.note]);
          return (
            <li key={s.type + s.where} className="flex gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-signal-bright" aria-hidden="true" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold text-ink-primary">{label}</p>
                <p className="text-ink-primary">{where}</p>
                {s.note && <p className="text-ink-secondary">{note}</p>}
                {s.quest && s.quest.id !== weapon.lock.quest?.id && (
                  <Link to={`/story?item=${s.quest.id}`} className="inline-flex min-h-[40px] items-center font-semibold text-signal-bright underline decoration-signal-red/50 underline-offset-4 hover:decoration-signal-bright">
                    Завдання «{s.quest.titleUa}»
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
