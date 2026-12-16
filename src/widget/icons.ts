/**
 * Ícones do tempo em texto SVG, para os widgets (que não usam react-native-svg).
 * Mesmo estilo das ilustrações da app, simplificado: esferas com gradiente
 * radial, luz de cima à esquerda, numa caixa de 100 x 100.
 */
import { moonPhase, moonShadowPath } from '@/domain/astro';
import type { WeatherIcon } from '@/domain/weatherTypes';

type Palette = readonly [string, string, string];

const SUN: Palette = ['#FFE9A8', '#F0AE1E', '#A9670A'];
const LIGHT: Palette = ['#FFFFFF', '#E6E6EA', '#A9A9B2'];
// Nuvens de chuva: cinzento-escuro fixo (não muda com o tema).
const RAIN_GREY: Palette = ['#9EA3AD', '#4B505A', '#1E2128'];
const MOON: Palette = ['#FFFBEA', '#E9E2C6', '#B9B095'];
const DROP = '#4C8DF6';

const volume = (id: string, p: Palette) =>
  `<radialGradient id="${id}v" cx="40%" cy="34%" r="66%" fx="34%" fy="26%"><stop offset="0" stop-color="${p[0]}" stop-opacity="0.7"/><stop offset="0.5" stop-color="${p[1]}" stop-opacity="0"/><stop offset="0.86" stop-color="${p[2]}" stop-opacity="0"/><stop offset="1" stop-color="${p[2]}" stop-opacity="0.45"/></radialGradient>`;

const radial = (id: string, p: Palette) =>
  `<radialGradient id="${id}" cx="38%" cy="30%" r="78%" fx="30%" fy="24%"><stop offset="0" stop-color="${p[0]}"/><stop offset="0.5" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/></radialGradient>`;

/** Cacho de nuvens: esferas sobrepostas com o mesmo gradiente. */
function cloud(id: string, x: number, y: number, s: number): string {
  const balls: [number, number, number][] = [
    [-22, 6, 13],
    [-8, -6, 17],
    [12, -2, 15],
    [24, 8, 11],
    [0, 10, 14],
  ];
  // De trás para a frente, cada esfera opaca com o seu volume.
  return [...balls]
    .sort((a, b) => a[1] - b[1])
    .map(([dx, dy, r]) => {
      const c = `cx="${(x + dx * s).toFixed(1)}" cy="${(y + dy * s).toFixed(1)}" r="${(r * s).toFixed(1)}"`;
      return `<circle ${c} fill="url(#${id})"/><circle ${c} fill="url(#${id}v)"/>`;
    })
    .join('');
}

function sun(x: number, y: number, r: number): string {
  return (
    `<circle cx="${x}" cy="${y}" r="${r * 1.3}" fill="url(#glow)"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sun)"/>` +
    `<ellipse cx="${x - r * 0.38}" cy="${y - r * 0.42}" rx="${r * 0.3}" ry="${r * 0.18}" fill="#fff" opacity="0.55" transform="rotate(-30 ${x - r * 0.38} ${y - r * 0.42})"/>`
  );
}

function moon(x: number, y: number, r: number, date: Date): string {
  const craters: [number, number, number][] = [
    [-0.35, -0.2, 0.22],
    [0.25, -0.38, 0.12],
    [0.3, 0.2, 0.18],
    [-0.15, 0.42, 0.1],
  ];
  const shadow = moonShadowPath(moonPhase(date), x, y, r);
  return (
    `<circle cx="${x}" cy="${y}" r="${r * 1.3}" fill="url(#mglow)"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#moon)"/>` +
    craters
      .map(([dx, dy, rr]) => `<circle cx="${x + dx * r}" cy="${y + dy * r}" r="${rr * r}" fill="#9C9479" opacity="0.35"/>`)
      .join('') +
    (shadow ? `<path d="${shadow}" fill="#24242B" opacity="0.8"/>` : '')
  );
}

const drops = (y: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const x = 34 + i * (32 / Math.max(n - 1, 1));
    // Traços inclinados, como na app.
    return `<path d="M${x + 3} ${y} L${x} ${y + 12}" stroke="${DROP}" stroke-width="3" stroke-linecap="round"/>`;
  }).join('');

const flakes = (y: number) =>
  [36, 50, 64]
    .map((x, i) => `<circle cx="${x}" cy="${y + (i % 2) * 5}" r="3.2" fill="#fff" stroke="#C9D6EA" stroke-width="1"/>`)
    .join('');

/**
 * SVG de um tipo de tempo. As nuvens são sempre brancas, ou cinzento-escuras
 * quando chove; `clay` (cores do tema) já não muda as nuvens.
 */
export function weatherSvg(icon: WeatherIcon, night: boolean, clay: Palette, date = new Date()): string {
  const defs =
    '<defs>' +
    radial('sun', SUN) +
    radial('moon', MOON) +
    radial('light', LIGHT) +
    radial('dark', RAIN_GREY) +
    volume('light', LIGHT) +
    volume('dark', RAIN_GREY) +
    '<radialGradient id="glow"><stop offset="0.6" stop-color="#F0AE1E" stop-opacity="0.25"/><stop offset="1" stop-color="#F0AE1E" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mglow"><stop offset="0.6" stop-color="#FFF6D0" stop-opacity="0.25"/><stop offset="1" stop-color="#FFF6D0" stop-opacity="0"/></radialGradient>' +
    '</defs>';
  const star = (x: number, y: number, r: number) => (night ? moon(x, y, r, date) : sun(x, y, r));
  let body = '';
  switch (icon) {
    case 'clear':
      body = star(50, 50, 30);
      break;
    case 'partly':
      body = star(60, 38, 24) + cloud('light', 44, 64, 1);
      break;
    case 'cloudy':
      body = cloud('light', 58, 40, 0.85) + cloud('light', 44, 60, 1);
      break;
    case 'drizzle':
      body = cloud('dark', 50, 42, 1) + drops(66, 2);
      break;
    case 'rain':
      body = cloud('dark', 50, 40, 1) + drops(64, 3);
      break;
    case 'storm':
      body =
        cloud('dark', 50, 38, 1) +
        '<path d="M52 56 L40 74 L50 74 L44 90 L62 68 L52 68 L58 56 Z" fill="#FFC93C" stroke="#E09A12" stroke-width="1.5" stroke-linejoin="round"/>';
      break;
    case 'snow':
      body = cloud('light', 50, 42, 1) + flakes(70);
      break;
    case 'fog':
      body =
        cloud('light', 50, 40, 0.9) +
        [62, 72, 82].map((y, i) => `<rect x="${22 + i * 6}" y="${y}" width="${56 - i * 6}" height="5" rx="2.5" fill="#B9B9C2"/>`).join('');
      break;
    case 'frost':
      body = star(50, 44, 24) + flakes(80);
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${defs}${body}</svg>`;
}
