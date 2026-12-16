import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { moonPhase, moonShadowPath } from '@/domain/astro';
import type { WeatherIcon } from '@/domain/weatherTypes';

export { moonShadowPath };

/**
 * Ilustrações "3D" do tempo em SVG, numa caixa de 200 x 160.
 *
 * Para parecerem objetos de plasticina:
 * - cada nuvem é um cacho de esferas pintado com UM gradiente para o cacho
 *   inteiro (luz em cima à esquerda), para as esferas parecerem fundidas;
 * - por cima vai uma camada de sombra na parte de baixo (oclusão) e brilhos
 *   especulares suaves nas esferas maiores;
 * - a lua tem crateras e a sombra da fase real;
 * - gotas e raio têm volume (brilho e face lateral mais escura).
 */

type Palette = readonly [highlight: string, base: string, shade: string];

// Amarelo torrado (dourado/mostarda), com sombra cor de caramelo.
const SUN: Palette = ['#FFE9A8', '#F0AE1E', '#A9670A'];
const MOON: Palette = ['#FFFEF8', '#E6E0CB', '#A39B82'];
const LIGHT: Palette = ['#FFFEFA', '#F2F4FA', '#B7C4E0'];
const DROP: Palette = ['#E3EEFF', '#4C8DF6', '#1A47B0'];
const DEFAULT_CLAY: Palette = ['#8A8A90', '#2E2E33', '#0A0A0C'];
// Nuvens de chuva: sempre cinzento-escuro, seja qual for o tema.
const RAIN_GREY: Palette = ['#A9AFBB', '#6E7584', '#3A404C'];

interface Ball {
  x: number;
  y: number;
  r: number;
}

// Nuvem em cacho (as maiores primeiro, para os brilhos irem para elas).
const CLOUD: Ball[] = [
  { x: 104, y: 72, r: 34 },
  { x: 72, y: 86, r: 25 },
  { x: 138, y: 88, r: 24 },
  { x: 110, y: 110, r: 23 },
  { x: 80, y: 110, r: 22 },
  { x: 140, y: 110, r: 20 },
  { x: 53, y: 108, r: 18 },
  { x: 163, y: 106, r: 15 },
]

function cloud(dx = 0, dy = 0, scale = 1): Ball[] {
  return CLOUD.map((b) => ({ x: 100 + (b.x - 100) * scale + dx, y: 90 + (b.y - 90) * scale + dy, r: b.r * scale }));
}

type Extra = 'drops' | 'drizzle' | 'bolt' | 'snow' | 'fog' | 'frost' | 'sparkles' | null;
type CloudSpec = { balls: Ball[]; tone: 'light' | 'clay' };

interface Scene {
  star: { x: number; y: number; r: number } | null;
  cloud: CloudSpec | null;
  back?: CloudSpec | null;
  extra: Extra;
  /** Trovoada: além do raio, também chove. */
  rain?: boolean;
}

function scene(icon: WeatherIcon): Scene {
  switch (icon) {
    case 'clear':
      return { star: { x: 100, y: 78, r: 52 }, cloud: null, extra: 'sparkles' };
    case 'partly':
      return { star: { x: 122, y: 58, r: 42 }, cloud: { balls: cloud(-16, 20, 0.74), tone: 'light' }, extra: null };
    case 'cloudy':
      return {
        star: { x: 126, y: 56, r: 34 },
        back: { balls: cloud(28, -10, 0.6), tone: 'light' },
        cloud: { balls: cloud(-6, 12, 0.92), tone: 'light' },
        extra: null,
      };
    case 'drizzle':
      return { star: null, cloud: { balls: cloud(0, -14, 0.9), tone: 'clay' }, extra: 'drizzle' };
    case 'rain':
      return { star: null, cloud: { balls: cloud(0, -18, 0.9), tone: 'clay' }, extra: 'drops' };
    case 'storm':
      return { star: null, cloud: { balls: cloud(0, -20, 0.9), tone: 'clay' }, extra: 'bolt', rain: true };
    case 'snow':
      return { star: null, cloud: { balls: cloud(0, -18, 0.9), tone: 'light' }, extra: 'snow' };
    case 'fog':
      return { star: { x: 112, y: 64, r: 36 }, cloud: null, extra: 'fog' };
    case 'frost':
      return { star: { x: 100, y: 70, r: 42 }, cloud: null, extra: 'frost' };
  }
}

