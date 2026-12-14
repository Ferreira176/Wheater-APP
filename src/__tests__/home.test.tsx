import { beforeEach, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import type { ForecastBundle } from '@/api/ipma';
import Home from '@/app/index';
import { SettingsProvider } from '@/state/SettingsContext';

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
    feelsLike: 10 + i,
    precipProbability: i === 2 ? 60 : null,
    precipIntensity: i === 2 ? 1 : null,
    weatherType: 9,
    windSpeed: 9,
    windDirection: 'NE',
    humidity: 80,
  })),
  hourlyAll: [],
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
  openMeteo: false,
  updatedAt: null,
};

beforeEach(() => {
  mockGetForecastBundle.mockReset();
});

const renderHome = () =>
  render(
    <SettingsProvider>
      <Home />
    </SettingsProvider>,
  );

test('o ecrã principal mostra a condição, o aviso e as páginas de detalhe', async () => {
  mockGetForecastBundle.mockResolvedValue(bundle);
  await renderHome();
  expect(await screen.findByText('Lisboa')).toBeTruthy();
  expect(screen.getAllByLabelText('Temperatura 12°').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Chuva')).toHaveLength(2); // condição (tipo 9) e título da página
  expect(screen.getByText('Aviso laranja · Agitação Marítima')).toBeTruthy();
  expect(screen.getAllByText('Temperatura').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Vento').length).toBeGreaterThan(0);
  // Sem Open-Meteo não há página do céu.
  expect(screen.queryByText('Céu')).toBeNull();
  expect(screen.getByText('Avisos')).toBeTruthy();
  expect(screen.getByText('Sol e lua')).toBeTruthy();
  expect(screen.getAllByText('Humidade').length).toBeGreaterThan(0);
  expect(screen.getByText('Nordeste')).toBeTruthy();
  expect(screen.getByText('SEMANA')).toBeTruthy();
});

test('sem ligação mostra uma mensagem para tentar outra vez', async () => {
  mockGetForecastBundle.mockRejectedValue(new Error('sem rede'));
  await renderHome();
  expect(await screen.findByText('Sem ligação ao IPMA.')).toBeTruthy();
});
