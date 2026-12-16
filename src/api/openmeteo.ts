/**
 * Open-Meteo (https://open-meteo.com), usado como complemento do IPMA:
 * nebulosidade, pressão, UV hora a hora, milímetros de chuva e rajadas, que o
 * IPMA não publica por hora. Também serve de reserva quando o IPMA não responde.
 *
 * Gratuito para uso não comercial, sem chave. Licença dos dados: CC BY 4.0,
 * por isso a app mostra "Open-Meteo" nos créditos.
 */

import { cached } from './cache';
import { fetchJson, IpmaError } from './http';
import type { DailyForecast, HourlyForecast } from './ipma.types';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
/**
 * Nuvens e visibilidade vêm do modelo do ECMWF (IFS HRES 9 km): o "best match"
 * do Open-Meteo para Portugal tende a falhar as nuvens baixas e o nevoeiro.
 */
const ECMWF_URL = 'https://api.open-meteo.com/v1/ecmwf';
const SKY = ['cloud_cover', 'cloud_cover_low', 'visibility'] as const;
const HOUR = 60 * 60 * 1000;

const HOURLY = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation_probability',
  'precipitation',
  'weather_code',
  'cloud_cover',
  'pressure_msl',
  'uv_index',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'is_day',
] as const;

/** Valores "agora" (o Open-Meteo atualiza-os de 15 em 15 minutos). */
const CURRENT = ['temperature_2m', 'relative_humidity_2m', 'apparent_temperature'] as const;

const DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'precipitation_sum',
  'uv_index_max',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
] as const;

type Series<K extends string> = Partial<Record<K | 'time', (number | null)[]>>;

export interface RawOpenMeteo {
  utc_offset_seconds?: number;
  hourly?: Series<(typeof HOURLY)[number]>;
  daily?: Series<(typeof DAILY)[number]>;
  current?: Partial<Record<(typeof CURRENT)[number] | 'time', number | null>>;
}

export interface RawSky {
  hourly?: Series<(typeof SKY)[number]>;
}

export interface OpenMeteoCurrent {
  time: Date;
  temperature: number;
  humidity: number | null;
  feelsLike: number | null;
}

export interface OpenMeteoData {
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  current: OpenMeteoCurrent | null;
}

export function openMeteoUrl(latitude: number, longitude: number): string {
  const params = [
    `latitude=${latitude.toFixed(3)}`,
    `longitude=${longitude.toFixed(3)}`,
    `hourly=${HOURLY.join(',')}`,
    `daily=${DAILY.join(',')}`,
    `current=${CURRENT.join(',')}`,
    'timezone=auto',
    'timeformat=unixtime',
    'forecast_days=10',
    'wind_speed_unit=kmh',
  ];
  return `${BASE_URL}?${params.join('&')}`;
}

export function ecmwfSkyUrl(latitude: number, longitude: number): string {
  const params = [
    `latitude=${latitude.toFixed(3)}`,
    `longitude=${longitude.toFixed(3)}`,
    `hourly=${SKY.join(',')}`,
    'models=ecmwf_ifs',
    'timezone=auto',
    'timeformat=unixtime',
    'forecast_days=10',
  ];
  return `${ECMWF_URL}?${params.join('&')}`;
}

// ---------------------------------------------------------------------------
// Conversões
// ---------------------------------------------------------------------------

