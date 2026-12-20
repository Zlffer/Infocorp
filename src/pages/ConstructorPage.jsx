import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Copy, RotateCcw, Save } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { usePlanner } from '../hooks/usePlanner';
import { useApp } from '../context/AppContext';
import { ATTRIBUTE_KEYS, ATTR_LABELS_UA, MAX_ATTRIBUTE, MAX_LEVEL, MAX_SKILL_POINTS, MIN_ATTRIBUTE, evaluateBuildMetrics } from '../utils/calculations';
import PageHeader from '../components/PageHeader';
import Slider from '../components/Slider';
import StatMeter from '../components/StatMeter';
import PointsBudget from '../components/PointsBudget';
import PerkCard from '../components/PerkCard';
import Mentions from '../components/Mentions';
import GameImage from '../components/GameImage';
import { ErrorState, Notice, PageSkeleton } from '../components/States';

const KEY = 'infocorp.build-draft';
const EMPTY = {
  id: null,
  baseId: null,
  name: '',
  role: 'Соло',
  operatingSystem: 'Sandevistan',
  playstyle: '',
  level: 60,
  skillPoints: MAX_SKILL_POINTS,
  attributes: { body: 3, reflexes: 3, technical: 3, intelligence: 3, cool: 3 },
  perks: [],
  weaponIds: ['', '', ''],
  dlcRequired: false,
};
const toDraft = (b) => ({
  ...EMPTY,
  ...Object.fromEntries(Object.keys(EMPTY).filter((k) => k in b).map((k) => [k, b[k]])),
  weaponIds: [0, 1, 2].map((i) => b.weaponIds?.[i] || ''),
});

/** Чернетка гостя переживає перехід на вхід або реєстрацію. */
function takeStashedDraft() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return saved;
  } catch {
    return null;
  }
}