const DROPS = [
  { x: 72, y: 128 },
  { x: 100, y: 142 },
  { x: 126, y: 126 },
  { x: 150, y: 140 },
  { x: 56, y: 148 },
];

function bbox(balls: Ball[]) {
  const minX = Math.min(...balls.map((b) => b.x - b.r));
  const maxX = Math.max(...balls.map((b) => b.x + b.r));
  const minY = Math.min(...balls.map((b) => b.y - b.r));
  const maxY = Math.max(...balls.map((b) => b.y + b.r));
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}

// Crateras da lua: [dx, dy, raio] em frações do raio da lua.
const CRATERS = [
  [-0.35, -0.2, 0.22],
  [0.25, -0.38, 0.12],
  [0.3, 0.2, 0.18],
  [-0.15, 0.42, 0.1],
  [-0.5, 0.25, 0.08],
  [0.05, 0.02, 0.07],
  [0.55, -0.05, 0.07],
] as const;

interface Props {
  /** Cores das nuvens escuras (vêm do tema). */
  clay?: Palette;
  icon: WeatherIcon;
  night?: boolean;
  size?: number;
  /** Flutuação lenta, só para a ilustração grande. */
  animated?: boolean;
  /** Data para a fase da lua (por omissão, agora). */
  date?: Date;
  /** Força da chuva, de 0 (chuvisco) a 1 (chuva forte): número, tamanho e velocidade das gotas. */
  rainIntensity?: number | null;
}

