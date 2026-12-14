import { beforeEach, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import type { ForecastBundle } from '@/api/ipma';
import Home from '@/app/index';

const mockGetForecastBundle = jest.fn<(...args: unknown[]) => Promise<ForecastBundle>>();

jest.mock('@/state/LocationContext', () => ({
  useActiveLocation: () => ({
    location: { id: 1110600, name: 'Lisboa', latitude: 38.766, longitude: -9.1286, warningArea: 'LSB' },
    mode: 'gps',
    gpsStatus: 'ready',
  }),
}));

jest.mock('@/api/ipma', () => ({
  ...jest.requireActual<object>('@/api/ipma'),
  getForecastBundle: (...args: unknown[]) => mockGetForecastBundle(...args),
}));

const bundle: ForecastBundle = {
  location: { id: 1110600, name: 'Lisboa', latitude: 38.766, longitude: -9.1286, warningArea: 'LSB' },
  current: { temperature: 11.8, source: 'forecast', observation: null },
  hourly: [0, 1, 2].map((i) => ({
    time: new Date(Date.now() + i * 3600 * 1000),
    periodHours: 1 as const,
    temperature: 11 + i,
    feelsLike: null,
    precipProbability: i === 2 ? 40 : null,
    weatherType: 9,
    windSpeed: null,
    windDirection: null,
    humidity: null,
  })),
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
    {
      date: '2026-12-15',
      min: 6.8,
      max: 13.5,
      precipProbability: 0,
      weatherType: 1,
      windClass: 1,
      windDirection: 'NE',
      uvIndex: 1.7,
    },
  ],
  warnings: [
    {
      area: 'LSB',
      type: 'Agitação Marítima',
      level: 'orange',
      start: new Date('2026-12-14T18:00:00'),
      end: new Date('2026-12-15T12:00:00'),
      text: '',
    },
  ],
  forecastSource: 'daily',
  updatedAt: null,
};

beforeEach(() => {
  mockGetForecastBundle.mockReset();
});

test('o ecrã principal mostra temperatura, condição, horas, dias e aviso', async () => {
  mockGetForecastBundle.mockResolvedValue(bundle);
  await render(<Home />);
  expect(await screen.findByText('Lisboa')).toBeTruthy();
  expect(screen.getByLabelText('Temperatura atual 12°')).toBeTruthy();
  expect(screen.getByText('Chuva')).toBeTruthy();
  expect(screen.getByText('Próximas 24 horas')).toBeTruthy();
  expect(screen.getByText('Agora')).toBeTruthy();
  expect(screen.getByText('40%')).toBeTruthy();
  expect(screen.getByText('Próximos 2 dias')).toBeTruthy();
  expect(screen.getByText('Hoje')).toBeTruthy();
  expect(screen.getByText('Amanhã')).toBeTruthy();
  expect(screen.getByText('Aviso laranja · Agitação Marítima')).toBeTruthy();
});

test('sem ligação mostra uma mensagem para tentar outra vez', async () => {
  mockGetForecastBundle.mockRejectedValue(new Error('sem rede'));
  await render(<Home />);
  expect(await screen.findByText('Sem ligação ao IPMA.')).toBeTruthy();
});
