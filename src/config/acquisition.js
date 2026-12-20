import { Coins, Crosshair, Flag, GitBranch, Handshake, Hammer, MapPin, Trophy, Unlock } from 'lucide-react';

/** Чи залежить отримання зброї від сюжету. */
export const LOCKS = {
  choice: { label: 'Залежить від вибору в сюжеті', short: 'Сюжетний вибір', icon: GitBranch, tone: 'warning' },
  ending: { label: 'Відкривається після фіналу', short: 'Після фіналу', icon: Flag, tone: 'warning' },
  quest: { label: 'Привʼязана до завдання, вибір не важливий'.replace('ʼ', "'"), short: 'За завдання', icon: Trophy, tone: 'tech' },
  none: { label: 'Без сюжетних умов', short: 'Доступна вільно', icon: Unlock, tone: 'success' },
};

/** Звідки саме її взяти. */
export const SOURCES = {
  quest: { label: 'Нагорода за завдання', icon: Trophy },
  gig: { label: 'Нагорода фіксера', icon: Handshake },
  find: { label: 'Знайти', icon: MapPin },
  loot: { label: 'Забрати у ворога', icon: Crosshair },
  buy: { label: 'Купити', icon: Coins },
  craft: { label: 'Створити за кресленням', icon: Hammer },
};

export const ACQUISITION_FILTERS = [
  { id: 'ALL', label: 'Будь-яке отримання', test: () => true },
  { id: 'story', label: 'Сюжетний вибір або фінал', test: (w) => ['choice', 'ending'].includes(w.lock.kind) },
  { id: 'reward', label: 'Нагорода', test: (w) => w.sources.some((s) => ['quest', 'gig'].includes(s.type)) },
  { id: 'find', label: 'Знайти або забрати', test: (w) => w.sources.some((s) => ['find', 'loot'].includes(s.type)) },
  { id: 'buy', label: 'Купити', test: (w) => w.sources.some((s) => s.type === 'buy') },
  { id: 'craft', label: 'Створити', test: (w) => w.sources.some((s) => s.type === 'craft') },
];

export const techTone = (type) => (type === 'Tech' ? 'tech' : type === 'Smart' ? 'smart' : 'neutral');
