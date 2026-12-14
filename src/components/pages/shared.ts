import type { ForecastBundle } from '@/api/ipma.types';
import type { Timeline } from '@/domain/timeline';

export interface PageProps {
  bundle: ForecastBundle;
  timeline: Timeline;
  index: number;
  now: Date;
  /** Saltar para outra página (ex.: do aviso no ecrã principal para a página Avisos). */
  openPage?: (key: string) => void;
}

export const pct = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)}%`);
export const kmh = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)} km/h`);
export const deg = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)}°C`);
export const hhmm = (d: Date | null | undefined) =>
  d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '–';
export const mm = (v: number | null | undefined) =>
  v == null ? '–' : v === 0 ? '0 mm' : `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} mm`;
export const hpa = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)} hPa`);
