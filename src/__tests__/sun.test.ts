import { expect, test } from '@jest/globals';

import { isNight, sunTimes } from '@/domain/sun';

test('nascer e pôr do sol em Lisboa a 14 de dezembro', () => {
  const t = sunTimes(new Date('2026-12-14T12:00:00Z'), 38.766, -9.1286)!;
  // Valores de referência: ~07:46 e ~17:14 (UTC, que em dezembro é a hora de Lisboa)
  expect(Math.abs(t.sunrise.getTime() - Date.UTC(2026, 11, 14, 7, 46))).toBeLessThan(10 * 60_000);
  expect(Math.abs(t.sunset.getTime() - Date.UTC(2026, 11, 14, 17, 14))).toBeLessThan(10 * 60_000);
});

test('isNight', () => {
  expect(isNight(new Date('2026-12-14T21:25:00Z'), 38.766, -9.1286)).toBe(true);
  expect(isNight(new Date('2026-12-14T13:00:00Z'), 38.766, -9.1286)).toBe(false);
});
