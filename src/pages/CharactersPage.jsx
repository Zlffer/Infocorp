import React, { useMemo, useState } from 'react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { useItemParam } from '../hooks/useItemParam';
import { SEARCH_FIELDS, searchByTrigrams } from '../utils/trigramSearch';
import PageHeader from '../components/PageHeader';
import SearchField, { MatchBadge } from '../components/SearchField';
import TagBadge from '../components/TagBadge';
import GameImage from '../components/GameImage';
import DetailDrawer, { DrawerSection } from '../components/DetailDrawer';
import Mentions from '../components/Mentions';
import { EntityList } from '../components/EntityLink';
import { EmptyState, ErrorState, PageSkeleton } from '../components/States';

export default function CharactersPage() {
  const { data: items, error, reload } = useApi(() => api.list('characters'));
  const { media } = useApp();
  const anyPhoto = Object.keys(media.characters || {}).length > 0;
  const [itemId, open, close] = useItemParam();
  const [query, setQuery] = useState('');
  const visible = useMemo(() => searchByTrigrams(items || [], query, SEARCH_FIELDS.characters), [items, query]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!items) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader title="Персонажі" description="Хто ці люди, у яких завданнях ти їх зустрінеш і яку зброю через них отримаєш. Обережно, є спойлери." />
      <SearchField value={query} onChange={setQuery} placeholder="Ім'я, роль або фракція" label="Пошук персонажів" />
      {visible.length === 0 ? (
        <EmptyState title="Такого персонажа немає" action={<button type="button" onClick={() => setQuery('')} className="btn btn-secondary">Очистити пошук</button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-5">
          {visible.map((c) => (
            <article key={c.id} className="relative border border-graphite-700 bg-graphite-900 transition-colors focus-within:border-signal-red hover:border-signal-red">
              <GameImage type="characters" item={c} alt="" className={anyPhoto ? 'aspect-[4/5]' : 'aspect-[16/10]'} />
              <div className="p-3 sm:p-4">
                <h2 className="text-base font-semibold sm:text-lg">
                  <button type="button" onClick={() => open(c.id)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">{c.nameUa}</button>
                </h2>
                <p className="mt-0.5 text-sm text-ink-secondary">{c.role}</p>
                <MatchBadge match={c.match} />
              </div>
            </article>
          ))}
        </div>
      )}
      {itemId && (
        <DetailDrawer type="characters" id={itemId} onClose={close} label="Персонаж">
          {(c) => (
            <>
              {media.characters?.[c.image] && <GameImage type="characters" item={c} className="aspect-[4/3]" />}
              <div className="px-5 py-6 sm:px-6">
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <TagBadge>{c.faction}</TagBadge>
                  <TagBadge tone={c.status === 'Залежить від вибору' ? 'warning' : 'neutral'}>{c.status}</TagBadge>
                  {c.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
                </div>
                <h2 className="text-2xl font-bold">{c.nameUa}</h2>
                <p className="text-base text-ink-secondary">{c.name}. <Mentions self={c.id}>{c.role}</Mentions></p>
                <p className="mt-4 text-base leading-relaxed"><Mentions self={c.id}>{c.summary}</Mentions></p>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary"><Mentions self={c.id}>{c.bio}</Mentions></p>
              </div>
              <DrawerSection title="Завдання"><EntityList type="quests" items={c.quests} /></DrawerSection>
              {c.weapons.length > 0 && <DrawerSection title="Зброя"><EntityList type="weapons" items={c.weapons} /></DrawerSection>}
            </>
          )}
        </DetailDrawer>
      )}
    </div>
  );
}
