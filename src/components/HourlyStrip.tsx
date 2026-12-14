import { ScrollView, Text, View } from 'react-native';

import type { HourlyForecast, Location } from '@/api/ipma.types';
import { formatTemp } from '@/domain/format';
import { isNight } from '@/domain/sun';
import { weatherType } from '@/domain/weatherTypes';

import { WeatherIllustration } from './illustrations/WeatherIllustration';

/** Próximas 24 horas numa faixa horizontal: hora, ilustração, temperatura e chuva. */
export function HourlyStrip({ hours, location }: { hours: HourlyForecast[]; location: Location }) {
  if (hours.length === 0) return null;
  return (
    <View>
      <SectionTitle>Próximas 24 horas</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-6">
        {hours.map((h, i) => {
          const icon = weatherType(h.weatherType)?.icon ?? 'cloudy';
          const night = isNight(h.time, location.latitude, location.longitude);
          return (
            <View
              key={h.time.toISOString()}
              className={`w-16 items-center rounded-3xl py-3 ${i === 0 ? 'bg-ink dark:bg-ink-dark' : 'bg-white/70 dark:bg-white/5'}`}
            >
              <Text className={`font-medium text-xs ${i === 0 ? 'text-paper dark:text-paper-dark' : 'text-muted dark:text-muted-dark'}`}>
                {i === 0 ? 'Agora' : `${String(h.time.getHours()).padStart(2, '0')}h`}
              </Text>
              <WeatherIllustration icon={icon} night={night} size={46} />
              <Text className={`font-medium text-lg ${i === 0 ? 'text-paper dark:text-paper-dark' : 'text-ink dark:text-ink-dark'}`}>
                {formatTemp(h.temperature)}
              </Text>
              <Text className="h-4 font-sans text-[11px] text-rain">
                {h.precipProbability != null && h.precipProbability >= 10 ? `${Math.round(h.precipProbability)}%` : ''}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="mb-3 px-6 font-medium text-xs uppercase tracking-[3px] text-muted dark:text-muted-dark">
      {children}
    </Text>
  );
}
