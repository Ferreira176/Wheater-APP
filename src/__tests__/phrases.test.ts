import { describe, expect, test } from '@jest/globals';

import type { DailyForecast } from '@/api/ipma.types';
import { dayPhrase } from '@/domain/phrases';

const day = (over: Partial<DailyForecast>): DailyForecast => ({
  date: '2026-12-14',
  min: 7,
  max: 14,
  precipProbability: 0,
  weatherType: 2,
  windClass: 1,
  windDirection: 'NE',
  uvIndex: null,
  ...over,
});

const MORNING = new Date('2026-12-14T09:00:00');

describe('dayPhrase', () => {
  test('fresco sem chuva', () => {
    expect(dayPhrase([day({ max: 14 })], MORNING)).toBe('Hoje vai estar fresco, leva um casaco.');
  });

  test('chuva provável acrescenta o guarda-chuva', () => {
    expect(dayPhrase([day({ max: 16, precipProbability: 88, weatherType: 9 })], MORNING)).toBe(
      'Hoje vai estar ameno. Leva guarda-chuva.',
    );
  });

  test('nevoeiro', () => {
    expect(dayPhrase([day({ max: 12, weatherType: 17 })], MORNING)).toBe(
      'Hoje vai estar fresco, leva um casaco. Atenção ao nevoeiro na estrada.',
    );
  });

  test('à noite fala de amanhã', () => {
    const night = new Date('2026-12-14T21:00:00');
    expect(dayPhrase([day({}), day({ date: '2026-12-15', max: 25 })], night)).toBe('Amanhã vai estar agradável.');
  });

  test('sem dados não inventa frase', () => {
    expect(dayPhrase([], MORNING)).toBeNull();
    expect(dayPhrase([day({ max: null })], MORNING)).toBeNull();
  });
});
