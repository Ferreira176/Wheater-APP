import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { THEMES, type Theme, type ThemeId } from '@/theme/themes';
import { updateWidgets } from '@/widget/sync';

/** Definições da app, guardadas no telemóvel. */
export interface Settings {
  /** 'auto' segue o modo claro/escuro do sistema (Papel ou Meia-noite). */
  theme: ThemeId | 'auto';
  minimal: boolean;
  haptics: boolean;
}

const DEFAULTS: Settings = { theme: 'auto', minimal: false, haptics: true };
export const SETTINGS_KEY = 'wheater:settings:v1';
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
      .then((raw) => raw && setSettings({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) }))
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
