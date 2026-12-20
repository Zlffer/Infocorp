import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { count } from '../utils/text';
import PageHeader from '../components/PageHeader';
import StatMeter from '../components/StatMeter';
import EntityLink, { EntityList } from '../components/EntityLink';
import { LockBadge } from '../components/Acquisition';
import { ErrorState, PageSkeleton } from '../components/States';

function Panel({ title, to, link, children, accent, className = '' }) {
  return (
    <section className={`tactical-panel ${accent ? 'tactical-panel-accent' : ''} flex flex-col p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {to && <Link to={to} className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 text-sm font-semibold text-signal-bright hover:text-ink-primary">{link}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
      </div>
      {children}
    </section>
  );
}

export default function OverviewPage() {
  const { user, completed, activeBuildId } = useApp();
  const { data, error, reload } = useApi(api.overview, [user?.id, activeBuildId]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton cards={3} />;

  const { stats, quests, missable, topWeapons, builds, activeBuild } = data;
  const acts = [...new Set(quests.map((q) => q.act))].map((act) => {
    const list = quests.filter((q) => q.act === act);
    return { act, total: list.length, done: list.filter((q) => completed.includes(q.id)).length };
  });
  const next = quests.filter((q) => !completed.includes(q.id)).slice(0, 4);
  const sections = [
    ['/weapons', stats.weapons, 'Зброя', `${count(stats.lockedWeapons, 'залежить', 'залежать', 'залежать')} від виборів`],
    ['/cyberware', stats.cyberware, 'Кібервироби', 'для всіх слотів'],
    ['/characters', stats.characters, 'Персонажі', 'із завданнями та зброєю'],
    ['/story', stats.quests, 'Завдання', `${completed.length} з ${stats.quests} пройдено`],
    ['/builds', stats.builds, 'Білди', 'готові й твої'],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={user ? `Вітаємо, ${user.username}` : 'Огляд бази'} description={user ? 'Твій прогрес, активний білд і те, що легко пропустити в грі.' : 'Усе, що є в базі. Увійди, щоб зберігати прогрес і власні білди.'} />
      <nav aria-label="Розділи бази" className="grid grid-cols-2 border border-graphite-700 bg-graphite-700 [gap:1px] md:grid-cols-5">
        {sections.map(([to, n, label, note]) => (
          <Link key={to} to={to} className="bg-graphite-900 p-4 transition-colors last:col-span-2 hover:bg-graphite-800 md:last:col-span-1">
            <span className="block text-lg font-semibold">{label} <span className="tabular-nums text-signal-bright">{n}</span></span>
            <span className="block text-sm text-ink-secondary">{note}</span>
          </Link>
        ))}
      </nav>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Прогрес сюжету" to="/story" link="До сюжету">
          <div className="space-y-3">{acts.map((a) => <StatMeter key={a.act} label={a.act} value={a.done} max={a.total} displayValue={`${a.done} з ${a.total}`} color="#3BA577" />)}</div>
          <h3 className="mb-1 mt-6 font-sans text-sm font-semibold">Далі за сюжетом</h3>
          {next.length ? (
            <ul className="divide-y divide-graphite-700">
              {next.map((q) => (
                <li key={q.id}>
                  <Link to={`/story?item=${q.id}`} className="flex min-h-[52px] items-center gap-3 py-2 text-sm hover:text-signal-bright">
                    <span className="flex-1"><span className="block font-semibold">{q.titleUa}</span><span className="text-ink-secondary">{q.act}, {q.location}</span></span>
                    {q.pointOfNoReturn && <AlertTriangle className="h-4 w-4 shrink-0 text-tier-warning" aria-label="Точка неповернення" />}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-secondary">Усі завдання з бази пройдено.</p>}
        </Panel>
        <Panel accent title={activeBuild ? 'Активний білд' : 'З чого почати'} to="/builds" link="Усі білди">
          {activeBuild ? (
            <div className="space-y-4">
              <div><p className="font-display text-xl font-semibold">{activeBuild.name}</p><p className="text-sm text-ink-secondary">{activeBuild.role}, {activeBuild.operatingSystem}</p></div>
              <dl className="flex gap-8">{[['Рейтинг', activeBuild.metrics.combatRating], ['Синергія', `${activeBuild.metrics.synergy}%`], ['DPS', activeBuild.metrics.avgDps]].map(([k, v]) => <div key={k}><dt className="text-sm text-ink-muted">{k}</dt><dd className="text-2xl font-semibold tabular-nums">{v}</dd></div>)}</dl>
              <EntityList type="weapons" items={activeBuild.weapons} />
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm leading-relaxed text-ink-secondary">{user ? 'Активний білд ще не обрано. Відкрий будь-який і натисни «Зробити активним».' : 'Вибери готовий білд і зміни його під себе.'}</p>
              <EntityList type="builds" items={builds.slice(0, 6)} />
            </>
          )}
        </Panel>
        <Panel title="Легко пропустити назавжди" to="/weapons" link="Уся зброя">
          <ul className="grid gap-2">{missable.map((w) => <li key={w.id}><EntityLink type="weapons" item={w} note={w.lock.choice ? `Потрібно: ${w.lock.choice}` : w.lock.quest?.titleUa} /></li>)}</ul>
        </Panel>
        <Panel title="Найбільший розрахунковий DPS" to="/weapons" link="Порівняти">
          <ul className="divide-y divide-graphite-700">
            {topWeapons.map((w) => (
              <li key={w.id}>
                <Link to={`/weapons?item=${w.id}`} className="flex min-h-[60px] items-center justify-between gap-3 py-2 hover:text-signal-bright">
                  <span><span className="block text-sm font-semibold">{w.name}</span><span className="block text-sm text-ink-secondary">{w.categoryUa}</span></span>
                  <span className="flex items-center gap-4"><span className="hidden sm:block"><LockBadge weapon={w} /></span><span className="w-14 text-right text-lg font-semibold tabular-nums">{w.dps}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
