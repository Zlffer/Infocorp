import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, GitBranch, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useItemParam } from '../hooks/useItemParam';
import { useApp } from '../context/AppContext';
import { SEARCH_FIELDS, searchByTrigrams } from '../utils/trigramSearch';
import PageHeader from '../components/PageHeader';
import SearchField, { MatchBadge } from '../components/SearchField';
import TagBadge from '../components/TagBadge';
import GameImage, { useHasImage } from '../components/GameImage';
import StatMeter from '../components/StatMeter';
import ConfirmButton from '../components/ConfirmButton';
import DetailDrawer, { DrawerSection } from '../components/DetailDrawer';
import { useLinker } from '../components/Mentions';
import { EntityList, WeaponChip } from '../components/EntityLink';
import { EmptyState, ErrorState, Notice, PageSkeleton } from '../components/States';

const FILTERS = [
  ['ALL', 'Усі завдання', () => true],
  ['choice', 'З важливим вибором', (q) => q.type === 'Branching' || q.choices.some((c) => c.weapons.length)],
  ['weapon', 'Дають зброю', (q) => q.weapons.length > 0],
  ['todo', 'Ще не пройдені', (q, done) => !done.includes(q.id)],
];

function QuestBadges({ quest: q }) {
  return (
    <>
      {q.pointOfNoReturn && (
        <TagBadge tone="warning"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />Точка неповернення</TagBadge>
      )}
      {q.type === 'Branching' && <TagBadge tone="tech"><GitBranch className="h-3.5 w-3.5" aria-hidden="true" />Розвилка</TagBadge>}
      {q.dlc && <TagBadge tone="crimson">Phantom Liberty</TagBadge>}
    </>
  );
}

