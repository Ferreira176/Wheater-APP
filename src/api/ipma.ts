/**
 * Camada de acesso à API do IPMA.
 *
 * - Os pedidos guardam em cache a resposta crua (JSON), nunca os objetos
 *   normalizados, porque `Date` não sobrevive a JSON.
 * - Toda a normalização é defensiva: um campo estranho passa a `null` e uma
 *   entrada inválida é ignorada, em vez de rebentar o ecrã.
 * - O endpoint horário (public-data/forecast/aggregate) não é documentado.
 *   Se falhar ou mudar de formato, `getForecastBundle` usa a previsão diária
 *   documentada e devolve `hourly: []`.
 */
import { cached } from './cache';
import { fetchJson, IpmaError } from './http';
import { getOpenMeteo, mergeDailyExtras, mergeHourlyExtras, type OpenMeteoData } from './openmeteo';
import type {
  DailyForecast,
  ForecastBundle,
  HourlyForecast,
  Location,
  Observation,
  RawAggregateEntry,
  RawDailyResponse,
  RawLocationsResponse,
  RawObservationsResponse,
  RawStationsResponse,
  RawUvResponse,
  RawWarningsResponse,
  RawWeatherTypesResponse,
  RawWindClassesResponse,
  Station,
  Warning,
  WarningLevel,
} from './ipma.types';

export * from './ipma.types';
export { fetchJson, IpmaError, type IpmaErrorKind } from './http';

const BASE_URL = 'https://api.ipma.pt';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// ---------------------------------------------------------------------------
// Erros e pedidos
// ---------------------------------------------------------------------------

function load<T>(path: string, ttlMs?: number) {
  return cached(path, () => fetchJson<T>(BASE_URL + path), { ttlMs });
}

// ---------------------------------------------------------------------------
// Normalização
// ---------------------------------------------------------------------------

/** Converte "14.3", 14.3, "-99" ou lixo num número, ou `null`. */
export function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= -99) return null;
  return n;
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

/**
 * As datas do IPMA vêm sem fuso horário (ex.: "2026-12-13T02:00:00") e estão
 * em hora legal portuguesa. São lidas como hora local do dispositivo, o que
 * está certo para quem usa a app em Portugal continental.
 */
function localDate(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** AAAA-MM-DD na hora local do dispositivo. */
export function localIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** As horas das observações vêm em UTC. */
function utcDate(value: string): Date | null {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : value + 'Z');
  return Number.isNaN(d.getTime()) ? null : d;
}

