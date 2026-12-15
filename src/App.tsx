import { LanguageProvider, useLang } from '@/context/LanguageContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { RouterProvider, useRoute, Link } from '@/router';
import { Navbar, Footer } from '@/components/Navbar';
import { HomePage } from '@/pages/HomePage';
import { DoctorsPage } from '@/pages/DoctorsPage';
import { DoctorDetailPage } from '@/pages/DoctorDetailPage';
import { LoginPage } from '@/pages/LoginPage';
import { MyAppointmentsPage } from '@/pages/MyAppointmentsPage';
import { AdminPage } from '@/pages/AdminPage';

function Routes() {
  const path = useRoute();
  const { loading } = useAuth();
  const { t } = useLang();

  if (loading)
    return <p className="py-32 text-center text-gray-500">{t('loading')}</p>;

  if (path === '/') return <HomePage />;
  if (path === '/doctors') return <DoctorsPage />;
  if (path.startsWith('/doctors/')) return <DoctorDetailPage key={path} />;
  if (path === '/login') return <LoginPage />;
  if (path === '/my-appointments') return <MyAppointmentsPage />;
  if (path === '/admin') return <AdminPage />;

  return (
    <div className="py-24 text-center">
      <p className="mb-4 text-4xl font-bold text-teal-900">404</p>
      <Link to="/" className="text-teal-700 hover:underline">
        {t('home')}
      </Link>
    </div>
  );
}

function Shell() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1">
        <Routes />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <RouterProvider>
          <Shell />
        </RouterProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
