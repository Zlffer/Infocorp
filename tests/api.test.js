import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3999;
const URL_BASE = `http://localhost:${PORT}/api`;
const BUILD = { name: 'Мій білд', level: 60, skillPoints: 21, attributes: { body: 3, reflexes: 20, technical: 9, intelligence: 3, cool: 20 }, perks: ['pk-dash'], weaponIds: ['wpn-malorian'] };
let server;
let data;
let cookie = '';
let stranger = '';
let buildId = '';

async function call(method, url, body, session = cookie) {
  const res = await fetch(URL_BASE + url, {
    method,
    headers: { 'content-type': 'application/json', ...(session && { cookie: session }) },
    body: body && JSON.stringify(body),
  });
  const set = res.headers.get('set-cookie');
  return { status: res.status, set, session: set?.split(';')[0], body: await res.json() };
}
const signUp = (username, extra) =>
  call('POST', '/auth/register', { username, email: `${username}@example.com`, password: 'night-city-77', ...extra }, '');

before(async () => {
  // Сервер працює з копією бази, де ще немає жодного акаунта.
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'infocorp-'));
  fs.cpSync(path.join(root, 'server/data'), data, { recursive: true });
  fs.writeFileSync(path.join(data, 'users.json'), '[]');
  fs.writeFileSync(path.join(data, 'sessions.json'), '[]');
  fs.writeFileSync(path.join(data, 'progress.json'), '{}');
  server = spawn(process.execPath, ['server/index.js'], { cwd: root, env: { ...process.env, PORT, INFOCORP_DATA: data } });
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('exit', () => reject(new Error('Сервер не запустився.')));
  });
});
after(() => {
  server?.kill();
  fs.rmSync(data, { recursive: true, force: true });
});

test('довідник віддає зброю з DPS і зв\'язками', async () => {
  const { status, body } = await call('GET', '/weapons');
  assert.equal(status, 200);
  assert.ok(body.count > 0 && body.items.every((w) => w.dps > 0 && Array.isArray(w.builds)));
});
test('невідомий запис дає код 404', async () => {
  assert.equal((await call('GET', '/weapons/none')).status, 404);
});
test('реєстрація з неправильними даними показує помилки полів', async () => {
  const { status, body } = await call('POST', '/auth/register', { username: 'x', email: 'bad', password: '123' }, '');
  assert.equal(status, 400);
  assert.deepEqual(Object.keys(body.fields).sort(), ['email', 'password', 'username']);
});
test('реєстрація створює сеанс і переносить прогрес гостя', async () => {
  const res = await signUp('silverhand', { completedQuestIds: ['qst-lifepath', 'немає-такого'] });
  assert.equal(res.status, 201);
  assert.match(res.set, /HttpOnly/);
  cookie = res.session;
  assert.deepEqual((await call('GET', '/progress')).body.completedQuestIds, ['qst-lifepath']);
});
test('зайняте ім\'я дає код 409', async () => {
  assert.equal((await signUp('silverhand')).status, 409);
});
test('пароль зберігається лише як хеш', () => {
  assert.ok(!fs.readFileSync(path.join(data, 'users.json'), 'utf-8').includes('night-city-77'));
});
test('гість не може зберегти білд', async () => {
  assert.equal((await call('POST', '/builds', BUILD, '')).status, 401);
});
test('білд зберігається з показниками', async () => {
  const { status, body } = await call('POST', '/builds', BUILD);
  assert.equal(status, 201);
  assert.ok(body.metrics.combatRating > 0);
  buildId = body.id;
});
test('білд із зайвими очками відхиляється', async () => {
  const { status, body } = await call('POST', '/builds', { ...BUILD, level: 1 });
  assert.equal(status, 400);
  assert.ok(body.details.length > 0);
});
test('чужий білд не видно й не можна видалити', async () => {
  stranger = (await signUp('stranger')).session;
  assert.ok(!(await call('GET', '/builds', null, stranger)).body.items.some((b) => b.id === buildId));
  assert.equal((await call('DELETE', `/builds/${buildId}`, null, stranger)).status, 404);
});
test('готовий білд не можна видалити', async () => {
  assert.equal((await call('DELETE', '/builds/bld-arasaka-blade')).status, 404);
});
test('одночасні записи не гублять даних', async () => {
  const quests = (await call('GET', '/quests')).body.items.map((q) => q.id);
  await Promise.all(quests.map((id) => call('PUT', `/progress/quests/${id}`, { completed: true })));
  assert.equal((await call('GET', '/progress')).body.completedQuestIds.length, quests.length);
});
test('після виходу сеанс недійсний', async () => {
  await call('POST', '/auth/logout');
  assert.equal((await call('GET', '/progress')).status, 401);
});
test('після 10 невдалих входів сервер відповідає кодом 429', async () => {
  const codes = [];
  for (let i = 0; i < 11; i += 1) codes.push((await call('POST', '/auth/login', { login: 'silverhand', password: 'wrong' }, '')).status);
  assert.deepEqual(codes, [...Array(10).fill(401), 429]);
});
