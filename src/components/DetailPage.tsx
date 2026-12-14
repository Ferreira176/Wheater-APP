import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

export interface Row {
  label: string;
  value: string;
}

/** Página de detalhe: ilustração, título grande, lista de valores (o primeiro em destaque) e gráfico. */
export function DetailPage({ art, title, rows, chart }: { art: ReactNode; title: string; rows: Row[]; chart: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: 24 }}>
      <View style={{ alignItems: 'center', minHeight: 170, justifyContent: 'center' }}>{art}</View>
      <Text style={{ fontFamily: FONTS.title, fontSize: 40, color: theme.ink, letterSpacing: -1, marginTop: 8 }}>{title}</Text>
      <View style={{ marginTop: 8 }}>
        {rows.map((r, i) =>
          i === 0 ? (
            <View
              key={r.label}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: theme.ink,
                borderRadius: 999,
                paddingHorizontal: 20,
                paddingVertical: 12,
                marginBottom: 4,
              }}
            >
              <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 13, letterSpacing: 1.5, color: theme.onInk }}>
                {r.label.toUpperCase()}
              </Text>
              <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 17, color: theme.onInk }}>{r.value}</Text>
            </View>
          ) : (
            <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 }}>
              <Text style={{ fontFamily: FONTS.mono, fontSize: 13, letterSpacing: 1.5, color: theme.ink }}>
                {r.label.toUpperCase()}
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: theme.line, marginHorizontal: 12 }} />
              <Text style={{ fontFamily: FONTS.mono, fontSize: 15, color: theme.ink }}>{r.value}</Text>
            </View>
          ),
        )}
      </View>
      <View style={{ marginTop: 12 }}>{chart}</View>
    </View>
  );
}
