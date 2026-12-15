import { HeartPulse, LogOut, LayoutDashboard, CalendarCheck, Languages, UserRound } from 'lucide-react';
import { Link, NavLink, useNavigate } from '@/router';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';

export function Navbar() {
  const { t, setLang, lang } = useLang();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-teal-700 text-white' : 'text-teal-900 hover:bg-teal-100'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-teal-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-teal-900">{t('appName')}</span>
        </Link>

        <nav className="flex flex-1 flex-wrap items-center gap-1 sm:justify-center">
          <NavLink to="/" className={linkCls} end>
            {t('home')}
          </NavLink>
          <NavLink to="/doctors" className={linkCls}>
            {t('doctors')}
          </NavLink>
          {user && (
            <NavLink to="/my-appointments" className={linkCls}>
              {t('myAppointments')}
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkCls}>
              {t('dashboard')}
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
            className="flex items-center gap-1 rounded-lg border border-teal-200 px-3 py-1.5 text-sm font-medium text-teal-900 hover:bg-teal-50"
          >
            <Languages className="h-4 w-4" />
            {t('language')}
          </button>

          {user ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {t('admin')}
                </Link>
              )}
              <button
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="flex items-center gap-1 rounded-lg border border-teal-200 px-3 py-1.5 text-sm font-medium text-teal-900 hover:bg-teal-50"
              >
                <LogOut className="h-4 w-4" />
                {t('logout')}
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700"
            >
              <UserRound className="h-4 w-4" />
              {t('login')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  const { user, isAdmin } = useAuth();
  return (
    <footer className="mt-12 border-t border-teal-100 bg-white py-6 text-center text-sm text-gray-500">
      <div className="flex flex-col items-center gap-1">
        <span className="flex items-center gap-1 font-medium text-teal-800">
          <CalendarCheck className="h-4 w-4" /> {t('appName')}
        </span>
        <span>{t('tagline')}</span>
        {user && isAdmin && <span className="text-xs">{t('demoAdminHint')}</span>}
      </div>
    </footer>
  );
}