function DoneToggle({ done, onToggle, title, compact }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Пройдено: ${title}`}
      onClick={onToggle}
      className={`relative z-10 inline-flex min-h-[44px] shrink-0 items-center gap-2.5 px-3 text-sm font-medium transition-colors ${done ? 'text-[#5EC799]' : 'text-ink-secondary hover:text-ink-primary'}`}
    >
      <span className={`flex h-6 w-6 items-center justify-center border ${done ? 'border-tier-success bg-tier-success text-obsidian' : 'border-graphite-500'}`}>
        {done && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
      </span>
      <span className={compact ? 'hidden sm:inline' : ''}>{done ? 'Пройдено' : 'Позначити'}</span>
    </button>
  );
}

function QuestDetails({ quest: q, done, onToggle }) {
  const hasPhoto = useHasImage('quests', q.image);
  const link = useLinker(q.id);
  const [location, faction] = link([q.location, q.faction]);
  const [summary, ...details] = link([q.summary, ...q.details]);
  const steps = link(q.steps);
  const choices = link(q.choices.flatMap((c) => [c.option, c.impact]));
  const [reward] = link([q.reward]);
  // Зброю, прив'язану до вибору, уже показано біля самого вибору.
  const byChoice = new Set(q.choices.flatMap((c) => c.weapons.map((w) => w.id)));
  const otherWeapons = q.weapons.filter((w) => !byChoice.has(w.id));
  return (
    <>
      {hasPhoto && <GameImage type="quests" item={q} className="aspect-[16/9]" />}
      <div className="px-5 py-6 sm:px-6">
        <div className="mb-3 flex flex-wrap gap-1.5"><TagBadge>{q.act}</TagBadge><QuestBadges quest={{ ...q, dlc: false }} /></div>
        <h2 className="text-2xl font-bold">{q.titleUa}</h2>
        <p className="text-base text-ink-secondary">{q.title}</p>
        <p className="mt-3 flex items-start gap-2 text-sm text-ink-secondary"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{location}. Учасники: {faction}</span></p>
        <div className="mt-4 space-y-3 text-base leading-relaxed">
          <p>{summary}</p>
          {details.map((p, i) => <p key={q.details[i]} className="text-ink-secondary">{p}</p>)}
        </div>
        <div className="-ml-3 mt-3"><DoneToggle done={done} onToggle={onToggle} title={q.titleUa} /></div>
      </div>
      <DrawerSection title="Хід завдання">
        <ol className="space-y-2.5">
          {q.steps.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm leading-relaxed">
              <span className="w-5 shrink-0 text-right font-semibold tabular-nums text-signal-bright">{i + 1}</span><span>{steps[i]}</span>
            </li>
          ))}
        </ol>
      </DrawerSection>
      {q.choices.length > 0 && (
        <DrawerSection title="Вибори та наслідки">
          <ul className="space-y-3">
            {q.choices.map((c, i) => (
              <li key={c.id} className={`border p-4 ${c.weapons.length ? 'border-tier-warning/60' : 'border-graphite-600'}`}>
                <p className="font-semibold">{choices[i * 2]}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{choices[i * 2 + 1]}</p>
                {c.weapons.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-2 text-sm text-ink-primary">Цей вибір відкриває зброю</p>
                    <EntityList type="weapons" items={c.weapons} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}
      <DrawerSection title="Нагорода">
        <p className="text-sm leading-relaxed text-ink-secondary">{reward}</p>
        {otherWeapons.length > 0 && <div className="mt-3"><EntityList type="weapons" items={otherWeapons} /></div>}
      </DrawerSection>
      {q.characters.length > 0 && <DrawerSection title="Персонажі"><EntityList type="characters" items={q.characters} /></DrawerSection>}
    </>
  );
}

export default function StoryPage() {
  const { data: quests, error, reload } = useApi(() => api.list('quests'));
  const { completed, toggleQuest, resetQuests, user, media } = useApp();
  const [itemId, open, close] = useItemParam();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [notice, setNotice] = useState(null);

  const visible = useMemo(() => {
    const test = FILTERS.find(([id]) => id === filter)[2];
    return searchByTrigrams((quests || []).filter((q) => test(q, completed)), query, SEARCH_FIELDS.quests);
  }, [quests, filter, query, completed]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!quests) return <PageSkeleton />;

  const run = (action) => () => action().then(() => setNotice(null)).catch((e) => setNotice({ type: 'error', text: e.message }));
  const acts = [...new Set(quests.map((q) => q.act))];
  const done = quests.filter((q) => completed.includes(q.id)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Сюжет"
        description="Ключові завдання, наслідки виборів і зброя, яку вони відкривають. Відкрий завдання, щоб прочитати докладніше."
        actions={done > 0 && <ConfirmButton onConfirm={run(resetQuests)} question="Точно скинути все?">Скинути прогрес</ConfirmButton>}
      />
      <Notice notice={notice} />
      <div>
        <StatMeter label="Пройдено завдань" value={done} max={quests.length} displayValue={`${done} з ${quests.length}`} color="#3BA577" />
        {!user && <p className="mt-2 text-sm text-ink-muted">Прогрес збережено лише в цьому браузері. Після реєстрації він перейде в акаунт.</p>}
      </div>
      <SearchField value={query} onChange={setQuery} placeholder="Назва завдання, місце або фракція" label="Пошук завдань" />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Фільтр завдань">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className="chip">{label}</button>
        ))}
      </div>
      {visible.length === 0 && (
        <EmptyState title="Завдань не знайдено" action={<button type="button" onClick={() => { setQuery(''); setFilter('ALL'); }} className="btn btn-secondary">Показати всі</button>} />
      )}
      {acts.map((act) => {
        const list = visible.filter((q) => q.act === act);
        if (!list.length) return null;
        return (
          <section key={act} className="pt-3">
            <h2 className="mb-3 text-xl font-semibold">{act}</h2>
            <ul className="space-y-2">
              {list.map((q) => (
                <li key={q.id} className="relative flex border border-graphite-700 bg-graphite-900 transition-colors focus-within:border-signal-red hover:border-signal-red">
                  {media.quests?.[q.image] && <GameImage type="quests" item={q} alt="" size="sm" className="hidden w-52 shrink-0 sm:flex" />}
                  <div className="min-w-0 flex-1 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-sans text-base font-semibold">
                          <button type="button" onClick={() => open(q.id)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">{q.titleUa}</button>
                        </h3>
                        <p className="text-sm text-ink-muted">{q.title} <MatchBadge match={q.match} /></p>
                      </div>
                      <div className="-mr-2 -mt-2"><DoneToggle compact done={completed.includes(q.id)} onToggle={run(() => toggleQuest(q.id))} title={q.titleUa} /></div>
                    </div>
                    <p className="mt-1.5 max-w-[80ch] text-sm leading-relaxed text-ink-secondary">{q.summary}</p>
                    {(q.pointOfNoReturn || q.type === 'Branching' || q.weapons.length > 0) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <QuestBadges quest={{ ...q, dlc: false }} />
                        {q.weapons.map((w) => <span key={w.id} className="relative z-10"><WeaponChip weapon={w} /></span>)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {itemId && (
        <DetailDrawer type="quests" id={itemId} onClose={close} label="Завдання">
          {(q) => <QuestDetails quest={q} done={completed.includes(q.id)} onToggle={run(() => toggleQuest(q.id))} />}
        </DetailDrawer>
      )}
    </div>
  );
}
