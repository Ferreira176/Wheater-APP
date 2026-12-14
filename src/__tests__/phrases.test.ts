import { describe, expect, test } from '@jest/globals';

import type { DailyForecast, HourlyForecast } from '@/api/ipma.types';
import { buildPhrase, candidates, type PhraseInput } from '@/domain/phrases';

const day = (over: Partial<DailyForecast> = {}): DailyForecast => ({
  date: '2026-12-14',
  min: 8,
  max: 17,
  precipProbability: 0,
  weatherType: 3,
  windClass: 1,
  windDirection: 'NE',
  uvIndex: 1,
  ...over,
});

const hour = (h: number, over: Partial<HourlyForecast> = {}): HourlyForecast => ({
  time: new Date(2026, 11, 14, h),
  periodHours: 1,
  temperature: 14,
  feelsLike: 13,
  precipProbability: 0,
  precipIntensity: null,
  weatherType: 3,
  windSpeed: 10,
  windDirection: 'N',
  humidity: 70,
  ...over,
});

const input = (over: Partial<PhraseInput> = {}): PhraseInput => ({
  day: day(),
  hours: [],
  warnings: [],
  when: 'Hoje',
  seed: 0,
  ...over,
});

const keys = (i: PhraseInput) => candidates(i).map((c) => c.key);

describe('frases', () => {
  test('chuva à tarde diz a hora e manda levar guarda-chuva', () => {
    const p = buildPhrase(input({ hours: [hour(10), hour(15, { precipProbability: 80 })] }))!;
    expect(p).toMatch(/15h/);
    expect(p).toMatch(/[Gg]uarda-chuva/);
  });

  test('amanhã mais frio avisa para levar casaco', () => {
    const i = input({ day: day({ max: 17 }), next: day({ date: '2026-12-15', max: 11 }) });
    expect(keys(i)).toContain('amanha-frio');
    expect(buildPhrase(i)).toMatch(/[Aa]manhã.*(frio|arrefece)/);
  });

  test('frase de amanhã compara com hoje', () => {
    const i = input({ when: 'Amanhã', day: day({ max: 10 }), prev: day({ max: 16 }) });
    expect(buildPhrase(i)).toMatch(/frio|arrefece/);
  });

  test('frio, calor, vento e nevoeiro geram frases diferentes', () => {
    expect(keys(input({ day: day({ max: 8 }) }))).toContain('frio');
    expect(keys(input({ day: day({ max: 33 }) }))).toContain('calor-forte');
    expect(keys(input({ hours: [hour(12, { windSpeed: 55 })] }))).toContain('vento');
    expect(keys(input({ day: day({ weatherType: 17 }) }))).toContain('nevoeiro');
  });

  test('o mesmo tempo dá frases diferentes em dias diferentes', () => {
    const seen = new Set([0, 1, 2, 3, 4, 5].map((seed) => buildPhrase(input({ seed }))));
    expect(seen.size).toBeGreaterThan(1);
  });

  test('aviso laranja tem prioridade', () => {
    const p = buildPhrase(
      input({
        warnings: [{ area: 'LSB', type: 'Vento', level: 'orange', start: new Date(), end: new Date(), text: '' }],
      }),
    )!;
    expect(p.startsWith('Aviso laranja de vento') || p.startsWith('Há aviso laranja de vento')).toBe(true);
  });
});
