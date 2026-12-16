import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearMemoryCache } from '@/api/cache';
import {
  activeWarnings,
  getForecastBundle,
  getLocations,
  IpmaError,
  LISBOA,
  nextHours,
  normalizeAggregate,
  normalizeDaily,
  normalizeLocations,
  normalizeStations,
  num,
  pickObservation,
  uvByDate,
} from '@/api/ipma';

import aggregate from './fixtures/aggregate-lisboa.json';
import daily from './fixtures/daily-lisboa.json';
import locationsAll from './fixtures/locations-all.json';
import locations from './fixtures/locations.json';
import observations from './fixtures/observations.json';
import stations from './fixtures/stations.json';
import uv from './fixtures/uv.json';
import ecmwf from './fixtures/ecmwf-lisboa.json';
import openmeteo from './fixtures/openmeteo-lisboa.json';
import warnings from './fixtures/warnings.json';

const NOW = new Date('2026-12-14T11:20:00');

describe('num', () => {
  test.each([
    ['14.3', 14.3],
    [7, 7],
    ['-99.0', null],
    [-99, null],
    ['', null],
    ['abc', null],
    [undefined, null],
  ])('%p → %p', (input, expected) => expect(num(input)).toBe(expected));
});

test('normalizeLocations ignora entradas inválidas e ordena por nome', () => {
  const result = normalizeLocations(locations);
  expect(result.map((l) => l.name)).toEqual(['Aveiro', 'Beja', 'Lisboa']);
  expect(result[2]).toEqual(LISBOA);
});

test('normalizeLocations aceita a lista de concelhos (array), tira repetidos e marca as ilhas', () => {
  const result = normalizeLocations(locationsAll);
  expect(result.map((l) => l.name)).toEqual(['Calheta', 'Lisboa', 'Seixal']);
  expect(result[0].region).toBe('Madeira');
  expect(result[2]).toMatchObject({ id: 1151000, warningArea: 'STB' });
  expect(result[2].region).toBeUndefined();
});

test('normalizeDaily converte texto em números', () => {
  const result = normalizeDaily(daily);
  expect(result).toHaveLength(5);
  expect(result[3]).toMatchObject({
    date: '2026-12-16',
    min: 10.5,
    max: 15.5,
    precipProbability: 100,
    weatherType: 9,
    windClass: 2,
    windDirection: 'NW',
  });
});

