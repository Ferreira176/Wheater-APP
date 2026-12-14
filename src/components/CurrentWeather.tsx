import { Text, View } from 'react-native';

import type { ForecastBundle } from '@/api/ipma.types';
import { formatPercent, formatTemp } from '@/domain/format';
import { dayPhrase } from '@/domain/phrases';
import { weatherType } from '@/domain/weatherTypes';

interface Props {
  bundle: ForecastBundle;
  now?: Date;
}

/** Bloco principal: localidade, temperatura grande, condição, frase, mín/máx e chuva. */
export function CurrentWeather({ bundle, now = new Date() }: Props) {
  const today = bundle.daily[0];
  const conditionId = bundle.hourly[0]?.weatherType ?? today?.weatherType;
  const condition = weatherType(conditionId)?.short;
  const phrase = dayPhrase(bundle.daily, now);
  const rain = bundle.hourly[0]?.precipProbability ?? today?.precipProbability;

  return (
    <View>
      <Text className="font-medium text-base tracking-wide text-muted dark:text-muted-dark">
        {bundle.location.name}
      </Text>

      <Text
        accessibilityLabel={`Temperatura atual ${formatTemp(bundle.current.temperature)}`}
        className="-ml-2 font-thin text-[128px] leading-[140px] text-ink dark:text-ink-dark"
      >
        {formatTemp(bundle.current.temperature)}
      </Text>

      {condition ? (
        <Text className="font-light text-2xl text-ink dark:text-ink-dark">{condition}</Text>
      ) : null}

      {phrase ? (
        <Text className="mt-6 font-light text-lg leading-7 text-ink/80 dark:text-ink-dark/80">{phrase}</Text>
      ) : null}

      <View className="mt-8 flex-row gap-8">
        <Stat label="Mín" value={formatTemp(today?.min)} />
        <Stat label="Máx" value={formatTemp(today?.max)} />
        <Stat label="Chuva" value={formatPercent(rain)} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="font-sans text-xs uppercase tracking-widest text-muted dark:text-muted-dark">{label}</Text>
      <Text className="mt-1 font-light text-xl text-ink dark:text-ink-dark">{value}</Text>
    </View>
  );
}
