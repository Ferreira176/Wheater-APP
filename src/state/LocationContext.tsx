import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ExpoLocation from 'expo-location';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getLocations, LISBOA, nearest, type Location } from '@/api/ipma';

/**
 * Localidade ativa. Por omissão segue o GPS do telemóvel (localidade IPMA mais
 * próxima); o utilizador pode fixar uma localidade no ecrã de localidades.
 * A escolha fica guardada entre aberturas da app.
 */

export type LocationMode = { kind: 'gps' } | { kind: 'fixed'; location: Location };
export type GpsStatus = 'locating' | 'ready' | 'denied' | 'error';

interface LocationState {
  location: Location;
  mode: LocationMode['kind'];
  gpsStatus: GpsStatus;
  /** Distância do telemóvel à localidade IPMA escolhida pelo GPS, em km. */
  gpsDistanceKm: number | null;
  locations: Location[];
  /** Lugares guardados pelo utilizador. */
  saved: Location[];
  followGps: () => void;
  choose: (location: Location) => void;
  toggleSaved: (location: Location) => void;
}

export const STORAGE_KEY = 'wheater:location-mode:v1';
export const SAVED_KEY = 'wheater:saved-places:v1';
/** Último concelho encontrado pelo GPS: os widgets usam-no (não pedem GPS em segundo plano). */
export const LAST_GPS_KEY = 'wheater:last-gps-location:v1';
const Ctx = createContext<LocationState | null>(null);

async function findNearest(): Promise<{ location: Location; distanceKm: number } | 'denied'> {
  const { granted } = await ExpoLocation.requestForegroundPermissionsAsync();
  if (!granted) return 'denied';
  const position =
    (await ExpoLocation.getLastKnownPositionAsync({ maxAge: 15 * 60 * 1000 })) ??
    (await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced }));
  const list = await getLocations().catch(() => [LISBOA]);
  const [best] = nearest(list, position.coords.latitude, position.coords.longitude);
  return { location: best, distanceKm: best.distanceKm };
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<LocationMode | null>(null);
  const [gpsLocation, setGpsLocation] = useState<Location | null>(null);
  const [gpsDistanceKm, setGpsDistanceKm] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('locating');
  const [locations, setLocations] = useState<Location[]>([]);
  const [saved, setSaved] = useState<Location[]>([]);

  // Restaurar a escolha guardada
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setMode(raw ? (JSON.parse(raw) as LocationMode) : { kind: 'gps' }))
      .catch(() => setMode({ kind: 'gps' }));
    AsyncStorage.getItem(SAVED_KEY)
      .then((raw) => raw && setSaved(JSON.parse(raw) as Location[]))
      .catch(() => {});
    // Mostrar logo o último lugar do GPS enquanto se procura a posição atual.
    AsyncStorage.getItem(LAST_GPS_KEY)
      .then((raw) => raw && setGpsLocation((prev) => prev ?? (JSON.parse(raw) as Location)))
      .catch(() => {});
    getLocations().then(setLocations).catch(() => setLocations([LISBOA]));
  }, []);

  // Incrementa para voltar a pedir a posição sem mudar de modo.
  const [locateRequest, setLocateRequest] = useState(0);

  useEffect(() => {
    if (mode?.kind !== 'gps') return;
    let cancelled = false;
    findNearest()
      .then((result) => {
        if (cancelled) return;
        if (result === 'denied') {
          setGpsStatus('denied');
          return;
        }
        setGpsLocation((prev) => (prev?.id === result.location.id ? prev : result.location));
        AsyncStorage.setItem(LAST_GPS_KEY, JSON.stringify(result.location)).catch(() => {});
        setGpsDistanceKm(result.distanceKm);
        setGpsStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setGpsStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [mode, locateRequest]);

  const persist = (next: LocationMode) => {
    setMode(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const value = useMemo<LocationState>(() => {
    const location = mode?.kind === 'fixed' ? mode.location : (gpsLocation ?? LISBOA);
    return {
      location,
      mode: mode?.kind ?? 'gps',
      gpsStatus,
      gpsDistanceKm: mode?.kind === 'gps' ? gpsDistanceKm : null,
      locations,
      followGps: () => {
        setGpsStatus('locating');
        persist({ kind: 'gps' });
        setLocateRequest((n) => n + 1);
      },
      saved,
      choose: (loc) => persist({ kind: 'fixed', location: loc }),
      toggleSaved: (loc) =>
        setSaved((prev) => {
          const next = prev.some((p) => p.id === loc.id) ? prev.filter((p) => p.id !== loc.id) : [...prev, loc];
          AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next)).catch(() => {});
          return next;
        }),
    };
  }, [mode, gpsLocation, gpsStatus, gpsDistanceKm, locations, saved]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useActiveLocation(): LocationState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useActiveLocation fora do LocationProvider');
  return ctx;
}
