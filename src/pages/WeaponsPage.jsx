import React, { useMemo, useState } from 'react';
import { Check, LayoutGrid, List, Plus, X } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useItemParam } from '../hooks/useItemParam';
import { SEARCH_FIELDS, searchByTrigrams } from '../utils/trigramSearch';
import { ACQUISITION_FILTERS, techTone } from '../config/acquisition';
import PageHeader from '../components/PageHeader';
import SearchField, { MatchBadge } from '../components/SearchField';
import TagBadge from '../components/TagBadge';
import GameImage, { useHasImage } from '../components/GameImage';
import WeaponIcon from '../components/WeaponIcon';
import Acquisition, { LockBadge, SourceLine } from '../components/Acquisition';
import DetailDrawer, { DrawerSection } from '../components/DetailDrawer';
import { useLinker } from '../components/Mentions';
import { EntityList } from '../components/EntityLink';
import { EmptyState, ErrorState, PageSkeleton } from '../components/States';

const CATEGORIES = [
  ['ALL', 'Уся зброя'],
  ['Pistol', 'Пістолети'],
  ['Revolver', 'Револьвери'],
  ['SMG', 'Пістолети-кулемети'],
  ['Rifle', 'Гвинтівки'],
  ['Shotgun', 'Дробовики'],
  ['Sniper', 'Снайперські'],
  ['Melee', 'Ближній бій'],
];
const SORTS = {
  dps: ['За DPS', (a, b) => b.dps - a.dps],
  damage: ['За шкодою пострілу', (a, b) => b.damage - a.damage],
  name: ['За назвою', (a, b) => a.name.localeCompare(b.name)],
};
const INITIAL = { category: 'ALL', tech: 'ALL', source: 'ALL', content: 'ALL' };

function Select({ label, value, onChange, children }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field w-full sm:w-auto">
      {children}
    </select>
  );
}

function CompareButton({ active, onClick, name }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? `Прибрати ${name} з порівняння` : `Додати ${name} до порівняння`}
      className={`relative z-10 inline-flex min-h-[40px] shrink-0 items-center gap-1.5 border px-3 text-sm font-medium transition-colors ${
        active ? 'border-signal-red bg-signal-wash text-ink-primary' : 'border-graphite-600 text-ink-secondary hover:border-graphite-500 hover:text-ink-primary'
      }`}
    >
      {active ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
      Порівняти
    </button>
  );
}

