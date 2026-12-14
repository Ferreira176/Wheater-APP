import { describe, expect, test } from '@jest/globals';

import { smoothPath } from '@/components/LineChart';

describe('smoothPath', () => {
  test('passa por todos os pontos', () => {
    const d = smoothPath([
      [0, 10],
      [10, 20],
      [20, 5],
    ]);
    expect(d.startsWith('M 0.0 10.0')).toBe(true);
    expect(d).toContain('10.0 20.0');
    expect(d.endsWith('20.0 5.0')).toBe(true);
  });

  test('num troço plano não cria ondas (pontos de controlo à mesma altura)', () => {
    const d = smoothPath([
      [0, 10],
      [10, 10],
      [20, 10],
    ]);
    const ys = d.match(/-?\d+\.\d/g)!.filter((_, i) => i % 2 === 1).map(Number);
    expect(new Set(ys)).toEqual(new Set([10]));
  });

  test('um ponto só', () => {
    expect(smoothPath([[5, 5]])).toBe('M 5.0 5.0');
  });
});
