import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LISBOA } from '@/api/ipma';
import { CurrentWeather } from '@/components/CurrentWeather';
import { formatTime } from '@/domain/format';
import { useForecast } from '@/hooks/useForecast';

// Fase 3: localidade fixa. A escolha de localidade chega na fase 5.
const LOCATION = LISBOA;

export default function Home() {
  const { status, data, error, refreshing, refresh } = useForecast(LOCATION);

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-paper-dark">
      <ScrollView
        contentContainerClassName="grow px-8 pb-12 pt-16"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {data ? (
          <>
            <CurrentWeather bundle={data} />
            <Footer
              stale={status === 'error'}
              stationName={data.current.observation?.stationName}
              updatedAt={data.current.observation?.time ?? data.updatedAt}
            />
          </>
        ) : status === 'loading' ? (
          <Text className="font-light text-lg text-muted dark:text-muted-dark">A carregar…</Text>
        ) : (
          <Pressable onPress={refresh} accessibilityRole="button">
            <Text className="font-light text-2xl text-ink dark:text-ink-dark">Sem ligação ao IPMA.</Text>
            <Text className="mt-2 font-light text-base text-muted dark:text-muted-dark">
              Toca para tentar outra vez.
            </Text>
            {__DEV__ && error ? <Text className="mt-4 text-xs text-muted">{error.message}</Text> : null}
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Footer({ stale, stationName, updatedAt }: { stale: boolean; stationName?: string; updatedAt: Date | null }) {
  const parts = [
    stationName ? `Estação ${stationName}` : null,
    updatedAt ? `atualizado às ${formatTime(updatedAt)}` : null,
  ].filter(Boolean);
  return (
    <View className="mt-auto pt-16">
      {stale ? (
        <Text className="mb-1 font-sans text-xs text-warning">Sem ligação: a mostrar os últimos dados guardados.</Text>
      ) : null}
      <Text className="font-sans text-xs text-muted dark:text-muted-dark">
        {['Dados IPMA', ...parts].join(' · ')}
      </Text>
    </View>
  );
}
