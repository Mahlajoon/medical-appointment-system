import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, Stethoscope, CheckCircle2 } from 'lucide-react';
import { useParams, Link, useNavigate } from '@/router';
import { supabase } from '@/lib/supabase';
import type { AppointmentSlot, Doctor } from '@/lib/types';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatTime } from '@/lib/format';
import { Modal } from '@/components/Modal';

export function DoctorDetailPage() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookedOk, setBookedOk] = useState(false);
  const [bookErr, setBookErr] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      supabase
        .from('doctors')
        .select('id, full_name_fa, full_name_en, bio_fa, bio_en, specialty_id, is_active, specialties(id, name_fa, name_en)')
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('appointment_slots')
        .select('id, doctor_id, slot_date, start_time, is_booked')
        .eq('doctor_id', id)
        .eq('is_booked', false)
        .gte('slot_date', new Date().toISOString().slice(0, 10))
        .order('slot_date')
        .order('start_time'),
    ]).then(([docRes, slotRes]) => {
      if (docRes.error || !docRes.data) {
        setError(true);
      } else {
        setDoctor(docRes.data as Doctor);
      }
      if (!slotRes.error && slotRes.data) setSlots(slotRes.data);
      setLoading(false);
    });
  }, [id]);

  const dates = useMemo(() => {
    const set = new Set(slots.map((s) => s.slot_date));
    return Array.from(set);
  }, [slots]);

  const [activeDate, setActiveDate] = useState<string>('');

  useEffect(() => {
    if (dates.length > 0 && (!activeDate || !dates.includes(activeDate))) {
      setActiveDate(dates[0]);
    }
  }, [dates, activeDate]);

  const daySlots = useMemo(
    () => slots.filter((s) => s.slot_date === activeDate),
    [slots, activeDate]
  );

  if (loading) return <p className="py-20 text-center text-gray-500">{t('loading')}</p>;
  if (error || !doctor)
    return <p className="py-20 text-center text-red-600">{t('errorOccurred')}</p>;

  const name = lang === 'fa' ? doctor.full_name_fa : doctor.full_name_en;
  const bio = lang === 'fa' ? doctor.bio_fa : doctor.bio_en;
  const spec =
    doctor.specialties &&
    (lang === 'fa' ? doctor.specialties.name_fa : doctor.specialties.name_en);

  const handleConfirm = async () => {
    if (!selectedSlot || !user) return;
    setBooking(true);
    setBookErr('');
    const { error: insErr } = await supabase.from('bookings').insert({
      slot_id: selectedSlot.id,
      patient_name:
        user.user_metadata?.full_name || user.email?.split('@')[0] || 'Patient',
      patient_email: user.email || '',
    });

    if (insErr) {
      setBookErr(
        insErr.message.includes('duplicate') || insErr.code === '23505'
          ? t('slotTaken')
          : t('errorOccurred')
      );
      // Refresh slots so the taken one disappears
      setSlots((prev) => prev.filter((s) => s.id !== selectedSlot.id));
      setSelectedSlot(null);
      setBooking(false);
      return;
    }

    setSlots((prev) => prev.filter((s) => s.id !== selectedSlot.id));
    setBooking(false);
    setSelectedSlot(null);
    setBookedOk(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/doctors" className="mb-4 inline-block text-sm text-teal-700 hover:underline">
        ← {t('doctors')}
      </Link>

      <div className="mb-8 rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
            <Stethoscope className="h-8 w-8" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-teal-900">{name}</h1>
            {spec && (
              <span className="mt-1 inline-block rounded-full bg-teal-50 px-3 py-0.5 text-sm font-medium text-teal-700">
                {spec}
              </span>
            )}
            <p className="mt-3 leading-relaxed text-gray-600">{bio}</p>
          </div>
        </div>
      </div>

      <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-teal-900">
        <CalendarDays className="h-5 w-5" />
        {t('availableSlots')}
      </h2>

      {bookedOk && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-800">
          <CheckCircle2 className="h-5 w-5" />
          {t('bookingConfirmed')}
          <button
            onClick={() => navigate('/my-appointments')}
            className="ms-auto rounded-lg bg-green-600 px-3 py-1 text-sm font-medium text-white hover:bg-green-700"
          >
            {t('myAppointments')}
          </button>
        </div>
      )}

      {dates.length === 0 ? (
        <p className="rounded-xl bg-gray-50 py-10 text-center text-gray-500">
          {t('noSlots')}
        </p>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {dates.map((d) => (
              <button
                key={d}
                onClick={() => setActiveDate(d)}
                className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                  activeDate === d
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-teal-100 bg-white text-teal-900 hover:bg-teal-50'
                }`}
              >
                {formatDate(d, lang)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {daySlots.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setBookErr('');
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  setSelectedSlot(s);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white py-2.5 text-sm font-medium text-teal-900 shadow-sm transition hover:bg-teal-600 hover:text-white"
              >
                <Clock className="h-4 w-4" />
                {formatTime(s.start_time, lang)}
              </button>
            ))}
          </div>
        </>
      )}

      {selectedSlot && (
        <Modal title={t('confirmBooking')} onClose={() => setSelectedSlot(null)}>
          <div className="mb-4 space-y-1 text-sm text-gray-700">
            <p className="font-semibold text-teal-900">{name}</p>
            <p>
              {t('date')}: {formatDate(selectedSlot.slot_date, lang)}
            </p>
            <p>
              {t('time')}: {formatTime(selectedSlot.start_time, lang)}
            </p>
          </div>
          {bookErr && (
            <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {bookErr}
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleConfirm}
              disabled={booking}
              className="flex-1 rounded-xl bg-teal-600 py-2.5 font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {booking ? t('loading') : t('confirmBooking')}
            </button>
            <button
              onClick={() => setSelectedSlot(null)}
              className="rounded-xl border border-gray-200 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              {t('close')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