function CompareTable({ weapons, onRemove, onClear }) {
  const rows = [
    ['Розрахунковий DPS', (w) => w.dps, true],
    ['Шкода пострілу', (w) => w.damage, true],
    ['Атак за секунду', (w) => w.attackSpeed, true],
    ['Шанс криту', (w) => w.critChance, true, '%'],
    ['Критична шкода', (w) => w.critDamage, true, '%'],
    ['Пробиття броні', (w) => w.armorPen, true, '%'],
    ['Отримання', (w) => <LockBadge weapon={w} />],
  ];
  return (
    <section className="tactical-panel tactical-panel-accent" aria-label="Порівняння зброї">
      <div className="flex items-center justify-between border-b border-graphite-700 py-2 pl-5 pr-2">
        <h2 className="text-lg font-semibold">Порівняння</h2>
        <button type="button" onClick={onClear} className="btn btn-quiet">Очистити</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-graphite-700 align-bottom">
              <td className="w-44 px-5 py-3" />
              {weapons.map((w) => (
                <th key={w.id} scope="col" className="px-4 py-3 text-left">
                  <WeaponIcon category={w.category} className="mb-2 h-8 w-20 text-ink-secondary" />
                  <span className="flex items-center gap-1 font-semibold text-ink-primary">
                    {w.name}
                    <button type="button" onClick={() => onRemove(w.id)} aria-label={`Прибрати ${w.name}`} className="flex h-9 w-9 items-center justify-center text-ink-muted hover:text-ink-primary"><X className="h-4 w-4" /></button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-graphite-700">
            {rows.map(([label, get, numeric, unit = '']) => {
              const best = numeric ? Math.max(...weapons.map(get)) : null;
              return (
                <tr key={label}>
                  <th scope="row" className="px-5 py-3 text-left font-normal text-ink-secondary">{label}</th>
                  {weapons.map((w) => (
                    <td key={w.id} className={`px-4 py-3 tabular-nums ${numeric && weapons.length > 1 && get(w) === best ? 'font-bold text-ink-primary' : 'text-ink-secondary'}`}>
                      {get(w)}{unit}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function WeaponCard({ weapon: w, onOpen, compared, onCompare }) {
  return (
    <article className="group relative flex flex-col border border-graphite-700 bg-graphite-900 transition-colors focus-within:border-signal-red hover:border-signal-red">
      <GameImage type="weapons" item={w} alt="" className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <LockBadge weapon={w} />
          <TagBadge tone={techTone(w.techType)}>{w.techType}</TagBadge>
          {w.iconic && <TagBadge tone="iconic">Іконічна</TagBadge>}
          {w.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold">
            <button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 focus-visible:outline-none">{w.name}</button>
          </h2>
          <p className="text-sm text-ink-secondary">{w.categoryUa}, {w.manufacturer}</p>
        </div>
        <SourceLine weapon={w} />
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-graphite-700 pt-3">
          <p className="text-sm text-ink-secondary">
            DPS <span className="text-lg font-semibold tabular-nums text-ink-primary">{w.dps}</span>{' '}
            <MatchBadge match={w.match} />
          </p>
          <CompareButton active={compared} onClick={onCompare} name={w.name} />
        </div>
      </div>
    </article>
  );
}

function WeaponDetails({ weapon: w, compared, onCompare }) {
  const hasPhoto = useHasImage('weapons', w.image);
  const [summary, effect] = useLinker(w.id)([w.summary, w.iconicPerk]);
  const hasPlace = useHasImage('weapons', `${w.image}-location`);
  const stats = [
    ['DPS', w.dps],
    ['Шкода', w.damage],
    ['Атак/с', w.attackSpeed],
    ['Шанс криту', `${w.critChance}%`],
    ['Крит. шкода', `+${w.critDamage}%`],
    ['Пробиття', `${w.armorPen}%`],
    ...(w.magazine ? [['Магазин', w.magazine], ['Перезарядка', `${w.reloadTime} с`]] : []),
  ];
  return (
    <>
      <GameImage type="weapons" item={w} className="aspect-[2/1]" />
      <div className="px-5 py-6 sm:px-6">
        <div className="mb-3 flex flex-wrap gap-1.5">
          <TagBadge tone={techTone(w.techType)}>{w.techType}</TagBadge>
          {w.iconic && <TagBadge tone="iconic">Іконічна</TagBadge>}
          {w.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">{w.name}</h2>
            <p className="text-base text-ink-secondary">{w.nameUa}</p>
          </div>
          {hasPhoto && <WeaponIcon category={w.category} title={w.categoryUa} className="h-10 w-24 shrink-0 text-ink-secondary" />}
        </div>
        <p className="mt-4 text-base leading-relaxed text-ink-secondary">{summary}</p>
        <p className="mt-3 text-base leading-relaxed text-ink-primary">{effect}</p>
        <dl className="mt-5 grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5"><CompareButton active={compared} onClick={onCompare} name={w.name} /></div>
      </div>
      <DrawerSection title="Як отримати">
        <Acquisition weapon={w} />
        {hasPlace && (
          <GameImage type="weapons" item={w} variant="-location" alt={`Місце, де знаходиться ${w.name}`} className="mt-4 aspect-[16/9]" />
        )}
      </DrawerSection>
      <DrawerSection title="Білди з цією зброєю">
        {w.builds.length ? <EntityList type="builds" items={w.builds} /> : <p className="text-sm text-ink-secondary">Поки жоден білд її не використовує.</p>}
      </DrawerSection>
      {w.characters.length > 0 && (
        <DrawerSection title="Пов&apos;язані персонажі">
          <EntityList type="characters" items={w.characters} />
        </DrawerSection>
      )}
    </>
  );
}

export default function WeaponsPage() {
  const { data: weapons, error, reload } = useApi(() => api.list('weapons'));
  const [itemId, open, close] = useItemParam();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(INITIAL);
  const [sort, setSort] = useState('dps');
  const [view, setView] = useState('grid');
  const [compare, setCompare] = useState([]);
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));

  const visible = useMemo(() => {
    if (!weapons) return [];
    const bySource = ACQUISITION_FILTERS.find((f) => f.id === filters.source).test;
    const list = weapons.filter(
      (w) =>
        (filters.category === 'ALL' || w.category === filters.category) &&
        (filters.tech === 'ALL' || w.techType === filters.tech) &&
        (filters.content === 'ALL' ||
          (filters.content === 'ICONIC' ? w.iconic : filters.content === 'PL' ? w.dlc : !w.dlc)) &&
        bySource(w),
    );
    return query.trim()
      ? searchByTrigrams(list, query, SEARCH_FIELDS.weapons)
      : [...list].sort(SORTS[sort][1]);
  }, [weapons, filters, query, sort]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!weapons) return <PageSkeleton />;

  const toggleCompare = (id) =>
    setCompare((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-3)));
  const reset = () => {
    setQuery('');
    setFilters(INITIAL);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Зброя"
        description="Дізнайся, де взяти кожен ствол, чи не закриє його вибір у сюжеті та який білд розкриє його найкраще."
        actions={
          <div className="inline-flex border border-graphite-600" role="group" aria-label="Вигляд">
            {[['grid', LayoutGrid, 'Картки'], ['table', List, 'Таблиця']].map(([id, Icon, label]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`inline-flex min-h-[42px] items-center gap-2 px-3.5 text-sm font-medium ${view === id ? 'bg-graphite-700 text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
        }
      />
      <div className="flex flex-col gap-3 xl:flex-row">
        <SearchField value={query} onChange={setQuery} placeholder="Назва українською чи англійською, можна з помилкою" label="Пошук зброї" />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Select label="Спосіб отримання" value={filters.source} onChange={set('source')}>
            {ACQUISITION_FILTERS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </Select>
          <Select label="Технологія" value={filters.tech} onChange={set('tech')}>
            <option value="ALL">Усі технології</option>
            {['Power', 'Tech', 'Smart'].map((t) => <option key={t}>{t}</option>)}
          </Select>
          <Select label="Контент" value={filters.content} onChange={set('content')}>
            <option value="ALL">Увесь контент</option>
            <option value="ICONIC">Лише іконічна</option>
            <option value="BASE">Базова гра</option>
            <option value="PL">Phantom Liberty</option>
          </Select>
          <Select label="Сортування" value={sort} onChange={setSort}>
            {Object.entries(SORTS).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Клас зброї">
        {CATEGORIES.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filters.category === id} onClick={() => set('category')(id)} className="chip gap-2">
            {id !== 'ALL' && <WeaponIcon category={id} className="h-3.5 w-8" />}
            {label}
          </button>
        ))}
      </div>

      {compare.length > 0 && (
        <CompareTable weapons={compare.map((id) => weapons.find((w) => w.id === id))} onRemove={toggleCompare} onClear={() => setCompare([])} />
      )}

      <p className="text-sm text-ink-muted" aria-live="polite">Показано {visible.length} з {weapons.length}</p>
      {visible.length === 0 ? (
        <EmptyState title="Нічого не знайшлося" action={<button type="button" onClick={reset} className="btn btn-secondary">Скинути пошук і фільтри</button>}>
          Спробуй коротший фрагмент назви або прибери частину фільтрів.
        </EmptyState>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((w) => (
            <WeaponCard key={w.id} weapon={w} onOpen={() => open(w.id)} compared={compare.includes(w.id)} onCompare={() => toggleCompare(w.id)} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto border border-graphite-700 bg-graphite-900">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-graphite-700 text-ink-muted">
              <tr>
                {['Зброя', 'Технологія', 'Отримання'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
                {['Шкода', 'DPS'].map((h) => <th key={h} scope="col" className="px-4 py-3 text-right font-medium">{h}</th>)}
                <th scope="col" className="px-4 py-3"><span className="sr-only">Порівняння</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-graphite-700">
              {visible.map((w) => (
                <tr key={w.id} className="relative transition-colors hover:bg-graphite-850">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <GameImage type="weapons" item={w} size="sm" alt="" className="h-12 w-20 shrink-0" />
                      <div>
                        <button type="button" onClick={() => open(w.id)} className="text-left font-semibold text-ink-primary after:absolute after:inset-0">{w.name}</button>
                        <p className="text-ink-secondary">{w.categoryUa} <MatchBadge match={w.match} /></p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5"><TagBadge tone={techTone(w.techType)}>{w.techType}</TagBadge></td>
                  <td className="px-4 py-2.5"><LockBadge weapon={w} /></td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-ink-secondary">{w.damage}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{w.dps}</td>
                  <td className="px-4 py-2.5 text-right"><CompareButton active={compare.includes(w.id)} onClick={() => toggleCompare(w.id)} name={w.name} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {itemId && (
        <DetailDrawer type="weapons" id={itemId} onClose={close} label="Зброя">
          {(w) => <WeaponDetails weapon={w} compared={compare.includes(w.id)} onCompare={() => toggleCompare(w.id)} />}
        </DetailDrawer>
      )}
    </div>
  );
}
