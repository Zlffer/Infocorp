async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Немає звʼязку із сервером. Перевір, чи запущено npm run dev.'.replace('ʼ', "'"));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || 'Сервер не відповідає. Перевір, чи запущено API на порту 3001.';
    throw Object.assign(new Error(message), { status: res.status, details: data.details || [], fields: data.fields || {} });
  }
  return data;
}

const post = (path, body = {}) => request(path, { method: 'POST', body });
const put = (path, body = {}) => request(path, { method: 'PUT', body });
const del = (path) => request(path, { method: 'DELETE' });

export const api = {
  overview: () => request('/overview'),
  media: () => request('/media'),
  mentions: () => request('/mentions').then((r) => r.items),
  attributes: () => request('/attributes').then((r) => r.items),
  list: (type) => request(`/${type}`).then((r) => r.items),
  item: (type, id) => request(`/${type}/${encodeURIComponent(id)}`),
  search: (q) => request(`/search?q=${encodeURIComponent(q)}`).then((r) => r.items),

  me: () => request('/auth/me'),
  register: (form) => post('/auth/register', form),
  login: (form) => post('/auth/login', form),
  logout: () => post('/auth/logout'),

  progress: () => request('/progress'),
  setQuest: (id, completed) => put(`/progress/quests/${id}`, { completed }),
  resetQuests: () => del('/progress/quests'),
  activateBuild: (id) => put('/progress/active-build', { id }),

  createBuild: (build) => post('/builds', build),
  updateBuild: (id, build) => put(`/builds/${id}`, build),
  deleteBuild: (id) => del(`/builds/${id}`),
};
