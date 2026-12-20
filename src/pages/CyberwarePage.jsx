import React, { useMemo, useState } from 'react';
import { Coins, Trophy } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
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

const SOURCE = { buy: ['Купити', Coins], reward: ['Нагорода', Trophy] };

function SourceRow({ item, full }) {
  const [label, Icon] = SOURCE[item.acquisitionType] || SOURCE.buy;
  return (
    <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-secondary">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${full ? 'text-signal-bright' : 'text-ink-muted'}`} aria-hidden="true" />
      <span><span className="text-ink-primary">{label}:</span> {full ? <Mentions self={item.id}>{item.location}</Mentions> : item.acquisitionLabel}</span>
    </p>
  );
}

export default function CyberwarePage() {
  const { data: items, error, reload } = useApi(() => api.list('cyberware'));
  const [itemId, open, close] = useItemParam();
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState('ALL');

  const slots = useMemo(() => [...new Set((items || []).map((c) => c.slotUa))], [items]);
  const visible = useMemo(
    () => searchByTrigrams((items || []).filter((c) => slot === 'ALL' || c.slotUa === slot), query, SEARCH_FIELDS.cyberware),
    [items, slot, query],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!items) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader title="Кібервироби" description="Що дає кожен імплант, скільки місткості займає, де його взяти та в яких білдах він корисний." />
      <SearchField value={query} onChange={setQuery} placeholder="Наприклад, сандевістан або axolotl" label="Пошук кібервиробів" />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Слот">
        {['ALL', ...slots].map((s) => (
          <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)} className="chip">{s === 'ALL' ? 'Усі слоти' : s}</button>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState title="Нічого не знайшлося" action={<button type="button" onClick={() => { setQuery(''); setSlot('ALL'); }} className="btn btn-secondary">Скинути пошук</button>}>
          Спробуй інший фрагмент назви або інший слот.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((c) => (
            <article key={c.id} className="relative flex flex-col border border-graphite-700 bg-graphite-900 transition-colors focus-within:border-signal-red hover:border-signal-red">
              <GameImage type="cyberware" item={c} alt="" className="aspect-[16/9]" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex flex-wrap gap-1.5">
                  <TagBadge>{c.slotUa}</TagBadge>
                  {c.iconic && <TagBadge tone="iconic">Іконічний</TagBadge>}
                  {c.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
                </div>
                <div>
                  <h2 className="text-lg font-semibold">
                    <button type="button" onClick={() => open(c.id)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">{c.name}</button>
                  </h2>
                  <p className="text-sm text-ink-secondary">{c.manufacturer} <MatchBadge match={c.match} /></p>
                </div>
                <p className="line-clamp-2 text-sm leading-relaxed text-ink-secondary">{c.effect}</p>
                <div className="mt-auto space-y-2 border-t border-graphite-700 pt-3">
                  <SourceRow item={c} />
                  <p className="text-sm text-ink-secondary">Місткість <span className="font-semibold tabular-nums text-ink-primary">{c.capacityCost}</span></p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {itemId && (
        <DetailDrawer type="cyberware" id={itemId} onClose={close} label="Кібервиріб">
          {(c) => (
            <>
              <GameImage type="cyberware" item={c} className="aspect-[2/1]" />
              <div className="px-5 py-6 sm:px-6">
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <TagBadge>{c.slotUa}</TagBadge>
                  {c.iconic && <TagBadge tone="iconic">Іконічний</TagBadge>}
                  {c.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
                </div>
                <h2 className="text-2xl font-bold">{c.name}</h2>
                <p className="text-base text-ink-secondary">{c.nameUa}</p>
                <p className="mt-4 text-base leading-relaxed"><Mentions self={c.id}>{c.effect}</Mentions></p>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary"><Mentions self={c.id}>{c.summary}</Mentions></p>
                <dl className="mt-5 grid grid-cols-3 gap-4">
                  {[['Місткість', c.capacityCost], ['Броня', c.armor || 'немає'], ['Виробник', c.manufacturer]].map(([k, v]) => (
                    <div key={k}><dt className="text-sm text-ink-muted">{k}</dt><dd className="text-lg font-semibold leading-snug">{v}</dd></div>
                  ))}
                </dl>
              </div>
              <DrawerSection title="Як отримати"><SourceRow item={c} full /></DrawerSection>
              <DrawerSection title="Білди з цим імплантом"><EntityList type="builds" items={c.builds} /></DrawerSection>
            </>
          )}
        </DetailDrawer>
      )}
    </div>
  );
}
