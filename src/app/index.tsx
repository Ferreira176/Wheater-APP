import { Link } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { DailyList } from '@/components/DailyList';
import { Hero } from '@/components/Hero';
import { HourlyStrip } from '@/components/HourlyStrip';
import { WarningBanner } from '@/components/WarningBanner';
import { formatTime } from '@/domain/format';
import { isNight } from '@/domain/sun';
import { backgroundFor } from '@/domain/theme';
import { weatherType } from '@/domain/weatherTypes';
import { useForecast } from '@/hooks/useForecast';
import { useActiveLocation } from '@/state/LocationContext';

export default function Home() {
  const dark = useColorScheme() === 'dark';
  const { location, mode, gpsStatus } = useActiveLocation();
  const { status, data, error, refreshing, refresh } = useForecast(location);

  const now = new Date();
  const night = isNight(now, location.latitude, location.longitude);
  const icon = weatherType(data?.hourly[0]?.weatherType ?? data?.daily[0]?.weatherType)?.icon ?? 'cloudy';
  const background = backgroundFor(icon, night, dark);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
      <LocationHeader name={location.name} gps={mode === 'gps'} gpsStatus={gpsStatus} />
      <ScrollView
        contentContainerClassName="grow pb-12"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {data ? (
          <View className="gap-8">
            <Hero bundle={data} icon={icon} night={night} now={now} />
            <WarningBanner warnings={data.warnings} />
            <HourlyStrip hours={data.hourly} location={location} />
            <DailyList days={data.daily} current={data.current.temperature} />
            <Footer
              stale={status === 'error'}
              stationName={data.current.observation?.stationName}
              updatedAt={data.current.observation?.time ?? data.updatedAt}
            />
          </View>
        ) : status === 'loading' ? (
          <Text className="px-6 pt-24 text-center font-light text-lg text-muted dark:text-muted-dark">A carregar…</Text>
        ) : (
          <Pressable onPress={refresh} accessibilityRole="button" className="px-6 pt-24">
            <Text className="text-center font-light text-2xl text-ink dark:text-ink-dark">Sem ligação ao IPMA.</Text>
            <Text className="mt-2 text-center font-light text-base text-muted dark:text-muted-dark">
              Toca para tentar outra vez.
            </Text>
            {__DEV__ && error ? <Text className="mt-4 text-center text-xs text-muted">{error.message}</Text> : null}
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function LocationHeader({ name, gps, gpsStatus }: { name: string; gps: boolean; gpsStatus: string }) {
  const dark = useColorScheme() === 'dark';
  const color = dark ? '#ECECE8' : '#151618';
  return (
    <Link href="/locations" asChild>
      <Pressable accessibilityRole="button" accessibilityHint="Mudar de localidade" className="flex-row items-center justify-center gap-1.5 pt-2">
        {gps ? (
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path d="M12 2 L20 21 L12 17 L4 21 Z" fill={color} />
          </Svg>
        ) : null}
        <Text className="font-medium text-base text-ink dark:text-ink-dark">{name}</Text>
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Path d="M6 9 L12 15 L18 9" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
        </Svg>
        {gps && gpsStatus === 'locating' ? (
          <Svg width={8} height={8} viewBox="0 0 8 8">
            <Circle cx={4} cy={4} r={3} fill="#5B8DEF" />
          </Svg>
        ) : null}
      </Pressable>
    </Link>
  );
}

function Footer({ stale, stationName, updatedAt }: { stale: boolean; stationName?: string; updatedAt: Date | null }) {
  const parts = [
    stationName ? `Estação ${stationName}` : null,
    updatedAt ? `atualizado às ${formatTime(updatedAt)}` : null,
  ].filter(Boolean);
  return (
    <View className="px-6">
      {stale ? (
        <Text className="mb-1 text-center font-sans text-xs text-warning">
          Sem ligação: a mostrar os últimos dados guardados.
        </Text>
      ) : null}
      <Text className="text-center font-sans text-xs text-muted dark:text-muted-dark">{['Dados IPMA', ...parts].join(' · ')}</Text>
    </View>
  );
}
