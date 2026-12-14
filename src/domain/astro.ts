/** Altura do sol (graus acima do horizonte), fórmula simplificada da NOAA. */
export function sunElevation(date: Date, latitude: number, longitude: number): number {
  const RAD = Math.PI / 180;
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000);
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (hour - 12) / 24);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const trueSolarMin = hour * 60 + eqTime + 4 * longitude;
  const ha = (trueSolarMin / 4 - 180) * RAD;
  const lat = latitude * RAD;
  const cosZenith = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / RAD;
}

const SYNODIC = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** Fase da lua de 0 (nova) a 1 (nova outra vez); 0,5 = cheia. */
export function moonPhase(date: Date): number {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86_400_000;
  return (((days / SYNODIC) % 1) + 1) % 1;
}

export function moonPhaseName(phase: number): string {
  const names = [
    'Lua nova',
    'Lua crescente',
    'Quarto crescente',
    'Crescente gibosa',
    'Lua cheia',
    'Minguante gibosa',
    'Quarto minguante',
    'Lua minguante',
  ];
  return names[Math.round(phase * 8) % 8];
}
