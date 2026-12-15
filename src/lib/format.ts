import type { Lang } from './types';

export function formatDate(
  isoDate: string,
  lang: Lang
): string {
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatTime(time: string, lang: Lang): string {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString(lang === 'fa' ? 'fa-IR' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isSameDay(isoA: string, isoB: string): boolean {
  return isoA === isoB;
}
