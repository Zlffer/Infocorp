/**
 * Пошук трійками (триграмами).
 * Кожне слово ділиться на тріади з 3 сусідніх літер: «катана» → кат, ата, тан, ана.
 * Далі рахуємо, яка частка тріад запиту трапляється в назві або категорії запису.
 * Описи, виробник, локації тощо в пошуку не беруть участі.
 * Модуль спільний для сервера й клієнта, тому результати завжди однакові.
 */
export const NAME_THRESHOLD = 0.34;
export const CATEGORY_THRESHOLD = 0.75;

export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/['’ʼ`]/g, '')
    .replace(/[^a-zа-яіїєґё0-9\s]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildTrigrams(text = '') {
  const grams = new Set();
  for (const word of normalizeText(text).split(' ').filter(Boolean)) {
    if (word.length <= 3) {
      grams.add(word);
      continue;
    }
    for (let i = 0; i <= word.length - 3; i += 1) grams.add(word.slice(i, i + 3));
  }
  return [...grams];
}

function overlap(queryGrams, text) {
  const norm = normalizeText(text);
  const target = new Set(buildTrigrams(norm));
  // Слова коротші за 3 літери не утворюють тріади, тож шукаємо їх на початку слів.
  const words = norm.split(' ');
  return queryGrams.filter((g) => target.has(g) || (g.length < 3 && words.some((w) => w.startsWith(g))));
}

/** Порівнює запит із назвою (важливіша) та категорією запису. */
export function trigramMatch(query, { name = '', category = '' }) {
  const norm = normalizeText(query);
  const queryGrams = buildTrigrams(norm);
  if (queryGrams.length === 0) return { matched: true, percent: 100, queryGrams, matchedGrams: [] };

  const inName = overlap(queryGrams, name);
  const inCategory = overlap(queryGrams, category);
  const nameRatio = inName.length / queryGrams.length;
  const categoryRatio = inCategory.length / queryGrams.length;
  const exactName = normalizeText(name).includes(norm);
  const exact = exactName || normalizeText(category).includes(norm);

  const matched = exact || nameRatio >= NAME_THRESHOLD || categoryRatio >= CATEGORY_THRESHOLD;
  const matchedGrams = nameRatio >= categoryRatio * 0.8 ? inName : inCategory;
  return {
    matched,
    queryGrams,
    matchedGrams,
    percent: Math.round(Math.max(nameRatio, categoryRatio) * 100),
    score: nameRatio + categoryRatio * 0.4 + (exactName ? 1 : 0),
  };
}

export function searchByTrigrams(items, query, getFields) {
  if (!normalizeText(query)) return items;
  return items
    .map((item) => ({ ...item, match: trigramMatch(query, getFields(item)) }))
    .filter((item) => item.match.matched)
    .sort((a, b) => b.match.score - a.match.score);
}

const QUEST_TYPES = { Main: 'Основне завдання', Side: 'Побічне завдання', Branching: 'Розвилка' };

/** Назва та категорія кожного типу записів, за якими працює пошук. */
export const SEARCH_FIELDS = {
  weapons: (w) => ({
    name: `${w.name} ${w.nameUa} ${w.aliases || ''}`,
    category: `${w.category} ${w.categoryUa}`,
  }),
  cyberware: (c) => ({
    name: `${c.name} ${c.nameUa} ${c.aliases || ''}`,
    category: `${c.slot} ${c.slotUa}`,
  }),
  characters: (c) => ({
    name: `${c.name} ${c.nameUa} ${c.aliases || ''}`,
    category: c.role,
  }),
  quests: (q) => ({
    name: `${q.title} ${q.titleUa}`,
    category: `${q.act} ${QUEST_TYPES[q.type] || ''}`,
  }),
  builds: (b) => ({
    name: b.name,
    category: b.role,
  }),
};