export function normalizeLocations(raw: RawLocationsResponse): Location[] {
  const out: Location[] = [];
  const seen = new Set<number>();
  const items = Array.isArray(raw) ? raw : (raw?.data ?? []);
  for (const item of items) {
    const id = num(item?.globalIdLocal);
    const latitude = num(item?.latitude);
    const longitude = num(item?.longitude);
    const name = str(item?.local);
    if (id === null || latitude === null || longitude === null || !name || seen.has(id)) continue;
    seen.add(id);
    const regionId = num(item.idRegiao);
    const region = regionId === 2 ? 'Madeira' : regionId === 3 ? 'Açores' : undefined;
    out.push({ id, name, latitude, longitude, warningArea: str(item.idAreaAviso), ...(region ? { region } : {}) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'pt'));
}

export function normalizeDaily(raw: RawDailyResponse): DailyForecast[] {
  const out: DailyForecast[] = [];
  for (const d of raw?.data ?? []) {
    const date = str(d?.forecastDate);
    if (!date) continue;
    out.push({
      date,
      min: num(d.tMin),
      max: num(d.tMax),
      precipProbability: num(d.precipitaProb),
      weatherType: num(d.idWeatherType),
      windClass: num(d.classWindSpeed),
      windDirection: str(d.predWindDir),
      uvIndex: null,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface NormalizedAggregate {
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  updatedAt: Date | null;
}

export function normalizeAggregate(raw: unknown): NormalizedAggregate {
  if (!Array.isArray(raw)) throw new IpmaError('format', 'aggregate: esperava um array');
  const hourly: HourlyForecast[] = [];
  const daily: DailyForecast[] = [];
  let updatedAt: Date | null = null;

  for (const e of raw as RawAggregateEntry[]) {
    if (!e || typeof e !== 'object') continue;
    const period = num(e.idPeriodo);
    const time = localDate(e.dataPrev);
    if (!time) continue;
    const update = localDate(e.dataUpdate);
    if (update && (!updatedAt || update > updatedAt)) updatedAt = update;

    if (period === 1 || period === 3) {
      hourly.push({
        time,
        periodHours: period,
        temperature: num(e.tMed),
        feelsLike: num(e.utci),
        precipProbability: num(e.probabilidadePrecipita),
        precipIntensity: num(e.idIntensidadePrecipita),
        weatherType: num(e.idTipoTempo),
        windSpeed: num(e.ffVento),
        windDirection: str(e.ddVento),
        humidity: num(e.hR),
      });
    } else if (period === 24) {
      daily.push({
        date: (e.dataPrev as string).slice(0, 10),
        min: num(e.tMin),
        max: num(e.tMax),
        precipProbability: num(e.probabilidadePrecipita),
        weatherType: num(e.idTipoTempo),
        windClass: num(e.idFfxVento),
        windDirection: str(e.ddVento),
        uvIndex: num(e.iUv),
      });
    }
  }

  hourly.sort((a, b) => a.time.getTime() - b.time.getTime());
  daily.sort((a, b) => a.date.localeCompare(b.date));
  // Sem horas com temperatura não há nada que valha a pena mostrar: tratamos como falha.
  if (!hourly.some((h) => h.temperature !== null)) {
    throw new IpmaError('format', 'aggregate: sem dados horários utilizáveis');
  }
  return { hourly, daily, updatedAt };
}

/** Horas a partir da hora atual (inclusive) até `hours` horas depois. */
export function nextHours(hourly: HourlyForecast[], now: Date, hours = 24): HourlyForecast[] {
  const start = now.getTime() - HOUR + 1;
  const end = now.getTime() + hours * HOUR;
  return hourly.filter((h) => h.time.getTime() >= start && h.time.getTime() <= end);
}

export function normalizeStations(raw: RawStationsResponse): Station[] {
  const out: Station[] = [];
  for (const f of Array.isArray(raw) ? raw : []) {
    const id = num(f?.properties?.idEstacao);
    const longitude = num(f?.geometry?.coordinates?.[0]);
    const latitude = num(f?.geometry?.coordinates?.[1]);
    if (id === null || latitude === null || longitude === null) continue;
    out.push({ id, name: str(f.properties?.localEstacao) ?? String(id), latitude, longitude });
  }
  return out;
}

/** Distância em km entre dois pontos (fórmula de haversine). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

export function nearest<T extends { latitude: number; longitude: number }>(
  items: T[],
  latitude: number,
  longitude: number,
): (T & { distanceKm: number })[] {
  return items
    .map((item) => ({ ...item, distanceKm: distanceKm(latitude, longitude, item.latitude, item.longitude) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Observação recente mais próxima: percorre as estações por distância e fica
 * com a primeira que tenha temperatura válida há no máximo `maxAgeHours`.
 */
export function pickObservation(
  observations: RawObservationsResponse,
  stations: Station[],
  latitude: number,
  longitude: number,
  now: Date,
  { maxDistanceKm = 20, maxAgeHours = 3 } = {},
): Observation | null {
  const times = Object.keys(observations ?? {})
    .map((key) => ({ key, time: utcDate(key) }))
    .filter((t): t is { key: string; time: Date } => t.time !== null)
    .filter((t) => now.getTime() - t.time.getTime() <= maxAgeHours * HOUR)
    .sort((a, b) => b.time.getTime() - a.time.getTime());

  // A estação mais próxima nem sempre tem a leitura mais recente (o IPMA publica
  // as estações com atrasos diferentes). Entre as estações próximas, fica a leitura
  // mais recente; em empate, a estação mais próxima.
  let best: Observation | null = null;
  for (const station of nearest(stations, latitude, longitude)) {
    if (station.distanceKm > maxDistanceKm) break;
    for (const { key, time } of times) {
      const obs = observations[key]?.[String(station.id)];
      const temperature = num(obs?.temperatura);
      if (temperature === null) continue;
      if (!best || time.getTime() > best.time.getTime()) {
        best = {
          stationId: station.id,
          stationName: station.name,
          distanceKm: station.distanceKm,
          time,
          temperature,
          humidity: num(obs?.humidade),
        };
      }
      break; // a leitura mais recente desta estação já foi vista
    }
  }
  if (best) return best;
  return null;
}

const LEVEL_ORDER: Record<WarningLevel, number> = { red: 3, orange: 2, yellow: 1 };

/** Avisos ativos ou futuros acima de verde para uma área, do mais grave para o menos grave. */
export function activeWarnings(raw: RawWarningsResponse, area: string, now: Date): Warning[] {
  const out: Warning[] = [];
  for (const w of Array.isArray(raw) ? raw : []) {
    if (w?.idAreaAviso !== area) continue;
    const level = w.awarenessLevelID;
    if (level !== 'yellow' && level !== 'orange' && level !== 'red') continue;
    const start = localDate(w.startTime);
    const end = localDate(w.endTime);
    if (!start || !end || end <= now) continue;
    out.push({ area, level, start, end, type: str(w.awarenessTypeName) ?? 'Aviso', text: str(w.text) ?? '' });
  }
  return out.sort(
    (a, b) => LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level] || a.start.getTime() - b.start.getTime(),
  );
}

export function uvByDate(raw: RawUvResponse, locationId: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const u of Array.isArray(raw) ? raw : []) {
    const uv = num(u?.iUv);
    if (num(u?.globalIdLocal) === locationId && typeof u.data === 'string' && uv !== null) {
      out.set(u.data.slice(0, 10), uv);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Todos os concelhos (~420, lista usada pelo site do IPMA, não documentada).
 * Se falhar ou vier vazia, usa as 35 capitais de distrito e ilhas da API documentada.
 */
export async function getLocations(): Promise<Location[]> {
  try {
    const { value } = await load<RawLocationsResponse>('/public-data/forecast/locations.json', 7 * DAY);
    const all = normalizeLocations(value);
    if (all.length > 0) return all;
  } catch {
    // segue para a lista documentada
  }
  const { value } = await load<RawLocationsResponse>('/open-data/distrits-islands.json', 7 * DAY);
  return normalizeLocations(value);
}

export async function getDailyForecast(locationId: number): Promise<DailyForecast[]> {
  const { value } = await load<RawDailyResponse>(
    `/open-data/forecast/meteorology/cities/daily/${locationId}.json`,
  );
  return normalizeDaily(value);
}

/** Endpoint não documentado: pode falhar, quem chama deve ter plano B. */
export async function getAggregateForecast(locationId: number): Promise<NormalizedAggregate> {
  const { value } = await load<unknown>(`/public-data/forecast/aggregate/${locationId}.json`);
  return normalizeAggregate(value);
}

export async function getWeatherTypes(): Promise<Map<number, string>> {
  const { value } = await load<RawWeatherTypesResponse>('/open-data/weather-type-classe.json', 30 * DAY);
  const out = new Map<number, string>();
  for (const t of value?.data ?? []) {
    const id = num(t?.idWeatherType);
    const desc = str(t?.descWeatherTypePT);
    if (id !== null && desc) out.set(id, desc);
  }
  return out;
}

export async function getWindClasses(): Promise<Map<number, string>> {
  const { value } = await load<RawWindClassesResponse>('/open-data/wind-speed-daily-classe.json', 30 * DAY);
  const out = new Map<number, string>();
  for (const c of value?.data ?? []) {
    const id = num(c?.classWindSpeed);
    const desc = str(c?.descClassWindSpeedDailyPT);
    if (id !== null && desc) out.set(id, desc);
  }
  return out;
}

export async function getStations(): Promise<Station[]> {
  const { value } = await load<RawStationsResponse>(
    '/open-data/observation/meteorology/stations/stations.json',
    7 * DAY,
  );
  return normalizeStations(value);
}

export async function getCurrentObservation(
  latitude: number,
  longitude: number,
  now = new Date(),
): Promise<Observation | null> {
  const [stations, { value }] = await Promise.all([
    getStations(),
    // O IPMA publica as leituras de hora a hora, com atraso variável: 10 min de cache
    // para apanhar a leitura nova pouco depois de sair.
    load<RawObservationsResponse>('/open-data/observation/meteorology/stations/observations.json', 5 * 60 * 1000),
  ]);
  return pickObservation(value, stations, latitude, longitude, now);
}

export async function getWarnings(area: string, now = new Date()): Promise<Warning[]> {
  const { value } = await load<RawWarningsResponse>('/open-data/forecast/warnings/warnings_www.json');
  return activeWarnings(value, area, now);
}

export async function getUv(locationId: number): Promise<Map<string, number>> {
  const { value } = await load<RawUvResponse>('/open-data/forecast/meteorology/uv/uv.json');
  return uvByDate(value, locationId);
}

/** Valor de uma promessa, ou `fallback` se falhar (para dados opcionais). */
async function optional<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/**
 * Tudo o que o ecrã principal precisa, com fallback:
 * - previsão: aggregate (horas + 10 dias); se falhar, a diária documentada;
 * - temperatura atual: estação mais próxima; se não houver, a previsão da hora atual;
 * - avisos e UV são opcionais: se falharem, a app continua sem eles.
 *
 * Só lança erro se nem a previsão diária estiver disponível.
 */
export async function getForecastBundle(location: Location, now = new Date()): Promise<ForecastBundle> {
  const [aggregate, observation, warnings, uv, om] = await Promise.all([
    optional(getAggregateForecast(location.id), null),
    optional(getCurrentObservation(location.latitude, location.longitude, now), null),
    location.warningArea ? optional(getWarnings(location.warningArea, now), []) : Promise.resolve([]),
    optional(getUv(location.id), new Map<string, number>()),
    optional<OpenMeteoData | null>(getOpenMeteo(location.latitude, location.longitude), null),
  ]);

  let daily: DailyForecast[];
  let allHours: HourlyForecast[] = [];
  let forecastSource: ForecastBundle['forecastSource'];
  let updatedAt: Date | null = null;

  if (aggregate && aggregate.daily.length > 0) {
    daily = aggregate.daily;
    allHours = mergeHourlyExtras(aggregate.hourly, om);
    forecastSource = 'aggregate';
    updatedAt = aggregate.updatedAt;
  } else {
    try {
      daily = await getDailyForecast(location.id);
      forecastSource = 'daily';
      // Sem horas do IPMA, as do Open-Meteo dão pelo menos o slider das 24 horas.
      if (om) allHours = om.hourly;
    } catch (error) {
      // O IPMA não responde de todo: o Open-Meteo serve de reserva.
      if (!om || om.daily.length === 0) throw error;
      daily = om.daily;
      allHours = om.hourly;
      forecastSource = 'openmeteo';
    }
  }

  const hourly = nextHours(allHours, now, 24);
  const hourlyAll = nextHours(allHours, now, 24 * 11);

  const today = localIsoDate(now);
  // UV: o do IPMA primeiro; o do Open-Meteo só preenche dias em falta.
  daily = mergeDailyExtras(
    daily.map((d) => ({ ...d, uvIndex: d.uvIndex ?? uv.get(d.date) ?? null })),
    forecastSource === 'openmeteo' ? null : om,
  ).filter((d) => d.date >= today);

  // Temperatura "agora": o IPMA tem prioridade. Usa-se a leitura da estação se tiver
  // até 30 min; se for mais antiga (o IPMA publica com ~1 h de atraso), o valor atual
  // do Open-Meteo, que é mais fresco; se o Open-Meteo falhar, a estação na mesma.
  const FRESH_MS = 30 * 60 * 1000;
  const omNow = om?.current ?? null;
  let current: ForecastBundle['current'];
  if (observation && now.getTime() - observation.time.getTime() <= FRESH_MS) {
    current = { temperature: observation.temperature, source: 'station', observation, time: observation.time };
  } else if (omNow && (!observation || omNow.time.getTime() > observation.time.getTime())) {
    current = { temperature: omNow.temperature, source: 'model', observation: null, time: omNow.time };
  } else if (observation) {
    current = { temperature: observation.temperature, source: 'station', observation, time: observation.time };
  } else if (hourly[0]?.temperature != null) {
    current = { temperature: hourly[0].temperature, source: 'forecast', observation: null, time: hourly[0].time };
  } else {
    current = { temperature: null, source: 'none', observation: null, time: null };
  }

  return { location, current, hourly, hourlyAll, daily, warnings, forecastSource, openMeteo: om !== null, updatedAt };
}

/** Lisboa, usada como localidade fixa até haver escolha de localidade. */
export const LISBOA: Location = {
  id: 1110600,
  name: 'Lisboa',
  latitude: 38.766,
  longitude: -9.1286,
  warningArea: 'LSB',
};
