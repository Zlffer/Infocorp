import React, { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import GameImage from './GameImage';
import { MatchBadge, TrigramHint } from './SearchField';

const TYPE_LABELS = { weapons: 'Зброя', cyberware: 'Кібервироби', characters: 'Персонажі', quests: 'Сюжет', builds: 'Білди' };

/** Пошук трійками в усій базі. inline показує результати під полем, а не поверх сторінки. */
export default function GlobalSearch({ placeholder = 'Пошук у всій базі', inline = false, initial = '' }) {
  const [query, setQuery] = useState(initial);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('idle');
  const [open, setOpen] = useState(inline);
  const [cursor, setCursor] = useState(-1);
  const box = useRef(null);
  const listId = useId();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!inline) setOpen(false);
  }, [location, inline]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setItems([]);
      setStatus('idle');
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      api
        .search(query)
        .then((found) => {
          if (!active) return;
          setItems(found);
          setCursor(-1);
          setStatus('done');
        })
        .catch(() => active && setStatus('error'));
    }, 140);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  function go(item) {
    if (!inline) setQuery('');
    navigate(item.url);
  }
  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      setOpen(true);
      setCursor((c) => (c + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
    } else if (e.key === 'Enter' && items.length) {
      e.preventDefault();
      go(items[Math.max(0, cursor)]);
    } else if (e.key === 'Escape' && !inline) setOpen(false);
  }

  const showList = open && status !== 'idle';
  return (
    <div
      ref={box}
      className="relative w-full"
      onBlur={(e) => !inline && !box.current.contains(e.relatedTarget) && setOpen(false)}
    >
      <Search className="pointer-events-none absolute left-3 top-[14px] h-4 w-4 text-ink-muted" aria-hidden="true" />
      <input
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={cursor >= 0 ? `${listId}-${cursor}` : undefined}
        aria-label="Пошук у всій базі"
        autoComplete="off"
        maxLength={80}
        value={query}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="field pl-9"
      />
      {inline && <TrigramHint query={query} className="mt-3" />}
      {showList && (
        <div className={inline ? 'mt-4' : 'absolute inset-x-0 top-full z-40 mt-1 max-h-[70vh] overflow-y-auto border border-graphite-600 bg-graphite-900 shadow-[0_18px_40px_rgba(0,0,0,0.55)]'}>
          {!inline && <TrigramHint query={query} className="border-b border-graphite-700 p-3" />}
          {status === 'error' && <p className="p-4 text-sm text-ink-secondary">Пошук не відповідає. Перевір, чи запущено сервер.</p>}
          {status === 'done' && items.length === 0 && (
            <p className={`text-sm text-ink-secondary ${inline ? '' : 'p-4'}`}>Немає збігів за тріадами. Спробуй коротший фрагмент назви.</p>
          )}
          <ul id={listId} role="listbox" aria-label="Результати" className={inline ? 'divide-y divide-graphite-700 border-y border-graphite-700' : ''}>
            {items.slice(0, inline ? 4 : 8).map((item, i) => (
              <li key={`${item.type}-${item.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === cursor}>
                <button
                  type="button"
                  tabIndex={inline ? 0 : -1}
                  onMouseDown={(e) => !inline && e.preventDefault()}
                  onClick={() => go(item)}
                  className={`flex min-h-[56px] w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-graphite-800 ${i === cursor ? 'bg-graphite-800' : ''}`}
                >
                  {item.type === 'builds' ? (
                    <span className="flex h-10 w-14 shrink-0 items-center justify-center bg-graphite-800 text-xs text-ink-muted">Білд</span>
                  ) : (
                    <GameImage type={item.type} item={item} size="sm" alt="" className="h-10 w-14 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-primary">{item.title}</span>
                    <span className="block truncate text-sm text-ink-secondary">{TYPE_LABELS[item.type]}: {item.subtitle}</span>
                  </span>
                  <span className="hidden shrink-0 sm:block"><MatchBadge match={item.match} /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
