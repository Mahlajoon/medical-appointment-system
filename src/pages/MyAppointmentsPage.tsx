import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock, Trash2, Stethoscope } from 'lucide-react';
import { Link } from '@/router';
import { supabase } from '@/lib/supabase';
import type { Booking } from '@/lib/types';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatTime } from '@/lib/format';

export function MyAppointmentsPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error: err } = await supabase
      .from('bookings')
      .select(
        `id, slot_id, patient_id, patient_name, patient_email, status, created_at,
         appointment_slots(slot_date, start_time, doctors(full_name_fa, full_name_en))`
      )
      .eq('patient_id', user.id)
      .order('created_at', { ascending: false });
    if (err) {
      setError(true);
    } else {
      setBookings((data ?? []) as unknown as Booking[]);
      setError(false);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    const { error: err } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id);
    if (!err) {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' as const } : b))
      );
    }
    setCancellingId(null);
  };

  if (!user)
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-600">{t('login')} Required</p>
        <Link to="/login" className="rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700">
          {t('login')}
        </Link>
      </div>
    );

  if (loading) return <p className="py-20 text-center text-gray-500">{t('loading')}</p>;
  if (error) return <p className="py-20 text-center text-red-600">{t('errorOccurred')}</p>;

  const active = bookings.filter((b) => b.status === 'confirmed');
  const past = bookings.filter((b) => b.status === 'cancelled');

  const BookingCard = ({ b }: { b: Booking }) => {
    const slot = b.appointment_slots;
    const docName =
      slot?.doctors &&
      (lang === 'fa' ? slot.doctors.full_name_fa : slot.doctors.full_name_en);
    return (
      <div
        className={`rounded-2xl border p-5 shadow-sm ${
          b.status === 'cancelled'
            ? 'border-gray-100 bg-gray-50 opacity-70'
            : 'border-teal-100 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-bold text-teal-900">
              <Stethoscope className="h-4 w-4 text-teal-600" />
              {docName ?? '-'}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-700">
              <CalendarDays className="h-4 w-4 text-teal-600" />
              {slot ? formatDate(slot.slot_date, lang) : '-'}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-700">
              <Clock className="h-4 w-4 text-teal-600" />
              {slot ? formatTime(slot.start_time, lang) : '-'}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                b.status === 'confirmed'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {b.status === 'confirmed' ? t('confirmed') : t('cancelled')}
            </span>
            {b.status === 'confirmed' && (
              <button
                onClick={() => {
                  if (window.confirm(t('cancelConfirm'))) handleCancel(b.id);
                }}
                disabled={cancellingId === b.id}
                className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {cancellingId === b.id ? t('loading') : t('cancel')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-teal-900">{t('myAppointments')}</h1>

      {active.length === 0 && past.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-gray-500">{t('noAppointments')}</p>
          <Link
            to="/doctors"
            className="rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700"
          >
            {t('bookFirst')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {active.map((b) => (
            <BookingCard key={b.id} b={b} />
          ))}
          {past.length > 0 && (
            <>
              <h2 className="pt-4 text-sm font-semibold text-gray-500">{t('cancelled')}</h2>
              {past.map((b) => (
                <BookingCard key={b.id} b={b} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
