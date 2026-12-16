import { describe, expect, test } from '@jest/globals';

import type { HourlyForecast } from '@/api/ipma.types';
import {
  degToCompass,
  mergeDailyExtras,
  mergeHourlyExtras,
  normalizeOpenMeteo,
  ecmwfSkyUrl,
  openMeteoUrl,
  type RawSky,
  windClassFromKmh,
  wmoToIpma,
  type RawOpenMeteo,
} from '@/api/openmeteo';

import ecmwf from './fixtures/ecmwf-lisboa.json';
import raw from './fixtures/openmeteo-lisboa.json';

const om = normalizeOpenMeteo(raw as RawOpenMeteo);

describe('conversões', () => {
  test.each([
    [0, 'N'],
    [44, 'NE'],
    [225, 'SW'],
    [350, 'N'],
    [-90, 'W'],
  ])('%i° é %s', (deg, name) => expect(degToCompass(deg)).toBe(name));

  test('códigos WMO para tipos do IPMA', () => {
    expect(wmoToIpma(0)).toBe(1);
    expect(wmoToIpma(63)).toBe(9);
    expect(wmoToIpma(95)).toBe(19);
    expect(wmoToIpma(45)).toBe(17);
    expect(wmoToIpma(1234)).toBeNull();
  });

  test('classe de vento', () => {
    expect([5, 20, 40, 70].map(windClassFromKmh)).toEqual([1, 2, 3, 4]);
  });

  test('o URL pede só o que a app usa, em km/h e hora local', () => {
    const url = openMeteoUrl(38.766, -9.1286);
    expect(url).toContain('latitude=38.766');
    expect(url).toContain('cloud_cover');
    expect(url).toContain('wind_speed_unit=kmh');
    expect(url).toContain('timezone=auto');
  });
});

describe('normalizeOpenMeteo', () => {
  test('horas com os complementos', () => {
    expect(om.hourly).toHaveLength(240);
    expect(om.hourly[0].time.toISOString()).toBe('2026-12-14T00:00:00.000Z');
    expect(om.hourly[50]).toMatchObject({ cloudCover: 100, precipMm: 1.2, windGust: 55, windDirection: 'SW', weatherType: 9 });
  });

  test('dias com data local, chuva total e nuvens médias', () => {
    expect(om.daily.map((d) => d.date).slice(0, 3)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(om.daily[2]).toMatchObject({ precipSum: 28.8, windGustMax: 55, cloudCover: 100, windClass: 2 });
  });

  test('as nuvens e a visibilidade do ECMWF substituem as do pedido principal', () => {
    const withSky = normalizeOpenMeteo(raw as RawOpenMeteo, ecmwf as RawSky);
    expect(withSky.hourly[4]).toMatchObject({ cloudCover: 90, cloudLow: 85, visibility: 600 });
    expect(withSky.hourly[12]).toMatchObject({ cloudCover: 20, visibility: 24000 });
    expect(om.hourly[4]).toMatchObject({ cloudCover: 40, cloudLow: null });
    expect(ecmwfSkyUrl(38.766, -9.1286)).toContain('models=ecmwf_ifs');
  });

  test('a rajada nunca fica abaixo do vento médio', () => {
    const r = JSON.parse(JSON.stringify(raw)) as RawOpenMeteo;
    r.hourly!.wind_gusts_10m![0] = 5;
    r.hourly!.wind_speed_10m![0] = 9;
    expect(normalizeOpenMeteo(r).hourly[0].windGust).toBe(9);
  });

  test('resposta sem horas é erro de formato', () => {
    expect(() => normalizeOpenMeteo({})).toThrow('sem dados horários');
  });
});

describe('juntar ao IPMA', () => {
  const base: HourlyForecast = {
    time: new Date('2026-12-16T00:00:00Z'),
    periodHours: 3,
    temperature: 11,
    feelsLike: 10,
    precipProbability: 90,
    precipIntensity: 2,
    weatherType: 9,
    windSpeed: 20,
    windDirection: 'S',
    humidity: 85,
  };

  test('nas entradas de 3 horas soma os mm e fica com a maior rajada; o IPMA não muda', () => {
    const [h] = mergeHourlyExtras([base], om);
    expect(h.precipMm).toBeCloseTo(3.6);
    expect(h.windGust).toBe(55);
    expect(h.cloudCover).toBe(100);
    expect(h).toMatchObject({ temperature: 11, windDirection: 'S', weatherType: 9 });
  });

  test('sem probabilidade do IPMA (-99), usa a do Open-Meteo', () => {
    const [h] = mergeHourlyExtras([{ ...base, precipProbability: null }], om);
    expect(h.precipProbability).toBe(85);
  });

  test('sem Open-Meteo fica tudo igual', () => {
    expect(mergeHourlyExtras([base], null)).toEqual([base]);
  });

  test('nos dias, o UV do IPMA tem prioridade', () => {
    const day = { date: '2026-12-16', min: 9, max: 13, precipProbability: 90, weatherType: 9, windClass: 2, windDirection: 'S', uvIndex: 1.1 };
    const [d] = mergeDailyExtras([day], om);
    expect(d).toMatchObject({ uvIndex: 1.1, precipSum: 28.8, windGustMax: 55 });
    const [d2] = mergeDailyExtras([{ ...day, uvIndex: null }], om);
    expect(d2.uvIndex).toBe(0.8);
  });
});
