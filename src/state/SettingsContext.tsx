import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { THEMES, type Theme, type ThemeId } from '@/theme/themes';
import { rescheduleMorning } from '@/notifications/morning';
import { updateWidgets } from '@/widget/sync';

import { DEFAULT_MORNING, SETTINGS_KEY, type Settings } from './settingsShared';

export { DEFAULT_MORNING, SETTINGS_KEY, type MorningSettings, type Settings } from './settingsShared';

const DEFAULTS: Settings = { theme: 'auto', minimal: false, haptics: true, morning: DEFAULT_MORNING };
const KEY = SETTINGS_KEY;

interface SettingsState {
  settings: Settings;
  theme: Theme;
  update: (patch: Partial<Settings>) => void;
  /** Pequena vibração, se estiver ligada. */
  tick: () => void;
}

const Ctx = createContext<SettingsState | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
        // Temas antigos que já não existem voltam ao automático.
        if (saved.theme !== 'auto' && !THEMES[saved.theme]) saved.theme = 'auto';
        setSettings(saved);
      })
      .catch(() => {});
  }, []);

  const value = useMemo<SettingsState>(() => {
    const id: ThemeId = settings.theme === 'auto' ? (scheme === 'dark' ? 'meia-noite' : 'papel') : settings.theme;
    return {
      settings,
      theme: THEMES[id] ?? THEMES.papel,
      update: (patch) =>
        setSettings((prev) => {
          const next = { ...prev, ...patch };
          AsyncStorage.setItem(KEY, JSON.stringify(next))
            // O tema dos widgets segue o da app.
            .then(() => (patch.theme !== undefined ? updateWidgets() : undefined))
            // Hora ou ligado/desligado mudou: reagendar a notificação da manhã.
            .then(() => (patch.morning !== undefined ? rescheduleMorning({ ask: 'always' }) : undefined))
            .catch(() => {});
          return next;
        }),
      tick: () => {
        if (settings.haptics) Haptics.selectionAsync().catch(() => {});
      },
    };
  }, [settings, scheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings fora do SettingsProvider');
  return ctx;
}

export const useTheme = () => useSettings().theme;
