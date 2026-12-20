import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, Unlock } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { usePlanner } from '../hooks/usePlanner';
import { ATTRIBUTE_KEYS, ATTR_LABELS_UA, MAX_ATTRIBUTE, MAX_LEVEL, MAX_SKILL_POINTS, MIN_ATTRIBUTE } from '../utils/calculations';
import PageHeader from '../components/PageHeader';
import Slider from '../components/Slider';
import PointsBudget from '../components/PointsBudget';
import PerkCard from '../components/PerkCard';
import Mentions from '../components/Mentions';
import { ErrorState, PageSkeleton } from '../components/States';

const KEY = 'infocorp.planner';
const START = {
  level: 20,
  skillPoints: 4,
  attributes: { body: 9, reflexes: 15, technical: 9, intelligence: 3, cool: 4 },
  perks: ['pk-dash', 'pk-license'],
};

function readPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved?.attributes && Array.isArray(saved.perks) ? { ...START, ...saved } : START;
  } catch {
    return START;
  }
}

export default function ProgressionPage() {
  const { data: attributes, error, reload } = useApi(api.attributes);
  const [plan, setPlan] = useState(readPlan);
  const [activeId, setActiveId] = useState('reflexes');
  const navigate = useNavigate();
  const planner = usePlanner(plan, setPlan, attributes);

  // Посилання ?perk=<id> відкриває потрібну гілку й показує сам перк.
  const perkId = useSearchParams()[0].get('perk');
  useEffect(() => {
    const branch = attributes?.find((a) => a.perks.some((p) => p.id === perkId));
    if (!branch) return;
    setActiveId(branch.id);
    requestAnimationFrame(() => document.getElementById(perkId)?.scrollIntoView({ block: 'center' }));
  }, [attributes, perkId]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(plan));
    } catch {
      /* План живе до закриття вкладки. */
    }
  }, [plan]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!attributes) return <PageSkeleton cards={3} />;
  const current = attributes.find((a) => a.id === activeId);
  const freePerks = planner.perksTotal - planner.perksUsed;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Прокачка"
        description="Щоб вивчити перк, потрібні дві речі: достатній рівень атрибута і вільні очки перків. Постав рівень персонажа й подивися, що реально встигнеш узяти."
        actions={
          <>
            <button type="button" onClick={() => setPlan({ level: 1, skillPoints: 0, attributes: Object.fromEntries(ATTRIBUTE_KEYS.map((k) => [k, MIN_ATTRIBUTE])), perks: [] })} className="btn btn-secondary">Почати з нуля</button>
            <button type="button" onClick={() => navigate('/constructor', { state: { plan } })} className="btn btn-primary">
              Перенести в конструктор <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
        <section className="tactical-panel tactical-panel-accent space-y-5 p-5 lg:sticky lg:top-20" aria-label="Очки й атрибути">
          <PointsBudget {...planner} />
          <div className="space-y-4 border-t border-graphite-700 pt-4">
            <Slider label="Рівень персонажа" min={1} max={MAX_LEVEL} value={plan.level} onChange={(level) => setPlan((p) => ({ ...p, level }))} hint="Кожен рівень дає 1 очко атрибутів і 1 очко перків." />
            <Slider label="Бонусні очки за навички" min={0} max={MAX_SKILL_POINTS} value={plan.skillPoints} onChange={(skillPoints) => setPlan((p) => ({ ...p, skillPoints }))} hint="До 21 очка перків за прокачку Headhunter, Netrunner, Shinobi, Solo та Engineer." />
          </div>
          <div className="space-y-3 border-t border-graphite-700 pt-4">
            {ATTRIBUTE_KEYS.map((key) => (
              <Slider key={key} label={ATTR_LABELS_UA[key]} min={MIN_ATTRIBUTE} max={MAX_ATTRIBUTE} value={plan.attributes[key]} marks={[4, 9, 15, 20]} onChange={(v) => { planner.setAttribute(key, v); setActiveId(key); }} />
            ))}
          </div>
        </section>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Гілка перків">
            {attributes.map((a) => (
              <button key={a.id} type="button" aria-pressed={a.id === activeId} onClick={() => setActiveId(a.id)} className="chip gap-2">
                {a.nameUa}<span className="tabular-nums opacity-80">{plan.attributes[a.id]}</span>
              </button>
            ))}
          </div>
          <section>
            <h2 className="text-xl font-semibold">{current.nameUa}</h2>
            <p className="mt-1 max-w-[70ch] text-base leading-relaxed text-ink-secondary">{current.summary} Фокус: {current.focus.charAt(0).toLowerCase() + current.focus.slice(1)}.</p>
            <h3 className="mb-3 mt-6 text-lg font-semibold">Перки</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {current.perks.map((perk) => (
                <PerkCard key={perk.id} highlighted={perk.id === perkId} perk={perk} state={planner.stateOf(perk, current.id)} attributeName={current.nameUa} attributeValue={plan.attributes[current.id]} freePoints={freePerks} onToggle={() => planner.togglePerk(perk.id)} />
              ))}
            </div>
            <h3 className="mb-3 mt-7 text-lg font-semibold">Що відкривають пороги атрибута</h3>
            <ol className="divide-y divide-graphite-700 border-y border-graphite-700">
              {current.milestones.map((m) => {
                const reached = plan.attributes[current.id] >= m.level;
                const Icon = reached ? Unlock : Lock;
                return (
                  <li key={m.level} className="flex items-start gap-4 py-3">
                    <span className={`w-8 text-xl font-semibold tabular-nums ${reached ? 'text-signal-bright' : 'text-ink-muted'}`}>{m.level}</span>
                    <div className="flex-1 text-sm leading-relaxed">
                      <p className="font-semibold">{m.title}</p>
                      <p className="text-ink-secondary"><Mentions>{m.desc}</Mentions></p>
                    </div>
                    <Icon className={`mt-1 h-4 w-4 shrink-0 ${reached ? 'text-tier-success' : 'text-ink-muted'}`} aria-label={reached ? 'Відкрито' : 'Закрито'} />
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
