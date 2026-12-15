import { CalendarCheck, Stethoscope, ShieldCheck, Clock } from 'lucide-react';
import { Link } from '@/router';
import { useLang } from '@/context/LanguageContext';

export function HomePage() {
  const { t } = useLang();

  const features = [
    { icon: Stethoscope, title: t('doctors'), desc: t('findDoctorSub') },
    { icon: Clock, title: t('availableSlots'), desc: t('selectTime') },
    { icon: ShieldCheck, title: t('myAppointments'), desc: t('cancelConfirm') },
  ];

  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 to-white py-16 text-center">
        <div className="mx-auto max-w-2xl px-4">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <CalendarCheck className="h-7 w-7" />
          </span>
          <h1 className="mb-3 text-3xl font-bold text-teal-900 sm:text-4xl">
            {t('findDoctor')}
          </h1>
          <p className="mb-6 text-lg leading-relaxed text-gray-600">
            {t('findDoctorSub')}
          </p>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 font-semibold text-white shadow hover:bg-teal-700"
          >
            <CalendarCheck className="h-5 w-5" />
            {t('browseDoctors')}
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 py-12 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-2xl border border-teal-100 bg-white p-6 text-center shadow-sm"
          >
            <Icon className="mx-auto mb-3 h-8 w-8 text-teal-600" />
            <h2 className="mb-1 font-bold text-teal-900">{title}</h2>
            <p className="text-sm leading-relaxed text-gray-600">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