export default function ConstructorPage() {
  const { user, ready } = useApp();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const baseId = params.get('base');
  const editId = params.get('edit');

  const { data, error, reload } = useApi(
    () => Promise.all([api.list('weapons'), api.attributes(), api.list('builds')]).then(([weapons, attributes, builds]) => ({ weapons, attributes, builds })),
    [user?.id],
  );
  const [draft, setDraft] = useState(EMPTY);
  const [branch, setBranch] = useState('reflexes');
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const planner = usePlanner(draft, setDraft, data?.attributes);

  // Адреса застосовується до чернетки один раз, щоб оновлення даних не стирало правок.
  const applied = useRef(null);
  useEffect(() => {
    const key = `${baseId}|${editId}`;
    if (!data || !ready || applied.current === key) return;
    applied.current = key;
    const source = data.builds.find((b) => b.id === (editId || baseId));
    const stashed = params.has('draft') ? takeStashedDraft() : null;
    if (stashed) setDraft(stashed);
    else if (source && editId && !source.preset) setDraft(toDraft(source));
    else if (source) setDraft({ ...toDraft(source), id: null, baseId: source.id, name: `${source.name.replace(/\s*\(.*\)$/, '')}: мій варіант` });
    else if (location.state?.plan) setDraft({ ...EMPTY, ...location.state.plan });
    else if (editId || baseId) setNotice({ type: 'error', text: 'Цей білд не знайдено. Можливо, його видалено або треба увійти в акаунт.' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, ready, baseId, editId]);

  const metrics = useMemo(
    () => data && evaluateBuildMetrics({ ...draft, weaponIds: draft.weaponIds.filter(Boolean) }, data.weapons, data.attributes),
    [draft, data],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton cards={3} />;

  const patch = (values) => setDraft((d) => ({ ...d, ...values }));
  const base = data.builds.find((b) => b.id === draft.baseId);
  const current = data.attributes.find((a) => a.id === branch);
  const overspent = planner.attributesUsed > planner.attributesTotal || planner.perksUsed > planner.perksTotal;

  async function save(asNew) {
    if (!user) {
      try {
        sessionStorage.setItem(KEY, JSON.stringify(draft));
      } catch { /* Без сховища чернетку доведеться зібрати знову. */ }
      navigate('/register', { state: { from: '/constructor?draft=1', reason: 'Створи акаунт, щоб зберегти білд. Чернетка нікуди не зникне.' } });
      return;
    }
    setSaving(true);
    setNotice(null);
    const payload = {
      ...draft,
      name: draft.name.trim() || 'Мій білд',
      weaponIds: draft.weaponIds.filter(Boolean),
      dlcRequired: draft.weaponIds.some((id) => data.weapons.find((w) => w.id === id)?.dlc),
    };
    try {
      const saved = draft.id && !asNew ? await api.updateBuild(draft.id, payload) : await api.createBuild(payload);
      setNotice({ type: 'success', text: `«${saved.name}» збережено. Білд є в розділі «Готові білди», у групі «Мої білди».` });
      setDraft(toDraft(saved));
      applied.current = `null|${saved.id}`;
      setParams({ edit: saved.id }, { replace: true });
      reload();
    } catch (e) {
      setNotice({ type: 'error', text: e.message, details: e.details });
    } finally {
      setSaving(false);
      window.scrollTo({ top: 0 });
    }
  }
  async function copy() {
    const { id, baseId: from, ...rest } = draft;
    try {
      await navigator.clipboard.writeText(JSON.stringify({ ...rest, metrics }, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice({ type: 'error', text: 'Браузер не дав доступу до буфера обміну.' });
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={draft.id ? 'Редагування білду' : 'Конструктор білду'}
        description={
          base ? (
            <>За основу взято <Link to={`/builds?item=${base.id}`} className="font-semibold text-signal-bright underline decoration-signal-red/50 underline-offset-4">{base.name}</Link>. Змінюй що завгодно, оригінал лишиться без змін.</>
          ) : (
            'Розподіли очки, вибери зброю та перки. Показники рахуються одразу.'
          )
        }
        actions={
          <>
            <button type="button" onClick={() => { applied.current = 'null|null'; setDraft(EMPTY); setNotice(null); navigate('/constructor', { replace: true }); }} className="btn btn-quiet"><RotateCcw className="h-4 w-4" aria-hidden="true" />Очистити</button>
            <button type="button" onClick={copy} className="btn btn-secondary">{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? 'Скопійовано' : 'Копіювати JSON'}</button>
          </>
        }
      />
      <Notice notice={notice} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section className="tactical-panel grid gap-4 p-5 sm:grid-cols-2">
            <label className="block text-sm font-medium">Основа
              <select className="field mt-1.5" value={draft.baseId || ''} onChange={(e) => (e.target.value ? setParams({ base: e.target.value }) : patch({ baseId: null }))}>
                <option value="">Без основи</option>
                {data.builds.filter((b) => b.preset).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Назва
              <input className="field mt-1.5" maxLength={60} value={draft.name} placeholder="Мій білд" onChange={(e) => patch({ name: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">Операційна система
              <select className="field mt-1.5" value={draft.operatingSystem} onChange={(e) => patch({ operatingSystem: e.target.value })}>
                <option value="Cyberdeck">Cyberdeck: швидкі хаки</option>
                <option value="Sandevistan">Sandevistan: сповільнення часу</option>
                <option value="Berserk">Berserk: ближній бій</option>
              </select>
            </label>
            <label className="block text-sm font-medium">Роль
              <input className="field mt-1.5" maxLength={40} value={draft.role} onChange={(e) => patch({ role: e.target.value })} />
            </label>
            <label className="block text-sm font-medium sm:col-span-2">Стиль гри
              <textarea className="field mt-1.5 h-auto py-2.5" rows={2} maxLength={260} value={draft.playstyle} placeholder="Як ти граєш цим персонажем" onChange={(e) => patch({ playstyle: e.target.value })} />
            </label>
          </section>

          <section className="tactical-panel p-5">
            <h2 className="mb-4 text-lg font-semibold">Зброя</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {draft.weaponIds.map((id, slot) => {
                const weapon = data.weapons.find((w) => w.id === id);
                return (
                  <div key={slot}>
                    {weapon ? <GameImage type="weapons" item={weapon} alt="" className="aspect-[16/9]" /> : <div className="flex aspect-[16/9] items-center justify-center border border-dashed border-graphite-600 text-sm text-ink-muted">Порожній слот</div>}
                    <select aria-label={`Зброя, слот ${slot + 1}`} className="field mt-2" value={id} onChange={(e) => patch({ weaponIds: draft.weaponIds.map((x, i) => (i === slot ? e.target.value : x)) })}>
                      <option value="">Без зброї</option>
                      {data.weapons.map((w) => <option key={w.id} value={w.id} disabled={w.id !== id && draft.weaponIds.includes(w.id)}>{w.name}</option>)}
                    </select>
                    {weapon && <Link to={`/weapons?item=${weapon.id}`} className="inline-flex min-h-[40px] items-center text-sm text-ink-secondary underline underline-offset-4 hover:text-ink-primary">Де взяти</Link>}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="tactical-panel space-y-5 p-5">
            <PointsBudget {...planner} />
            <div className="grid gap-x-8 gap-y-4 border-t border-graphite-700 pt-4 md:grid-cols-2">
              <Slider label="Рівень персонажа" min={1} max={MAX_LEVEL} value={draft.level} onChange={(level) => patch({ level })} />
              <Slider label="Бонусні очки за навички" min={0} max={MAX_SKILL_POINTS} value={draft.skillPoints} onChange={(skillPoints) => patch({ skillPoints })} />
            </div>
            <div className="grid gap-x-8 gap-y-3 border-t border-graphite-700 pt-4 md:grid-cols-2">
              {ATTRIBUTE_KEYS.map((key) => (
                <Slider key={key} label={ATTR_LABELS_UA[key]} min={MIN_ATTRIBUTE} max={MAX_ATTRIBUTE} value={draft.attributes[key]} marks={[4, 9, 15, 20]} onChange={(v) => { planner.setAttribute(key, v); setBranch(key); }} />
              ))}
            </div>
          </section>

          <section className="tactical-panel p-5">
            <h2 className="mb-4 text-lg font-semibold">Перки</h2>
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Гілка перків">
              {data.attributes.map((a) => {
                const learned = a.perks.filter((p) => draft.perks.includes(p.id)).length;
                return <button key={a.id} type="button" aria-pressed={a.id === branch} onClick={() => setBranch(a.id)} className="chip gap-2">{a.nameUa}<span className="tabular-nums opacity-80">{learned}/{a.perks.length}</span></button>;
              })}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {current.perks.map((perk) => (
                <PerkCard key={perk.id} perk={perk} state={planner.stateOf(perk, current.id)} attributeName={current.nameUa} attributeValue={draft.attributes[current.id]} freePoints={planner.perksTotal - planner.perksUsed} onToggle={() => planner.togglePerk(perk.id)} />
              ))}
            </div>
          </section>
        </div>

        <aside className="tactical-panel tactical-panel-accent space-y-5 p-5 xl:sticky xl:top-20" aria-label="Показники білду">
          <dl className="grid grid-cols-2 gap-4">
            {[['Рейтинг', metrics.combatRating], ['Синергія', `${metrics.synergy}%`], ['Середній DPS', metrics.avgDps], ['Шанс криту', `${metrics.critChance}%`]].map(([k, v]) => (
              <div key={k}><dt className="text-sm text-ink-muted">{k}</dt><dd className="text-2xl font-semibold tabular-nums">{v}</dd></div>
            ))}
          </dl>
          <div className="space-y-3 border-t border-graphite-700 pt-4">
            <StatMeter label="Здоров'я" value={metrics.maxHp} max={600} color="#E1262D" />
            <StatMeter label="Броня" value={metrics.armor} max={1000} color="#B4BBC8" />
            <StatMeter label="Місткість кібервиробів" value={metrics.cyberwareCapacity} max={350} color="#4DA8C7" />
            <StatMeter label="RAM" value={metrics.ram} max={28} color="#7B8CDE" />
          </div>
          <div className="border-t border-graphite-700 pt-4">
            <h2 className="mb-2 font-sans text-sm font-semibold">Поради</h2>
            {metrics.tips.length ? (
              <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink-secondary marker:text-signal-red">{metrics.tips.map((t) => <li key={t}><Mentions>{t}</Mentions></li>)}</ul>
            ) : (
              <p className="text-sm text-ink-secondary">Зброя, операційна система й атрибути добре поєднані.</p>
            )}
          </div>
          <div className="space-y-2 border-t border-graphite-700 pt-4">
            <button type="button" disabled={saving || overspent} onClick={() => save(false)} className="btn btn-primary w-full"><Save className="h-4 w-4" aria-hidden="true" />{saving ? 'Зберігаю…' : draft.id ? 'Зберегти зміни' : 'Зберегти білд'}</button>
            {draft.id && <button type="button" disabled={saving || overspent} onClick={() => save(true)} className="btn btn-secondary w-full">Зберегти як новий</button>}
            {overspent && <p className="text-sm text-signal-bright">Прибери зайві очки або підніми рівень, щоб зберегти.</p>}
            {!user && <p className="text-sm text-ink-muted">Для збереження потрібен акаунт.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
