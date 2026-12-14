import { describe, expect, test } from '@jest/globals';

import type { Warning } from '@/api/ipma.types';
import { areaName, isActiveAt, warningPeriod, warningStatus } from '@/domain/warnings';

const NOW = new Date('2026-12-14T11:20:00');
const w = (start: string, end: string): Warning => ({
  area: 'LSB',
  type: 'Agitação Marítima',
  level: 'orange',
  start: new Date(start),
  end: new Date(end),
  text: '',
});

describe('avisos', () => {
  test('período em palavras', () => {
    expect(warningPeriod(w('2026-12-14T18:00:00', '2026-12-15T12:00:00'), NOW)).toBe('Hoje 18:00 até amanhã 12:00');
    expect(warningPeriod(w('2026-12-16T00:00:00', '2026-12-16T21:00:00'), NOW)).toBe('Quarta 00:00 até 21:00');
  });

  test('estado', () => {
    expect(warningStatus(w('2026-12-14T09:00:00', '2026-12-14T21:00:00'), NOW)).toBe('Em vigor');
    expect(warningStatus(w('2026-12-14T15:00:00', '2026-12-14T21:00:00'), NOW)).toBe('Daqui a 4 h');
    expect(warningStatus(w('2026-12-16T00:00:00', '2026-12-16T21:00:00'), NOW)).toBe('Começa quarta');
  });

  test('ativo numa hora', () => {
    const a = w('2026-12-14T18:00:00', '2026-12-15T12:00:00');
    expect(isActiveAt(a, new Date('2026-12-14T20:00:00'))).toBe(true);
    expect(isActiveAt(a, NOW)).toBe(false);
  });

  test('nomes das áreas', () => {
    expect(areaName('STB')).toBe('Setúbal');
    expect(areaName('XYZ')).toBe('XYZ');
    expect(areaName(null)).toBeNull();
  });
});
