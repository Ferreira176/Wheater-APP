import { View } from 'react-native';

interface Props {
  /** Mínimo e máximo de todos os dias, para as barras ficarem na mesma escala. */
  scaleMin: number;
  scaleMax: number;
  min: number | null;
  max: number | null;
  /** Ponto da temperatura atual (só no dia de hoje). */
  current?: number | null;
}

/** Barra fina com o intervalo mín–máx do dia, numa escala comum à semana. */
export function RangeBar({ scaleMin, scaleMax, min, max, current }: Props) {
  const span = Math.max(scaleMax - scaleMin, 1);
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - scaleMin) / span) * 100))}%` as const;
  return (
    <View className="h-1.5 flex-1 rounded-full bg-black/10 dark:bg-white/10">
      {min !== null && max !== null ? (
        <View
          className="absolute h-1.5 rounded-full bg-ink dark:bg-ink-dark"
          style={{ left: pct(min), right: `${100 - parseFloat(pct(max))}%` }}
        />
      ) : null}
      {current != null ? (
        <View
          className="absolute -top-[3px] h-3 w-3 rounded-full border-2 border-paper bg-rain dark:border-paper-dark"
          style={{ left: pct(current), marginLeft: -6 }}
        />
      ) : null}
    </View>
  );
}