export function WeatherIllustration({ icon, night = false, size = 220, animated = false, clay = DEFAULT_CLAY, date, rainIntensity }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${uid}${name}`;
  const sc = scene(icon);
  const rainy = sc.extra === 'drops' || sc.extra === 'drizzle' || !!sc.rain;
  const intensity = clamp01(rainIntensity ?? (sc.extra === 'drizzle' ? 0.2 : sc.rain ? 0.75 : 0.55));

  const [float] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animated, float]);
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const height = (size * 160) / 200;

  const phase = moonPhase(date ?? new Date());

  const renderCloud = (c: CloudSpec, key: string) => {
    const pal = c.tone === 'light' ? LIGHT : RAIN_GREY;
    const light = c.tone === 'light';
    const b = bbox(c.balls);
    const gid = id(`c${key}`);
    const big = c.balls[0];
    return (
      <G key={key}>
        <Defs>
          {/* Cor do cacho inteiro: clara em cima, azulada em baixo (luz suave, sem brilhos) */}
          <LinearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1={b.minY} x2="0" y2={b.maxY}>
            <Stop offset="0" stopColor={pal[0]} />
            <Stop offset="0.55" stopColor={pal[1]} />
            <Stop offset="1" stopColor={pal[2]} />
          </LinearGradient>
          {/* Volume de cada gomo: centro mais claro e bordo levemente azulado/lilás */}
          <RadialGradient id={`${gid}vol`} cx="42%" cy="36%" r="64%" fx="38%" fy="30%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={light ? 0.6 : 0.28} />
            <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="0.82" stopColor={light ? '#A9B4DA' : '#262B35'} stopOpacity={0} />
            <Stop offset="1" stopColor={light ? '#A9B4DA' : '#262B35'} stopOpacity={light ? 0.32 : 0.4} />
          </RadialGradient>
          {/* Reflexo quente e difuso no topo (como luz do sol num material fosco) */}
          <RadialGradient id={`${gid}warm`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={light ? '#FFF6DE' : '#D9DCE3'} stopOpacity={light ? 0.45 : 0.2} />
            <Stop offset="1" stopColor={light ? '#FFF6DE' : '#D9DCE3'} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* Gomo a gomo, de trás (em cima) para a frente (em baixo). */}
        {[...c.balls]
          .map((ball, i) => ({ ball, i }))
          .sort((p, q) => p.ball.y + p.ball.r * 0.3 - (q.ball.y + q.ball.r * 0.3))
          .map(({ ball, i }) => (
            <G key={`b${i}`}>
              <Ellipse cx={ball.x} cy={ball.y} rx={ball.r} ry={ball.r} fill={`url(#${gid})`} />
              <Ellipse cx={ball.x} cy={ball.y} rx={ball.r} ry={ball.r} fill={`url(#${gid}vol)`} />
            </G>
          ))}
        <Ellipse cx={big.x - big.r * 0.2} cy={big.y - big.r * 0.35} rx={big.r * 0.75} ry={big.r * 0.5} fill={`url(#${gid}warm)`} />
      </G>
    );
  };


  const renderStar = (s: { x: number; y: number; r: number }) => {
    const pal = night ? MOON : SUN;
    // Fase: 0 nova, 0,5 cheia. A sombra cobre a lua toda na lua nova e sai de lado até à cheia.
    // Parte escura da lua desenhada como forma fechada (sem recortes, que no
    // telemóvel nem sempre funcionam): meio círculo do lado escuro + o terminador.
    const shadowPath = moonShadowPath(phase, s.x, s.y, s.r);
    return (
      <G>
        <Defs>
          <RadialGradient id={id('star')} cx="36%" cy="30%" r="75%" fx="30%" fy="22%">
            <Stop offset="0" stopColor={pal[0]} />
            <Stop offset="0.5" stopColor={pal[1]} />
            <Stop offset="1" stopColor={pal[2]} />
          </RadialGradient>
          <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
            <Stop offset="0.6" stopColor={pal[1]} stopOpacity={night ? 0.18 : 0.25} />
            <Stop offset="1" stopColor={pal[1]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={id('spec')} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={id('crater')} cx="60%" cy="62%" r="60%">
            <Stop offset="0" stopColor="#8F8770" stopOpacity={0.55} />
            <Stop offset="0.75" stopColor="#B7AF96" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.5} />
          </RadialGradient>
          <RadialGradient id={id('shadow')} cx="50%" cy="45%" r="55%">
            <Stop offset="0" stopColor="#2A2A30" stopOpacity={0.9} />
            <Stop offset="1" stopColor="#101014" stopOpacity={0.95} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={s.x} cy={s.y} rx={s.r * 1.35} ry={s.r * 1.35} fill={`url(#${id('glow')})`} />
        <Ellipse cx={s.x} cy={s.y} rx={s.r} ry={s.r} fill={`url(#${id('star')})`} />
        {night ? (
          <G>
            {CRATERS.map(([dx, dy, rr], i) => (
              <G key={i}>
                <Ellipse cx={s.x + dx * s.r} cy={s.y + dy * s.r} rx={rr * s.r} ry={rr * s.r * 0.9} fill={`url(#${id('crater')})`} />
                {/* bordo iluminado da cratera, em baixo à direita */}
                <Path
                  d={`M ${s.x + (dx - rr * 0.7) * s.r} ${s.y + (dy + rr * 0.55) * s.r} A ${rr * s.r} ${rr * s.r * 0.9} 0 0 0 ${s.x + (dx + rr * 0.85) * s.r} ${s.y + (dy - rr * 0.2) * s.r}`}
                  stroke="#FFFFFF"
                  strokeOpacity={0.55}
                  strokeWidth={Math.max(1, rr * s.r * 0.18)}
                  fill="none"
                  strokeLinecap="round"
                />
              </G>
            ))}
            {shadowPath ? <Path d={shadowPath} fill={`url(#${id('shadow')})`} /> : null}
          </G>
        ) : null}
        <Ellipse
          cx={s.x - s.r * 0.38}
          cy={s.y - s.r * 0.42}
          rx={s.r * 0.32}
          ry={s.r * 0.2}
          fill={`url(#${id('spec')})`}
          transform={`rotate(-30 ${s.x - s.r * 0.38} ${s.y - s.r * 0.42})`}
        />
      </G>
    );
  };

  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Sombra no "chão": fica parada enquanto a ilustração flutua */}
      <Svg width={size} height={height} viewBox="0 0 200 160" style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id={id('floor')} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#000" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={100} cy={154} rx={64} ry={6} fill={`url(#${id('floor')})`} />
      </Svg>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={height} viewBox="0 0 200 160">
          <Defs>
            <RadialGradient id={id('drop')} cx="35%" cy="40%" r="70%">
              <Stop offset="0" stopColor={DROP[0]} />
              <Stop offset="0.5" stopColor={DROP[1]} />
              <Stop offset="1" stopColor={DROP[2]} />
            </RadialGradient>
            <LinearGradient id={id('streak')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={DROP[0]} stopOpacity={0} />
              <Stop offset="0.55" stopColor={DROP[1]} stopOpacity={0.85} />
              <Stop offset="1" stopColor={DROP[1]} />
            </LinearGradient>
            <RadialGradient id={id('snow')} cx="35%" cy="30%" r="75%">
              <Stop offset="0" stopColor={LIGHT[0]} />
              <Stop offset="0.55" stopColor={LIGHT[1]} />
              <Stop offset="1" stopColor={LIGHT[2]} />
            </RadialGradient>
            <RadialGradient id={id('haze')} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={night ? 0.25 : 0.55} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={id('fog')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FAFAFC" />
              <Stop offset="0.5" stopColor="#D9DAE0" />
              <Stop offset="1" stopColor="#9C9EA8" />
            </LinearGradient>
            <LinearGradient id={id('bolt')} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFF0A8" />
              <Stop offset="0.5" stopColor="#FFC531" />
              <Stop offset="1" stopColor="#E09400" />
            </LinearGradient>
          </Defs>

          {sc.star ? renderStar(sc.star) : null}
          {sc.back ? renderCloud(sc.back, 'back') : null}
          {sc.cloud ? renderCloud(sc.cloud, 'front') : null}

          {sc.extra === 'sparkles' ? (
            <>
              <Ellipse cx={162} cy={36} rx={5} ry={5} fill={night ? MOON[1] : SUN[1]} />
              <Ellipse cx={38} cy={120} rx={3.5} ry={3.5} fill={night ? MOON[1] : clay[1]} />
              <Ellipse cx={44} cy={44} rx={2.5} ry={2.5} fill={night ? MOON[1] : clay[0]} />
            </>
          ) : null}

          {rainy && !animated
            ? rainDrops(intensity, !!sc.rain).map((d, i) => (
                <Path
                  key={i}
                  d={streakPath(d.x - d.phase * 18 * SLANT, d.y + d.phase * 18, streakLength(d.s))}
                  stroke={`url(#${id('streak')})`}
                  strokeWidth={streakWidth(d.s)}
                  strokeLinecap="round"
                  opacity={0.9}
                />
              ))
            : null}

          {sc.extra === 'bolt' ? (
            <G>
              {/* face lateral mais escura, para dar espessura */}
              <Path d="M 111 102 L 89 136 L 105 136 L 97 160 L 128 122 L 111 122 L 120 102 Z" fill="#B87800" />
              <Path d="M 108 100 L 86 134 L 102 134 L 94 158 L 125 120 L 108 120 L 117 100 Z" fill={`url(#${id('bolt')})`} />
              <Path d="M 108 100 L 86 134 L 92 134 L 110 104 Z" fill="#FFFFFF" opacity={0.45} />
            </G>
          ) : null}

          {sc.extra === 'snow'
            ? DROPS.map((d, i) => (
                <G key={i}>
                  <Ellipse cx={d.x} cy={d.y} rx={6} ry={6} fill={`url(#${id('snow')})`} />
                  <Ellipse cx={d.x - 2} cy={d.y - 2.2} rx={1.8} ry={1.2} fill="#FFFFFF" />
                </G>
              ))
            : null}

          {sc.extra === 'fog' ? (
            <G>
              {/* Névoa difusa por cima do sol, para parecer meio escondido */}
              <Ellipse cx={104} cy={86} rx={84} ry={30} fill={`url(#${id('haze')})`} />
              {FOG_BANDS.map((band, i) => (
                <G key={i} opacity={band.opacity}>
                  <Defs>
                    <LinearGradient
                      id={id(`fogb${i}`)}
                      gradientUnits="userSpaceOnUse"
                      x1="0"
                      y1={band.y - 14}
                      x2="0"
                      y2={band.y + 10}
                    >
                      <Stop offset="0" stopColor={LIGHT[0]} />
                      <Stop offset="0.6" stopColor={LIGHT[1]} />
                      <Stop offset="1" stopColor={LIGHT[2]} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={band.x} y={band.y - 6} width={band.w} height={16} rx={8} fill={`url(#${id(`fogb${i}`)})`} />
                  {band.bumps.map(([dx, r], j) => (
                    <Ellipse key={j} cx={band.x + dx} cy={band.y} rx={r * 1.3} ry={r} fill={`url(#${id(`fogb${i}`)})`} />
                  ))}
                </G>
              ))}
            </G>
          ) : null}

          {sc.extra === 'frost'
            ? [
                { x: 50, y: 122, r: 11 },
                { x: 150, y: 118, r: 14 },
                { x: 120, y: 136, r: 7 },
              ].map((c, i) => (
                <G key={i}>
                  {[0, 60, 120].map((a) => (
                    <Rect
                      key={a}
                      x={c.x - 1.6}
                      y={c.y - c.r}
                      width={3.2}
                      height={c.r * 2}
                      rx={1.6}
                      fill="#BFDDF7"
                      transform={`rotate(${a} ${c.x} ${c.y})`}
                    />
                  ))}
                  <Ellipse cx={c.x} cy={c.y} rx={2.6} ry={2.6} fill="#FFFFFF" />
                </G>
              ))
            : null}
        </Svg>
      </Animated.View>
      {rainy && animated ? <FallingDrops size={size} intensity={intensity} storm={!!sc.rain} /> : null}
    </View>
  );
}

