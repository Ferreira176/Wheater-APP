import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getForecastBundle, type ForecastBundle, type Location } from '@/api/ipma';
import { rescheduleMorning } from '@/notifications/morning';
import { updateWidgets } from '@/widget/sync';

const REFRESH_MS = 10 * 60 * 1000;

type State =
  | { status: 'loading'; data: null; error: null }
  | { status: 'ready'; data: ForecastBundle; error: null }
  | { status: 'error'; data: ForecastBundle | null; error: Error };

/**
 * Carrega a previsão de uma localidade e volta a pedir quando a app regressa
 * ao primeiro plano. A cache de 30 minutos em api/ipma.ts evita pedidos a mais.
 */
export function useForecast(location: Location, options: { syncWidgets?: boolean } = {}) {
  const { syncWidgets = false } = options;
  const [state, setState] = useState<State>({ status: 'loading', data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    // Mudou de localidade: não mostrar os dados da anterior enquanto carrega.
    setState((prev) =>
      prev.data && prev.data.location.id !== location.id ? { status: 'loading', data: null, error: null } : prev,
    );
    try {
      const data = await getForecastBundle(location);
      if (id === requestId.current) {
        setState({ status: 'ready', data, error: null });
        // Os widgets mostram o mesmo lugar que a app: atualizá-los com estes dados.
        if (syncWidgets) {
          updateWidgets().catch(() => {});
          // E reagendar o resumo da manhã com esta previsão.
          rescheduleMorning({ bundle: data, ask: 'once' }).catch(() => {});
        }
      }
    } catch (error) {
      if (id !== requestId.current) return;
      setState((prev) => ({ status: 'error', data: prev.data, error: error as Error }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.id, syncWidgets]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') load();
    });
    // Com a app aberta, voltar a pedir de 10 em 10 minutos (as caches decidem se vai à rede).
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') load();
    }, REFRESH_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [load]);

  return { ...state, refreshing, refresh };
}
