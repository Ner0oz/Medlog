import { addDays, dayName, monthName } from './dates';

export type VitalType = 'BloodPressure' | 'BloodSugar';
export type GlucoseContext = 'fasting' | 'after_eating' | 'random';
export type Vital = {
  id: string; type: VitalType; subtype?: string | null; value1?: number | null; value2?: number | null; value3?: number | null; recordedAt: string;
};
export type Status = { label: string; color: string };

const NONE: Status = { label: 'لا توجد قراءة', color: '#6B7280' };
const LOW: Status = { label: 'منخفض', color: '#2563EB' };
const NORMAL: Status = { label: 'طبيعي', color: '#15803D' };
const RAISED: Status = { label: 'مرتفع قليلاً', color: '#B45309' };
const HIGH: Status = { label: 'مرتفع', color: '#DC2626' };

/** One set of limits for every screen. It describes a reading and is not a diagnosis. */
export function bloodPressureStatus(systolic?: number | null, diastolic?: number | null): Status {
  if (systolic == null || diastolic == null) return NONE;
  if (systolic > 180 || diastolic > 120) return { label: 'مرتفع جداً، اطلب الرعاية الطبية', color: '#991B1B' };
  if (systolic >= 140 || diastolic >= 90) return { label: 'مرتفع (مرحلة 2)', color: '#DC2626' };
  if (systolic >= 130 || diastolic >= 80) return { label: 'مرتفع (مرحلة 1)', color: '#C2410C' };
  // Low comes before normal: 85/55 is below 120/80 too.
  if (systolic < 90 || diastolic < 60) return LOW;
  return systolic >= 120 ? RAISED : NORMAL;
}

export function glucoseStatus(value: number | null | undefined, context: GlucoseContext, hasDiabetes: boolean): Status {
  if (value == null) return NONE;
  if (value < 70) return LOW;
  const fasting = context === 'fasting';
  if (hasDiabetes) return value > (fasting ? 130 : 180) ? HIGH : NORMAL;
  if (value >= (fasting ? 126 : 200)) return HIGH;
  return value >= (fasting ? 100 : 140) ? RAISED : NORMAL;
}

export const readContext = (subtype?: string | null): GlucoseContext =>
  subtype === 'fasting' || subtype === 'after_eating' ? subtype : 'random';

export const newest = (vitals: Vital[], type: VitalType): Vital | undefined =>
  vitals.filter((v) => v.type === type).reduce<Vital | undefined>((best, v) => (!best || Date.parse(v.recordedAt) > Date.parse(best.recordedAt) ? v : best), undefined);

export type Range = 'week' | 'month' | 'year';

/** The first day of the week (Sunday), month or year around a date, and the first day after it. */
export function periodAround(date: Date, range: Range) {
  const y = date.getFullYear(), m = date.getMonth();
  if (range === 'year') return { start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1) };
  if (range === 'month') return { start: new Date(y, m, 1), end: new Date(y, m + 1, 1) };
  const start = addDays(date, -date.getDay());
  return { start, end: addDays(start, 7) };
}

/** Moves whole periods. From 31 January, a month later is February and not March. */
export function movePeriod(date: Date, range: Range, steps: number) {
  if (range === 'week') return addDays(date, steps * 7);
  return range === 'month' ? new Date(date.getFullYear(), date.getMonth() + steps, 1) : new Date(date.getFullYear() + steps, 0, 1);
}

export type Slot = { label: string; values: (number | null)[] };

/** Averages per day, or per month for a year. Slots without readings stay null, so the chart doesn't draw them as zero. */
export function averages(vitals: Vital[], type: VitalType, date: Date, range: Range): Slot[] {
  const { start, end } = periodAround(date, range);
  const inPeriod = vitals.filter((v) => v.type === type && new Date(v.recordedAt) >= start && new Date(v.recordedAt) < end);
  const count = range === 'year' ? 12 : range === 'week' ? 7 : new Date(end.getTime() - 1).getDate();

  return Array.from({ length: count }, (_, i) => {
    const day = addDays(start, i);
    const own = inPeriod.filter((v) => {
      const at = new Date(v.recordedAt);
      return range === 'year' ? at.getMonth() === i : at.getDate() === day.getDate();
    });
    const average = (pick: (v: Vital) => number | null | undefined) => {
      const numbers = own.map(pick).filter((n): n is number => n != null);
      return numbers.length ? Math.round(numbers.reduce((a, b) => a + b, 0) / numbers.length) : null;
    };
    return {
      label: range === 'year' ? monthName(i) : range === 'week' ? dayName(i) : String(i + 1),
      values: type === 'BloodPressure' ? [average((v) => v.value1), average((v) => v.value2)] : [average((v) => v.value1)],
    };
  });
}