/** Faixas de névoa: posição, largura, opacidade e "gomos" [dx, raio] em cima. */
const FOG_BANDS: { x: number; y: number; w: number; opacity: number; bumps: [number, number][] }[] = [
  { x: 40, y: 86, w: 112, opacity: 0.85, bumps: [[18, 9], [44, 12], [72, 10], [96, 8]] },
  { x: 58, y: 114, w: 116, opacity: 0.92, bumps: [[16, 8], [40, 11], [68, 13], [96, 9]] },
  { x: 28, y: 136, w: 118, opacity: 1, bumps: [[18, 10], [46, 12], [76, 10], [100, 8]] },
];

/** Inclinação dos traços de chuva (deslocamento em x por cada unidade em y). */
const SLANT = 0.22;
const streakLength = (s: number) => s * 3.6;
const streakWidth = (s: number) => 1.8 + s * 0.3;
/** Traço que acaba em (x, y), com o comprimento `len`, inclinado. */
const streakPath = (x: number, y: number, len: number) => `M ${x + len * SLANT} ${y - len} L ${x} ${y}`;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Número pseudo-aleatório estável (mesmas gotas em cada render). */
function rand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface RainDrop {
  x: number;
  y: number;
  /** Tamanho (raio). */
  s: number;
  /** Desfasamento no ciclo, 0 a 1. */
  phase: number;
}

