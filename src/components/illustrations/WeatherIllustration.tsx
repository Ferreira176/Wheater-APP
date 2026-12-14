import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { WeatherIcon } from '@/domain/weatherTypes';

/**
 * Ilustrações "3D" desenhadas em SVG: cada elemento é uma esfera com gradiente
 * radial (brilho em cima à esquerda, sombra em baixo à direita), o que dá o
 * aspeto de plasticina sem precisar de imagens. Mudam com o tipo de tempo e
 * com o dia/noite.
 */

type Palette = readonly [highlight: string, base: string, shade: string];

const BASE_PALETTES = {
  sun: ['#FF9A7A', '#F0362A', '#A9140D'],
  moon: ['#FFFDF4', '#E7E1CB', '#A9A189'],
  light: ['#FFFFFF', '#E6E7EC', '#B4B6C0'],
  drop: ['#CFE2FF', '#4C8DF6', '#1B4FBF'],
  ice: ['#FFFFFF', '#CFE6FA', '#8DB6DA'],
} as const satisfies Record<string, Palette>;

const DEFAULT_CLAY: Palette = ['#76767C', '#2B2B30', '#0B0B0D'];

type PaletteName = keyof typeof BASE_PALETTES | 'dark';

interface Ball {
  x: number;
  y: number;
  r: number;
  p: PaletteName;
}

// Nuvem em cacho: posições pensadas para uma caixa de 200 x 160.
const CLOUD: Omit<Ball, 'p'>[] = [
  { x: 78, y: 70, r: 22 },
  { x: 104, y: 76, r: 32 },
  { x: 62, y: 94, r: 22 },
  { x: 138, y: 92, r: 26 },
  { x: 100, y: 102, r: 22 },
  { x: 42, y: 108, r: 12 },
  { x: 164, y: 110, r: 12 },
];

function cloud(p: PaletteName, dx = 0, dy = 0, scale = 1): Ball[] {
  return CLOUD.map((b) => ({ x: 100 + (b.x - 100) * scale + dx, y: 90 + (b.y - 90) * scale + dy, r: b.r * scale, p }));
}

function scene(icon: WeatherIcon, night: boolean): { balls: Ball[]; extras: 'drops' | 'drizzle' | 'bolt' | 'snow' | 'fog' | null } {
  const star: PaletteName = night ? 'moon' : 'sun';
  switch (icon) {
    case 'clear':
      return {
        balls: [
          { x: 100, y: 80, r: 50, p: star },
          { x: 158, y: 38, r: 5, p: star },
          { x: 40, y: 118, r: 4, p: night ? 'moon' : 'dark' },
        ],
        extras: null,
      };
    case 'partly':
      return { balls: [{ x: 118, y: 62, r: 42, p: star }, ...cloud('light', -18, 18, 0.72)], extras: null };
    case 'cloudy':
      return { balls: [{ x: 112, y: 66, r: 40, p: star }, ...cloud('dark', -4, 8, 0.95)], extras: null };
    case 'drizzle':
      return { balls: cloud('dark', 0, -14, 0.9), extras: 'drizzle' };
    case 'rain':
      return { balls: cloud('dark', 0, -18, 0.9), extras: 'drops' };
    case 'storm':
      return { balls: cloud('dark', 0, -18, 0.9), extras: 'bolt' };
    case 'snow':
      return { balls: cloud('light', 0, -18, 0.9), extras: 'snow' };
    case 'fog':
      return { balls: [{ x: 118, y: 58, r: 30, p: star }], extras: 'fog' };
    case 'frost':
      return {
        balls: [
          { x: 100, y: 74, r: 42, p: star },
          { x: 52, y: 120, r: 9, p: 'ice' },
          { x: 150, y: 116, r: 12, p: 'ice' },
          { x: 120, y: 130, r: 6, p: 'ice' },
        ],
        extras: null,
      };
  }
}

const DROPS = [
  { x: 70, y: 124 },
  { x: 96, y: 138 },
  { x: 122, y: 122 },
  { x: 146, y: 136 },
  { x: 58, y: 146 },
];

