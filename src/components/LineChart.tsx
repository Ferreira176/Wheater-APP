import { Fragment, useId, useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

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
/** Margem à esquerda para o ponto da primeira hora não ficar cortado. */
const LEFT = 10;
/** Distância mínima entre rótulos do eixo, em px (para "Agora" não tapar "00"). */
const LABEL_GAP = 40;

type Pt = [number, number];

/**
 * Curva suave que passa por todos os pontos sem inventar picos
 * (interpolação cúbica monótona de Fritsch–Carlson).
 */
export function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    slope.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1));
  }
  const t: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    t.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  t.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / slope[i];
    const b = t[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const k = 3 / Math.sqrt(h);
      t[i] = k * a * slope[i];
      t[i + 1] = k * b * slope[i];
    }
  }
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    d += ` C ${(x0 + h).toFixed(1)} ${(y0 + t[i] * h).toFixed(1)} ${(x1 - h).toFixed(1)} ${(y1 - t[i + 1] * h).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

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
  const bottom = height - 8;
  const span = Math.max(plotW - LEFT - 8, 1);
  const x = (i: number) => (n <= 1 ? plotW / 2 : LEFT + (i / (n - 1)) * span);
  const y = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - TOP);

  // Barras estreitas o suficiente para a primeira não sair do gráfico.
  const barW = Math.min(Math.max(span / n - 3, 3), LEFT * 2);
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');

  // Cada troço sem falhas é desenhado como uma curva suave.
  const pathOf = (values: (number | null)[]) => {
    const runs: Pt[][] = [];
    let run: Pt[] = [];
    values.forEach((v, i) => {
      if (v === null) {
        if (run.length) runs.push(run);
        run = [];
        return;
      }
      run.push([x(i), y(v)]);
    });
    if (run.length) runs.push(run);
    return runs.map(smoothPath).join(' ');
  };

  // Rótulos do eixo sem se sobreporem: o primeiro ("Agora"/"Hoje") ganha.
  const shown: AxisLabel[] = [];
  for (const l of labels) {
    const prev = shown[shown.length - 1];
    if (!prev || x(l.index) - x(prev.index) >= LABEL_GAP) shown.push(l);
  }

  const first = series[0];
  const selValue = first?.values[selected] ?? null;
  // Escalas pequenas (ex.: mm de chuva) precisam de casas decimais no meio.
  const small = hi - lo < 10;
  const mid = small ? Math.round(((hi + lo) / 2) * 10) / 10 : Math.round((hi + lo) / 2);
  const ticks = [hi, mid, lo];
  const fmt = (v: number) => `${String(v).replace('.', ',')}${unit}`;

  return (
    <View>
      <View style={{ height: 16, marginRight: RIGHT }}>
        {width > 0
          ? shown.map((l) => (
              <Text
                key={l.index}
                style={{
                  position: 'absolute',
                  left: Math.min(Math.max(x(l.index) - (l.index === 0 ? LEFT : 12), 0), plotW - 24),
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
              <Line x1={LEFT} x2={plotW} y1={y(zero)} y2={y(zero)} stroke={theme.line} strokeDasharray="4 4" />
            ) : null}
            {series.map((s, k) =>
              s.bars ? (
                <Fragment key={k}>
                  <Defs>
                    <LinearGradient id={`${gid}b${k}`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={s.color ?? theme.ink} stopOpacity={1} />
                      <Stop offset="1" stopColor={s.color ?? theme.ink} stopOpacity={0.55} />
                    </LinearGradient>
                  </Defs>
                  {s.values.map((v, i) => {
                    const r = Math.min(barW / 2, 6);
                    // Trilho de fundo: mostra a escala completa (ex.: 100%).
                    const track = (
                      <Rect key={`t${i}`} x={x(i) - barW / 2} y={TOP} width={barW} height={bottom - TOP} rx={r} fill={theme.line} opacity={theme.dark ? 0.3 : 0.5} />
                    );
                    if (v === null || v - lo < (hi - lo) * 0.01) return track;
                    const top = Math.min(y(v), bottom - r * 2);
                    const frac = (v - lo) / (hi - lo || 1);
                    const isSel = i === selected;
                    return (
                      <Fragment key={`${k}-${i}`}>
                        {track}
                        <Rect
                          x={x(i) - barW / 2}
                          y={top}
                          width={barW}
                          height={bottom - top}
                          rx={r}
                          fill={`url(#${gid}b${k})`}
                          // Valores baixos mais claros, altos mais fortes; a barra escolhida a cheio.
                          opacity={isSel ? 1 : 0.35 + frac * 0.45}
                        />
                      </Fragment>
                    );
                  })}
                  {selValue !== null && k === 0 ? (
                    <SvgText
                      x={Math.min(Math.max(x(selected), 16), plotW - 16)}
                      y={Math.max(y(Math.max(selValue, lo)) - 6, 10)}
                      fontSize={11}
                      fontWeight="600"
                      fill={theme.ink}
                      textAnchor="middle"
                    >
                      {fmt(Math.round(selValue * (small ? 10 : 1)) / (small ? 10 : 1))}
                    </SvgText>
                  ) : null}
                </Fragment>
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
