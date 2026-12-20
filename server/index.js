import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DATA_DIR, readJson, updateJson } from './utils/storage.js';
import { evaluateBuildMetrics, validateBuildPayload } from './utils/metrics.js';
import { SEARCH_FIELDS, searchByTrigrams } from './utils/trigramSearch.js';
import { IMAGES_DIR, listMedia, listMentions, loadCatalog } from './utils/catalog.js';
import {
  endSession,
  hashPassword,
  loadUser,
  publicUser,
  recordFailure,
  requireUser,
  startSession,
  tooManyAttempts,
  validateRegistration,
  verifyPassword,
} from './utils/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const MAX_USER_BUILDS = 50;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use('/api', loadUser);

const route = (handler) => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);
const fail = (status, error, extra = {}) => Object.assign(new Error(error), { status, extra });
const emptyProgress = () => ({ completedQuestIds: [], activeBuildId: null });
const cleanQuestIds = (ids, quests) => {
  const known = new Set(quests.map((q) => q.id));
  return Array.isArray(ids) ? [...new Set(ids)].filter((id) => known.has(id)) : [];
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ONLINE', system: 'INFOCORP API', timestamp: new Date().toISOString() });
});
app.get('/api/mentions', route(async (_req, res) => res.json({ items: await listMentions() })));
app.get('/api/media', route(async (_req, res) => res.json(await listMedia())));

/* ---------- Акаунт ---------- */

app.get('/api/auth/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

app.post('/api/auth/register', route(async (req, res) => {
  const form = validateRegistration(req.body);
  if (!form.valid) throw fail(400, 'Перевір виділені поля.', { fields: form.fields });

  const passwordHash = await hashPassword(form.password);
  const quests = await readJson('quests.json');
  const user = await updateJson('users.json', (users) => {
    const fields = {};
    if (users.some((u) => u.username.toLowerCase() === form.username.toLowerCase())) {
      fields.username = 'Це ім\'я вже зайняте.';
    }
    if (users.some((u) => u.email === form.email)) fields.email = 'Акаунт із цією поштою вже існує.';
    if (Object.keys(fields).length) throw fail(409, 'Такий акаунт уже є.', { fields });
    const created = {
      id: `usr-${crypto.randomUUID()}`,
      username: form.username,
      email: form.email,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    users.push(created);
    return created;
  });

  // Прогрес, зібраний до реєстрації, переходить в акаунт.
  await updateJson('progress.json', (progress) => {
    progress[user.id] = {
      ...emptyProgress(),
      completedQuestIds: cleanQuestIds(req.body.completedQuestIds, quests),
    };
  });
  await startSession(req, res, user.id);
  res.status(201).json({ user: publicUser(user) });
}));

app.post('/api/auth/login', route(async (req, res) => {
  const login = String(req.body?.login ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '').slice(0, 128);
  const key = req.ip;
  if (tooManyAttempts(key)) throw fail(429, 'Забагато спроб. Зачекай 15 хвилин і спробуй знову.');

  const users = await readJson('users.json');
  const user = users.find((u) => u.email === login || u.username.toLowerCase() === login);
  const ok = await verifyPassword(password, user?.passwordHash);
  if (!user || !ok) {
    recordFailure(key);
    throw fail(401, 'Неправильний логін або пароль.');
  }
  await startSession(req, res, user.id);
  res.json({ user: publicUser(user) });
}));

app.post('/api/auth/logout', route(async (req, res) => {
  await endSession(req, res);
  res.json({ ok: true });
}));

/* ---------- Прогрес користувача ---------- */

app.get('/api/progress', requireUser, route(async (req, res) => {
  const progress = await readJson('progress.json');
  res.json(progress[req.user.id] || emptyProgress());
}));

app.put('/api/progress/quests/:id', requireUser, route(async (req, res) => {
  const quests = await readJson('quests.json');
  if (!quests.some((q) => q.id === req.params.id)) throw fail(404, 'Завдання не знайдено.');
  const result = await updateJson('progress.json', (progress) => {
    const mine = (progress[req.user.id] ||= emptyProgress());
    const set = new Set(mine.completedQuestIds);
    if (req.body?.completed) set.add(req.params.id);
    else set.delete(req.params.id);
    mine.completedQuestIds = [...set];
    return mine;
  });
  res.json(result);
}));

app.delete('/api/progress/quests', requireUser, route(async (req, res) => {
  const result = await updateJson('progress.json', (progress) => {
    const mine = (progress[req.user.id] ||= emptyProgress());
    mine.completedQuestIds = [];
    return mine;
  });
  res.json(result);
}));

/* ---------- Каталоги ---------- */

for (const type of ['weapons', 'cyberware', 'characters', 'quests', 'builds']) {
  app.get(`/api/${type}`, route(async (req, res) => {
    const items = (await loadCatalog(req.user))[type];
    const found = searchByTrigrams(items, String(req.query.search || ''), SEARCH_FIELDS[type]);
    res.json({ total: items.length, count: found.length, items: found });
  }));
  app.get(`/api/${type}/:id`, route(async (req, res) => {
    const item = (await loadCatalog(req.user))[type].find((x) => x.id === req.params.id);
    if (!item) throw fail(404, 'У базі немає такого запису.');
    res.json(item);
  }));
}

app.get('/api/attributes', route(async (_req, res) => {
  res.json({ items: await readJson('attributes.json') });
}));

/** Пошук трійками одразу в усіх розділах. */
app.get('/api/search', route(async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80);
  if (q.trim().length < 2) return res.json({ items: [] });
  const catalog = await loadCatalog(req.user);
  const label = {
    weapons: (w) => [w.name, w.categoryUa, '/weapons'],
    cyberware: (c) => [c.name, c.slotUa, '/cyberware'],
    characters: (c) => [c.nameUa, c.role, '/characters'],
    quests: (x) => [x.titleUa, `${x.act}, ${x.title}`, '/story'],
    builds: (b) => [b.name, b.role, '/builds'],
  };
  const items = Object.keys(label)
    .flatMap((type) =>
      searchByTrigrams(catalog[type], q, SEARCH_FIELDS[type]).map((item) => {
        const [title, subtitle, base] = label[type](item);
        return {
          type, id: item.id, title, subtitle, url: `${base}?item=${item.id}`,
          image: item.image, imageFocus: item.imageFocus, category: item.category, slot: item.slot, match: item.match,
        };
      }),
    )
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 8);
  return res.json({ items });
}));

