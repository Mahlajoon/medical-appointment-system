import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Stethoscope, Users, CalendarDays, CalendarCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Booking, Doctor, Specialty } from '@/lib/types';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { Link } from '@/router';
import { Modal } from '@/components/Modal';
import { formatDate, formatTime } from '@/lib/format';

type Tab = 'doctors' | 'specialties' | 'slots' | 'bookings';

interface DoctorForm {
  id?: string;
  full_name_fa: string;
  full_name_en: string;
  bio_fa: string;
  bio_en: string;
  specialty_id: string;
}

const emptyForm: DoctorForm = {
  full_name_fa: '',
  full_name_en: '',
  bio_fa: '',
  bio_en: '',
  specialty_id: '',
};

export function AdminPage() {
  const { t, lang } = useLang();
  const { isAdmin, user } = useAuth();
  const [tab, setTab] = useState<Tab>('doctors');

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [slots, setSlots] = useState<(AppointmentSlotRow & { doctorName: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const [docModal, setDocModal] = useState<DoctorForm | null>(null);
  const [specName, setSpecName] = useState({ fa: '', en: '' });
  const [slotForm, setSlotForm] = useState({ doctorId: '', date: '', time: '09:00' });
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [docRes, specRes] = await Promise.all([
      supabase
        .from('doctors')
        .select('id, full_name_fa, full_name_en, bio_fa, bio_en, specialty_id, is_active, specialties(id, name_fa, name_en)')
        .order('created_at'),
      supabase.from('specialties').select('*').order('name_en'),
    ]);
    if (docRes.data) setDoctors(docRes.data as Doctor[]);
    if (specRes.data) setSpecialties(specRes.data);

    const [bookRes, slotRes] = await Promise.all([
      supabase
        .from('bookings')
        .select(
          `id, slot_id, patient_id, patient_name, patient_email, status, created_at,
           appointment_slots(slot_date, start_time, doctors(full_name_fa, full_name_en))`
        )
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('appointment_slots')
        .select('id, doctor_id, slot_date, start_time, is_booked')
        .gte('slot_date', new Date().toISOString().slice(0, 10))
        .order('slot_date')
        .order('start_time')
        .limit(500),
    ]);
    if (bookRes.data) setBookings(bookRes.data as unknown as Booking[]);
    if (slotRes.data) {
      const docMap = new Map(
        (docRes.data ?? []).map((d) => [d.id, lang === 'fa' ? d.full_name_fa : d.full_name_en])
      );
      setSlots(
        (slotRes.data as AppointmentSlotRow[]).map((s) => ({
          ...s,
          doctorName: docMap.get(s.doctor_id) ?? '—',
        }))
      );
    }
    setLoading(false);
  }, [lang]);

  useEffect(() => {
    if (isAdmin) loadAll();
    else if (!user) setLoading(false);
  }, [isAdmin, user?.id]);

  if (!user)
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-600">{t('login')}</p>
        <Link to="/login" className="rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700">
          {t('login')}
        </Link>
      </div>
    );

  if (!isAdmin)
    return <p className="py-20 text-center text-red-600">{t('errorOccurred')}</p>;

  const handleDeleteDoctor = async (id: string) => {
    if (!window.confirm(t('deleteConfirmDoctor'))) return;
    const { error: err } = await supabase.from('doctors').delete().eq('id', id);
    if (!err) setDoctors((prev) => prev.filter((d) => d.id !== id));
    else setError(t('errorOccurred'));
  };

  const handleSaveDoctor = async () => {
    if (!docModal) return;
    if (!docModal.full_name_fa || !docModal.full_name_en || !docModal.specialty_id) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    const payload = {
      full_name_fa: docModal.full_name_fa,
      full_name_en: docModal.full_name_en,
      bio_fa: docModal.bio_fa,
      bio_en: docModal.bio_en,
      specialty_id: docModal.specialty_id,
    };
    const { error: err } = docModal.id
      ? await supabase.from('doctors').update(payload).eq('id', docModal.id)
      : await supabase.from('doctors').insert(payload);
    if (err) {
      setError(t('errorOccurred'));
      return;
    }
    setDocModal(null);
    loadAll();
  };

  const handleAddSpecialty = async () => {
    if (!specName.fa || !specName.en) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    const { error: err } = await supabase
      .from('specialties')
      .insert({ name_fa: specName.fa, name_en: specName.en });
    if (err) {
      setError(t('errorOccurred'));
      return;
    }
    setSpecName({ fa: '', en: '' });
    loadAll();
  };

  const handleDeleteSpecialty = async (id: string) => {
    if (!window.confirm(t('deleteConfirmDoctor'))) return;
    const { error: err } = await supabase.from('specialties').delete().eq('id', id);
    if (err) {
      // likely RESTRICT because doctors reference it
      setError(t('errorOccurred'));
      return;
    }
    loadAll();
  };

  const handleAddSlot = async () => {
    if (!slotForm.doctorId || !slotForm.date || !slotForm.time) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    const { error: err } = await supabase.from('appointment_slots').insert({
      doctor_id: slotForm.doctorId,
      slot_date: slotForm.date,
      start_time: slotForm.time,
    });
    if (err) {
      setError(
        err.code === '23505' ? t('slotConflict') : t('errorOccurred')
      );
      return;
    }
    setSlotForm({ ...slotForm, date: '', time: '09:00' });
    loadAll();
  };

  const handleDeleteSlot = async (id: string) => {
    const { error: err } = await supabase
      .from('appointment_slots')
      .delete()
      .eq('id', id);
    if (!err) setSlots((prev) => prev.filter((s) => s.id !== id));
    else setError(t('errorOccurred'));
  };

  const handleCancelBooking = async (id: string) => {
    const { error: err } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id);
    if (!err)
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' as const } : b))
      );
    else setError(t('errorOccurred'));
  };

  const tabs: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: 'doctors', label: t('manageDoctors'), icon: Stethoscope },
    { key: 'specialties', label: t('manageSpecialties'), icon: Users },
    { key: 'slots', label: t('manageSlots'), icon: CalendarDays },
    { key: 'bookings', label: t('allBookings'), icon: CalendarCheck },
  ];

  const upcoming = bookings.filter(
    (b) =>
      b.status === 'confirmed' &&
      b.appointment_slots &&
      b.appointment_slots.slot_date >= new Date().toISOString().slice(0, 10)
  ).length;

  const inputCls =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm shadow-sm outline-none focus:border-teal-500';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-teal-900">{t('dashboard')}</h1>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[
          { label: t('totalDoctors'), value: doctors.length, icon: Stethoscope },
          { label: t('totalSpecialties'), value: specialties.length, icon: Users },
          { label: t('totalBookings'), value: bookings.length, icon: CalendarCheck },
          { label: t('upcoming'), value: upcoming, icon: CalendarDays },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm">
            <Icon className="mb-2 h-5 w-5 text-teal-600" />
            <p className="text-2xl font-bold text-teal-900">{value.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === key ? 'bg-teal-600 text-white' : 'bg-white text-teal-900 border border-teal-100 hover:bg-teal-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="py-16 text-center text-gray-500">{t('loading')}</p>
      ) : (
        <>
          {tab === 'doctors' && (
            <div>
              <button
                onClick={() => {
                  setError('');
                  setDocModal({ ...emptyForm, specialty_id: specialties[0]?.id ?? '' });
                }}
                className="mb-4 flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                {t('addDoctor')}
              </button>
              <div className="overflow-x-auto rounded-2xl border border-teal-100 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-teal-50 text-teal-900">
                    <tr>
                      <th className="p-3 text-start">{t('nameFa')}</th>
                      <th className="p-3 text-start">{t('nameEn')}</th>
                      <th className="p-3 text-start">{t('specialty')}</th>
                      <th className="p-3 text-start">{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((d) => (
                      <tr key={d.id} className="border-t border-gray-100">
                        <td className="p-3 font-medium text-teal-900">{d.full_name_fa}</td>
                        <td className="p-3">{d.full_name_en}</td>
                        <td className="p-3">
                          {d.specialties && (lang === 'fa' ? d.specialties.name_fa : d.specialties.name_en)}
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1.5">
                            <button
                              onClick={() =>
                                setDocModal({
                                  id: d.id,
                                  full_name_fa: d.full_name_fa,
                                  full_name_en: d.full_name_en,
                                  bio_fa: d.bio_fa,
                                  bio_en: d.bio_en,
                                  specialty_id: d.specialty_id,
                                })
                              }
                              className="rounded-lg border border-teal-200 p-1.5 text-teal-700 hover:bg-teal-50"
                              title={t('edit')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteDoctor(d.id)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                              title={t('delete')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'specialties' && (
            <div className="max-w-xl">
              <div className="mb-4 flex gap-2">
                <input
                  placeholder={t('nameFa')}
                  value={specName.fa}
                  onChange={(e) => setSpecName({ ...specName, fa: e.target.value })}
                  className={inputCls}
                />
                <input
                  placeholder={t('nameEn')}
                  dir="ltr"
                  value={specName.en}
                  onChange={(e) => setSpecName({ ...specName, en: e.target.value })}
                  className={inputCls}
                />
                <button
                  onClick={handleAddSpecialty}
                  className="flex items-center gap-1 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  {t('add')}
                </button>
              </div>
              <div className="divide-y divide-gray-100 rounded-2xl border border-teal-100 bg-white shadow-sm">
                {specialties.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3">
                    <span className="font-medium text-teal-900">
                      {lang === 'fa' ? s.name_fa : s.name_en}
                      <span className="ms-2 text-xs text-gray-400">
                        {lang === 'fa' ? s.name_en : s.name_fa}
                      </span>
                    </span>
                    <button
                      onClick={() => handleDeleteSpecialty(s.id)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'slots' && (
            <div>
              <div className="mb-4 flex flex-wrap items-end gap-2 rounded-2xl border border-teal-100 bg-white p-4 shadow-sm">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{t('doctor')}</label>
                  <select
                    value={slotForm.doctorId}
                    onChange={(e) => setSlotForm({ ...slotForm, doctorId: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">—</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'fa' ? d.full_name_fa : d.full_name_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{t('slotDate')}</label>
                  <input
                    type="date"
                    value={slotForm.date}
                    onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{t('slotTime')}</label>
                  <input
                    type="time"
                    value={slotForm.time}
                    onChange={(e) => setSlotForm({ ...slotForm, time: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <button
                  onClick={handleAddSlot}
                  className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  {t('addSlots')}
                </button>
              </div>

              <div className="max-h-[500px] overflow-y-auto rounded-2xl border border-teal-100 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-teal-50 text-teal-900">
                    <tr>
                      <th className="p-3 text-start">{t('doctor')}</th>
                      <th className="p-3 text-start">{t('date')}</th>
                      <th className="p-3 text-start">{t('time')}</th>
                      <th className="p-3 text-start">{t('status')}</th>
                      <th className="p-3 text-start">{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((s) => (
                      <tr key={s.id} className="border-t border-gray-100">
                        <td className="p-3 font-medium text-teal-900">{s.doctorName}</td>
                        <td className="p-3">{formatDate(s.slot_date, lang)}</td>
                        <td className="p-3">{formatTime(s.start_time, lang)}</td>
                        <td className="p-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              s.is_booked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {s.is_booked ? t('booked') : t('free')}
                          </span>
                        </td>
                        <td className="p-3">
                          {!s.is_booked && (
                            <button
                              onClick={() => handleDeleteSlot(s.id)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="overflow-x-auto rounded-2xl border border-teal-100 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-teal-50 text-teal-900">
                  <tr>
                    <th className="p-3 text-start">{t('patient')}</th>
                    <th className="p-3 text-start">{t('email')}</th>
                    <th className="p-3 text-start">{t('doctor')}</th>
                    <th className="p-3 text-start">{t('date')}</th>
                    <th className="p-3 text-start">{t('time')}</th>
                    <th className="p-3 text-start">{t('status')}</th>
                    <th className="p-3 text-start">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id} className="border-t border-gray-100">
                      <td className="p-3 font-medium text-teal-900">{b.patient_name}</td>
                      <td className="p-3" dir="ltr">{b.patient_email}</td>
                      <td className="p-3">
                        {b.appointment_slots?.doctors &&
                          (lang === 'fa'
                            ? b.appointment_slots.doctors.full_name_fa
                            : b.appointment_slots.doctors.full_name_en)}
                      </td>
                      <td className="p-3">
                        {b.appointment_slots
                          ? formatDate(b.appointment_slots.slot_date, lang)
                          : '—'}
                      </td>
                      <td className="p-3">
                        {b.appointment_slots
                          ? formatTime(b.appointment_slots.start_time, lang)
                          : '—'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            b.status === 'confirmed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {b.status === 'confirmed' ? t('confirmed') : t('cancelled')}
                        </span>
                      </td>
                      <td className="p-3">
                        {b.status === 'confirmed' && (
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            {t('cancel')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bookings.length === 0 && (
                <p className="p-8 text-center text-gray-500">{t('noAppointments')}</p>
              )}
            </div>
          )}
        </>
      )}

      {docModal && (
        <Modal
          title={docModal.id ? t('editDoctor') : t('addDoctor')}
          onClose={() => setDocModal(null)}
        >
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('nameFa')}</label>
              <input
                value={docModal.full_name_fa}
                onChange={(e) => setDocModal({ ...docModal, full_name_fa: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('nameEn')}</label>
              <input
                dir="ltr"
                value={docModal.full_name_en}
                onChange={(e) => setDocModal({ ...docModal, full_name_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('bioFa')}</label>
              <textarea
                rows={2}
                value={docModal.bio_fa}
                onChange={(e) => setDocModal({ ...docModal, bio_fa: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('bioEn')}</label>
              <textarea
                rows={2}
                dir="ltr"
                value={docModal.bio_en}
                onChange={(e) => setDocModal({ ...docModal, bio_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('specialty')}</label>
              <select
                value={docModal.specialty_id}
                onChange={(e) => setDocModal({ ...docModal, specialty_id: e.target.value })}
                className={inputCls}
              >
                <option value="">—</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {lang === 'fa' ? s.name_fa : s.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveDoctor}
                className="flex-1 rounded-xl bg-teal-600 py-2.5 font-semibold text-white hover:bg-teal-700"
              >
                {t('save')}
              </button>
              <button
                onClick={() => setDocModal(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

interface AppointmentSlotRow {
  id: string;
  doctor_id: string;
  slot_date: string;
  start_time: string;
  is_booked: boolean;
}
