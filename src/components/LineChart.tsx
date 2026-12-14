import { useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { AxisLabel } from '@/domain/timeline';
import { useTheme } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

export interface Series {
  values: (number | null)[];
  color?: string;
  /** Linha mais fina e mais clara (ex.: sensação térmica). */
  secondary?: boolean;
  /** Desenhar como barras em vez de linha (ex.: chuva). */
  bars?: boolean;
  label?: string;
}

interface Props {
  series: Series[];
  labels: AxisLabel[];
  selected: number;
  /** Escala fixa (ex.: 0–100 para percentagens). Sem isto, ajusta-se aos dados. */
  min?: number;
  max?: number;
  height?: number;
  /** Linha de referência (ex.: horizonte na altura do sol). */
  zero?: number;
  unit?: string;
}

const RIGHT = 34;
const TOP = 22;

/** Gráfico de linha simples, com o ponto da hora/dia escolhido no slider. */
export function LineChart({ series, labels, selected, min, max, height = 130, zero, unit = '' }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  const n = Math.max(...series.map((s) => s.values.length), 1);
  let lo = min ?? (all.length ? Math.floor(Math.min(...all)) : 0);
  let hi = max ?? (all.length ? Math.ceil(Math.max(...all)) : 1);
  if (hi === lo) {
    hi += 1;
    lo -= 1;
  }
  const plotW = Math.max(width - RIGHT, 1);
  const bottom = height - 4;
  const x = (i: number) => (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - TOP);

  const pathOf = (values: (number | null)[]) => {
    let d = '';
    let pen = false;
    values.forEach((v, i) => {
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
      pen = true;
    });
    return d;
  };

  const first = series[0];
  const selValue = first?.values[selected] ?? null;
  const ticks = [hi, Math.round((hi + lo) / 2), lo];
  const fmt = (v: number) => `${v}${unit}`;

  return (
    <View>
      <View style={{ height: 16, marginRight: RIGHT }}>
        {width > 0
          ? labels.map((l) => (
              <Text
                key={l.index}
                style={{
                  position: 'absolute',
                  left: Math.min(Math.max(x(l.index) - (l.index === 0 ? 0 : 12), 0), plotW - 24),
                  fontFamily: l.index === 0 ? FONTS.monoMedium : FONTS.mono,
                  fontSize: 11,
                  color: l.index === 0 ? theme.ink : theme.muted,
                }}
              >
                {l.label}
              </Text>
            ))
          : null}
      </View>
      <View onLayout={onLayout} style={{ height }}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Line x1={x(selected)} x2={x(selected)} y1={0} y2={height} stroke={theme.line} strokeWidth={1.5} />
            {zero !== undefined && zero > lo && zero < hi ? (
              <Line x1={0} x2={plotW} y1={y(zero)} y2={y(zero)} stroke={theme.line} strokeDasharray="4 4" />
            ) : null}
            {series.map((s, k) =>
              s.bars ? (
                s.values.map((v, i) =>
                  v !== null && v > lo ? (
                    <Rect
                      key={`${k}-${i}`}
                      x={x(i) - Math.max(plotW / n / 2 - 1.5, 1.5)}
                      y={y(v)}
                      width={Math.max(plotW / n - 3, 3)}
                      height={bottom - y(v)}
                      rx={2}
                      fill={s.color ?? theme.ink}
                      opacity={i === selected ? 1 : 0.55}
                    />
                  ) : null,
                )
              ) : (
                <Path
                  key={k}
                  d={pathOf(s.values)}
                  stroke={s.color ?? (s.secondary ? theme.muted : theme.ink)}
                  strokeWidth={s.secondary ? 2 : 3}
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ),
            )}
            {selValue !== null && !first?.bars ? (
              <Circle cx={x(selected)} cy={y(selValue)} r={7} fill={theme.bg} stroke={theme.ink} strokeWidth={3} />
            ) : null}
          </Svg>
        ) : null}
        <View style={{ position: 'absolute', right: 0, top: TOP - 8, bottom: 0, justifyContent: 'space-between' }}>
          {ticks.map((t, i) => (
            <Text key={i} style={{ fontFamily: FONTS.mono, fontSize: 11, color: theme.muted, textAlign: 'right' }}>
              {fmt(t)}
            </Text>
          ))}
        </View>
      </View>
      {series.some((s) => s.label) ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 10 }}>
          {series
            .filter((s) => s.label)
            .map((s) => (
              <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View
                  style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: s.color ?? (s.secondary ? theme.muted : theme.ink) }}
                />
                <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: theme.muted }}>{s.label}</Text>
              </View>
            ))}
        </View>
      ) : null}
    </View>
  );
}
