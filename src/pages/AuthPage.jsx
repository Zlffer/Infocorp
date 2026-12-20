import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import BrandMark from '../components/BrandMark';
import { Notice } from '../components/States';

const FIELDS = {
  register: [
    { name: 'username', label: "Ім'я користувача", autoComplete: 'username', hint: 'Від 3 до 24 символів' },
    { name: 'email', label: 'Електронна пошта', type: 'email', autoComplete: 'email' },
    { name: 'password', label: 'Пароль', type: 'password', autoComplete: 'new-password', hint: 'Щонайменше 8 символів' },
  ],
  login: [
    { name: 'login', label: "Пошта або ім'я користувача", autoComplete: 'username' },
    { name: 'password', label: 'Пароль', type: 'password', autoComplete: 'current-password' },
  ],
};

export default function AuthPage({ mode }) {
  const { user, login, register, completed, media } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  // Повертаємо лише на внутрішні сторінки.
  const from = /^\/(?!\/)/.test(location.state?.from || '') ? location.state.from : '/overview';
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const isRegister = mode === 'register';

  if (user && !busy) return <Navigate to={from} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrors({});
    try {
      await (isRegister ? register(values) : login(values));
      navigate(from, { replace: true });
    } catch (err) {
      const fields = err.fields || {};
      setErrors(fields);
      setNotice({ type: 'error', text: err.message });
      const first = FIELDS[mode].find((f) => fields[f.name]);
      if (first) document.getElementById(first.name)?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,520px)_1fr]">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Link to="/" className="self-start" aria-label="На головну"><BrandMark /></Link>
        <div className="my-auto w-full max-w-sm py-10">
          <h1 className="text-3xl font-bold">{isRegister ? 'Створи акаунт' : 'Увійди в базу'}</h1>
          <p className="mt-2 text-base leading-relaxed text-ink-secondary">
            {location.state?.reason || (isRegister ? 'Зберігай власні білди та прогрес сюжету.' : 'Твої білди та прогрес чекають на тебе.')}
          </p>
          {isRegister && completed.length > 0 && <p className="mt-2 text-sm text-ink-secondary">Позначені завдання ({completed.length}) перейдуть в акаунт.</p>}
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <Notice notice={notice} />
            {FIELDS[mode].map(({ name, label, type = 'text', autoComplete, hint }) => (
              <div key={name}>
                <label htmlFor={name} className="text-sm font-medium">{label}</label>
                <div className="relative mt-1.5">
                  <input
                    id={name}
                    name={name}
                    type={type === 'password' && visible ? 'text' : type}
                    autoComplete={autoComplete}
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={values[name] || ''}
                    onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={errors[name] || hint ? `${name}-note` : undefined}
                    className={`field ${type === 'password' ? 'pr-12' : ''} ${errors[name] ? 'border-signal-bright' : ''}`}
                  />
                  {type === 'password' && (
                    <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Сховати пароль' : 'Показати пароль'} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink-primary">
                      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  )}
                </div>
                {(errors[name] || hint) && <p id={`${name}-note`} className={`mt-1 text-sm ${errors[name] ? 'text-signal-bright' : 'text-ink-muted'}`}>{errors[name] || hint}</p>}
              </div>
            ))}
            <button type="submit" disabled={busy || FIELDS[mode].some((f) => !values[f.name])} className="btn btn-primary w-full">
              {busy ? 'Зачекай…' : isRegister ? 'Зареєструватися' : 'Увійти'}
            </button>
          </form>
          <p className="mt-6 text-sm text-ink-secondary">
            {isRegister ? 'Уже є акаунт?' : 'Ще немає акаунта?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} state={location.state} className="inline-flex min-h-[40px] items-center font-semibold text-signal-bright underline decoration-signal-red/50 underline-offset-4">
              {isRegister ? 'Увійти' : 'Зареєструватися'}
            </Link>
          </p>
        </div>
      </main>
      <div className="relative hidden overflow-hidden lg:block" aria-hidden="true">
        {(media.site?.hero || media.site?.['hero-default']) && <img src={media.site.hero || media.site['hero-default']} alt="" className="absolute inset-0 h-full w-full object-cover object-[62%_50%]" />}
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-transparent" />
      </div>
    </div>
  );
}
