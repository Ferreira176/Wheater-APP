import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useActiveLocation } from '@/state/LocationContext';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export default function Locations() {
  const { locations, location, mode, gpsStatus, gpsDistanceKm, followGps, choose } = useActiveLocation();
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () => locations.filter((l) => normalize(l.name).includes(normalize(query.trim()))),
    [locations, query],
  );

  const gpsSubtitle =
    gpsStatus === 'denied'
      ? 'Sem autorização. Ativa a localização nas definições do telemóvel.'
      : gpsStatus === 'error'
        ? 'Não foi possível obter a localização.'
        : mode === 'gps' && gpsDistanceKm !== null
          ? `${location.name}, a ${Math.round(gpsDistanceKm)} km`
          : 'Localidade IPMA mais próxima de ti';

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-paper-dark" edges={['bottom']}>
      <View className="px-6 pt-6">
        <Text className="font-medium text-2xl text-ink dark:text-ink-dark">Localidade</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Procurar"
          placeholderTextColor="#8A8B8F"
          autoCorrect={false}
          className="mt-4 rounded-2xl bg-black/5 px-4 py-3 font-sans text-base text-ink dark:bg-white/10 dark:text-ink-dark"
        />
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(l) => String(l.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-6 pb-10 pt-4"
        ListHeaderComponent={
          <Row
            title="A minha localização"
            subtitle={gpsSubtitle}
            selected={mode === 'gps'}
            onPress={() => {
              followGps();
              router.back();
            }}
          />
        }
        renderItem={({ item }) => (
          <Row
            title={item.name}
            subtitle={item.region}
            selected={mode === 'fixed' && item.id === location.id}
            onPress={() => {
              choose(item);
              router.back();
            }}
          />
        )}
      />
    </SafeAreaView>
  );
}

function Row({ title, subtitle, selected, onPress }: { title: string; subtitle?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} className="flex-row items-center border-b border-black/5 py-4 dark:border-white/5">
      <View className="flex-1">
        <Text className="font-medium text-base text-ink dark:text-ink-dark">{title}</Text>
        {subtitle ? <Text className="mt-0.5 font-sans text-xs text-muted dark:text-muted-dark">{subtitle}</Text> : null}
      </View>
      {selected ? <View className="h-2.5 w-2.5 rounded-full bg-rain" /> : null}
    </Pressable>
  );
}