describe('normalizeAggregate', () => {
  const result = normalizeAggregate(aggregate);

  test('separa horas e dias', () => {
    expect(result.daily.map((d) => d.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(result.daily[0]).toMatchObject({ min: 7.3, max: 14.8, uvIndex: 1.6 });
    expect(result.hourly.filter((h) => h.periodHours === 3)).toHaveLength(3);
  });

  test('-99 passa a null', () => {
    const second = result.hourly[1];
    expect(second.temperature).toBe(8.4);
    expect(second.precipProbability).toBeNull();
  });

  test('rejeita formatos inesperados', () => {
    expect(() => normalizeAggregate({ erro: 'x' })).toThrow(IpmaError);
    expect(() => normalizeAggregate([])).toThrow(IpmaError);
  });

  test('nextHours devolve a hora atual e as 24 seguintes', () => {
    const next = nextHours(result.hourly, NOW);
    expect(next[0].time).toEqual(new Date('2026-12-14T11:00:00'));
    expect(next.at(-1)!.time.getTime()).toBeLessThanOrEqual(NOW.getTime() + 24 * 3600 * 1000);
    expect(next).toHaveLength(20); // das 11:00 às 06:00 do dia seguinte, onde a fixture acaba
  });
});

describe('pickObservation', () => {
  const st = normalizeStations(stations);

  test('salta a estação mais próxima se não tiver temperatura', () => {
    const obs = pickObservation(observations, st, LISBOA.latitude, LISBOA.longitude, NOW);
    expect(obs).toMatchObject({ stationName: 'Lisboa, Geofísico', temperature: 11.8, humidity: 68 });
    expect(obs!.distanceKm).toBeLessThan(10);
  });

  test('ignora observações com mais de 3 horas', () => {
    const later = new Date('2026-12-14T15:00:00');
    expect(pickObservation(observations, st, LISBOA.latitude, LISBOA.longitude, later)).toBeNull();
  });

  test('não usa estações a mais de 25 km', () => {
    expect(pickObservation(observations, st, 37.0, -8.0, NOW)).toBeNull();
  });
});

test('activeWarnings: só a área, acima de verde, ainda válidos, mais graves primeiro', () => {
  const result = activeWarnings(warnings, 'LSB', NOW);
  expect(result.map((w) => [w.level, w.type])).toEqual([
    ['orange', 'Agitação Marítima'],
    ['yellow', 'Precipitação'],
  ]);
});

test('uvByDate filtra pelo local', () => {
  expect(uvByDate(uv, 1110600)).toEqual(
    new Map([
      ['2026-12-14', 1.6],
      ['2026-12-15', 1.7],
    ]),
  );
});

describe('getForecastBundle', () => {
  const responses: Record<string, unknown> = {
    '/public-data/forecast/aggregate/1110600.json': aggregate,
    '/open-data/forecast/meteorology/cities/daily/1110600.json': daily,
    '/open-data/observation/meteorology/stations/stations.json': stations,
    '/open-data/observation/meteorology/stations/observations.json': observations,
    '/open-data/forecast/warnings/warnings_www.json': warnings,
    '/open-data/forecast/meteorology/uv/uv.json': uv,
  };
  let failing: string[] = [];
  let openMeteoUp = false;

  beforeEach(async () => {
    clearMemoryCache();
    await AsyncStorage.clear();
    failing = [];
    openMeteoUp = false;
    globalThis.fetch = jest.fn(async (input: string | URL | Request) => {
      if (String(input).startsWith('https://api.open-meteo.com/')) {
        if (!openMeteoUp) return new Response('erro', { status: 503 });
        const body = String(input).includes('/v1/ecmwf') ? ecmwf : openmeteo;
        return new Response(JSON.stringify(body), { status: 200 });
      }
      const path = String(input).replace('https://api.ipma.pt', '');
      if (failing.includes(path) || !(path in responses)) {
        return new Response('erro', { status: 503 });
      }
      return new Response(JSON.stringify(responses[path]), { status: 200 });
    }) as typeof fetch;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('usa o endpoint horário quando funciona', async () => {
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.forecastSource).toBe('aggregate');
    expect(bundle.hourly.length).toBeGreaterThan(0);
    expect(bundle.daily[0]).toMatchObject({ date: '2026-12-14', max: 14.8 });
    expect(bundle.current).toMatchObject({ temperature: 11.8, source: 'station' });
    expect(bundle.warnings).toHaveLength(2);
  });

  test('volta à previsão diária se o endpoint horário falhar', async () => {
    failing = ['/public-data/forecast/aggregate/1110600.json'];
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.forecastSource).toBe('daily');
    expect(bundle.hourly).toEqual([]);
    expect(bundle.daily.map((d) => d.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
    expect(bundle.daily[0].uvIndex).toBe(1.6);
  });

  test('sem estação, a temperatura atual vem da previsão da hora', async () => {
    failing = ['/open-data/observation/meteorology/stations/observations.json'];
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.current).toMatchObject({ temperature: 12.4, source: 'forecast' });
  });

  test('getLocations usa a lista de concelhos e, se falhar, as capitais de distrito', async () => {
    responses['/public-data/forecast/locations.json'] = locationsAll;
    responses['/open-data/distrits-islands.json'] = locations;
    expect((await getLocations()).map((l) => l.name)).toContain('Seixal');
    clearMemoryCache();
    await AsyncStorage.clear();
    failing = ['/public-data/forecast/locations.json'];
    expect((await getLocations()).map((l) => l.name)).toEqual(['Aveiro', 'Beja', 'Lisboa']);
  });

  test('com o Open-Meteo, as horas do IPMA ganham nuvens, pressão, mm e rajadas', async () => {
    openMeteoUp = true;
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.forecastSource).toBe('aggregate');
    expect(bundle.openMeteo).toBe(true);
    expect(bundle.hourly[0].cloudCover).not.toBeUndefined();
    expect(bundle.hourly[0].temperature).not.toBe(openmeteo.hourly.temperature_2m[11]);
    expect(bundle.daily[0].uvIndex).toBe(1.6);
    expect(bundle.daily[0].precipSum).toBe(0);
  });

  test('sem o horário do IPMA, as horas vêm do Open-Meteo e os dias do IPMA', async () => {
    openMeteoUp = true;
    failing = ['/public-data/forecast/aggregate/1110600.json'];
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.forecastSource).toBe('daily');
    expect(bundle.hourly.length).toBeGreaterThanOrEqual(24);
    expect(bundle.daily[0].max).toBe(14.8);
  });

  test('com a estação atrasada mais de 75 min, a temperatura de agora vem do Open-Meteo', async () => {
    openMeteoUp = true;
    const later = new Date('2026-12-14T13:30:00');
    const bundle = await getForecastBundle(LISBOA, later);
    expect(bundle.current).toMatchObject({ source: 'model', temperature: 12.3 });
    // Com a leitura recente (meia hora depois da última hora publicada), fica a estação.
    clearMemoryCache();
    await AsyncStorage.clear();
    const fresh = await getForecastBundle(LISBOA, new Date('2026-12-14T10:30:00'));
    expect(fresh.current.source).toBe('station');
  });

  test('se o IPMA falhar de todo, o Open-Meteo serve de reserva', async () => {
    openMeteoUp = true;
    failing = [
      '/public-data/forecast/aggregate/1110600.json',
      '/open-data/forecast/meteorology/cities/daily/1110600.json',
    ];
    const bundle = await getForecastBundle(LISBOA, NOW);
    expect(bundle.forecastSource).toBe('openmeteo');
    expect(bundle.daily[2]).toMatchObject({ date: '2026-12-16', precipSum: 28.8 });
    expect(bundle.hourly[0].precipMm).toBe(0);
  });

  test('só falha se nem a previsão diária responder', async () => {
    failing = [
      '/public-data/forecast/aggregate/1110600.json',
      '/open-data/forecast/meteorology/cities/daily/1110600.json',
    ];
    await expect(getForecastBundle(LISBOA, NOW)).rejects.toThrow(IpmaError);
  });
});
