import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang } from '@/lib/types';

export const translations = {
  appName: { fa: 'کلینیک نوبت‌یابی', en: 'MediBook Clinic' },
  tagline: { fa: 'نوبت‌گیری آنلاین پزشکان', en: 'Online doctor appointments' },
  home: { fa: 'خانه', en: 'Home' },
  doctors: { fa: 'پزشکان', en: 'Doctors' },
  myAppointments: { fa: 'نوبت‌های من', en: 'My Appointments' },
  login: { fa: 'ورود', en: 'Sign in' },
  signup: { fa: 'ثبت‌نام', en: 'Sign up' },
  logout: { fa: 'خروج', en: 'Sign out' },
  admin: { fa: 'پنل مدیریت', en: 'Admin' },
  email: { fa: 'ایمیل', en: 'Email' },
  password: { fa: 'رمز عبور', en: 'Password' },
  fullName: { fa: 'نام و نام خانوادگی', en: 'Full name' },
  welcome: { fa: 'خوش آمدید', en: 'Welcome' },
  findDoctor: { fa: 'پزشک مورد نظر خود را پیدا کنید', en: 'Find your doctor' },
  findDoctorSub: {
    fa: 'از میان تخصص‌های مختلف، پزشک خود را انتخاب کرده و همین حالا نوبت بگیرید.',
    en: 'Choose from different specialties and book your appointment now.',
  },
  browseDoctors: { fa: 'مشاهده پزشکان', en: 'Browse doctors' },
  allSpecialties: { fa: 'همه تخصص‌ها', en: 'All specialties' },
  specialty: { fa: 'تخصص', en: 'Specialty' },
  book: { fa: 'رزرو نوبت', en: 'Book appointment' },
  availableSlots: { fa: 'نوبت‌های خالی', en: 'Available slots' },
  noSlots: { fa: 'هیچ نوبت خالی‌ای موجود نیست', en: 'No available slots' },
  selectDate: { fa: 'انتخاب تاریخ', en: 'Select a date' },
  selectTime: { fa: 'انتخاب ساعت', en: 'Select a time' },
  confirmBooking: { fa: 'تأیید نوبت', en: 'Confirm booking' },
  bookingConfirmed: { fa: 'نوبت شما با موفقیت ثبت شد', en: 'Your appointment is booked' },
  slotTaken: { fa: 'متأسفانه این نوبت تازه رزرو شده است', en: 'Sorry, this slot was just booked' },
  cancel: { fa: 'لغو نوبت', en: 'Cancel appointment' },
  cancelled: { fa: 'لغو شده', en: 'Cancelled' },
  confirmed: { fa: 'تأیید شده', en: 'Confirmed' },
  cancelConfirm: { fa: 'آیا از لغو این نوبت مطمئن هستید؟', en: 'Are you sure you want to cancel this appointment?' },
  noAppointments: { fa: 'شما نوبتی ثبت نکرده‌اید', en: 'You have no appointments yet' },
  bookFirst: { fa: 'همین حالا نوبت بگیرید', en: 'Book your first appointment' },
  with: { fa: 'با', en: 'with' },
  noDoctors: { fa: 'پزشکی یافت نشد', en: 'No doctors found' },
  searchDoctor: { fa: 'جستجوی نام پزشک...', en: 'Search doctor name...' },
  dashboard: { fa: 'داشبورد', en: 'Dashboard' },
  manageDoctors: { fa: 'مدیریت پزشکان', en: 'Doctors' },
  manageSpecialties: { fa: 'مدیریت تخصص‌ها', en: 'Specialties' },
  manageSlots: { fa: 'مدیریت نوبت‌ها', en: 'Slots' },
  allBookings: { fa: 'همه نوبت‌ها', en: 'All bookings' },
  addDoctor: { fa: 'افزودن پزشک', en: 'Add doctor' },
  editDoctor: { fa: 'ویرایش پزشک', en: 'Edit doctor' },
  deleteDoctor: { fa: 'حذف پزشک', en: 'Delete doctor' },
  nameFa: { fa: 'نام (فارسی)', en: 'Name (Persian)' },
  nameEn: { fa: 'نام (انگلیسی)', en: 'Name (English)' },
  bioFa: { fa: 'توضیحات (فارسی)', en: 'Bio (Persian)' },
  bioEn: { fa: 'توضیحات (انگلیسی)', en: 'Bio (English)' },
  save: { fa: 'ذخیره', en: 'Save' },
  edit: { fa: 'ویرایش', en: 'Edit' },
  delete: { fa: 'حذف', en: 'Delete' },
  add: { fa: 'افزودن', en: 'Add' },
  close: { fa: 'بستن', en: 'Close' },
  addSpecialty: { fa: 'افزودن تخصص', en: 'Add specialty' },
  totalDoctors: { fa: 'تعداد پزشکان', en: 'Doctors' },
  totalSpecialties: { fa: 'تعداد تخصص‌ها', en: 'Specialties' },
  totalBookings: { fa: 'کل نوبت‌های ثبت‌شده', en: 'Total bookings' },
  upcoming: { fa: 'نوبت‌های پیش‌رو', en: 'Upcoming' },
  addSlots: { fa: 'افزودن نوبت', en: 'Add slots' },
  slotDate: { fa: 'تاریخ', en: 'Date' },
  slotTime: { fa: 'ساعت', en: 'Time' },
  booked: { fa: 'رزرو شده', en: 'Booked' },
  free: { fa: 'آزاد', en: 'Free' },
  status: { fa: 'وضعیت', en: 'Status' },
  patient: { fa: 'بیمار', en: 'Patient' },
  actions: { fa: 'عملیات', en: 'Actions' },
  deleteConfirmDoctor: {
    fa: 'حذف پزشک باعث حذف تمام نوبت‌های او نیز می‌شود. مطمئن هستید؟',
    en: 'Deleting a doctor removes all their slots. Are you sure?',
  },
  loading: { fa: 'در حال بارگذاری...', en: 'Loading...' },
  error: { fa: 'خطا', en: 'Error' },
  errorOccurred: { fa: 'خطایی رخ داد. دوباره تلاش کنید.', en: 'Something went wrong. Try again.' },
  invalidLogin: { fa: 'ایمیل یا رمز عبور اشتباه است', en: 'Invalid email or password' },
  signupSuccess: { fa: 'ثبت‌نام انجام شد. حالا وارد شوید.', en: 'Account created. Now sign in.' },
  emailInUse: { fa: 'این ایمیل قبلاً ثبت شده است', en: 'This email is already registered' },
  fillAllFields: { fa: 'همه فیلدها را پر کنید', en: 'Please fill in all fields' },
  minPassword: { fa: 'رمز عبور باید حداقل ۶ کاراکتر باشد', en: 'Password must be at least 6 characters' },
  haveAccount: { fa: 'حساب دارید؟', en: 'Already have an account?' },
  noAccount: { fa: 'حساب ندارید؟', en: "Don't have an account?" },
  demoAdminHint: {
    fa: 'حساب مدیر نمایشی: admin@clinic.com / Admin1234',
    en: 'Demo admin account: admin@clinic.com / Admin1234',
  },
  myInfo: { fa: 'اطلاعات من', en: 'My info' },
  today: { fa: 'امروز', en: 'Today' },
  tomorrow: { fa: 'فردا', en: 'Tomorrow' },
  language: { fa: 'English', en: 'فارسی' },
  date: { fa: 'تاریخ', en: 'Date' },
  time: { fa: 'ساعت', en: 'Time' },
  doctor: { fa: 'پزشک', en: 'Doctor' },
  confirm: { fa: 'تأیید', en: 'Confirm' },
  yes: { fa: 'بله', en: 'Yes' },
  no: { fa: 'خیر', en: 'No' },
  readOnlyFree: { fa: 'نوبت‌های آزاد', en: 'Free slots' },
  slotConflict: { fa: 'این نوبت قبلاً رزرو شده است', en: 'This slot is already booked' },
} as const;

export type TranslationKey = keyof typeof translations;

interface LangContextValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: 'fa',
  dir: 'rtl',
  setLang: () => {},
  t: (k) => k,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(
    () => (localStorage.getItem('lang') as Lang) || 'fa'
  );

  const setLang = (l: Lang) => {
    localStorage.setItem('lang', l);
    setLangState(l);
  };

  const dir: 'rtl' | 'ltr' = lang === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const t = (key: TranslationKey) => translations[key][lang];

  return (
    <LangContext.Provider value={{ lang, dir, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
