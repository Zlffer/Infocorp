import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { createMatcher } from '../../shared/mentions';

const AppContext = createContext(null);
const GUEST_KEY = 'infocorp.guest-progress';

function readGuestProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveGuestProgress(ids) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(ids));
  } catch {
    /* Приватний режим: прогрес просто не збережеться після закриття. */
  }
}

/** Користувач, його прогрес і мапа завантажених скриншотів. */
export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [completed, setCompleted] = useState(readGuestProgress);
  const [activeBuildId, setActiveBuildId] = useState(null);
  const [media, setMedia] = useState({});
  const [mentions, setMentions] = useState(null);

  const loadProgress = useCallback(async () => {
    const progress = await api.progress();
    setCompleted(progress.completedQuestIds);
    setActiveBuildId(progress.activeBuildId);
  }, []);

  useEffect(() => {
    api.media().then(setMedia).catch(() => {});
    api.mentions().then((items) => setMentions(createMatcher(items))).catch(() => {});
    api
      .me()
      .then(async ({ user: current }) => {
        if (!current) return;
        await loadProgress();
        setUser(current);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [loadProgress]);

  const value = useMemo(
    () => ({
      user,
      ready,
      media,
      mentions,
      completed,
      activeBuildId,
      async register(form) {
        const { user: created } = await api.register({ ...form, completedQuestIds: completed });
        saveGuestProgress([]);
        await loadProgress();
        setUser(created);
      },
      async login(form) {
        const { user: current } = await api.login(form);
        await loadProgress();
        setUser(current);
      },
      async logout() {
        await api.logout();
        setUser(null);
        setActiveBuildId(null);
        setCompleted(readGuestProgress());
      },
      async toggleQuest(id) {
        const done = !completed.includes(id);
        if (user) {
          setCompleted((await api.setQuest(id, done)).completedQuestIds);
          return;
        }
        const next = done ? [...completed, id] : completed.filter((x) => x !== id);
        setCompleted(next);
        saveGuestProgress(next);
      },
      async resetQuests() {
        if (user) await api.resetQuests();
        else saveGuestProgress([]);
        setCompleted([]);
      },
      async activateBuild(id) {
        setActiveBuildId((await api.activateBuild(id)).activeBuildId);
      },
    }),
    [user, ready, media, mentions, completed, activeBuildId, loadProgress],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