/**
 * Gotas debaixo da nuvem. Chuvisco: poucas, pequenas e lentas.
 * Chuva forte: muitas, maiores e rápidas.
 */
function rainDrops(intensity: number, storm = false): RainDrop[] {
  const n = Math.round(4 + intensity * 16);
  const s = 3.2 + intensity * 2.6;
  const drops = Array.from({ length: n }, (_, i) => ({
    x: 52 + ((i + rand(i, 1) * 0.8) / n) * 100,
    y: 116 + rand(i, 2) * 10,
    s: s * (0.8 + rand(i, 3) * 0.35),
    phase: (i * 0.618 + rand(i, 4) * 0.3) % 1,
  }));
  // Trovoada: deixar o raio à vista.
  return storm ? drops.filter((d) => d.x < 82 || d.x > 132) : drops;
}

/**
 * Valor de uma animação em ciclo, desfasado: devolve inputRange/outputRange para
 * `master` (0→1, linear) que dão f((master + phase) mod 1), com f definida por pontos.
 */
function shifted(points: [number, number][], phase: number) {
  const at = (p: number) => {
    for (let k = 1; k < points.length; k++) {
      const [p0, v0] = points[k - 1];
      const [p1, v1] = points[k];
      if (p <= p1) return v0 + ((v1 - v0) * (p - p0)) / (p1 - p0 || 1);
    }
    return points[points.length - 1][1];
  };
  const cut = 1 - phase;
  const inputs = new Set<number>([0, 1]);
  for (const [p] of points) inputs.add((p - phase + 1) % 1);
  const input: number[] = [];
  const output: number[] = [];
  for (const m of [...inputs].sort((x, y) => x - y)) {
    if (Math.abs(m - cut) < 1e-6 && m > 0 && m < 1) {
      // Fim do ciclo desta gota: salta do último valor para o primeiro.
      input.push(m - 1e-4, m);
      output.push(at(1), at(0));
      continue;
    }
    input.push(m);
    output.push(at((m + phase) % 1));
  }
  return { inputRange: input, outputRange: output };
}

