/*
# Admin role, slot-availability triggers, and sample data

1. New Objects
- `public.is_admin()` — SECURITY DEFINER function, true when the caller's
  JWT has app_metadata.role = 'admin'. Used in policies so only admins can
  manage specialties, doctors, and slots.
- Trigger functions and triggers keeping `appointment_slots.is_booked`
  in sync with `bookings` (insert -> booked, cancel/delete -> free).

2. Modified Policies
- specialties / doctors / appointment_slots: INSERT/UPDATE/DELETE now
  require is_admin(); public read stays open.
- bookings: admins can additionally SELECT all bookings.

3. Seed Data
- 6 specialties, 6 doctors, and slots for the next 21 days (non-Fridays)
  at 09:00, 10:00, 11:00, 16:00, 17:00 for every doctor. Idempotent.

4. Security
- RLS stays enabled everywhere; is_admin() is not a public RPC.
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.sync_slot_on_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.appointment_slots
  SET is_booked = true
  WHERE id = NEW.slot_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.free_slot_on_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' THEN
    UPDATE public.appointment_slots
    SET is_booked = false
    WHERE id = NEW.slot_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.free_slot_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.appointment_slots
  SET is_booked = false
  WHERE id = OLD.slot_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_insert ON public.bookings;
CREATE TRIGGER trg_booking_insert
  AFTER INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.sync_slot_on_booking();

DROP TRIGGER IF EXISTS trg_booking_cancel ON public.bookings;
CREATE TRIGGER trg_booking_cancel
  AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.free_slot_on_cancel();

DROP TRIGGER IF EXISTS trg_booking_delete ON public.bookings;
CREATE TRIGGER trg_booking_delete
  BEFORE DELETE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.free_slot_on_delete();

DROP POLICY IF EXISTS "Authenticated can insert specialties" ON public.specialties;
CREATE POLICY "Admins can insert specialties" ON public.specialties
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can update specialties" ON public.specialties;
CREATE POLICY "Admins can update specialties" ON public.specialties
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can delete specialties" ON public.specialties;
CREATE POLICY "Admins can delete specialties" ON public.specialties
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can insert doctors" ON public.doctors;
CREATE POLICY "Admins can insert doctors" ON public.doctors
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can update doctors" ON public.doctors;
CREATE POLICY "Admins can update doctors" ON public.doctors
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can delete doctors" ON public.doctors;
CREATE POLICY "Admins can delete doctors" ON public.doctors
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can insert slots" ON public.appointment_slots;
CREATE POLICY "Admins can insert slots" ON public.appointment_slots
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can update slots" ON public.appointment_slots;
CREATE POLICY "Admins can update slots" ON public.appointment_slots
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can delete slots" ON public.appointment_slots;
CREATE POLICY "Admins can delete slots" ON public.appointment_slots
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all bookings" ON public.bookings;
CREATE POLICY "Admins can view all bookings" ON public.bookings
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE UNIQUE INDEX IF NOT EXISTS specialties_name_en_key
  ON public.specialties (name_en);

INSERT INTO public.specialties (name_fa, name_en) VALUES
  ('قلب و عروق', 'Cardiology'),
  ('اطفال', 'Pediatrics'),
  ('پوست و مو', 'Dermatology'),
  ('مغز و اعصاب', 'Neurology'),
  ('ارتوپدی', 'Orthopedics'),
  ('پزشک عمومی', 'General Practice')
ON CONFLICT (name_en) DO NOTHING;

DO $$
DECLARE
  s_card uuid; s_ped uuid; s_der uuid; s_neu uuid; s_ort uuid; s_gen uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.doctors) THEN
    SELECT id INTO s_card FROM public.specialties WHERE name_en = 'Cardiology';
    SELECT id INTO s_ped  FROM public.specialties WHERE name_en = 'Pediatrics';
    SELECT id INTO s_der  FROM public.specialties WHERE name_en = 'Dermatology';
    SELECT id INTO s_neu  FROM public.specialties WHERE name_en = 'Neurology';
    SELECT id INTO s_ort  FROM public.specialties WHERE name_en = 'Orthopedics';
    SELECT id INTO s_gen  FROM public.specialties WHERE name_en = 'General Practice';

    INSERT INTO public.doctors (full_name_fa, full_name_en, bio_fa, bio_en, specialty_id) VALUES
      ('دکتر علی رضایی', 'Dr. Ali Rezaei',
       'متخصص قلب و عروق با ۱۵ سال سابقه در درمان فشار خون و بیماری‌های قلبی.',
       'Cardiologist with 15 years of experience in treating blood pressure and heart disease.', s_card),
      ('دکتر سارا محمدی', 'Dr. Sara Mohammadi',
       'متخصص اطفال و مراقبت از نوزادان و کودکان.',
       'Pediatrician specializing in newborn and child care.', s_ped),
      ('دکتر مریم احمدی', 'Dr. Maryam Ahmadi',
       'متخصص پوست، مو و زیبایی با رویکرد درمانی علمی.',
       'Dermatologist with a science-based approach to skin and hair treatment.', s_der),
      ('دکتر رضا حسینی', 'Dr. Reza Hosseini',
       'متخصص مغز و اعصاب، درمان سردرد، میگرن و تشنج.',
       'Neurologist treating headache, migraine, and seizure disorders.', s_neu),
      ('دکتر حسین کریمی', 'Dr. Hossein Karimi',
       'متخصص ارتوپدی و جراحی استخوان و مفاصل.',
       'Orthopedic specialist and bone and joint surgeon.', s_ort),
      ('دکتر نسرین جعفری', 'Dr. Nasrin Jafari',
       'پزشک عمومی با تمرکز بر معاینات دوره‌ای و پزشکی خانواده.',
       'General practitioner focused on checkups and family medicine.', s_gen);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.appointment_slots) THEN
    INSERT INTO public.appointment_slots (doctor_id, slot_date, start_time)
    SELECT d.id,
           (current_date + gs.day)::date,
           t.slot_time::time
    FROM public.doctors d
    CROSS JOIN generate_series(1, 21) AS gs(day)
    CROSS JOIN (VALUES
      ('09:00'::text), ('10:00'::text), ('11:00'::text), ('16:00'::text), ('17:00'::text)
    ) AS t(slot_time)
    WHERE extract(dow from current_date + gs.day) <> 5
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
