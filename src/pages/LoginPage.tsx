import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/context/LanguageContext';
import { useNavigate } from '@/router';

export function LoginPage() {
  const { t } = useLang();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email || !password || (mode === 'signup' && !fullName)) {
      setError(t('fillAllFields'));
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError(t('minPassword'));
      return;
    }

    setBusy(true);
    if (mode === 'login') {
      const { error: err } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (err) {
        setError(t('invalidLogin'));
        setBusy(false);
        return;
      }
      navigate('/');
    } else {
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (err) {
        setError(
          err.message.includes('already') || err.message.includes('exist')
            ? t('emailInUse')
            : t('errorOccurred')
        );
        setBusy(false);
        return;
      }
      setInfo(t('signupSuccess'));
      setMode('login');
    }
    setBusy(false);
  };

  const inputCls =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm shadow-sm outline-none focus:border-teal-500';

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError('');
                setInfo('');
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === m ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-800'
              }`}
            >
              {t(m)}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {t('fullName')}
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputCls}
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('email')}
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('password')}
            </label>
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}
          {info && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-teal-600 py-2.5 font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {busy ? t('loading') : t(mode)}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          {mode === 'login' ? t('noAccount') : t('haveAccount')}{' '}
          <button
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="font-semibold text-teal-700 hover:underline"
          >
            {mode === 'login' ? t('signup') : t('login')}
          </button>
        </p>

        <p className="mt-4 rounded-lg bg-teal-50 px-3 py-2 text-center text-xs text-teal-800" dir="ltr">
          {t('demoAdminHint')}
        </p>
      </div>
    </div>
  );
}