function Drop({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  // Gota: ponta em cima, bojo em baixo
  const s = size;
  return (
    <Path
      d={`M ${x} ${y - s * 1.6} C ${x + s * 0.2} ${y - s * 0.9} ${x + s} ${y - s * 0.3} ${x + s} ${y + s * 0.25} A ${s} ${s} 0 1 1 ${x - s} ${y + s * 0.25} C ${x - s} ${y - s * 0.3} ${x - s * 0.2} ${y - s * 0.9} ${x} ${y - s * 1.6} Z`}
      fill={fill}
    />
  );
}

interface Props {
  /** Cores das esferas escuras (vêm do tema). */
  clay?: Palette;
  icon: WeatherIcon;
  night?: boolean;
  size?: number;
  /** Flutuação lenta, só para a ilustração grande. */
  animated?: boolean;
}

export function WeatherIllustration({ icon, night = false, size = 220, animated = false, clay = DEFAULT_CLAY }: Props) {
  const PALETTES: Record<PaletteName, Palette> = { ...BASE_PALETTES, dark: clay };
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { balls, extras } = scene(icon, night);
  const used = new Set<PaletteName>([...balls.map((b) => b.p), ...(extras === 'drops' || extras === 'drizzle' ? (['drop'] as const) : []), ...(extras === 'snow' ? (['light'] as const) : [])]);
  const gid = (p: string) => `${uid}${p}`;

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

  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Sombra no "chão": fica parada enquanto a ilustração flutua */}
      <Svg width={size} height={height} viewBox="0 0 200 160" style={{ position: 'absolute' }}>
        <Ellipse cx={100} cy={154} rx={56} ry={4} fill="#000" opacity={0.08} />
      </Svg>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={height} viewBox="0 0 200 160">
          <Defs>
            {[...used].map((p) => {
              const [hi, base, shade] = PALETTES[p];
              return (
                <RadialGradient key={p} id={gid(p)} cx="38%" cy="32%" r="72%" fx="32%" fy="26%">
                  <Stop offset="0" stopColor={hi} />
                  <Stop offset="0.45" stopColor={base} />
                  <Stop offset="1" stopColor={shade} />
                </RadialGradient>
              );
            })}
            <LinearGradient id={gid('fog')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#F2F2F4" />
              <Stop offset="1" stopColor="#A9AAB2" />
            </LinearGradient>
          </Defs>

          {balls.map((b, i) => (
            <Ellipse key={i} cx={b.x} cy={b.y} rx={b.r} ry={b.r} fill={`url(#${gid(b.p)})`} />
          ))}

          {extras === 'drops' &&
            DROPS.map((d, i) => <Drop key={i} x={d.x} y={d.y} size={6} fill={`url(#${gid('drop')})`} />)}
          {extras === 'drizzle' &&
            DROPS.slice(0, 3).map((d, i) => <Drop key={i} x={d.x + 6} y={d.y} size={4} fill={`url(#${gid('drop')})`} />)}
          {extras === 'bolt' && (
            <G>
              <Path d="M 108 104 L 86 136 L 102 136 L 94 158 L 124 122 L 107 122 L 116 104 Z" fill="#FFC531" />
              <Path d="M 108 104 L 86 136 L 102 136 L 104 132 L 93 132 Z" fill="#FFE08A" />
            </G>
          )}
          {extras === 'snow' &&
            DROPS.map((d, i) => (
              <Ellipse key={i} cx={d.x} cy={d.y} rx={5} ry={5} fill={`url(#${gid('light')})`} />
            ))}
          {extras === 'fog' &&
            [
              { x: 30, y: 84, w: 120 },
              { x: 58, y: 102, w: 116 },
              { x: 22, y: 120, w: 104 },
              { x: 70, y: 138, w: 90 },
            ].map((f, i) => <Rect key={i} x={f.x} y={f.y} width={f.w} height={12} rx={6} fill={`url(#${gid('fog')})`} />)}
        </Svg>
      </Animated.View>
    </View>
  );
}
