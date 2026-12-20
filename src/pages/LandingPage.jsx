import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { count } from '../utils/text';
import BrandMark from '../components/BrandMark';
import GlobalSearch from '../components/GlobalSearch';
import GameImage from '../components/GameImage';
import WeaponIcon from '../components/WeaponIcon';

const NAV = [['/weapons', 'Зброя'], ['/cyberware', 'Кібервироби'], ['/characters', 'Персонажі'], ['/story', 'Сюжет'], ['/builds', 'Білди']];

function Gate({ to, title, text, art }) {
  return (
    <Link to={to} className="group relative flex min-h-[150px] flex-col justify-between overflow-hidden border border-graphite-600 bg-graphite-900 p-5 transition-colors [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_22px),calc(100%_-_22px)_100%,0_100%)] hover:border-signal-red hover:bg-graphite-800">
      <span className="absolute right-5 top-5 text-graphite-600 transition-colors group-hover:text-signal-red" aria-hidden="true">{art}</span>
      <span className="pr-28">
        <span className="block font-display text-xl font-semibold text-ink-primary">{title}</span>
        <span className="mt-1.5 block text-sm leading-relaxed text-ink-secondary">{text}</span>
      </span>
      <span className="mt-5 flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink-primary">Відкрити <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        <span className="hatch mr-5 h-2.5 w-16" aria-hidden="true" />
      </span>
    </Link>
  );
}

