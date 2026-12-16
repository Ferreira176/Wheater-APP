/**
 * Dados para os widgets. Correm fora da app (em segundo plano), por isso leem
 * as escolhas guardadas em vez dos contextos de React.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getForecastBundle, LISBOA, type ForecastBundle, type Location } from '@/api/ipma';
import { LAST_GPS_KEY, STORAGE_KEY, type LocationMode } from '@/state/LocationContext';
import { SETTINGS_KEY, type Settings } from '@/state/SettingsContext';

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Lugar que a app está a mostrar: o fixo escolhido ou o último do GPS. */
export async function widgetLocation(): Promise<{ location: Location; gps: boolean }> {
  const mode = await readJson<LocationMode>(STORAGE_KEY);
  if (mode?.kind === 'fixed') return { location: mode.location, gps: false };
  return { location: (await readJson<Location>(LAST_GPS_KEY)) ?? LISBOA, gps: true };
}

export async function widgetTheme(): Promise<Settings['theme']> {
  return (await readJson<Settings>(SETTINGS_KEY))?.theme ?? 'auto';
}

export interface WidgetData {
  bundle: ForecastBundle | null;
  location: Location;
  gps: boolean;
  theme: Settings['theme'];
  /** Ainda à espera da previsão (mostra "A carregar…" em vez de "Sem dados"). */
  loading?: boolean;
}

/** Previsão para o widget; se falhar, `bundle` fica null e o widget mostra só o lugar. */
export async function loadWidgetData(): Promise<WidgetData> {
  const [{ location, gps }, theme] = await Promise.all([widgetLocation(), widgetTheme()]);
  const bundle = await getForecastBundle(location).catch(() => null);
  return { bundle, location, gps, theme };
}
