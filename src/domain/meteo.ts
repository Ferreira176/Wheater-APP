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
