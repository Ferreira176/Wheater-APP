import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Objetos "3D" para as páginas de detalhe (guarda-chuva, manga de vento, gota).
 * Mesma técnica das ilustrações do tempo: gradientes que simulam luz vinda de
 * cima à esquerda, numa caixa de 200 x 160.
 */

type Palette = readonly [string, string, string];

// Cores foscas fixas (como as nuvens): suaves, sem brilhos de plástico.
const UMBRELLA: Palette = ['#D4E3FF', '#7AA3EE', '#4269B8'];
const POLE: Palette = ['#EEF0F5', '#B4BAC8', '#7A8191'];
const WATER: Palette = ['#DDEBFF', '#7FAAF2', '#4A76C9'];

export function Floating({ size, children }: { size: number; children: ReactNode }) {
  const [float] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const height = (size * 160) / 200;
  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={height} viewBox="0 0 200 160" style={{ position: 'absolute' }}>
        <Ellipse cx={100} cy={154} rx={56} ry={4} fill="#000" opacity={0.08} />
      </Svg>
      <Animated.View style={{ transform: [{ translateY }] }}>{children}</Animated.View>
    </View>
  );
}

function useGid() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (name: string) => `${uid}${name}`;
}

function Radial({ id, palette }: { id: string; palette: Palette }) {
  return (
    <RadialGradient id={id} cx="38%" cy="30%" r="78%" fx="30%" fy="24%">
      <Stop offset="0" stopColor={palette[0]} />
      <Stop offset="0.5" stopColor={palette[1]} />
      <Stop offset="1" stopColor={palette[2]} />
    </RadialGradient>
  );
}

export function Umbrella({ size = 220 }: { clay?: Palette; size?: number }) {
  const g = useGid();
  const clay = UMBRELLA;
  // Copa dividida em gomos (de cima até ao bordo), cada um com a sua luz:
  // os da esquerda mais claros, os da direita mais escuros.
  const tip = { x: 100, y: 22 };
  const edge = [
    { x: 26, y: 80 },
    { x: 58, y: 88 },
    { x: 100, y: 92 },
    { x: 142, y: 88 },
    { x: 174, y: 80 },
  ];
  const ctrl = [
    { x: 36, y: 34 },
    { x: 66, y: 30 },
    { x: 100, y: 28 },
    { x: 134, y: 30 },
    { x: 164, y: 34 },
  ];
  const gores = [0, 1, 2, 3].map((i) => {
    const a = edge[i];
    const b = edge[i + 1];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 9 }; // bordo recortado entre varetas
    return `M ${tip.x} ${tip.y} Q ${ctrl[i].x} ${ctrl[i].y} ${a.x} ${a.y} Q ${mid.x} ${mid.y} ${b.x} ${b.y} Q ${ctrl[i + 1].x} ${ctrl[i + 1].y} ${tip.x} ${tip.y} Z`;
  });
  const light = [0.95, 0.75, 0.45, 0.2];
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <RadialGradient id={g('canopy')} gradientUnits="userSpaceOnUse" cx={70} cy={34} r={140} fx={62} fy={28}>
            <Stop offset="0" stopColor={clay[0]} />
            <Stop offset="0.45" stopColor={clay[1]} />
            <Stop offset="1" stopColor={clay[2]} />
          </RadialGradient>
          <LinearGradient id={g('rod')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={POLE[2]} />
            <Stop offset="0.4" stopColor={POLE[0]} />
            <Stop offset="1" stopColor={POLE[1]} />
          </LinearGradient>
          <LinearGradient id={g('under')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={clay[2]} stopOpacity={0.9} />
            <Stop offset="1" stopColor={darken(clay[2], 0.25)} />
          </LinearGradient>
          <RadialGradient id={g('spec')} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFF6DE" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#FFF6DE" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <G rotation={-14} origin="100, 90">
          {/* Cabo: tubo com gradiente de lado a lado, e o gancho */}
          <Path d="M100 86 L100 134 Q100 150 86 150 Q74 150 74 138" stroke={POLE[2]} strokeWidth={9} fill="none" strokeLinecap="round" />
          <Path d="M100 86 L100 134 Q100 150 86 150 Q74 150 74 138" stroke={`url(#${g('rod')})`} strokeWidth={7} fill="none" strokeLinecap="round" />
          {/* Parte de baixo da copa, vista de lado */}
          <Path d="M 26 80 Q 100 112 174 80 Q 100 98 26 80 Z" fill={clay[2]} />
          <Path d="M 26 80 Q 100 108 174 80 Q 100 96 26 80 Z" fill={`url(#${g('under')})`} />
          {/* Gomos */}
          {gores.map((d, i) => (
            <G key={i}>
              <Path d={d} fill={`url(#${g('canopy')})`} />
              <Path d={d} fill={i < 2 ? '#FFFFFF' : clay[2]} opacity={i < 2 ? light[i] * 0.18 : (1 - light[i]) * 0.35} />
            </G>
          ))}
          {/* Varetas: linhas finas e escuras entre os gomos */}
          {edge.slice(1, 4).map((e, i) => (
            <Path key={i} d={`M ${tip.x} ${tip.y} Q ${ctrl[i + 1].x} ${ctrl[i + 1].y} ${e.x} ${e.y}`} stroke={clay[2]} strokeOpacity={0.35} strokeWidth={1.4} fill="none" />
          ))}
          {/* Luz quente e difusa no gomo da esquerda (sem brilho de plástico) */}
          <Ellipse cx={64} cy={50} rx={24} ry={12} fill={`url(#${g('spec')})`} transform="rotate(-38 64 50)" />
          {/* Ponteira */}
          <Path d="M 97 23 L 100 8 L 103 23 Z" fill={POLE[1]} />
          <Ellipse cx={100} cy={8} rx={2.6} ry={2.6} fill={POLE[0]} />
        </G>
      </Svg>
    </Floating>
  );
}

