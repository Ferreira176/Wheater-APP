import { Text, View } from 'react-native';

import { formatTemp } from '@/domain/format';
import { useTheme } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

const DEPTH = 7;

function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

/**
 * Número grande em letra condensada com relevo: várias cópias do texto
 * desfasadas na diagonal, da cor da "plasticina" do tema, por baixo do número.
 */
export function BigTemperature({ value, size = 168 }: { value: number | null; size?: number }) {
  const theme = useTheme();
  const text = formatTemp(value);
  const style = { fontFamily: FONTS.number, fontSize: size, lineHeight: size * 1.18 } as const;
  const depth = Math.round((DEPTH * size) / 168);

  return (
    <View accessible accessibilityLabel={`Temperatura ${text}`}>
      {Array.from({ length: depth }, (_, k) => depth - k).map((i) => (
        <Text
          key={i}
          style={[style, { position: 'absolute', left: i, top: i, color: mix(theme.clay[1], theme.clay[0], i / depth) }]}
          importantForAccessibility="no"
        >
          {text}
        </Text>
      ))}
      <Text style={[style, { color: theme.ink }]}>{text}</Text>
    </View>
  );
}
