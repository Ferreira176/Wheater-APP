import { Text, View } from 'react-native';

import type { DailyForecast } from '@/api/ipma.types';
import { formatTemp } from '@/domain/format';
import { weatherType } from '@/domain/weatherTypes';

import { SectionTitle } from './HourlyStrip';
import { WeatherIllustration } from './illustrations/WeatherIllustration';
import { RangeBar } from './RangeBar';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function dayLabel(date: string, index: number): string {
  if (index === 0) return 'Hoje';
  if (index === 1) return 'Amanhã';
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

/** Próximos dias (até 7): dia, ilustração, chuva e barra mín–máx numa escala comum. */
export function DailyList({ days, current }: { days: DailyForecast[]; current: number | null }) {
  const week = days.slice(0, 7);
  if (week.length === 0) return null;
  const temps = week.flatMap((d) => [d.min, d.max]).filter((t): t is number => t !== null);
  const scaleMin = Math.min(...temps);
  const scaleMax = Math.max(...temps);

  return (
    <View>
      <SectionTitle>{`Próximos ${week.length} dias`}</SectionTitle>
      <View className="mx-6 rounded-3xl bg-white/70 px-4 py-2 dark:bg-white/5">
        {week.map((d, i) => {
          const icon = weatherType(d.weatherType)?.icon ?? 'cloudy';
          return (
            <View
              key={d.date}
              className={`flex-row items-center gap-3 py-2 ${i > 0 ? 'border-t border-black/5 dark:border-white/5' : ''}`}
            >
              <Text className="w-16 font-medium text-base text-ink dark:text-ink-dark">{dayLabel(d.date, i)}</Text>
              <WeatherIllustration icon={icon} size={40} />
              <Text className="w-9 font-sans text-xs text-rain">
                {d.precipProbability != null && d.precipProbability >= 10 ? `${Math.round(d.precipProbability)}%` : ''}
              </Text>
              <Text className="w-8 text-right font-sans text-base text-muted dark:text-muted-dark">{formatTemp(d.min)}</Text>
              <RangeBar scaleMin={scaleMin} scaleMax={scaleMax} min={d.min} max={d.max} current={i === 0 ? current : null} />
              <Text className="w-8 font-medium text-base text-ink dark:text-ink-dark">{formatTemp(d.max)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
