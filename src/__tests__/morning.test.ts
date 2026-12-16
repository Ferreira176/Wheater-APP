import { describe, expect, test } from '@jest/globals';

import type { ForecastBundle } from '@/api/ipma.types';
import { buildMorningContent, nextOccurrence } from '@/notifications/content';

function bundle(partial: Partial<ForecastBundle> = {}): ForecastBundle {
  const hour = (h: number, extra: object = {}) => ({
    time: new Date(2026, 11, 17, h),
    periodHours: 1 as const,
    temperature: 12,
    feelsLike: 11,
    precipProbability: 10,
    precipIntensity: null,
    weatherType: 2,
    windSpeed: 12,
    windDirection: 'N',
    humidity: 70,
    ...extra,
  });
  return {
    location: { id: 1150800, name: 'Seixal', district: 15, latitude: 38.64, longitude: -9.1, kind: 'concelho' },
    current: { temperature: 10, source: 'forecast', observation: null },
    hourly: [],
    hourlyAll: [hour(8), hour(12), hour(15, { precipProbability: 80, weatherType: 9 }), hour(18, { windGust: 55 })],
    daily: [
      { date: '2026-12-17', min: 8.4, max: 15.6, precipProbability: 80, weatherType: 9, windClass: 2, windDirection: 'SW', uvIndex: 2 },
      { date: '2026-12-18', min: 6, max: 13, precipProbability: 0, weatherType: 1, windClass: 1, windDirection: 'N', uvIndex: 2 },
    ],
    warnings: [],
    forecastSource: 'aggregate',
    openMeteo: true,
    ...partial,
  } as unknown as ForecastBundle;
}

describe('resumo da manhã', () => {
  test('título com o ícone, o lugar e as temperaturas; corpo com chuva e vento', () => {
    const c = buildMorningContent(bundle(), '2026-12-17')!;
    expect(c.title).toBe('🌧️ Seixal hoje: 8° a 16°');
    expect(c.body).toContain('Chuva a partir das 15h');
    expect(c.body).toContain('Rajadas até 55 km/h');
    expect(c.body.split('\n')[0].length).toBeGreaterThan(10);
  });

  test('inclui o aviso mais grave', () => {
    const warnings = [
      { area: 'STB', type: 'Vento', level: 'yellow', start: new Date(2026, 11, 17, 6), end: new Date(2026, 11, 17, 18), text: '' },
      { area: 'STB', type: 'Precipitação', level: 'orange', start: new Date(2026, 11, 17, 9), end: new Date(2026, 11, 17, 21), text: '' },
    ];
    const c = buildMorningContent(bundle({ warnings } as Partial<ForecastBundle>), '2026-12-17')!;
    expect(c.body).toContain('⚠️ Aviso laranja de chuva');
  });

  test('dia sem chuva nem vento fica só com a frase', () => {
    const c = buildMorningContent(bundle(), '2026-12-18')!;
    expect(c.title).toBe('☀️ Seixal hoje: 6° a 13°');
    expect(c.body).not.toContain('🌂');
    expect(c.body).not.toContain('💨');
  });

  test('dia fora da previsão', () => {
    expect(buildMorningContent(bundle(), '2027-01-30')).toBeNull();
  });

  test('próxima hora marcada: hoje se ainda não passou, senão amanhã', () => {
    expect(nextOccurrence(new Date(2026, 11, 16, 6, 0), 7, 30)).toEqual(new Date(2026, 11, 16, 7, 30));
    expect(nextOccurrence(new Date(2026, 11, 16, 20, 0), 7, 30)).toEqual(new Date(2026, 11, 17, 7, 30));
  });
});
