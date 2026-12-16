'use no memo';
// O React Compiler transforma os componentes e a biblioteca dos widgets deixa de os
// conseguir ler (o widget fica transparente). Este ficheiro fica de fora do compilador.

import type { WidgetRepresentation } from 'react-native-android-widget';

import { THEMES } from '@/theme/themes';

import type { WidgetData } from './data';
import { renderWidgetByName } from './WeatherWidgets';

/** Widget de um tipo com os dados dados; no tema automático, versões clara e escura. */
export function renderWidget(name: string, data: WidgetData, now = new Date()): WidgetRepresentation {
  const base = { bundle: data.bundle, location: data.location, gps: data.gps, loading: data.loading, now };
  if (data.theme === 'auto') {
    return {
      light: renderWidgetByName(name, { ...base, theme: THEMES.papel }),
      dark: renderWidgetByName(name, { ...base, theme: THEMES['meia-noite'] }),
    };
  }
  return renderWidgetByName(name, { ...base, theme: THEMES[data.theme] ?? THEMES.papel });
}
