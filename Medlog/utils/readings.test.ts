import { describe, expect, it } from 'vitest';
import { averages, bloodPressureStatus, glucoseStatus, movePeriod, newest, periodAround, type Vital } from './readings';
import { addDays, formatTime, parseYmd, ymd } from './dates';

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).toISOString();
const pressure = (recordedAt: string, value1: number, value2: number): Vital => ({ id: recordedAt, type: 'BloodPressure', value1, value2, recordedAt });
const sugar = (recordedAt: string, value1: number): Vital => ({ id: recordedAt, type: 'BloodSugar', value1, recordedAt });

describe('blood pressure', () => {
  it.each([
    [85, 55, 'منخفض'], [118, 55, 'منخفض'], [118, 76, 'طبيعي'], [124, 78, 'مرتفع قليلاً'], [132, 79, 'مرتفع (مرحلة 1)'],
    [118, 85, 'مرتفع (مرحلة 1)'], [142, 85, 'مرتفع (مرحلة 2)'], [120, 90, 'مرتفع (مرحلة 2)'], [181, 90, 'مرتفع جداً، اطلب الرعاية الطبية'],
  ])('%i/%i is %s', (systolic, diastolic, label) => expect(bloodPressureStatus(systolic, diastolic).label).toBe(label));

  it('has no status without both numbers', () => expect(bloodPressureStatus(120, null).label).toBe('لا توجد قراءة'));
});

describe('glucose', () => {
  it('depends on when it was measured', () => {
    expect(glucoseStatus(130, 'fasting', false).label).toBe('مرتفع');
    expect(glucoseStatus(130, 'random', false).label).toBe('طبيعي');
    expect(glucoseStatus(110, 'fasting', false).label).toBe('مرتفع قليلاً');
  });
  it('uses wider limits for people with diabetes', () => {
    expect(glucoseStatus(170, 'after_eating', true).label).toBe('طبيعي');
    expect(glucoseStatus(170, 'after_eating', false).label).toBe('مرتفع قليلاً');
  });
  it('is low below 70 for everyone', () => expect(glucoseStatus(65, 'random', true).label).toBe('منخفض'));
});

describe('charts', () => {
  const wednesday = new Date(2026, 11, 23);

  it('averages each day and leaves empty days empty instead of zero', () => {
    const slots = averages([pressure(at(2026, 12, 21), 130, 80), pressure(at(2026, 12, 21, 20), 140, 90), sugar(at(2026, 12, 22), 110)], 'BloodPressure', wednesday, 'week');
    expect(slots).toHaveLength(7);
    expect(slots[1]).toEqual({ label: 'إثنين', values: [135, 85] });
    expect(slots[2].values).toEqual([null, null]);
  });
  it('leaves out readings from other weeks', () => {
    const slots = averages([sugar(at(2026, 12, 19), 100), sugar(at(2026, 12, 27), 100)], 'BloodSugar', wednesday, 'week');
    expect(slots.every((s) => s.values[0] === null)).toBe(true);
  });
  it('has a slot for each day of the month and each month of the year', () => {
    expect(averages([], 'BloodSugar', new Date(2028, 1, 10), 'month')).toHaveLength(29);
    const year = averages([sugar(at(2026, 12, 31, 23), 120)], 'BloodSugar', wednesday, 'year');
    expect(year).toHaveLength(12);
    expect(year[11]).toEqual({ label: 'ديسمبر', values: [120] });
  });
  it('moves from January to February, also on the 31st', () => expect(ymd(movePeriod(new Date(2026, 0, 31), 'month', 1))).toBe('2026-02-01'));
  it('starts the week on Sunday', () => expect(ymd(periodAround(wednesday, 'week').start)).toBe('2026-12-20'));
  it('finds the newest reading of a type', () =>
    expect(newest([sugar(at(2026, 12, 1), 100), sugar(at(2026, 12, 3), 120), pressure(at(2026, 12, 4), 120, 80)], 'BloodSugar')?.value1).toBe(120));
});

describe('dates', () => {
  it('reads and writes a date without changing the day', () => expect(ymd(parseYmd('2026-12-31'))).toBe('2026-12-31'));
  it('crosses the end of a year', () => expect(ymd(addDays(new Date(2026, 11, 31), 1))).toBe('2027-01-01'));
  it('shows midnight and noon as 12', () => {
    expect(formatTime(new Date(2026, 0, 1, 0, 5))).toBe('12:05 صباحًا');
    expect(formatTime(new Date(2026, 0, 1, 12, 0))).toBe('12:00 مساءً');
  });
});
