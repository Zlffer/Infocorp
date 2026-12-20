import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, SlidersHorizontal, Star } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useItemParam } from '../hooks/useItemParam';
import { useApp } from '../context/AppContext';
import { SEARCH_FIELDS, searchByTrigrams } from '../utils/trigramSearch';
import { ATTRIBUTE_KEYS, ATTR_LABELS_UA, MAX_ATTRIBUTE, perkIndex } from '../utils/calculations';
import PageHeader from '../components/PageHeader';
import SearchField, { MatchBadge } from '../components/SearchField';
import TagBadge from '../components/TagBadge';
import StatMeter from '../components/StatMeter';
import ConfirmButton from '../components/ConfirmButton';
import DetailDrawer, { DrawerSection } from '../components/DetailDrawer';
import Mentions from '../components/Mentions';
import { EntityList, WeaponChip } from '../components/EntityLink';
import { EmptyState, ErrorState, Notice, PageSkeleton } from '../components/States';

function BuildCard({ build: b, active, onOpen }) {
  return (
    <article className="relative flex flex-col gap-4 border border-graphite-700 bg-graphite-900 p-5 transition-colors focus-within:border-signal-red hover:border-signal-red">
      <div>
        <div className="mb-2 flex flex-wrap gap-1.5">
          <TagBadge>{b.operatingSystem}</TagBadge>
          {b.dlcRequired && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
          {active && <TagBadge tone="success">Активний</TagBadge>}
        </div>
        <h3 className="text-lg font-semibold">
          <button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 focus-visible:outline-none">{b.name}</button>
        </h3>
        <p className="text-sm text-ink-secondary">{b.role} <MatchBadge match={b.match} /></p>
      </div>
      <p className="text-sm leading-relaxed text-ink-secondary">{b.playstyle}</p>
      <div className="relative z-10 flex flex-wrap gap-2">{b.weapons.map((w) => <WeaponChip key={w.id} weapon={w} />)}</div>
      <dl className="mt-auto flex gap-6 border-t border-graphite-700 pt-4">
        {[['Рейтинг', b.metrics.combatRating], ['Синергія', `${b.metrics.synergy}%`], ['DPS', b.metrics.avgDps]].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-ink-muted">{k}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <Link to={b.preset ? `/constructor?base=${b.id}` : `/constructor?edit=${b.id}`} className="btn btn-secondary relative z-10">
        {b.preset ? <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> : <Pencil className="h-4 w-4" aria-hidden="true" />}
        {b.preset ? 'Взяти за основу' : 'Редагувати'}
      </Link>
    </article>
  );
}

export default function BuildsPage() {
  const { user, activeBuildId, activateBuild } = useApp();
  const { data: builds, error, reload } = useApi(() => api.list('builds'), [user?.id]);
  const { data: attributes } = useApi(api.attributes);
  const [itemId, open, close] = useItemParam();
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(null);

  const visible = useMemo(() => searchByTrigrams(builds || [], query, SEARCH_FIELDS.builds), [builds, query]);
  const perks = useMemo(() => perkIndex(attributes || []), [attributes]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!builds) return <PageSkeleton />;

  async function act(action, text) {
    try {
      await action();
      setNotice({ type: 'success', text });
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    }
    close();
  }
  const group = (title, list) =>
    list.length > 0 && (
      <section className="pt-2">
        <h2 className="mb-3 text-xl font-semibold">{title}</h2>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((b) => <BuildCard key={b.id} build={b} active={b.id === activeBuildId} onOpen={() => open(b.id)} />)}
        </div>
      </section>
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Готові білди"
        description="Набори зброї, перків і кібервиробів. Візьми будь-який за основу й зміни під себе в конструкторі."
        actions={<Link to="/constructor" className="btn btn-primary"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Зібрати з нуля</Link>}
      />
      <Notice notice={notice} />
      <SearchField value={query} onChange={setQuery} placeholder="Назва, роль або операційна система" label="Пошук білдів" />
      {visible.length === 0 && <EmptyState title="Такого білду немає" action={<button type="button" onClick={() => setQuery('')} className="btn btn-secondary">Очистити пошук</button>} />}
      {group('Мої білди', visible.filter((b) => !b.preset))}
      {group('Готові', visible.filter((b) => b.preset))}

      {itemId && (
        <DetailDrawer type="builds" id={itemId} onClose={close} label="Білд">
          {(b) => (
            <>
              <div className="px-5 py-6 sm:px-6">
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <TagBadge>{b.operatingSystem}</TagBadge>
                  <TagBadge>Рівень {b.level}</TagBadge>
                  {b.dlcRequired && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
                </div>
                <h2 className="text-2xl font-bold">{b.name}</h2>
                <p className="text-base text-ink-secondary">{b.role}</p>
                <p className="mt-4 text-base leading-relaxed"><Mentions>{b.playstyle}</Mentions></p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link to={b.preset ? `/constructor?base=${b.id}` : `/constructor?edit=${b.id}`} className="btn btn-primary">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />{b.preset ? 'Змінити під себе' : 'Редагувати'}
                  </Link>
                  {user && b.id !== activeBuildId && (
                    <button type="button" onClick={() => act(() => activateBuild(b.id), `«${b.name}» тепер активний білд.`)} className="btn btn-secondary"><Star className="h-4 w-4" aria-hidden="true" />Зробити активним</button>
                  )}
                  {!b.preset && (
                    <ConfirmButton question="Точно видалити?" onConfirm={() => act(async () => { await api.deleteBuild(b.id); reload(); }, `«${b.name}» видалено.`)}>Видалити</ConfirmButton>
                  )}
                </div>
                <dl className="mt-6 grid grid-cols-3 gap-4">
                  {[['Рейтинг', b.metrics.combatRating], ['Синергія', `${b.metrics.synergy}%`], ['Середній DPS', b.metrics.avgDps], ["Здоров'я", b.metrics.maxHp], ['Броня', b.metrics.armor], ['RAM', b.metrics.ram]].map(([k, v]) => (
                    <div key={k}><dt className="text-sm text-ink-muted">{k}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd></div>
                  ))}
                </dl>
              </div>
              <DrawerSection title="Зброя">
                {b.weapons.length ? <EntityList type="weapons" items={b.weapons} /> : <p className="text-sm text-ink-secondary">Зброю ще не обрано.</p>}
              </DrawerSection>
              <DrawerSection title="Атрибути">
                <div className="space-y-3">
                  {ATTRIBUTE_KEYS.map((k) => <StatMeter key={k} label={ATTR_LABELS_UA[k]} value={b.attributes[k]} max={MAX_ATTRIBUTE} />)}
                </div>
              </DrawerSection>
              <DrawerSection title={`Перки: ${b.metrics.perkPointsUsed} з ${b.metrics.perkPointsTotal} очок`}>
                <ul className="space-y-2.5">
                  {b.perks.map((id) => perks.get(id)).filter(Boolean).map((p) => (
                    <li key={p.id} className="flex items-baseline justify-between gap-4 text-sm">
                      <span><Link to={`/progression?perk=${p.id}`} className="font-semibold underline decoration-signal-red underline-offset-4 hover:text-signal-bright">{p.nameUa}</Link> <span className="text-ink-secondary">{p.attrName} {p.requiredLevel}</span></span>
                      <span className="shrink-0 tabular-nums text-ink-secondary">{p.perkCost} оч.</span>
                    </li>
                  ))}
                </ul>
              </DrawerSection>
              {b.cyberware.length > 0 && <DrawerSection title="Рекомендовані кібервироби"><EntityList type="cyberware" items={b.cyberware} /></DrawerSection>}
            </>
          )}
        </DetailDrawer>
      )}
    </div>
  );
}
