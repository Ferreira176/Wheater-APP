/**
 * Tipos e chave das definições, sem React: usados também pelos widgets e pelas
 * notificações (fora da app), sem criar ciclos de imports.
 */
import type { ThemeId } from '@/theme/themes';

/** Definições da app, guardadas no telemóvel. */
export interface Settings {
  /** 'auto' segue o modo claro/escuro do sistema (Papel ou Meia-noite). */
  theme: ThemeId | 'auto';
  minimal: boolean;
  haptics: boolean;
  /** Notificação da manhã com o resumo do dia. */
  morning: MorningSettings;
}

export interface MorningSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

export const DEFAULT_MORNING: MorningSettings = { enabled: true, hour: 7, minute: 30 };
export const SETTINGS_KEY = 'wheater:settings:v1';
