import { Text, useColorScheme, View } from 'react-native';

import type { ForecastBundle } from '@/api/ipma.types';
import { formatTemp } from '@/domain/format';
import { dayPhrase } from '@/domain/phrases';
import type { WeatherIcon } from '@/domain/weatherTypes';
import { weatherType } from '@/domain/weatherTypes';

import { BigTemperature } from './BigTemperature';
import { WeatherIllustration } from './illustrations/WeatherIllustration';
import { RangeBar } from './RangeBar';

/** Topo do ecrã: ilustração, temperatura grande, condição, mín/máx e frase do dia. */
export function Hero({ bundle, icon, night, now = new Date() }: { bundle: ForecastBundle; icon: WeatherIcon; night: boolean; now?: Date }) {
  const dark = useColorScheme() === 'dark';
  const today = bundle.daily[0];
  const condition = weatherType(bundle.hourly[0]?.weatherType ?? today?.weatherType)?.short;
  const phrase = dayPhrase(bundle.daily, now);
  const rain = bundle.hourly[0]?.precipProbability ?? today?.precipProbability;
  const lo = today?.min ?? null;
  const hi = today?.max ?? null;

  return (
    <View className="items-center px-6">
      <WeatherIllustration icon={icon} night={night || dark ? night : false} size={250} animated />
      <View className="-mt-4">
        <BigTemperature value={bundle.current.temperature} />
      </View>
      {condition ? (
        <Text className="-mt-1 font-medium text-sm uppercase tracking-[4px] text-ink dark:text-ink-dark">{condition}</Text>
      ) : null}

      <View className="mt-5 w-64 flex-row items-center gap-3">
        <Text className="w-8 text-right font-medium text-sm text-muted dark:text-muted-dark">{formatTemp(lo)}</Text>
        {lo !== null && hi !== null ? (
          <RangeBar scaleMin={lo - 1} scaleMax={hi + 1} min={lo} max={hi} current={bundle.current.temperature} />
        ) : (
          <View className="flex-1" />
        )}
        <Text className="w-8 font-medium text-sm text-ink dark:text-ink-dark">{formatTemp(hi)}</Text>
      </View>
      {rain != null ? (
        <Text className="mt-2 font-sans text-xs text-muted dark:text-muted-dark">
          Probabilidade de chuva <Text className="text-rain">{Math.round(rain)}%</Text>
        </Text>
      ) : null}

      {phrase ? (
        <Text className="mt-5 text-center font-light text-base leading-6 text-ink/80 dark:text-ink-dark/80">{phrase}</Text>
      ) : null}
    </View>
  );
}
