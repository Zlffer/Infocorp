import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from './storage.js';
import { calculateWeaponDps, evaluateBuildMetrics } from './metrics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const IMAGES_DIR = path.resolve(__dirname, '../../public/images');

const brief = {
  weapon: (w) => ({ id: w.id, name: w.name, category: w.category, categoryUa: w.categoryUa, image: w.image, iconic: w.iconic }),
  quest: (q) => ({ id: q.id, title: q.title, titleUa: q.titleUa, act: q.act, image: q.image }),
  build: (b) => ({ id: b.id, name: b.name, role: b.role, operatingSystem: b.operatingSystem, weaponIds: b.weaponIds }),
  character: (c) => ({ id: c.id, name: c.name, nameUa: c.nameUa, role: c.role, image: c.image, imageFocus: c.imageFocus }),
  cyberware: (c) => ({ id: c.id, name: c.name, nameUa: c.nameUa, slot: c.slot, slotUa: c.slotUa, image: c.image }),
};

/**
 * Збирає всю базу й розставляє зв'язки в обидва боки:
 * зброя ↔ білди, зброя ↔ вибори в сюжеті, кібервироби ↔ білди, персонажі ↔ завдання.
 * Користувач бачить готові пресети та лише власні білди.
 */
export async function loadCatalog(user) {
  const [weapons, quests, attributes, allBuilds, characters, cyberware] = await Promise.all(
    ['weapons', 'quests', 'attributes', 'builds', 'characters', 'cyberware'].map((n) => readJson(`${n}.json`)),
  );
  const builds = allBuilds.filter((b) => b.preset || (user && b.ownerId === user.id));
  const byId = (list) => new Map(list.map((x) => [x.id, x]));
  const W = byId(weapons);
  const Q = byId(quests);
  const pick = (ids, map, fn) => (ids || []).map((id) => map.get(id)).filter(Boolean).map(fn);

  const weaponTouchesQuest = (w, questId) =>
    w.lock.questId === questId || w.sources.some((s) => s.questId === questId);

  return {
    attributes,
    weapons: weapons.map((w) => ({
      ...w,
      dps: calculateWeaponDps(w),
      lock: {
        ...w.lock,
        quest: Q.has(w.lock.questId) ? brief.quest(Q.get(w.lock.questId)) : null,
        choice: Q.get(w.lock.questId)?.choices.find((c) => c.id === w.lock.choiceId)?.option || null,
      },
      sources: w.sources.map((s) => ({ ...s, quest: Q.has(s.questId) ? brief.quest(Q.get(s.questId)) : null })),
      builds: builds.filter((b) => b.weaponIds.includes(w.id)).map(brief.build),
      characters: characters.filter((c) => c.weaponIds.includes(w.id)).map(brief.character),
    })),
    quests: quests.map((q) => ({
      ...q,
      choices: q.choices.map((c) => ({
        ...c,
        weapons: weapons
          .filter((w) => w.lock.questId === q.id && w.lock.choiceId === c.id)
          .map(brief.weapon),
      })),
      weapons: weapons.filter((w) => weaponTouchesQuest(w, q.id)).map(brief.weapon),
      characters: characters.filter((c) => c.questIds.includes(q.id)).map(brief.character),
    })),
    builds: builds.map(({ ownerId, ...b }) => ({
      ...b,
      metrics: evaluateBuildMetrics(b, weapons, attributes),
      weapons: pick(b.weaponIds, W, brief.weapon),
      cyberware: cyberware.filter((c) => c.recommendedBuilds.includes(b.id)).map(brief.cyberware),
    })),
    characters: characters.map((c) => ({
      ...c,
      quests: pick(c.questIds, Q, brief.quest),
      weapons: pick(c.weaponIds, W, brief.weapon),
    })),
    cyberware: cyberware.map((c) => ({
      ...c,
      builds: builds.filter((b) => c.recommendedBuilds.includes(b.id)).map(brief.build),
    })),
  };
}

/** Словник назв, за якими тексти посилаються на інші записи. Додаткові форми слів лежать у mentions.json. */
export async function listMentions() {
  const [extra, weapons, cyberware, characters, quests, attributes] = await Promise.all(
    ['mentions', 'weapons', 'cyberware', 'characters', 'quests', 'attributes'].map((n) => readJson(`${n}.json`)),
  );
  const entry = (kind, base, title) => (x) => ({
    id: x.id,
    label: `${kind}: ${title(x)}`,
    url: `${base}${x.id}`,
    patterns: [...new Set([x.title || x.name, ...(extra[x.id] || [])])],
  });
  return [
    ...weapons.map(entry('Зброя', '/weapons?item=', (w) => w.name)),
    ...cyberware.map(entry('Кібервиріб', '/cyberware?item=', (c) => c.name)),
    ...characters.map(entry('Персонаж', '/characters?item=', (c) => c.nameUa)),
    ...quests.map(entry('Завдання', '/story?item=', (q) => q.titleUa)),
    ...attributes.flatMap((a) => a.perks).map(entry('Перк', '/progression?perk=', (p) => p.nameUa)),
  ];
}

/**
 * Шукає картинки в public/images. Назва файлу збігається з полем image у даних,
 * а розширення може бути будь-яким: «Malorian Arms 3516.PNG» теж спрацює.
 */
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function listMedia() {
  const result = {};
  for (const folder of ['weapons', 'cyberware', 'characters', 'quests', 'site']) {
    const files = await fs.readdir(path.join(IMAGES_DIR, folder)).catch(() => []);
    result[folder] = {};
    for (const file of files) {
      const ext = path.extname(file);
      if (!/^\.(jpe?g|png|webp|avif)$/i.test(ext)) continue;
      const { mtimeMs } = await fs.stat(path.join(IMAGES_DIR, folder, file));
      result[folder][slugify(path.basename(file, ext))] =
        `/images/${folder}/${encodeURIComponent(file)}?v=${Math.round(mtimeMs)}`;
    }
  }
  return result;
}
