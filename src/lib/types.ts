export interface Specialty {
  id: string;
  name_fa: string;
  name_en: string;
  created_at?: string;
}

export interface Doctor {
  id: string;
  full_name_fa: string;
  full_name_en: string;
  bio_fa: string;
  bio_en: string;
  specialty_id: string;
  is_active: boolean;
  created_at?: string;
  specialties?: { id: string; name_fa: string; name_en: string }[] | null;
}

export function specialtyName(d: Doctor, lang: 'fa' | 'en'): string {
  const s = d.specialties?.[0];
  if (!s) return '';
  return lang === 'fa' ? s.name_fa : s.name_en;
}

export interface AppointmentSlot {
  id: string;
  doctor_id: string;
  slot_date: string;
  start_time: string;
  is_booked: boolean;
  created_at?: string;
}

export interface Booking {
  id: string;
  slot_id: string;
  patient_id: string;
  patient_name: string;
  patient_email: string;
  status: 'confirmed' | 'cancelled';
  created_at?: string;
  appointment_slots?:
    | (Pick<AppointmentSlot, 'id' | 'slot_date' | 'start_time'> & {
        doctors?: { full_name_fa: string; full_name_en: string }[] | null;
      })
    | null;
}

export type Lang = 'fa' | 'en';
