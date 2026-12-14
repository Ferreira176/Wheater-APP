import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { ForecastBundle, Location } from '@/api/ipma';
import Places from '@/app/places';
import { SettingsProvider } from '@/state/SettingsContext';

const SEIXAL: Location = { id: 1151000, name: 'Seixal', latitude: 38.64, longitude: -9.1, warningArea: 'STB' };
const PORTO: Location = { id: 1131200, name: 'Porto', latitude: 41.15, longitude: -8.61, warningArea: 'PTO' };

const mockToggle = jest.fn();
const mockGetForecastBundle = jest.fn<(location: Location) => Promise<ForecastBundle>>();

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

jest.mock('@/state/LocationContext', () => ({
  useActiveLocation: () => ({
    location: SEIXAL,
    mode: 'gps',
    gpsStatus: 'ready',
    gpsDistanceKm: 2,
    locations: [SEIXAL, PORTO],
    saved: [PORTO],
    followGps: jest.fn(),
    choose: jest.fn(),
    toggleSaved: (l: Location) => mockToggle(l),
  }),
}));

jest.mock('@/api/ipma', () => ({
  ...jest.requireActual<object>('@/api/ipma'),
  getForecastBundle: (l: Location) => mockGetForecastBundle(l),
}));

const bundleFor = (location: Location): ForecastBundle => ({
  location,
  current: { temperature: 14.2, source: 'forecast', observation: null },
  hourly: [],
  hourlyAll: [],
  daily: [{ date: '2026-12-14', min: 9, max: 16, precipProbability: 0, weatherType: 2, windClass: 1, windDirection: 'N', uvIndex: 2 }],
  warnings: [],
  forecastSource: 'daily',
  openMeteo: false,
  updatedAt: null,
});

beforeEach(() => {
  mockToggle.mockReset();
  mockGetForecastBundle.mockReset();
  mockGetForecastBundle.mockImplementation(async (l) => bundleFor(l));
});

const renderPlaces = () =>
  render(
    <SettingsProvider>
      <Places />
    </SettingsProvider>,
  );

test('os lugares guardados aparecem com o tempo e dá para guardar a localização atual', async () => {
  await renderPlaces();
  expect(await screen.findByText('14°')).toBeTruthy();
  expect(screen.getByText('Porto')).toBeTruthy();
  expect(screen.getByText('Pouco nublado')).toBeTruthy();
  expect(screen.getByText('+ Adicionar lugar')).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Guardar Seixal'));
  expect(mockToggle).toHaveBeenCalledWith(SEIXAL);
});

test('na pesquisa, + guarda o concelho', async () => {
  await renderPlaces();
  await fireEvent.changeText(screen.getByPlaceholderText('Procurar concelho para guardar'), 'seix');
  const els = await screen.findAllByLabelText('Guardar Seixal');
  expect(els).toHaveLength(1);
  await fireEvent.press(els[0]);
  expect(mockToggle).toHaveBeenCalledWith(SEIXAL);
});
