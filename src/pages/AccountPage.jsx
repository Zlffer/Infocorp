import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import StatMeter from '../components/StatMeter';
import { EntityList } from '../components/EntityLink';
import { ErrorState, PageSkeleton } from '../components/States';

export default function AccountPage() {
  const { user, ready, completed, logout } = useApp();
  const navigate = useNavigate();
  const { data, error, reload } = useApi(
    () => Promise.all([api.list('builds'), api.list('quests')]).then(([builds, quests]) => ({ mine: builds.filter((b) => !b.preset), quests })),
    [user?.id],
  );
  if (ready && !user) return <Navigate to="/login" replace state={{ from: '/account' }} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!user || !data) return <PageSkeleton cards={2} />;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={user.username}
        description={`${user.email}, з нами від ${new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long' }).format(new Date(user.createdAt))}`}
        actions={<button type="button" onClick={() => { navigate('/'); logout(); }} className="btn btn-secondary"><LogOut className="h-4 w-4" aria-hidden="true" />Вийти</button>}
      />
      <StatMeter label="Прогрес сюжету" value={completed.length} max={data.quests.length} displayValue={`${completed.length} з ${data.quests.length}`} color="#3BA577" />
      <section>
        <h2 className="mb-3 mt-8 text-xl font-semibold">Мої білди</h2>
        {data.mine.length ? (
          <EntityList type="builds" items={data.mine} />
        ) : (
          <div className="tactical-panel flex flex-col items-start gap-4 p-5">
            <p className="text-sm text-ink-secondary">Ти ще не зберіг жодного білду. Найпростіше почати з готового.</p>
            <Link to="/builds" className="btn btn-primary">Вибрати основу</Link>
          </div>
        )}
      </section>
    </div>
  );
}
