import type { DailyForecast, ForecastBundle, HourlyForecast } from '@/api/ipma.types';
import { localIsoDate } from '@/api/ipma';

import { isNight } from './sun';

export type TimelineMode = 'dia' | 'semana';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function parseDay(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export const weekdayShort = (date: string) => WEEKDAYS[parseDay(date).getDay()];
export const weekdayLong = (date: string) => WEEKDAYS_LONG[parseDay(date).getDay()];

/** Rótulos do eixo x: "Agora" e as horas múltiplas de 6, ou os dias da semana. */
export interface AxisLabel {
  index: number;
  label: string;
}

export interface Timeline {
  mode: TimelineMode;
  length: number;
  hours: HourlyForecast[];
  days: DailyForecast[];
  labels: AxisLabel[];
}

export function buildTimeline(bundle: ForecastBundle, mode: TimelineMode): Timeline {
  if (mode === 'semana') {
    const days = bundle.daily.slice(0, 7);
    return {
      mode,
      length: days.length,
      hours: [],
      days,
      labels: days.map((d, i) => ({ index: i, label: i === 0 ? 'Hoje' : weekdayShort(d.date) })),
    };
  }
  const hours = bundle.hourly;
  const labels: AxisLabel[] = hours.length ? [{ index: 0, label: 'Agora' }] : [];
  hours.forEach((h, i) => {
    if (i >= 2 && h.time.getHours() % 6 === 0) labels.push({ index: i, label: String(h.time.getHours()).padStart(2, '0') });
  });
  return { mode, length: hours.length, hours, days: [], labels };
}

/** Dia (da previsão diária) a que pertence uma hora. */
export function dayOf(bundle: ForecastBundle, time: Date): DailyForecast | undefined {
  const iso = localIsoDate(time);
  return bundle.daily.find((d) => d.date === iso);
}

export function nightAt(bundle: ForecastBundle, time: Date): boolean {
  return isNight(time, bundle.location.latitude, bundle.location.longitude);
}

/** Média dos valores não nulos, ou null. */
export function mean(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Horas (de bundle.hourlyAll) de um dia. */
export function hoursOfDay(bundle: ForecastBundle, date: string): HourlyForecast[] {
  return bundle.hourlyAll.filter((h) => localIsoDate(h.time) === date);
}
