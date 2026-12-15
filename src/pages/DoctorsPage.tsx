import { useEffect, useMemo, useState } from 'react';
import { Search, Stethoscope } from 'lucide-react';
import { Link } from '@/router';
import { supabase } from '@/lib/supabase';
import type { Doctor } from '@/lib/types';
import { useLang } from '@/context/LanguageContext';

export function DoctorsPage() {
  const { t, lang } = useLang();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');

  useEffect(() => {
    supabase
      .from('doctors')
      .select('id, full_name_fa, full_name_en, bio_fa, bio_en, specialty_id, is_active, specialties(id, name_fa, name_en)')
      .eq('is_active', true)
      .order('created_at')
      .then(({ data, error }) => {
        if (error || !data) {
          setError(true);
        } else {
          setDoctors(data as Doctor[]);
        }
        setLoading(false);
      });
  }, []);

  const specialties = useMemo(() => {
    const map = new Map<string, { id: string; name_fa: string; name_en: string }>();
    doctors.forEach((d) => {
      if (d.specialties) map.set(d.specialties.id, d.specialties);
    });
    return Array.from(map.values());
  }, [doctors]);

  const filtered = useMemo(
    () =>
      doctors.filter((d) => {
        const name = lang === 'fa' ? d.full_name_fa : d.full_name_en;
        const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
        const matchesSpec = !specialtyFilter || d.specialty_id === specialtyFilter;
        return matchesSearch && matchesSpec;
      }),
    [doctors, search, specialtyFilter, lang]
  );

  if (loading)
    return <p className="py-20 text-center text-gray-500">{t('loading')}</p>;

  if (error)
    return <p className="py-20 text-center text-red-600">{t('errorOccurred')}</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-teal-900">{t('doctors')}</h1>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-3 h-4 w-4 text-gray-400 ltr:left-3 rtl:right-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchDoctor')}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 text-sm shadow-sm outline-none focus:border-teal-500 ltr:pl-9 ltr:pr-3 rtl:pr-9 rtl:pl-3"
          />
        </div>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm shadow-sm outline-none focus:border-teal-500"
        >
          <option value="">{t('allSpecialties')}</option>
          {specialties.map((s) => (
            <option key={s.id} value={s.id}>
              {lang === 'fa' ? s.name_fa : s.name_en}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 && (
        <p className="py-16 text-center text-gray-500">{t('noDoctors')}</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((d) => {
          const name = lang === 'fa' ? d.full_name_fa : d.full_name_en;
          const bio = lang === 'fa' ? d.bio_fa : d.bio_en;
          const spec =
            d.specialties && (lang === 'fa' ? d.specialties.name_fa : d.specialties.name_en);
          return (
            <div
              key={d.id}
              className="flex flex-col rounded-2xl border border-teal-100 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <Stethoscope className="h-6 w-6" />
              </span>
              <h2 className="font-bold text-teal-900">{name}</h2>
              {spec && (
                <span className="mb-2 mt-1 inline-block w-fit rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700">
                  {spec}
                </span>
              )}
              <p className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed text-gray-600">
                {bio}
              </p>
              <Link
                to={`/doctors/${d.id}`}
                className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                {t('book')}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
