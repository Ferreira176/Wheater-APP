/**
 * Nascer e pôr do sol aproximados (erro de poucos minutos), só para decidir
 * se se desenha o sol ou a lua. Fórmula simplificada da NOAA.
 */
const RAD = Math.PI / 180;

export function sunTimes(date: Date, latitude: number, longitude: number): { sunrise: Date; sunset: Date } | null {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000);
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  // Equação do tempo (min) e declinação solar (rad)
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const cosH = (Math.cos(90.833 * RAD) - Math.sin(latitude * RAD) * Math.sin(decl)) / (Math.cos(latitude * RAD) * Math.cos(decl));
  if (cosH < -1 || cosH > 1) return null; // dia ou noite polar
  const ha = Math.acos(cosH) / RAD;
  const noonMin = 720 - 4 * longitude - eqTime;
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return {
    sunrise: new Date(midnight + (noonMin - 4 * ha) * 60_000),
    sunset: new Date(midnight + (noonMin + 4 * ha) * 60_000),
  };
}

export function isNight(date: Date, latitude: number, longitude: number): boolean {
  const times = sunTimes(date, latitude, longitude);
  if (!times) return false;
  return date < times.sunrise || date > times.sunset;
}
