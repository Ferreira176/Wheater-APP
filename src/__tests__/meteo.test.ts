import { expect, test } from '@jest/globals';

import { moonPhase, moonPhaseName, sunElevation } from '@/domain/astro';
import { beaufort, dewPoint, directionName } from '@/domain/meteo';

test('beaufort', () => {
  expect(beaufort(0).force).toBe(0);
  expect(beaufort(9)).toEqual({ force: 2, name: 'Brisa leve' });
  expect(beaufort(130).force).toBe(12);
});

test('directionName', () => {
  expect(directionName('NE')).toBe('Nordeste');
  expect(directionName(null)).toBeNull();
});

test('dewPoint perto de valores de referência', () => {
  expect(dewPoint(10, 95)).toBeCloseTo(9.2, 0);
  expect(dewPoint(25, 50)).toBeCloseTo(13.9, 0);
});

test('sunElevation em Lisboa a 14 de dezembro', () => {
  // Ao meio-dia solar (~12:30 UTC) o sol está a ~28° em dezembro; à meia-noite está abaixo do horizonte.
  expect(sunElevation(new Date('2026-12-14T12:30:00Z'), 38.77, -9.13)).toBeGreaterThan(25);
  expect(sunElevation(new Date('2026-12-14T00:00:00Z'), 38.77, -9.13)).toBeLessThan(0);
});

test('moonPhase: lua cheia de 24 de dezembro de 2026', () => {
  expect(moonPhaseName(moonPhase(new Date('2026-12-24T12:00:00Z')))).toBe('Lua cheia');
});
