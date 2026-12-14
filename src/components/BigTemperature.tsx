import { Text, useColorScheme, View } from 'react-native';

import { formatTemp } from '@/domain/format';

const DEPTH = 7;

/**
 * Número grande em letra condensada com efeito de relevo: várias cópias do
 * texto desfasadas na diagonal, cada uma um pouco mais escura, por baixo da
 * versão final.
 */
export function BigTemperature({ value, size = 168 }: { value: number | null; size?: number }) {
  const dark = useColorScheme() === 'dark';
  const text = formatTemp(value);
  const face = dark ? '#F1F0EC' : '#1C1C1F';
  // Cores opacas (do lado mais próximo para o mais fundo) para o relevo não ficar às riscas.
  const side = (i: number) => {
    const t = i / DEPTH;
    const [from, to] = dark ? [112, 52] : [92, 150];
    const v = Math.round(from + (to - from) * t);
    return `rgb(${v},${v},${v + 4})`;
  };
  const style = { fontFamily: 'Anton_400Regular', fontSize: size, lineHeight: size * 1.18 } as const;

  return (
    <View accessible accessibilityLabel={`Temperatura atual ${text}`}>
      {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((i) => (
        <Text
          key={i}
          style={[style, { position: 'absolute', left: i, top: i, color: side(DEPTH - i) }]}
          importantForAccessibility="no"
        >
          {text}
        </Text>
      ))}
      <Text style={[style, { color: face }]}>{text}</Text>
    </View>
  );
}
