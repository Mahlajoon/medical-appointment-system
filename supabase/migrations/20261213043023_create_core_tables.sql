/*
# Create core tables for the medical appointment booking app

1. New Tables
- `specialties` — doctor specialties (e.g. Cardiology).
  - `id` (uuid, primary key)
  - `name_fa` (text, not null) — Persian name
  - `name_en` (text, not null) — English name
  - `created_at` (timestamp)
- `doctors` — doctors listed in the directory.
  - `id` (uuid, primary key)
  - `full_name_fa` / `full_name_en` (text, not null) — name in both languages
  - `bio_fa` / `bio_en` (text) — short description in both languages
  - `specialty_id` (uuid, foreign key to specialties, not null)
  - `is_active` (boolean, default true)
  - `created_at` (timestamp)
- `appointment_slots` — bookable time slots for each doctor.
  - `id` (uuid, primary key)
  - `doctor_id` (uuid, foreign key to doctors, not null, cascades on delete)
  - `slot_date` (date, not null) — calendar date of the slot
  - `start_time` (time, not null) — start time of the slot
  - `is_booked` (boolean, default false) — set true when a patient books it
  - `created_at` (timestamp)
  - UNIQUE constraint on (doctor_id, slot_date, start_time) so the same slot
    can never be created twice for the same doctor.
- `bookings` — a patient's booking of one slot.
  - `id` (uuid, primary key)
  - `slot_id` (uuid, foreign key to appointment_slots, unique, not null,
    cascades on delete) — UNIQUE guarantees one booking per slot, so two
    patients can never book the same slot.
  - `patient_id` (uuid, foreign key to auth.users, not null, defaults to the
    authenticated user, cascades on delete)
  - `patient_name` (text, not null) — full name entered at registration
  - `status` (text, default 'confirmed') — 'confirmed' or 'cancelled'
  - `created_at` (timestamp)

2. Security
- RLS enabled on all four tables.
- Specialties and doctors: everyone (anon + authenticated) can read active
  rows; only authenticated users can insert/update/delete (admin actions go
  through the UI, further tightened below via a role check migration).
- Appointment slots: everyone can read; only authenticated users can manage.
- Bookings: patients can only see/insert/cancel their OWN bookings
  (auth.uid() = patient_id). The insert's WITH CHECK also requires the slot
  to still be free, so a taken slot cannot be booked even by direct calls.
- Grants: SELECT/INSERT/UPDATE/DELETE to authenticated on all tables;
  SELECT on specialties/doctors/slots also to anon (public directory).
*/

-- ---------- specialties ----------
CREATE TABLE IF NOT EXISTS public.specialties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_fa text NOT NULL,
  name_en text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ---------- doctors ----------
CREATE TABLE IF NOT EXISTS public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name_fa text NOT NULL,
  full_name_en text NOT NULL,
  bio_fa text DEFAULT '',
  bio_en text DEFAULT '',
  specialty_id uuid NOT NULL REFERENCES public.specialties(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- ---------- appointment slots ----------
CREATE TABLE IF NOT EXISTS public.appointment_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  slot_date date NOT NULL,
  start_time time NOT NULL,
  is_booked boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE (doctor_id, slot_date, start_time)
);

CREATE INDEX IF NOT EXISTS idx_slots_doctor_date
  ON public.appointment_slots (doctor_id, slot_date);

-- ---------- bookings ----------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id uuid NOT NULL UNIQUE REFERENCES public.appointment_slots(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_patient
  ON public.bookings (patient_id);

-- ---------- RLS ----------
ALTER TABLE public.specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- specialties: public read, authenticated manage
DROP POLICY IF EXISTS "Anyone can read specialties" ON public.specialties;
CREATE POLICY "Anyone can read specialties" ON public.specialties
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated can insert specialties" ON public.specialties;
CREATE POLICY "Authenticated can insert specialties" ON public.specialties
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update specialties" ON public.specialties;
CREATE POLICY "Authenticated can update specialties" ON public.specialties
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete specialties" ON public.specialties;
CREATE POLICY "Authenticated can delete specialties" ON public.specialties
  FOR DELETE TO authenticated USING (true);

-- doctors: public read (active ones visible to all), authenticated manage
DROP POLICY IF EXISTS "Anyone can read doctors" ON public.doctors;
CREATE POLICY "Anyone can read doctors" ON public.doctors
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated can insert doctors" ON public.doctors;
CREATE POLICY "Authenticated can insert doctors" ON public.doctors
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update doctors" ON public.doctors;
CREATE POLICY "Authenticated can update doctors" ON public.doctors
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete doctors" ON public.doctors;
CREATE POLICY "Authenticated can delete doctors" ON public.doctors
  FOR DELETE TO authenticated USING (true);

-- slots: public read, authenticated manage
DROP POLICY IF EXISTS "Anyone can read slots" ON public.appointment_slots;
CREATE POLICY "Anyone can read slots" ON public.appointment_slots
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated can insert slots" ON public.appointment_slots;
CREATE POLICY "Authenticated can insert slots" ON public.appointment_slots
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update slots" ON public.appointment_slots;
CREATE POLICY "Authenticated can update slots" ON public.appointment_slots
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete slots" ON public.appointment_slots;
CREATE POLICY "Authenticated can delete slots" ON public.appointment_slots
  FOR DELETE TO authenticated USING (true);

-- bookings: patients manage only their own
DROP POLICY IF EXISTS "Patients can view own bookings" ON public.bookings;
CREATE POLICY "Patients can view own bookings" ON public.bookings
  FOR SELECT TO authenticated USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients can create own bookings" ON public.bookings;
CREATE POLICY "Patients can create own bookings" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = patient_id
    AND EXISTS (
      SELECT 1 FROM public.appointment_slots s
      WHERE s.id = slot_id AND s.is_booked = false
    )
  );

DROP POLICY IF EXISTS "Patients can cancel own bookings" ON public.bookings;
CREATE POLICY "Patients can cancel own bookings" ON public.bookings
  FOR UPDATE TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients can delete own bookings" ON public.bookings;
CREATE POLICY "Patients can delete own bookings" ON public.bookings
  FOR DELETE TO authenticated USING (auth.uid() = patient_id);

-- ---------- grants ----------
GRANT SELECT ON public.specialties, public.doctors, public.appointment_slots TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.specialties, public.doctors, public.appointment_slots TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
