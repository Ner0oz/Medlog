const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DAYS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export const monthName = (index: number) => MONTHS[index];
export const dayName = (index: number) => DAYS[index];

/** yyyy-mm-dd in the phone's time zone. */
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Reads yyyy-mm-dd as a local date. `new Date(text)` would read it as UTC, which can be the day before. */
export function parseYmd(text: string) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
export const formatDay = (d: Date) => `${d.getDate()} ${monthName(d.getMonth())}`;
export const formatDate = (d: Date) => `${formatDay(d)} ${d.getFullYear()}`;

export function formatTime(d: Date) {
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${d.getHours() % 12 || 12}:${minutes} ${d.getHours() < 12 ? 'صباحًا' : 'مساءً'}`;
}
