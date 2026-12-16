/** Força do vento na escala de Beaufort a partir de km/h. */
const BEAUFORT_LIMITS = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
const BEAUFORT_NAMES = [
  'Calma',
  'Aragem',
  'Brisa leve',
  'Brisa fraca',
  'Brisa moderada',
  'Brisa fresca',
  'Vento forte',
  'Vento muito forte',
  'Ventania',
  'Ventania forte',
  'Tempestade',
  'Tempestade violenta',
  'Furacão',
];

export function beaufort(kmh: number): { force: number; name: string } {
  const force = BEAUFORT_LIMITS.findIndex((limit) => kmh < limit);
  const f = force === -1 ? 12 : force;
  return { force: f, name: BEAUFORT_NAMES[f] };
}

const DIRECTIONS: Record<string, string> = {
  N: 'Norte',
  NE: 'Nordeste',
  E: 'Este',
  SE: 'Sudeste',
  S: 'Sul',
  SW: 'Sudoeste',
  W: 'Oeste',
  NW: 'Noroeste',
};

export function directionName(code: string | null | undefined): string | null {
  if (!code) return null;
  return DIRECTIONS[code.toUpperCase()] ?? code;
}

/** Ponto de orvalho (°C) pela fórmula de Magnus. */
export function dewPoint(temperature: number, humidity: number): number {
  const a = 17.62;
  const b = 243.12;
  const g = Math.log(Math.max(humidity, 1) / 100) + (a * temperature) / (b + temperature);
  return (b * g) / (a - g);
}

export function uvLevel(uv: number): string {
  if (uv < 3) return 'Baixo';
  if (uv < 6) return 'Moderado';
  if (uv < 8) return 'Alto';
  if (uv < 11) return 'Muito alto';
  return 'Extremo';
}

const WIND_CLASSES = ['', 'Fraco', 'Moderado', 'Forte', 'Muito forte'];
export const windClassName = (c: number | null) => (c !== null ? (WIND_CLASSES[c] ?? null) : null);

const RAIN_INTENSITY = ['Sem chuva', 'Fraca', 'Moderada', 'Forte'];
export const rainIntensityName = (c: number | null) => (c !== null ? (RAIN_INTENSITY[c] ?? null) : null);

/**
 * Força da chuva de 0 (chuvisco) a 1 (chuva forte), para a animação das gotas.
 * Usa os mm previstos (Open-Meteo) e, se não houver, a classe de intensidade do IPMA.
 */
export function rainStrength(opts: { mmPerHour?: number | null; intensityClass?: number | null; daySum?: number | null }): number | null {
  const { mmPerHour, intensityClass, daySum } = opts;
  if (mmPerHour != null && mmPerHour > 0) {
    if (mmPerHour < 0.3) return 0.1;
    if (mmPerHour < 1) return 0.3;
    if (mmPerHour < 2.5) return 0.5;
    if (mmPerHour < 6) return 0.75;
    return 1;
  }
  if (intensityClass != null && intensityClass > 0) return [0.2, 0.25, 0.55, 0.9, 1][intensityClass] ?? 0.55;
  if (daySum != null && daySum > 0) {
    if (daySum < 2) return 0.2;
    if (daySum < 8) return 0.45;
    if (daySum < 20) return 0.7;
    return 0.95;
  }
  return null;
}
