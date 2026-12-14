import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Location } from '@/api/ipma.types';
import { nightAt } from '@/domain/timeline';
import { weatherType } from '@/domain/weatherTypes';
import { useForecast } from '@/hooks/useForecast';
import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

import { WeatherIllustration } from './illustrations/WeatherIllustration';

const round = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)}°`);

/** Cartão de um lugar guardado, com o tempo de agora (usa a mesma cache de 30 min). */
export function PlaceCard({
  place,
  selected,
  onPress,
  onRemove,
}: {
  place: Location;
  selected: boolean;
  onPress: () => void;
  onRemove: () => void;
}) {
  const { theme } = useSettings();
  const { data } = useForecast(place);
  const hour = data?.hourly[0];
  const today = data?.daily[0];
  const info = weatherType(hour?.weatherType ?? today?.weatherType);
  const night = data && hour ? nightAt(data, hour.time) : false;
  const fg = selected ? theme.onInk : theme.ink;
  const sub = selected ? theme.onInk : theme.muted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${place.name}${data ? `, ${round(data.current.temperature)}` : ''}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: selected ? theme.ink : theme.surface,
        borderRadius: 24,
        paddingVertical: 14,
        paddingLeft: 14,
        paddingRight: 18,
        marginBottom: 10,
        gap: 12,
      }}
    >
      <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        {info ? <WeatherIllustration icon={info.icon} night={night} clay={theme.clay} size={56} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: FONTS.title, fontSize: 19, color: fg }} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: sub, opacity: 0.9 }} numberOfLines={1}>
          {[place.region, info?.short ?? (data ? null : 'A carregar…')].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: FONTS.number, fontSize: 30, color: fg }}>{round(data?.current.temperature)}</Text>
        <Text style={{ fontFamily: FONTS.mono, fontSize: 11, color: sub }}>
          {round(today?.max)} / {round(today?.min)}
        </Text>
      </View>
      <Pressable onPress={onRemove} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remover ${place.name}`}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M6 6 L18 18 M18 6 L6 18" stroke={sub} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </Pressable>
  );
}