/**
 * Gotas a cair por baixo da nuvem. Um só relógio (linear, em ciclo) move todas as
 * gotas, cada uma desfasada; corre no thread nativo, por isso fica fluido.
 */
function FallingDrops({ size, intensity, storm }: { size: number; intensity: number; storm: boolean }) {
  const k = size / 200;
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const drops = rainDrops(intensity, storm);
  const fall = (22 + intensity * 14) * k;
  // Chuvisco: 1,6 s por queda; chuva forte: 0,55 s.
  const duration = Math.round(1600 - intensity * 1050);
  const [master] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          master.setValue(0.5);
          return;
        }
        master.setValue(0);
        loop = Animated.loop(Animated.timing(master, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [master, duration]);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: (size * 160) / 200 }}>
      {drops.map((d, i) => {
        const len = streakLength(d.s) * k;
        const sw = streakWidth(d.s) * k;
        // Caixa do traço (com margem para as pontas redondas).
        const w = len * SLANT + sw * 2;
        const h = len + sw * 2;
        const translateY = master.interpolate(
          shifted(
            [
              [0, -10 * k],
              [1, fall],
            ],
            d.phase,
          ),
        );
        const translateX = master.interpolate(
          shifted(
            [
              [0, 10 * k * SLANT],
              [1, -fall * SLANT],
            ],
            d.phase,
          ),
        );
        const opacity = master.interpolate(
          shifted(
            [
              [0, 0],
              [0.15, 1],
              [0.75, 1],
              [1, 0],
            ],
            d.phase,
          ),
        );
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: d.x * k - sw,
              top: d.y * k - len - sw,
              width: w,
              height: h,
              opacity,
              transform: [{ translateX }, { translateY }],
            }}
          >
            <Svg width={w} height={h}>
              <Defs>
                <LinearGradient id={`${gid}s${i}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={DROP[0]} stopOpacity={0.1} />
                  <Stop offset="0.6" stopColor={DROP[1]} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={DROP[1]} />
                </LinearGradient>
              </Defs>
              <Path
                d={`M ${sw + len * SLANT} ${sw} L ${sw} ${sw + len}`}
                stroke={`url(#${gid}s${i})`}
                strokeWidth={sw}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}