export function Windsock({
  accent = '#F05A28',
  size = 220,
  strength = 0.6,
}: {
  clay?: Palette;
  accent?: string;
  size?: number;
  strength?: number;
}) {
  const g = useGid();
  const clay = POLE;
  // Quanto mais vento, mais a manga fica na horizontal.
  const droop = (1 - Math.max(0, Math.min(1, strength))) * 30;
  // Segmentos de cone (do mais largo, junto ao mastro, para a ponta), às riscas.
  const segs = [0, 1, 2, 3, 4].map((i) => {
    const x1 = 146 - i * 24;
    const x2 = x1 - 24;
    const r1 = 24 - i * 3.4;
    const r2 = r1 - 3.4;
    return { x1, x2, r1, r2, color: i % 2 === 0 ? 'accent' : 'white' };
  });
  const cy = 46;
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <LinearGradient id={g('accent')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
            <Stop offset="0.35" stopColor={accent} stopOpacity={0} />
            <Stop offset="1" stopColor="#1E2340" stopOpacity={0.3} />
          </LinearGradient>
          <LinearGradient id={g('white')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.45" stopColor="#F0F2F9" />
            <Stop offset="1" stopColor="#B3C0DC" />
          </LinearGradient>
          <LinearGradient id={g('pole')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={clay[2]} />
            <Stop offset="0.35" stopColor={clay[0]} />
            <Stop offset="1" stopColor={clay[2]} />
          </LinearGradient>
          <RadialGradient id={g('knob')} cx="35%" cy="30%" r="70%">
            <Stop offset="0" stopColor={clay[0]} />
            <Stop offset="1" stopColor={clay[2]} />
          </RadialGradient>
        </Defs>
        {/* Mastro cilíndrico com bola no topo */}
        <Rect x={152} y={24} width={10} height={128} rx={5} fill={`url(#${g('pole')})`} />
        <Ellipse cx={157} cy={22} rx={7} ry={7} fill={`url(#${g('knob')})`} />
        <G rotation={-droop} origin="150, 46">
          {/* Argola e boca da manga (interior escuro) */}
          <Ellipse cx={150} cy={cy} rx={7} ry={25} fill={darken(clay[2], 0.3)} />
          {[...segs].reverse().map((s, i) => {
            const body = `M ${s.x1} ${cy - s.r1} L ${s.x2} ${cy - s.r2} A ${s.r2 * 0.28} ${s.r2} 0 0 0 ${s.x2} ${cy + s.r2} L ${s.x1} ${cy + s.r1} Z`;
            return (
              <G key={i}>
                <Path d={body} fill={s.color === 'accent' ? accent : `url(#${g('white')})`} />
                {s.color === 'accent' ? <Path d={body} fill={`url(#${g('accent')})`} /> : null}
                {/* Brilho ao longo do topo do cone */}
                <Path
                  d={`M ${s.x1 - 2} ${cy - s.r1 * 0.62} L ${s.x2 + 2} ${cy - s.r2 * 0.62}`}
                  stroke="#FFFFFF"
                  strokeOpacity={0.18}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
              </G>
            );
          })}
          {/* Bordo da boca, com volume */}
          <Ellipse cx={148} cy={cy} rx={6} ry={24.5} fill="none" stroke={clay[1]} strokeWidth={3} />
          <Ellipse cx={149} cy={cy} rx={4} ry={19} fill={darken(clay[2], 0.35)} opacity={0.85} />
        </G>
      </Svg>
    </Floating>
  );
}

export function Droplet({ size = 220 }: { clay?: Palette; size?: number }) {
  const g = useGid();
  const clay = WATER;
  const drop = (x: number, y: number, s: number, key: string) => (
    <Path
      key={key}
      d={`M ${x} ${y - s * 1.7} C ${x + s * 0.25} ${y - s} ${x + s} ${y - s * 0.35} ${x + s} ${y + s * 0.25} A ${s} ${s} 0 1 1 ${x - s} ${y + s * 0.25} C ${x - s} ${y - s * 0.35} ${x - s * 0.25} ${y - s} ${x} ${y - s * 1.7} Z`}
      fill={`url(#${g('drop')})`}
    />
  );
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <Radial id={g('drop')} palette={clay} />
        </Defs>
        {drop(96, 92, 40, 'a')}
        <Ellipse cx={80} cy={86} rx={12} ry={20} fill="#FFFFFF" opacity={0.18} transform="rotate(18 80 86)" />
        {drop(152, 112, 14, 'b')}
        {drop(48, 128, 9, 'c')}
      </Svg>
    </Floating>
  );
}

/** Sinal de aviso: triângulo arredondado em relevo, na cor do nível (ou na cor do tema se não houver avisos). */
export function WarningSign({ color, size = 220 }: { color: string | null; clay?: Palette; size?: number }) {
  const g = useGid();
  const base: Palette = color ? [lighten(color, 0.5), lighten(color, 0.1), darken(color, 0.25)] : POLE;
  // Triângulo de cantos arredondados, com uma face lateral mais escura para dar espessura.
  const tri = 'M100 18 C108 18 112 22 116 29 L172 125 C177 134 172 142 162 142 L38 142 C28 142 23 134 28 125 L84 29 C88 22 92 18 100 18 Z';
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <Radial id={g('face')} palette={base} />
          <LinearGradient id={g('side')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={base[2]} />
            <Stop offset="1" stopColor={darken(base[2], 0.2)} />
          </LinearGradient>
          <LinearGradient id={g('shine')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF6DE" stopOpacity={0.3} />
            <Stop offset="1" stopColor="#FFF6DE" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={g('mark')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#4B505C" />
            <Stop offset="1" stopColor="#2B2F38" />
          </LinearGradient>
        </Defs>
        <G transform="translate(0 6)">
          <Path d={tri} fill={`url(#${g('side')})`} />
        </G>
        <Path d={tri} fill={`url(#${g('face')})`} />
        {/* Brilho no topo e na aresta esquerda */}
        <Path d="M100 26 C105 26 108 29 111 34 L128 64 C118 58 82 58 72 64 L89 34 C92 29 95 26 100 26 Z" fill={`url(#${g('shine')})`} />
        {/* Ponto de exclamação em relevo */}
        <Rect x={92} y={52} width={16} height={50} rx={8} fill={`url(#${g('mark')})`} />

        <Ellipse cx={100} cy={120} rx={9} ry={9} fill={`url(#${g('mark')})`} />

      </Svg>
    </Floating>
  );
}

function mix(hex: string, target: number, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (target - c) * amount));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
const lighten = (hex: string, a: number) => mix(hex, 255, a);
const darken = (hex: string, a: number) => mix(hex, 0, a);
