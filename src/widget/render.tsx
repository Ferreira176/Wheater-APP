import type { WidgetRepresentation } from 'react-native-android-widget';

import { THEMES } from '@/theme/themes';

import type { WidgetData } from './data';
import { renderWidgetByName } from './WeatherWidgets';

/** Widget de um tipo com os dados dados; no tema automático, versões clara e escura. */
export function renderWidget(name: string, data: WidgetData, now = new Date()): WidgetRepresentation {
  const base = { bundle: data.bundle, location: data.location, gps: data.gps, now };
  if (data.theme === 'auto') {
    return {
      light: renderWidgetByName(name, { ...base, theme: THEMES.papel }),
      dark: renderWidgetByName(name, { ...base, theme: THEMES['meia-noite'] }),
    };
  }
  return renderWidgetByName(name, { ...base, theme: THEMES[data.theme] ?? THEMES.papel });
}
