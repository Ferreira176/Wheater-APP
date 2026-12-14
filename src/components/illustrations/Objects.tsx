import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Objetos "3D" para as páginas de detalhe (guarda-chuva, manga de vento, gota).
 * Mesma técnica das ilustrações do tempo: gradientes que simulam luz vinda de
 * cima à esquerda, numa caixa de 200 x 160.
 */

type Palette = readonly [string, string, string];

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

function Linear({ id, palette, vertical = false }: { id: string; palette: Palette; vertical?: boolean }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '0'}>
      <Stop offset="0" stopColor={palette[0]} />
      <Stop offset="0.45" stopColor={palette[1]} />
      <Stop offset="1" stopColor={palette[2]} />
    </LinearGradient>
  );
}

export function Umbrella({ clay, size = 220 }: { clay: Palette; size?: number }) {
  const g = useGid();
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <Radial id={g('canopy')} palette={clay} />
          <Linear id={g('rod')} palette={clay} />
        </Defs>
        <G rotation={-14} origin="100, 80">
          {/* Cabo */}
          <Path d="M100 60 L100 132 Q100 146 88 146 Q78 146 78 136" stroke={`url(#${g('rod')})`} strokeWidth={7} fill="none" strokeLinecap="round" />
          {/* Copa com bordo ondulado */}
          <Path
            d="M28 78 Q32 30 100 22 Q168 30 172 78 Q158 68 145 78 Q128 66 112 78 Q100 70 88 78 Q72 66 55 78 Q42 68 28 78 Z"
            fill={`url(#${g('canopy')})`}
          />
          {/* Varetas sugeridas por faixas mais claras */}
          <Path d="M100 22 Q86 46 88 78" stroke={clay[0]} strokeOpacity={0.35} strokeWidth={2} fill="none" />
          <Path d="M100 22 Q116 46 112 78" stroke={clay[2]} strokeOpacity={0.35} strokeWidth={2} fill="none" />
          <Path d="M100 22 Q62 40 55 78" stroke={clay[0]} strokeOpacity={0.25} strokeWidth={2} fill="none" />
          <Path d="M100 22 Q140 40 145 78" stroke={clay[2]} strokeOpacity={0.3} strokeWidth={2} fill="none" />
          <Rect x={97} y={12} width={6} height={12} rx={3} fill={clay[1]} />
        </G>
      </Svg>
    </Floating>
  );
}

export function Windsock({ clay, size = 220, strength = 0.6 }: { clay: Palette; size?: number; strength?: number }) {
  const g = useGid();
  // Quanto mais vento, mais a manga fica na horizontal.
  const droop = (1 - Math.max(0, Math.min(1, strength))) * 30;
  const segments = [0, 1, 2, 3];
  return (
    <Floating size={size}>
      <Svg width={size} height={(size * 160) / 200} viewBox="0 0 200 160">
        <Defs>
          <Linear id={g('sock')} palette={clay} vertical />
          <Linear id={g('stripe')} palette={['#FFFFFF', '#DCDCE0', '#9C9CA4']} vertical />
          <Linear id={g('pole')} palette={clay} />
        </Defs>
        <Rect x={152} y={20} width={9} height={130} rx={4.5} fill={`url(#${g('pole')})`} />
        <G rotation={-droop} origin="150, 46">
          {segments.map((i) => {
            const x1 = 150 - i * 28;
            const x2 = x1 - 26;
            const h1 = 26 - i * 4;
            const h2 = h1 - 4;
            return (
              <Path
                key={i}
                d={`M${x1} ${46 - h1} L${x2} ${46 - h2} Q${x2 - 4} 46 ${x2} ${46 + h2} L${x1} ${46 + h1} Q${x1 + 5} 46 ${x1} ${46 - h1} Z`}
                fill={`url(#${g(i % 2 === 0 ? 'sock' : 'stripe')})`}
              />
            );
          })}
          <Ellipse cx={151} cy={46} rx={5} ry={26} fill={clay[2]} />
        </G>
      </Svg>
    </Floating>
  );
}

export function Droplet({ clay, size = 220 }: { clay: Palette; size?: number }) {
  const g = useGid();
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
        {drop(152, 112, 14, 'b')}
        {drop(48, 128, 9, 'c')}
      </Svg>
    </Floating>
  );
}
