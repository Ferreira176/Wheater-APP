/**
 * Códigos de tempo do IPMA (weather-type-classe.json) reduzidos a um texto
 * curto e a uma família de ícone. As descrições oficiais são longas
 * ("Céu com períodos de muito nublado"); para o ecrã principal queremos
 * duas ou três palavras.
 */

export type WeatherIcon = 'clear' | 'partly' | 'cloudy' | 'drizzle' | 'rain' | 'storm' | 'snow' | 'fog' | 'frost';

interface WeatherTypeInfo {
  short: string;
  icon: WeatherIcon;
}

const TYPES: Record<number, WeatherTypeInfo> = {
  1: { short: 'Céu limpo', icon: 'clear' },
  2: { short: 'Pouco nublado', icon: 'partly' },
  3: { short: 'Parcialmente nublado', icon: 'partly' },
  4: { short: 'Muito nublado', icon: 'cloudy' },
  5: { short: 'Nuvens altas', icon: 'partly' },
  6: { short: 'Aguaceiros', icon: 'rain' },
  7: { short: 'Aguaceiros fracos', icon: 'drizzle' },
  8: { short: 'Aguaceiros fortes', icon: 'rain' },
  9: { short: 'Chuva', icon: 'rain' },
  10: { short: 'Chuva fraca', icon: 'drizzle' },
  11: { short: 'Chuva forte', icon: 'rain' },
  12: { short: 'Períodos de chuva', icon: 'rain' },
  13: { short: 'Chuva fraca', icon: 'drizzle' },
  14: { short: 'Chuva forte', icon: 'rain' },
  15: { short: 'Chuvisco', icon: 'drizzle' },
  16: { short: 'Neblina', icon: 'fog' },
  17: { short: 'Nevoeiro', icon: 'fog' },
  18: { short: 'Neve', icon: 'snow' },
  19: { short: 'Trovoada', icon: 'storm' },
  20: { short: 'Aguaceiros e trovoada', icon: 'storm' },
  21: { short: 'Granizo', icon: 'storm' },
  22: { short: 'Geada', icon: 'frost' },
  23: { short: 'Chuva e trovoada', icon: 'storm' },
  24: { short: 'Nuvens de convecção', icon: 'cloudy' },
  25: { short: 'Muito nublado', icon: 'cloudy' },
  26: { short: 'Nevoeiro', icon: 'fog' },
  27: { short: 'Nublado', icon: 'cloudy' },
  28: { short: 'Aguaceiros de neve', icon: 'snow' },
  29: { short: 'Chuva e neve', icon: 'snow' },
  30: { short: 'Chuva e neve', icon: 'snow' },
};

export function weatherType(id: number | null | undefined): WeatherTypeInfo | null {
  return id != null ? (TYPES[id] ?? null) : null;
}

export function isRainy(id: number | null | undefined): boolean {
  const icon = weatherType(id)?.icon;
  return icon === 'rain' || icon === 'drizzle' || icon === 'storm';
}
