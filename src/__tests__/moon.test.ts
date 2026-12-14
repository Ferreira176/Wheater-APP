import { expect, test } from '@jest/globals';

import { moonShadowPath } from '@/components/illustrations/WeatherIllustration';

test('sombra da lua: nenhuma na cheia, disco inteiro na nova, forma fechada nas outras fases', () => {
  expect(moonShadowPath(0.5, 100, 50, 20)).toBeNull();
  expect(moonShadowPath(0, 100, 50, 20)).toBe('M 100.00 30.00 A 20 20 0 1 0 100.00 70.00 A 20 20 0 1 0 100.00 30.00 Z');
  // Quarto crescente: escuro à esquerda, terminador reto (raio ~0).
  expect(moonShadowPath(0.25, 100, 50, 20)).toMatch(/^M 100.00 30.00 A 20 20 0 0 0 100.00 70.00 A 0.01 20 0 0 [01] 100.00 30.00 Z$/);
  // Quarto minguante: escuro à direita.
  expect(moonShadowPath(0.75, 100, 50, 20)).toContain('A 20 20 0 0 1 100.00 70.00');
});