app.get('/api/overview', route(async (req, res) => {
  const { weapons, quests, builds, characters, cyberware, attributes } = await loadCatalog(req.user);
  const progress = req.user ? (await readJson('progress.json'))[req.user.id] : null;
  res.json({
    stats: {
      weapons: weapons.length,
      iconicWeapons: weapons.filter((w) => w.iconic).length,
      lockedWeapons: weapons.filter((w) => w.lock.kind === 'choice').length,
      quests: quests.length,
      builds: builds.length,
      characters: characters.length,
      cyberware: cyberware.length,
      perks: attributes.reduce((sum, a) => sum + a.perks.length, 0),
    },
    quests: quests.map(({ id, act, titleUa, type, pointOfNoReturn, location }) => ({
      id, act, titleUa, type, pointOfNoReturn, location,
    })),
    missable: weapons.filter((w) => w.lock.missable),
    topWeapons: [...weapons].sort((a, b) => b.dps - a.dps).slice(0, 5),
    builds: builds.filter((b) => b.preset),
    activeBuild: builds.find((b) => b.id === progress?.activeBuildId) || null,
  });
}));

/* ---------- Власні білди ---------- */

async function checkedBuild(body) {
  const [weapons, attributes] = await Promise.all([readJson('weapons.json'), readJson('attributes.json')]);
  const check = validateBuildPayload(body || {}, attributes, weapons);
  if (!check.valid) throw fail(400, 'Білд поки не можна зберегти.', { details: check.errors });
  return { data: check.sanitized, metrics: (b) => evaluateBuildMetrics(b, weapons, attributes) };
}
function ownBuild(builds, id, user) {
  const build = builds.find((b) => b.id === id && b.ownerId === user.id);
  if (!build) throw fail(404, 'Серед твоїх білдів такого немає.');
  return build;
}
const withoutOwner = ({ ownerId, ...b }) => b;

app.post('/api/builds', requireUser, route(async (req, res) => {
  const { data, metrics } = await checkedBuild(req.body);
  const build = await updateJson('builds.json', (builds) => {
    if (builds.filter((b) => b.ownerId === req.user.id).length >= MAX_USER_BUILDS) {
      throw fail(400, `Можна зберегти до ${MAX_USER_BUILDS} білдів. Видали непотрібні.`);
    }
    const baseId = builds.some((b) => b.id === req.body.baseId && b.preset) ? req.body.baseId : null;
    const created = {
      id: `bld-${crypto.randomUUID()}`,
      ownerId: req.user.id,
      baseId,
      preset: false,
      updatedAt: new Date().toISOString(),
      ...data,
    };
    builds.push(created);
    return created;
  });
  res.status(201).json({ ...withoutOwner(build), metrics: metrics(build) });
}));

app.put('/api/builds/:id', requireUser, route(async (req, res) => {
  const { data, metrics } = await checkedBuild(req.body);
  const build = await updateJson('builds.json', (builds) =>
    Object.assign(ownBuild(builds, req.params.id, req.user), data, { updatedAt: new Date().toISOString() }),
  );
  res.json({ ...withoutOwner(build), metrics: metrics(build) });
}));

app.delete('/api/builds/:id', requireUser, route(async (req, res) => {
  await updateJson('builds.json', (builds) => {
    builds.splice(builds.indexOf(ownBuild(builds, req.params.id, req.user)), 1);
  });
  await updateJson('progress.json', (progress) => {
    if (progress[req.user.id]?.activeBuildId === req.params.id) progress[req.user.id].activeBuildId = null;
  });
  res.json({ deletedId: req.params.id });
}));

app.put('/api/progress/active-build', requireUser, route(async (req, res) => {
  const { builds } = await loadCatalog(req.user);
  if (!builds.some((b) => b.id === req.body?.id)) throw fail(404, 'Білд не знайдено.');
  const result = await updateJson('progress.json', (progress) => {
    const mine = (progress[req.user.id] ||= emptyProgress());
    mine.activeBuildId = req.body.id;
    return mine;
  });
  res.json(result);
}));

/* ---------- Статика ---------- */

app.use('/api', (_req, res) => res.status(404).json({ error: 'Такого маршруту API немає.' }));
// Картинки віддаємо просто з public, щоб нові скриншоти з'являлися без перезбірки.
app.use('/images', express.static(IMAGES_DIR, { maxAge: '7d' }));

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.status) return res.status(err.status).json({ error: err.message, ...err.extra });
  console.error('[INFOCORP API]', err);
  return res.status(500).json({ error: 'Сталася помилка на сервері. Спробуй ще раз.' });
});

// Дані користувачів не зберігаються в репозиторії, тому після клонування створюємо порожні файли.
for (const [name, empty] of [['users.json', '[]'], ['sessions.json', '[]'], ['progress.json', '{}']]) {
  const file = path.join(DATA_DIR, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, `${empty}\n`);
}

app.listen(PORT, () => console.log(`[INFOCORP] http://localhost:${PORT}`));
