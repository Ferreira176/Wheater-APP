import { beforeEach, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import type { ForecastBundle } from '@/api/ipma';
import Home from '@/app/index';

const mockGetForecastBundle = jest.fn<(...args: unknown[]) => Promise<ForecastBundle>>();

jest.mock('@/api/ipma', () => ({
  ...jest.requireActual<object>('@/api/ipma'),
  getForecastBundle: (...args: unknown[]) => mockGetForecastBundle(...args),
}));

const bundle: ForecastBundle = {
  location: { id: 1110600, name: 'Lisboa', latitude: 38.766, longitude: -9.1286, warningArea: 'LSB' },
  current: { temperature: 11.8, source: 'forecast', observation: null },
  hourly: [],
  daily: [
    {
      date: '2026-12-14',
      min: 7.3,
      max: 14.8,
      precipProbability: 0,
      weatherType: 2,
      windClass: 1,
      windDirection: 'NE',
      uvIndex: 1.6,
    },
  ],
  warnings: [],
  forecastSource: 'daily',
  updatedAt: null,
};

beforeEach(() => {
  mockGetForecastBundle.mockReset();
});

test('o ecrã principal mostra a temperatura, a condição e o mínimo e máximo', async () => {
  mockGetForecastBundle.mockResolvedValue(bundle);
  await render(<Home />);
  expect(await screen.findByText('Lisboa')).toBeTruthy();
  expect(screen.getByText('12°')).toBeTruthy();
  expect(screen.getByText('Pouco nublado')).toBeTruthy();
  expect(screen.getByText('7°')).toBeTruthy();
  expect(screen.getByText('15°')).toBeTruthy();
  expect(screen.getByText('0%')).toBeTruthy();
});

test('sem ligação mostra uma mensagem para tentar outra vez', async () => {
  mockGetForecastBundle.mockRejectedValue(new Error('sem rede'));
  await render(<Home />);
  expect(await screen.findByText('Sem ligação ao IPMA.')).toBeTruthy();
});
