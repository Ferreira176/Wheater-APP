import type { DailyForecast } from '@/api/ipma.types';

import { weatherType } from './weatherTypes';

/**
 * Frase simples sobre o dia, gerada por regras a partir da máxima, da chuva e
 * do tipo de tempo. No máximo duas frases curtas.
 *
 * Depois das 20h fala-se de amanhã, porque é isso que interessa a essa hora.
 */
export function dayPhrase(days: DailyForecast[], now: Date): string | null {
  const useTomorrow = now.getHours() >= 20 && days.length > 1;
  const day = useTomorrow ? days[1] : days[0];
  if (!day) return null;
  const when = useTomorrow ? 'Amanhã' : 'Hoje';

  const parts: string[] = [];
  if (day.max !== null) parts.push(`${when} ${temperaturePhrase(day.max)}`);

  const rain = day.precipProbability ?? 0;
  const icon = weatherType(day.weatherType)?.icon;
  if (rain >= 60 || icon === 'storm') {
    parts.push(icon === 'storm' ? 'Há trovoada prevista, leva guarda-chuva.' : 'Leva guarda-chuva.');
  } else if (rain >= 30) {
    parts.push('Pode chover, convém levar guarda-chuva.');
  } else if (icon === 'fog') {
    parts.push('Atenção ao nevoeiro na estrada.');
  } else if (icon === 'frost') {
    parts.push('Cuidado com a geada de manhã.');
  }

  if (parts.length === 0) return null;
  return parts.join(' ');
}

export function temperaturePhrase(max: number): string {
  if (max < 8) return 'vai estar frio, agasalha-te bem.';
  if (max < 15) return 'vai estar fresco, leva um casaco.';
  if (max < 21) return 'vai estar ameno.';
  if (max < 28) return 'vai estar agradável.';
  if (max < 33) return 'vai estar calor, bebe água.';
  return 'vai estar muito calor, evita o sol das horas centrais.';
}
