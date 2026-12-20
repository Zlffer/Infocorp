import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/AppShell';
import LandingPage from './pages/LandingPage';
import OverviewPage from './pages/OverviewPage';
import WeaponsPage from './pages/WeaponsPage';
import CyberwarePage from './pages/CyberwarePage';
import CharactersPage from './pages/CharactersPage';
import StoryPage from './pages/StoryPage';
import ProgressionPage from './pages/ProgressionPage';
import BuildsPage from './pages/BuildsPage';
import ConstructorPage from './pages/ConstructorPage';
import AuthPage from './pages/AuthPage';
import AccountPage from './pages/AccountPage';
import { BRAND } from './config/brand';

const TITLES = {
  '/': BRAND.tagline,
  '/overview': 'Огляд',
  '/weapons': 'Зброя',
  '/cyberware': 'Кібервироби',
  '/characters': 'Персонажі',
  '/story': 'Сюжет',
  '/progression': 'Прокачка',
  '/builds': 'Готові білди',
  '/constructor': 'Конструктор білду',
  '/login': 'Вхід',
  '/register': 'Реєстрація',
  '/account': 'Акаунт',
};

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `${TITLES[pathname] || 'Сторінка'} | ${BRAND.name}`;
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route element={<AppShell />}>
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/weapons" element={<WeaponsPage />} />
        <Route path="/cyberware" element={<CyberwarePage />} />
        <Route path="/characters" element={<CharactersPage />} />
        <Route path="/story" element={<StoryPage />} />
        <Route path="/progression" element={<ProgressionPage />} />
        <Route path="/builds" element={<BuildsPage />} />
        <Route path="/constructor" element={<ConstructorPage />} />
        <Route path="/account" element={<AccountPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
