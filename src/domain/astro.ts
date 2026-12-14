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

/**
 * Forma da parte escura da lua para uma fase (0 = nova, 0,5 = cheia), ou null
 * perto da lua cheia. No hemisfério norte, a lua crescente é iluminada à direita.
 */
export function moonShadowPath(phase: number, x: number, y: number, r: number): string | null {
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  if (lit > 0.97) return null;
  const top = `${x.toFixed(2)} ${(y - r).toFixed(2)}`;
  const bottom = `${x.toFixed(2)} ${(y + r).toFixed(2)}`;
  if (lit < 0.03) return `M ${top} A ${r} ${r} 0 1 0 ${bottom} A ${r} ${r} 0 1 0 ${top} Z`;
  const waxing = phase < 0.5;
  const crescent = lit < 0.5;
  const tx = Math.max(r * Math.abs(1 - 2 * lit), 0.01).toFixed(2);
  // Lado escuro: à esquerda na crescente, à direita na minguante.
  const outer = waxing ? 0 : 1;
  // O terminador curva para o lado iluminado na fase crescente/minguante fina,
  // e para o lado escuro na gibosa.
  const term = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `M ${top} A ${r} ${r} 0 0 ${outer} ${bottom} A ${tx} ${r} 0 0 ${term} ${top} Z`;
}