const val = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Graus (de onde sopra) para os pontos cardeais que o IPMA usa (N, NE, …). */
export function degToCompass(deg: number | null): string | null {
  if (deg === null) return null;
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** Classe de vento ao jeito do IPMA: 1 fraco, 2 moderado, 3 forte, 4 muito forte. */
export function windClassFromKmh(kmh: number | null): number | null {
  if (kmh === null) return null;
  if (kmh < 15) return 1;
  if (kmh < 35) return 2;
  if (kmh < 55) return 3;
  return 4;
}

/** Código WMO do Open-Meteo para o tipo de tempo equivalente do IPMA. */
export function wmoToIpma(code: number | null): number | null {
  if (code === null) return null;
  if (code === 0) return 1; // céu limpo
  if (code === 1) return 2; // pouco nublado
  if (code === 2) return 3; // parcialmente nublado
  if (code === 3) return 4; // muito nublado
  if (code === 45 || code === 48) return 17; // nevoeiro
  if (code >= 51 && code <= 57) return 15; // chuvisco
  if (code === 61 || code === 66) return 10; // chuva fraca
  if (code === 63) return 9; // chuva
  if (code === 65 || code === 67) return 11; // chuva forte
  if (code >= 71 && code <= 77) return 18; // neve
  if (code === 80) return 7; // aguaceiros fracos
  if (code === 81) return 6; // aguaceiros
  if (code === 82) return 8; // aguaceiros fortes
  if (code === 85 || code === 86) return 28; // aguaceiros de neve
  if (code === 95) return 19; // trovoada
  if (code === 96 || code === 99) return 21; // granizo
  return null;
}

/** Intensidade da chuva por hora (mm/h) na escala do IPMA: 1 fraca, 2 moderada, 3 forte. */
function intensityFromMm(mm: number | null): number | null {
  if (mm === null || mm <= 0) return null;
  if (mm < 2.5) return 1;
  if (mm < 10) return 2;
  return 3;
}

// ---------------------------------------------------------------------------
// Normalização
// ---------------------------------------------------------------------------

export function normalizeOpenMeteo(raw: RawOpenMeteo, sky?: RawSky | null): OpenMeteoData {
  const h = raw.hourly ?? {};
  // Nuvens do ECMWF por hora (unixtime), quando disponíveis.
  const skyAt = new Map<number, { cover: number | null; low: number | null; vis: number | null }>();
  const sh = sky?.hourly;
  (sh?.time ?? []).forEach((t, i) => {
    if (typeof t !== 'number') return;
    skyAt.set(t, { cover: val(sh?.cloud_cover?.[i]), low: val(sh?.cloud_cover_low?.[i]), vis: val(sh?.visibility?.[i]) });
  });
  const times = h.time ?? [];
  if (!Array.isArray(times) || times.length === 0) {
    throw new IpmaError('format', 'open-meteo: sem dados horários');
  }
  const at = (key: (typeof HOURLY)[number], i: number) => val(h[key]?.[i]);

  const hourly: HourlyForecast[] = [];
  times.forEach((t, i) => {
    if (typeof t !== 'number') return;
    const mm = at('precipitation', i);
    const sk = skyAt.get(t);
    const speed = at('wind_speed_10m', i);
    const gust = at('wind_gusts_10m', i);
    hourly.push({
      time: new Date(t * 1000),
      periodHours: 1,
      temperature: at('temperature_2m', i),
      feelsLike: at('apparent_temperature', i),
      precipProbability: at('precipitation_probability', i),
      precipIntensity: intensityFromMm(mm),
      weatherType: wmoToIpma(at('weather_code', i)),
      windSpeed: speed,
      windDirection: degToCompass(at('wind_direction_10m', i)),
      humidity: at('relative_humidity_2m', i),
      cloudCover: sk?.cover ?? at('cloud_cover', i),
      cloudLow: sk ? sk.low : null,
      visibility: sk ? sk.vis : null,
      pressure: at('pressure_msl', i),
      uvIndex: at('uv_index', i),
      precipMm: mm,
      // A rajada nunca é menor do que o vento médio.
      windGust: gust !== null && speed !== null ? Math.max(gust, speed) : gust,
    });
  });

  // Os dias vêm como meia-noite local em unixtime: a data local é essa hora
  // deslocada pelo fuso do lugar, lida em UTC.
  const offset = (raw.utc_offset_seconds ?? 0) * 1000;
  const d = raw.daily ?? {};
  const day = (key: (typeof DAILY)[number], i: number) => val(d[key]?.[i]);
  const daily: DailyForecast[] = [];
  (d.time ?? []).forEach((t, i) => {
    if (typeof t !== 'number') return;
    const date = new Date(t * 1000 + offset).toISOString().slice(0, 10);
    const dayHours = hourly.filter((x) => x.time.getTime() >= t * 1000 && x.time.getTime() < t * 1000 + 24 * HOUR);
    const clouds = dayHours.map((x) => x.cloudCover).filter((x): x is number => x != null);
    daily.push({
      date,
      min: day('temperature_2m_min', i),
      max: day('temperature_2m_max', i),
      precipProbability: day('precipitation_probability_max', i),
      weatherType: wmoToIpma(day('weather_code', i)),
      windClass: windClassFromKmh(day('wind_speed_10m_max', i)),
      windDirection: degToCompass(day('wind_direction_10m_dominant', i)),
      uvIndex: day('uv_index_max', i),
      precipSum: day('precipitation_sum', i),
      windGustMax: day('wind_gusts_10m_max', i),
      cloudCover: clouds.length ? clouds.reduce((a, b) => a + b, 0) / clouds.length : null,
    });
  });

  const c = raw.current;
  const cTemp = val(c?.temperature_2m);
  const cTime = val(c?.time);
  const current: OpenMeteoCurrent | null =
    cTemp !== null && cTime !== null
      ? { time: new Date(cTime * 1000), temperature: cTemp, humidity: val(c?.relative_humidity_2m), feelsLike: val(c?.apparent_temperature) }
      : null;

  return { hourly, daily, current };
}

export async function getOpenMeteo(latitude: number, longitude: number): Promise<OpenMeteoData> {
  const where = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const ttlMs = 30 * 60 * 1000;
  const [main, sky] = await Promise.all([
    cached(`open-meteo:${where}`, () => fetchJson<RawOpenMeteo>(openMeteoUrl(latitude, longitude)), { ttlMs }),
    // Opcional: sem o ECMWF ficam as nuvens do pedido principal.
    cached(`open-meteo-ecmwf:${where}`, () => fetchJson<RawSky>(ecmwfSkyUrl(latitude, longitude)), { ttlMs }).catch(() => null),
  ]);
  return normalizeOpenMeteo(main.value, sky?.value ?? null);
}

// ---------------------------------------------------------------------------
// Juntar ao IPMA
// ---------------------------------------------------------------------------

/**
 * Acrescenta às horas do IPMA os complementos do Open-Meteo da mesma hora.
 * Nas entradas de 3 em 3 horas, os milímetros somam as três horas e a rajada
 * é a maior das três. A previsão do IPMA (temperatura, chuva, tempo) não muda.
 */
export function mergeHourlyExtras(ipma: HourlyForecast[], om: OpenMeteoData | null): HourlyForecast[] {
  if (!om) return ipma;
  const byHour = new Map(om.hourly.map((h) => [Math.floor(h.time.getTime() / HOUR), h]));
  return ipma.map((h) => {
    const start = Math.floor(h.time.getTime() / HOUR);
    const first = byHour.get(start);
    if (!first) return h;
    const span = Array.from({ length: h.periodHours }, (_, k) => byHour.get(start + k)).filter(
      (x): x is HourlyForecast => x !== undefined,
    );
    const mm = span.map((x) => x.precipMm).filter((x): x is number => x != null);
    const gusts = span.map((x) => x.windGust).filter((x): x is number => x != null);
    const omProb = span.map((x) => x.precipProbability).filter((x): x is number => x != null);
    const totalMm = mm.length ? mm.reduce((a, b) => a + b, 0) : null;
    return {
      ...h,
      // O IPMA às vezes não tem probabilidade para uma hora (-99): usar a do Open-Meteo.
      precipProbability: h.precipProbability ?? (omProb.length ? Math.max(...omProb) : null),
      precipIntensity: h.precipIntensity ?? (totalMm !== null && totalMm > 0 ? (first.precipIntensity ?? null) : null),
      cloudCover: first.cloudCover ?? null,
      cloudLow: first.cloudLow ?? null,
      visibility: first.visibility ?? null,
      pressure: first.pressure ?? null,
      uvIndex: first.uvIndex ?? null,
      precipMm: totalMm,
      // Rajada nunca abaixo do vento médio do IPMA.
      windGust: gusts.length ? Math.max(...gusts, h.windSpeed ?? 0) : null,
    };
  });
}

/** Acrescenta aos dias do IPMA a chuva total, a rajada máxima e as nuvens; o UV só se faltar. */
export function mergeDailyExtras(ipma: DailyForecast[], om: OpenMeteoData | null): DailyForecast[] {
  if (!om) return ipma;
  const byDate = new Map(om.daily.map((d) => [d.date, d]));
  return ipma.map((d) => {
    const o = byDate.get(d.date);
    if (!o) return d;
    return {
      ...d,
      uvIndex: d.uvIndex ?? o.uvIndex,
      precipSum: o.precipSum ?? null,
      windGustMax: o.windGustMax ?? null,
      cloudCover: o.cloudCover ?? null,
    };
  });
}
