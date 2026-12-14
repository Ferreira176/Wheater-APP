import { Text, View } from 'react-native';

import type { Warning } from '@/api/ipma.types';
import { areaName, isActiveAt, LEVEL_COLOR, LEVEL_MEANING, LEVEL_NAME, warningPeriod, warningStatus } from '@/domain/warnings';
import { useTheme } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

import { WarningSign } from '../illustrations/Objects';
import type { PageProps } from './shared';

/** Avisos meteorológicos do IPMA para a área da localidade (distrito ou região das ilhas). */
export function WarningsPage({ bundle, timeline, index, now }: PageProps) {
  const theme = useTheme();
  const warnings = bundle.warnings;
  const top = warnings[0] ?? null;
  const area = areaName(bundle.location.warningArea);

  // Hora escolhida no slider: os avisos ativos nessa hora ficam destacados.
  const selTime = timeline.mode === 'dia' ? (timeline.hours[index]?.time ?? now) : null;
  const selDay = timeline.mode === 'semana' ? timeline.days[index]?.date : null;
  const relevant = (w: Warning) => {
    if (selTime) return isActiveAt(w, selTime);
    if (selDay) {
      const start = new Date(`${selDay}T00:00:00`);
      const end = new Date(`${selDay}T23:59:59`);
      return w.start <= end && w.end > start;
    }
    return true;
  };
  const activeNow = warnings.filter((w) => isActiveAt(w, now));
  // Só esbate os outros se algum aviso calhar na hora/dia escolhido.
  const anyRelevant = warnings.some(relevant);

  return (
    <View style={{ paddingHorizontal: 24 }}>
      <View style={{ alignItems: 'center', minHeight: 170, justifyContent: 'center' }}>
        <WarningSign color={top ? LEVEL_COLOR[top.level] : null} clay={theme.clay} size={210} />
      </View>
      <Text style={{ fontFamily: FONTS.title, fontSize: 40, color: theme.ink, letterSpacing: -1, marginTop: 8 }}>Avisos</Text>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: theme.ink,
          borderRadius: 999,
          paddingHorizontal: 20,
          paddingVertical: 12,
          marginTop: 8,
        }}
      >
        <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 13, letterSpacing: 1.5, color: theme.onInk }}>AGORA</Text>
        <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 15, color: theme.onInk }}>
          {activeNow.length ? `${activeNow.length} em vigor` : warnings.length ? 'Nenhum em vigor' : 'Sem avisos'}
        </Text>
      </View>

      {warnings.length === 0 ? (
        <Text style={{ fontFamily: FONTS.body, fontSize: 16, lineHeight: 23, color: theme.muted, marginTop: 16, paddingHorizontal: 4 }}>
          O IPMA não tem avisos para {area ?? 'esta zona'} nos próximos dias.
        </Text>
      ) : (
        <View style={{ marginTop: 14, gap: 10 }}>
          {warnings.map((w, i) => {
            const on = !anyRelevant || relevant(w);
            return (
              <View
                key={`${w.type}-${w.start.getTime()}-${i}`}
                accessibilityLabel={`${LEVEL_NAME[w.level]}, ${w.type}, ${warningPeriod(w, now)}`}
                style={{
                  flexDirection: 'row',
                  backgroundColor: theme.surface,
                  borderRadius: 22,
                  overflow: 'hidden',
                  opacity: on ? 1 : 0.5,
                }}
              >
                <View style={{ width: 8, backgroundColor: LEVEL_COLOR[w.level] }} />
                <View style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <Text style={{ fontFamily: FONTS.title, fontSize: 18, color: theme.ink, flexShrink: 1 }}>{w.type}</Text>
                    <Text style={{ fontFamily: FONTS.mono, fontSize: 11, letterSpacing: 1, color: theme.muted }}>
                      {warningStatus(w, now).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: theme.ink, marginTop: 2 }}>{LEVEL_NAME[w.level]}</Text>
                  <Text style={{ fontFamily: FONTS.mono, fontSize: 13, color: theme.muted, marginTop: 6 }}>{warningPeriod(w, now)}</Text>
                  {w.text ? (
                    <Text style={{ fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: theme.ink, marginTop: 6 }}>{w.text}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={{ marginTop: 18, gap: 6, paddingHorizontal: 4 }}>
        {(['yellow', 'orange', 'red'] as const).map((level) => (
          <View key={level} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: LEVEL_COLOR[level], marginTop: 4 }} />
            <Text style={{ flex: 1, fontFamily: FONTS.body, fontSize: 13, lineHeight: 18, color: theme.muted }}>
              <Text style={{ fontFamily: FONTS.semibold, color: theme.ink }}>{LEVEL_NAME[level].replace('Aviso ', '')}: </Text>
              {LEVEL_MEANING[level]}
            </Text>
          </View>
        ))}
        <Text style={{ fontFamily: FONTS.mono, fontSize: 11, color: theme.muted, marginTop: 6 }}>
          Avisos do IPMA para {area ?? 'a zona'}.
        </Text>
      </View>
    </View>
  );
}