export default function LandingPage() {
  const { user, ready, media } = useApp();
  const { data } = useApi(api.overview, [user?.id]);
  const hero = media.site?.hero || media.site?.['hero-default'];
  const s = data?.stats;

  return (
    <div className="min-h-screen bg-obsidian">
      <header className="border-b border-graphite-700 bg-graphite-900">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-8">
          <Link to="/" aria-label={`${BRAND.name}, головна`}><BrandMark /></Link>
          <nav aria-label="Розділи" className="hidden items-center gap-1 lg:flex">
            {NAV.map(([to, label]) => <Link key={to} to={to} className="btn btn-quiet px-3.5 text-[15px] font-medium">{label}</Link>)}
          </nav>
          <div className="flex min-w-[96px] justify-end gap-2">
            {ready && (user ? (
              <Link to="/account" className="btn btn-secondary max-w-[180px]"><span className="truncate">{user.username}</span></Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-quiet hidden sm:inline-flex">Увійти</Link>
                <Link to="/register" className="btn cut-corner-btn bg-ink-primary text-obsidian hover:bg-white">Реєстрація</Link>
              </>
            ))}
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate flex min-h-[560px] items-center overflow-hidden border-b border-graphite-700 sm:min-h-[min(680px,calc(100svh-200px))]">
          {hero && (
            <div className={`absolute inset-y-0 right-0 -z-10 w-full ${media.site.hero ? 'lg:w-[84%]' : ''}`}>
              <img src={hero} alt="" fetchpriority="high" className={`h-full w-full object-cover ${media.site.hero ? 'object-[50%_72%]' : 'object-[64%_30%]'}`} />
              <div className={`absolute inset-0 bg-gradient-to-r from-obsidian ${media.site.hero ? 'via-obsidian/80 to-obsidian/40 sm:via-transparent sm:via-45% sm:to-transparent' : 'via-obsidian/70 to-transparent sm:via-obsidian/45'}`} />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-obsidian" />
            </div>
          )}
          <div className="mx-auto w-full max-w-[1360px] px-4 py-16 sm:px-8">
            <div className="max-w-[620px]">
              <h1 className="font-display text-[clamp(2.5rem,6.4vw,4.75rem)] font-bold leading-[1.02] tracking-[-0.02em]">Досьє на все Найт-Сіті</h1>
              <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-ink-primary">Де взяти зброю, який вибір її закриє і з яким білдом вона працює. Довідник Cyberpunk 2077 українською.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/overview" className="btn btn-primary min-h-[52px] px-6 text-base">Відкрити базу <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
                <Link to="/builds" className="btn min-h-[52px] border border-ink-secondary/60 bg-obsidian/70 px-6 text-base text-ink-primary hover:border-ink-primary hover:bg-obsidian">Вибрати білд</Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Головні розділи" className="mx-auto grid max-w-[1360px] gap-4 px-4 py-8 sm:px-8 md:grid-cols-3">
          <Gate to="/weapons" title="Арсенал" text={s ? `${s.weapons} одиниць зброї, з них ${s.lockedWeapons} залежать від твоїх виборів` : 'Зброя, її умови та місця'} art={<WeaponIcon category="Rifle" className="h-12 w-[120px]" />} />
          <Gate to="/story" title="Архів сюжету" text={s ? `${count(s.quests, 'завдання', 'завдання', 'завдань')} з наслідками кожного рішення` : 'Завдання та наслідки рішень'} art={<svg viewBox="0 0 96 56" className="h-12 w-20" fill="none" stroke="currentColor" strokeWidth="5"><path d="M4 28h26l18-18h40M30 28l18 18h40M48 10h40" /><path d="M86 4h8v12h-8zM86 40h8v12h-8z" fill="currentColor" stroke="none" /></svg>} />
          <Gate to="/cyberware" title="Кіберклініка" text={s ? `${count(s.cyberware, 'імплант', 'імпланти', 'імплантів')} з місткістю, ефектом і місцем купівлі` : 'Імпланти, ефекти та місткість'} art={<svg viewBox="0 0 64 56" className="h-12 w-14" fill="none" stroke="currentColor" strokeWidth="4"><path d="M16 12h32v32H16zM26 22h12v12H26zM24 12V2M40 12V2M24 54V44M40 54V44M16 20H4M16 36H4M60 20H48M60 36H48" /></svg>} />
        </section>

        <section className="border-y border-graphite-700 bg-graphite-900">
          <div className="mx-auto grid max-w-[1360px] gap-8 px-4 py-14 sm:px-8 lg:min-h-[400px] lg:grid-cols-2 lg:gap-16 lg:py-20">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">Забув назву? Пиши як чуєш</h2>
              <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-secondary">Пошук ділить слово на трійки літер і шукає записи, де збігається якнайбільше трійок. Тому «маларіан» усе одно знайде Malorian.</p>
            </div>
            <div className="lg:pt-1"><GlobalSearch inline initial="маларіан" placeholder="Спробуй «кибердека» або «сандевистан»" /></div>
          </div>
        </section>

        {data && (
          <section className="mx-auto max-w-[1360px] px-4 py-14 sm:px-8 lg:py-20">
            <h2 className="max-w-[20ch] text-3xl font-bold sm:text-4xl">Один вибір, і ця зброя втрачена</h2>
            <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-ink-secondary">Ми позначили все, що можна пропустити назавжди, разом із рішенням, від якого це залежить.</p>
            <ul className="mt-8 grid gap-x-10 border-t border-graphite-700 lg:grid-cols-2">
              {data.missable.slice(0, 6).map((w) => (
                <li key={w.id} className="border-b border-graphite-700">
                  <Link to={`/weapons?item=${w.id}`} className="group flex items-center gap-4 py-4">
                    <GameImage type="weapons" item={w} size="sm" alt="" className="h-16 w-28 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-semibold transition-colors group-hover:text-signal-bright">{w.name}</span>
                      <span className="block text-sm leading-relaxed text-ink-secondary">{w.lock.choice ? `Вибір: ${w.lock.choice.charAt(0).toLowerCase() + w.lock.choice.slice(1)}` : w.lock.kind === 'ending' ? 'Лише після фіналу' : 'Лише під час самого завдання'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && (
          <section className="border-t border-graphite-700 bg-graphite-900">
            <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-8 lg:py-20">
              <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-3xl font-bold sm:text-4xl">Візьми готовий білд і перероби</h2>
                  <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-ink-secondary">Конструктор перевірить очки атрибутів і перків та одразу покаже, що стало краще.</p>
                </div>
                <Link to="/constructor" className="btn btn-secondary shrink-0"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Зібрати з нуля</Link>
              </div>
              <ul className="mt-8 divide-y divide-graphite-700 border-y border-graphite-700">
                {data.builds.slice(0, 4).map((b) => (
                  <li key={b.id} className="grid items-center gap-x-6 gap-y-3 py-5 md:grid-cols-[minmax(0,1.1fr)_auto_auto]">
                    <div>
                      <p className="font-display text-xl font-semibold">{b.name}</p>
                      <p className="text-sm text-ink-secondary">{b.role}, {b.operatingSystem}, синергія {b.metrics.synergy}%</p>
                    </div>
                    <div className="flex gap-2">{b.weapons.map((w) => <Link key={w.id} to={`/weapons?item=${w.id}`} title={w.name} className="transition-opacity hover:opacity-80"><GameImage type="weapons" item={w} size="sm" alt={w.name} className="h-[52px] w-[100px]" /></Link>)}</div>
                    <Link to={`/constructor?base=${b.id}`} className="btn btn-primary justify-self-start">Взяти за основу</Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {ready && !user && (
          <section className="mx-auto flex max-w-[1360px] flex-col items-start gap-6 px-4 py-16 sm:px-8 md:flex-row md:items-center md:justify-between lg:py-24">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">Заведи власне досьє</h2>
              <p className="mt-3 max-w-[50ch] text-lg leading-relaxed text-ink-secondary">Акаунт зберігає білди й пройдені завдання. Те, що ти вже позначив у цьому браузері, перейде разом із тобою.</p>
            </div>
            <Link to="/register" className="btn btn-primary min-h-[52px] px-7 text-base">Створити акаунт</Link>
          </section>
        )}
      </main>

      <footer className="border-t border-graphite-700 bg-graphite-900">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 py-8 text-sm text-ink-muted sm:px-8 md:flex-row md:items-center md:justify-between">
          <BrandMark showTagline={false} />
          <p className="max-w-[70ch] md:text-right">{BRAND.disclaimer}</p>
        </div>
      </footer>
    </div>
  );
}
