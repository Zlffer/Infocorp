import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import GameImage from './GameImage';

const VIEW = {
  weapons: (w) => ({ to: `/weapons?item=${w.id}`, title: w.name, meta: w.categoryUa }),
  quests: (q) => ({ to: `/story?item=${q.id}`, title: q.titleUa, meta: `${q.act}, ${q.title}` }),
  characters: (c) => ({ to: `/characters?item=${c.id}`, title: c.nameUa, meta: c.role }),
  cyberware: (c) => ({ to: `/cyberware?item=${c.id}`, title: c.name, meta: c.slotUa }),
  builds: (b) => ({ to: `/builds?item=${b.id}`, title: b.name, meta: `${b.role}, ${b.operatingSystem}` }),
};

/** Рядок-посилання на будь-який запис бази: мініатюра, назва, уточнення. */
export default function EntityLink({ type, item, note }) {
  const { to, title, meta } = VIEW[type](item);
  return (
    <Link
      to={to}
      className="group flex min-h-[60px] items-center gap-3 border border-graphite-700 bg-graphite-850 pr-3 transition-colors hover:border-signal-red"
    >
      {type !== 'builds' && (
        <GameImage type={type} item={item} size="sm" alt="" className="h-[60px] w-[76px] shrink-0 bg-graphite-800" />
      )}
      <span className={`min-w-0 flex-1 py-2 ${type === 'builds' ? 'pl-4' : ''}`}>
        <span className="block text-sm font-semibold text-ink-primary">{title}</span>
        <span className="block text-sm text-ink-secondary">{note || meta}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-signal-bright" aria-hidden="true" />
    </Link>
  );
}

export function EntityList({ type, items }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <EntityLink type={type} item={item} />
        </li>
      ))}
    </ul>
  );
}

/** Компактний чип зброї для карток, де рядок завеликий. */
export function WeaponChip({ weapon }) {
  return (
    <Link
      to={`/weapons?item=${weapon.id}`}
      className="inline-flex min-h-[40px] items-center gap-2 border border-graphite-600 bg-graphite-800 pr-2.5 text-sm font-medium text-ink-primary transition-colors hover:border-signal-red"
    >
      <GameImage type="weapons" item={weapon} size="sm" alt="" className="h-[38px] w-[68px] shrink-0" />
      {weapon.name}
    </Link>
  );
}
