/**
 * Texto do resumo da manhã. Sem dependências nativas, para poder ser testado.
 */
import { localIsoDate } from '@/api/ipma';
import type { ForecastBundle } from '@/api/ipma.types';
import { phraseForDay } from '@/domain/phrases';
import { LEVEL_NAME } from '@/domain/warnings';
import { weatherType, type WeatherIcon } from '@/domain/weatherTypes';

const EMOJI: Record<WeatherIcon, string> = {
  clear: '☀️',
  partly: '⛅',
  cloudy: '☁️',
  drizzle: '🌦️',
  rain: '🌧️',
  storm: '⛈️',
  snow: '❄️',
  fog: '🌫️',
  frost: '🥶',
};

const WARNING_TYPE: Record<string, string> = {
  Precipitação: 'chuva',
  Vento: 'vento',
  Agitação: 'agitação marítima',
  'Agitação Marítima': 'agitação marítima',
  'Tempo Quente': 'tempo quente',
  'Tempo Frio': 'tempo frio',
  Nevoeiro: 'nevoeiro',
  Neve: 'neve',
  Trovoada: 'trovoada',
};

export interface MorningContent {
  title: string;
  body: string;
}

const deg = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)}°`);

/**
 * Resumo do dia `date` (AAAA-MM-DD): título com o ícone e as temperaturas,
 * corpo com a frase do dia, a chuva, o vento e os avisos.
 */
export function buildMorningContent(bundle: ForecastBundle, date: string): MorningContent | null {
  const index = bundle.daily.findIndex((d) => d.date === date);
  if (index < 0) return null;
  const day = bundle.daily[index];
  const info = weatherType(day.weatherType);
  const emoji = info ? EMOJI[info.icon] : '🌡️';
  const title = `${emoji} ${bundle.location.name} hoje: ${deg(day.min)} a ${deg(day.max)}`;

  const lines: string[] = [];
  const phrase = phraseForDay(bundle, index, new Date(`${date}T00:00:00`), { when: 'Hoje', allHours: true });
  if (phrase) lines.push(phrase);
  else if (info) lines.push(`${info.short}.`);

  const hours = bundle.hourlyAll.filter((h) => localIsoDate(h.time) === date && h.time.getHours() >= 6);
  const details: string[] = [];
  const wet = hours.find((h) => (h.precipProbability ?? 0) >= 50 || (h.precipMm ?? 0) >= 0.3);
  if (wet) details.push(`🌂 Chuva a partir das ${wet.time.getHours()}h`);
  else if ((day.precipProbability ?? 0) >= 30) details.push(`🌂 ${Math.round(day.precipProbability!)}% de hipótese de chuva`);
  const gust = Math.max(day.windGustMax ?? 0, ...hours.map((h) => h.windGust ?? h.windSpeed ?? 0));
  if (gust >= 40) details.push(`💨 Rajadas até ${Math.round(gust)} km/h`);
  if (details.length) lines.push(details.join(' · '));

  const warnings = bundle.warnings.filter((w) => localIsoDate(w.start) <= date && localIsoDate(w.end) >= date);
  if (warnings.length) {
    const order = { red: 3, orange: 2, yellow: 1 } as const;
    const worst = [...warnings].sort((a, b) => order[b.level] - order[a.level])[0];
    const kind = WARNING_TYPE[worst.type] ?? worst.type.toLowerCase();
    lines.push(`⚠️ ${LEVEL_NAME[worst.level]} de ${kind}`);
  }
  return { title, body: lines.join('\n') };
}

/** Próxima ocorrência de hh:mm a partir de `now` (hoje, se ainda não passou; senão amanhã). */
export function nextOccurrence(now: Date, hour: number, minute: number): Date {
  const at = new Date(now);
  at.setHours(hour, minute, 0, 0);
  if (at.getTime() <= now.getTime() + 60_000) at.setDate(at.getDate() + 1);
  return at;
}
