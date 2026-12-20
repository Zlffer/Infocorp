import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Crosshair, Cpu, GitBranch, LayoutGrid, LogIn, Menu, SlidersHorizontal, TrendingUp, UserRound, Users, X } from 'lucide-react';
import BrandMark from './BrandMark';
import GlobalSearch from './GlobalSearch';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';

const NAV_GROUPS = [
  { items: [{ to: '/overview', label: 'Огляд', icon: LayoutGrid }] },
  {
    title: 'Довідник',
    items: [
      { to: '/weapons', label: 'Зброя', icon: Crosshair },
      { to: '/cyberware', label: 'Кібервироби', icon: Cpu },
      { to: '/characters', label: 'Персонажі', icon: Users },
      { to: '/story', label: 'Сюжет', icon: GitBranch },
    ],
  },
  {
    title: 'Мій персонаж',
    items: [
      { to: '/builds', label: 'Готові білди', icon: BookOpen },
      { to: '/constructor', label: 'Конструктор', icon: SlidersHorizontal },
      { to: '/progression', label: 'Прокачка', icon: TrendingUp },
    ],
  },
];

function Navigation({ onNavigate }) {
  return (
    <nav aria-label="Розділи" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group, i) => (
        <div key={group.title || i}>
          {group.title && <p className="mb-1 px-3 text-sm text-ink-muted">{group.title}</p>}
          <ul className="space-y-0.5">
            {group.items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center gap-3 px-3 text-[15px] font-medium transition-colors ${
                      isActive ? 'bg-signal-red text-white' : 'text-ink-secondary hover:bg-graphite-800 hover:text-ink-primary'
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function AccountActions() {
  const { user, ready } = useApp();
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  if (!ready) return <div className="ml-auto h-11 w-24 shrink-0" aria-hidden="true" />;
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      {user ? (
        <Link to="/account" className="btn btn-secondary px-3 sm:px-4" aria-label={`Акаунт ${user.username}`}>
          <UserRound className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="hidden max-w-[12rem] truncate sm:inline">{user.username}</span>
        </Link>
      ) : (
        <>
          <Link to="/register" state={from} className="btn btn-quiet hidden px-4 xl:inline-flex">Реєстрація</Link>
          <Link to="/login" state={from} className="btn btn-primary whitespace-nowrap px-3 sm:px-5">
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            Увійти
          </Link>
        </>
      )}
    </div>
  );
}

function MobileMenu({ onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.open && dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Меню"
      className="drawer drawer-left"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="flex min-h-full flex-col">
        <div className="flex h-16 items-center justify-between border-b border-graphite-700 pl-5 pr-2">
          <BrandMark />
          <button type="button" onClick={onClose} aria-label="Закрити меню" className="btn btn-quiet px-3"><X className="h-5 w-5" /></button>
        </div>
        <Navigation onNavigate={onClose} />
      </div>
    </dialog>
  );
}

export default function AppShell() {
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-signal-red focus:px-4 focus:py-3 focus:text-white">До вмісту</a>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-graphite-700 bg-graphite-900 lg:flex">
        <Link to="/" className="flex h-16 items-center border-b border-graphite-700 px-5" aria-label={`${BRAND.name}, на головну`}>
          <BrandMark />
        </Link>
        <Navigation />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-graphite-700 bg-graphite-900 px-3 sm:px-6 lg:px-8">
          <button type="button" onClick={() => setMenu(true)} aria-label="Відкрити меню" className="btn btn-quiet shrink-0 px-3 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 max-w-xl flex-1"><GlobalSearch /></div>
          <AccountActions />
        </header>
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
        <footer className="border-t border-graphite-700 px-4 py-5 text-sm text-ink-muted sm:px-6 lg:px-8">
          <p className="max-w-[80ch]">{BRAND.disclaimer} Бойові числа в базі орієнтовні.</p>
        </footer>
      </div>
      {menu && <MobileMenu onClose={() => setMenu(false)} />}
    </div>
  );
}
