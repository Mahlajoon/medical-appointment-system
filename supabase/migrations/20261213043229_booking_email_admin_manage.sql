/*
# Add patient email to bookings and allow admins to manage them

1. Modified Tables
- `bookings`: new column `patient_email` (text, default '') — the email of
  the signed-in patient, written by the app at booking time so the admin
  dashboard can show who booked.

2. Security
- New policy: admins can UPDATE any booking (e.g. cancel on behalf of a
  patient) and DELETE bookings. Patient ownership policies unchanged.
- Grant UPDATE on the new column is covered by the existing table-level
  grant to authenticated.
*/

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS patient_email text NOT NULL DEFAULT '';

DROP POLICY IF EXISTS "Admins can update all bookings" ON public.bookings;
CREATE POLICY "Admins can update all bookings" ON public.bookings
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete bookings" ON public.bookings;
CREATE POLICY "Admins can delete bookings" ON public.bookings
  FOR DELETE TO authenticated USING (public.is_admin());
