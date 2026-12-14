import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { moonPhase } from '@/domain/astro';
import type { WeatherIcon } from '@/domain/weatherTypes';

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

const SUN: Palette = ['#FFB199', '#F0362A', '#9E120B'];
const MOON: Palette = ['#FFFEF8', '#E6E0CB', '#A39B82'];
const LIGHT: Palette = ['#FFFFFF', '#E9EAEF', '#AEB1BC'];
const DROP: Palette = ['#E3EEFF', '#4C8DF6', '#1A47B0'];
const DEFAULT_CLAY: Palette = ['#8A8A90', '#2E2E33', '#0A0A0C'];

interface Ball {
  x: number;
  y: number;
  r: number;
}

// Nuvem em cacho (as maiores primeiro, para os brilhos irem para elas).
const CLOUD: Ball[] = [
  { x: 104, y: 74, r: 33 },
  { x: 138, y: 90, r: 26 },
  { x: 70, y: 82, r: 26 },
  { x: 98, y: 104, r: 23 },
  { x: 128, y: 110, r: 18 },
  { x: 46, y: 104, r: 15 },
  { x: 162, y: 110, r: 13 },
  { x: 70, y: 110, r: 17 },
];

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
        cloud: { balls: cloud(-6, 12, 0.92), tone: 'clay' },
        extra: null,
      };
    case 'drizzle':
      return { star: null, cloud: { balls: cloud(0, -14, 0.9), tone: 'clay' }, extra: 'drizzle' };
    case 'rain':
      return { star: null, cloud: { balls: cloud(0, -18, 0.9), tone: 'clay' }, extra: 'drops' };
    case 'storm':
      return { star: null, cloud: { balls: cloud(0, -20, 0.9), tone: 'clay' }, extra: 'bolt' };
    case 'snow':
      return { star: null, cloud: { balls: cloud(0, -18, 0.9), tone: 'light' }, extra: 'snow' };
    case 'fog':
      return { star: { x: 120, y: 54, r: 32 }, cloud: null, extra: 'fog' };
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

const dropPath = (x: number, y: number, s: number) =>
  `M ${x} ${y - s * 1.7} C ${x + s * 0.25} ${y - s} ${x + s} ${y - s * 0.35} ${x + s} ${y + s * 0.25} A ${s} ${s} 0 1 1 ${x - s} ${y + s * 0.25} C ${x - s} ${y - s * 0.35} ${x - s * 0.25} ${y - s} ${x} ${y - s * 1.7} Z`;

function bbox(balls: Ball[]) {
  const minX = Math.min(...balls.map((b) => b.x - b.r));
  const maxX = Math.max(...balls.map((b) => b.x + b.r));
  const minY = Math.min(...balls.map((b) => b.y - b.r));
  const maxY = Math.max(...balls.map((b) => b.y + b.r));
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}

// Crateras da lua: [dx, dy, raio] em frações do raio da lua.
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
}

export function WeatherIllustration({ icon, night = false, size = 220, animated = false, clay = DEFAULT_CLAY, date }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${uid}${name}`;
  const sc = scene(icon);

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
    const pal = c.tone === 'light' ? LIGHT : clay;
    const b = bbox(c.balls);
    const gid = id(`c${key}`);
    return (
      <G key={key}>
        <Defs>
          {/* Um gradiente para o cacho inteiro: as esferas parecem uma peça só */}
          <RadialGradient
            id={gid}
            gradientUnits="userSpaceOnUse"
            cx={b.minX + b.w * 0.32}
            cy={b.minY + b.h * 0.18}
            r={Math.max(b.w, b.h) * 0.95}
            fx={b.minX + b.w * 0.28}
            fy={b.minY + b.h * 0.1}
          >
            <Stop offset="0" stopColor={pal[0]} />
            <Stop offset="0.5" stopColor={pal[1]} />
            <Stop offset="1" stopColor={pal[2]} />
          </RadialGradient>
          <LinearGradient id={`${gid}ao`} gradientUnits="userSpaceOnUse" x1="0" y1={b.minY + b.h * 0.45} x2="0" y2={b.maxY}>
            <Stop offset="0" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={c.tone === 'light' ? 0.22 : 0.4} />
          </LinearGradient>
          <RadialGradient id={`${gid}hl`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={c.tone === 'light' ? 0.9 : 0.45} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {c.balls.map((ball, i) => (
          <Ellipse key={`b${i}`} cx={ball.x} cy={ball.y} rx={ball.r} ry={ball.r} fill={`url(#${gid})`} />
        ))}
        {/* Sombra em baixo (oclusão ambiente) */}
        {c.balls.map((ball, i) => (
          <Ellipse key={`o${i}`} cx={ball.x} cy={ball.y} rx={ball.r} ry={ball.r} fill={`url(#${gid}ao)`} />
        ))}
        {/* Brilhos especulares nas três esferas maiores */}
        {c.balls.slice(0, 3).map((ball, i) => (
          <Ellipse
            key={`h${i}`}
            cx={ball.x - ball.r * 0.35}
            cy={ball.y - ball.r * 0.42}
            rx={ball.r * 0.38}
            ry={ball.r * 0.24}
            fill={`url(#${gid}hl)`}
          />
        ))}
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
            <RadialGradient id={id('snow')} cx="35%" cy="30%" r="75%">
              <Stop offset="0" stopColor={LIGHT[0]} />
              <Stop offset="0.55" stopColor={LIGHT[1]} />
              <Stop offset="1" stopColor={LIGHT[2]} />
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

          {sc.extra === 'drops' || sc.extra === 'drizzle'
            ? (sc.extra === 'drops' ? DROPS : DROPS.slice(0, 3)).map((d, i) => {
                const s = sc.extra === 'drops' ? 6.5 : 4.5;
                return (
                  <G key={i}>
                    <Path d={dropPath(d.x, d.y, s)} fill={`url(#${id('drop')})`} />
                    <Ellipse cx={d.x - s * 0.35} cy={d.y - s * 0.1} rx={s * 0.22} ry={s * 0.45} fill="#FFFFFF" opacity={0.7} />
                  </G>
                );
              })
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

          {sc.extra === 'fog'
            ? [
                { x: 28, y: 80, w: 124 },
                { x: 58, y: 98, w: 118 },
                { x: 20, y: 116, w: 108 },
                { x: 66, y: 134, w: 96 },
              ].map((f, i) => (
                <G key={i}>
                  <Rect x={f.x} y={f.y} width={f.w} height={13} rx={6.5} fill={`url(#${id('fog')})`} />
                  <Rect x={f.x + 8} y={f.y + 2.5} width={f.w * 0.35} height={3} rx={1.5} fill="#FFFFFF" opacity={0.8} />
                </G>
              ))
            : null}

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
    </View>
  );
}
