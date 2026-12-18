import { Pressable, Text, View } from 'react-native';

import { formatTemp } from '@/domain/format';
import { phraseForDay, phraseForNow } from '@/domain/phrases';
import { dayOf, nightAt, weekdayLong } from '@/domain/timeline';
import { LEVEL_COLOR, LEVEL_NAME } from '@/domain/warnings';
import { rainStrength } from '@/domain/meteo';
import { weatherType } from '@/domain/weatherTypes';
import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

import { BigTemperature } from '../BigTemperature';
import { WeatherIllustration } from '../illustrations/WeatherIllustration';
import type { PageProps } from './shared';


/** Página principal: ilustração, número grande, condição, resumo e frase. */
export function NowPage({ bundle, timeline, index, now, openPage }: PageProps) {
  const { theme, settings } = useSettings();
  const week = timeline.mode === 'semana';
  const h = week ? undefined : timeline.hours[index];
  const d = week ? timeline.days[index] : undefined;
  const isNow = !week && index === 0;

  const refTime = h?.time ?? now;
  const day = d ?? dayOf(bundle, refTime) ?? bundle.daily[0];
  const tomorrow = bundle.daily[1];
  const info = weatherType(week ? d?.weatherType : (h?.weatherType ?? day?.weatherType));
  const temp = week ? (d?.max ?? null) : isNow ? bundle.current.temperature : (h?.temperature ?? null);
  const night = !week && nightAt(bundle, refTime);
  const rainHour = week ? undefined : (h ?? bundle.hourly[0]);
  const rainNow = rainStrength(
    week
      ? { daySum: d?.precipSum }
      : { mmPerHour: rainHour?.precipMm != null ? rainHour.precipMm / rainHour.periodHours : null, intensityClass: rainHour?.precipIntensity },
  );

  const label = week
    ? index === 0
      ? 'Hoje'
      : index === 1
        ? 'Amanhã'
        : weekdayLong(d!.date)
    : isNow
      ? 'Agora'
      : `${dayOf(bundle, refTime)?.date === bundle.daily[0]?.date ? 'Hoje' : 'Amanhã'} às ${String(refTime.getHours()).padStart(2, '0')}h`;

  const parts: string[] = [];
  if (week) {
    parts.push(`Mín ${formatTemp(d?.min)}`);
    if (d?.precipProbability != null) parts.push(`Chuva ${Math.round(d.precipProbability)}%`);
  } else {
    const feels = isNow ? bundle.hourly[0]?.feelsLike : h?.feelsLike;
    if (feels != null) parts.push(`Sensação ${formatTemp(feels)}`);
    const useTomorrow = isNow && now.getHours() >= 18 && tomorrow;
    const ref = useTomorrow ? tomorrow : day;
    if (ref) parts.push(`${useTomorrow ? 'Amanhã' : 'Hoje'} máx ${formatTemp(ref.max)} mín ${formatTemp(ref.min)}`);
  }

  // Chip: aviso do IPMA se houver; senão, resumo da chuva nas próximas 24 h.
  const warning = bundle.warnings[0];
  let chip: { text: string; dot: string } | null = null;
  if (warning) chip = { text: `${LEVEL_NAME[warning.level]} · ${warning.type}`, dot: LEVEL_COLOR[warning.level] };
  else if (!week && bundle.hourly.length) {
    const wet = bundle.hourly.find((x) => (x.precipProbability ?? 0) >= 50);
    chip = wet
      ? { text: `Chuva provável a partir das ${String(wet.time.getHours()).padStart(2, '0')}h`, dot: '#4C8DF6' }
      : { text: 'Tempo seco nas próximas 24 h', dot: theme.accent };
  }

  // Os avisos já aparecem no chip por cima: a frase fala do resto.
  const phrase = week
    ? phraseForDay(bundle, index, now, { noWarnings: true })
    : phraseForNow(bundle, now, { noWarnings: true });

  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
      <WeatherIllustration
        icon={info?.icon ?? 'cloudy'}
        night={night}
        clay={theme.clay}
        size={230}
        animated
        rainIntensity={rainNow}
      />
      <View style={{ marginTop: -8, flexDirection: 'row', alignItems: 'flex-start' }}>
        <BigTemperature value={temp} />
        {week ? (
          <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 13, color: theme.muted, marginTop: 36, marginLeft: 2 }}>MÁX</Text>
        ) : null}
      </View>
      <Text style={{ fontFamily: FONTS.title, fontSize: 34, color: theme.ink, letterSpacing: -0.5, textAlign: 'center' }}>
        {info?.short ?? '–'}
      </Text>
      <Text style={{ fontFamily: FONTS.monoMedium, fontSize: 12, letterSpacing: 2, color: theme.muted, marginTop: 4 }}>
        {label.toUpperCase()}
      </Text>

      {settings.minimal ? null : (
        <>
          {parts.length ? (
            <Text style={{ fontFamily: FONTS.mono, fontSize: 13, color: theme.muted, marginTop: 10, textAlign: 'center' }}>
              {parts.join('  ·  ')}
            </Text>
          ) : null}
          {chip ? (
            <Pressable
              disabled={!warning || !openPage}
              onPress={() => openPage?.('avisos')}
              accessibilityRole={warning ? 'button' : undefined}
              accessibilityHint={warning ? 'Ver os avisos' : undefined}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: theme.surface,
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 7,
                marginTop: 12,
              }}
            >
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: chip.dot }} />
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: theme.ink }}>{chip.text}</Text>
              {warning && bundle.warnings.length > 1 ? (
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: theme.muted }}>+{bundle.warnings.length - 1}</Text>
              ) : null}
              {warning ? <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: theme.muted }}>›</Text> : null}
            </Pressable>
          ) : null}
          {phrase ? (
            <Text
              numberOfLines={2}
              style={{ fontFamily: FONTS.medium, fontSize: 18, lineHeight: 25, color: theme.ink, textAlign: 'center', marginTop: 16, maxWidth: 320 }}
            >
              {phrase}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}

