import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import type { Location } from '@/api/ipma.types';
import { PlaceCard } from '@/components/PlaceCard';
import { useActiveLocation } from '@/state/LocationContext';
import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export default function Places() {
  const { theme } = useSettings();
  const { locations, location, mode, gpsStatus, gpsDistanceKm, saved, followGps, choose, toggleSaved } = useActiveLocation();
  const [query, setQuery] = useState('');
  const search = useRef<React.ComponentRef<typeof TextInput>>(null);
  const q = normalize(query.trim());
  const results = useMemo(
    () => (q ? locations.filter((l) => normalize(l.name).includes(q)).slice(0, 60) : []),
    [locations, q],
  );

  const gpsSubtitle =
    gpsStatus === 'denied'
      ? 'Sem autorização. Ativa a localização nas definições.'
      : gpsStatus === 'error'
        ? 'Não foi possível obter a localização.'
        : gpsStatus === 'locating'
          ? 'A procurar…'
          : mode === 'gps' && gpsDistanceKm !== null
            ? `${location.name}, a ${Math.round(gpsDistanceKm)} km`
            : 'Localidade IPMA mais próxima';

  const pickAndBack = (l: Location) => {
    choose(l);
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <TopBar title="Lugares" />
      <View style={{ paddingHorizontal: 20 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: 999, paddingHorizontal: 18 }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Circle cx={10} cy={10} r={6.5} stroke={theme.muted} strokeWidth={2.2} fill="none" />
            <Line x1={15} y1={15} x2={21} y2={21} stroke={theme.muted} strokeWidth={2.2} strokeLinecap="round" />
          </Svg>
          <TextInput
            ref={search}
            value={query}
            onChangeText={setQuery}
            placeholder="Procurar concelho para guardar"
            placeholderTextColor={theme.muted}
            autoCorrect={false}
            style={{ flex: 1, fontFamily: FONTS.body, fontSize: 17, color: theme.ink, paddingVertical: 14, paddingLeft: 12 }}
          />
        </View>
      </View>

      {q ? (
        <FlatList
          data={results}
          keyExtractor={(l) => String(l.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12 }}
          ListEmptyComponent={<Hint text="Nenhum concelho com esse nome." />}
          renderItem={({ item }) => {
            const isSaved = saved.some((s) => s.id === item.id);
            return (
              <PlaceRow
                place={item}
                onPress={() => pickAndBack(item)}
                action={isSaved ? 'saved' : 'add'}
                onAction={() => toggleSaved(item)}
              />
            );
          }}
        />
      ) : (
        <FlatList
          data={saved}
          keyExtractor={(l) => String(l.id)}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12 }}
          ListHeaderComponent={
            <>
              <Pressable
                onPress={() => {
                  followGps();
                  router.back();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'gps' }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 16,
                  backgroundColor: mode === 'gps' ? theme.ink : theme.surface,
                  borderRadius: 28,
                  padding: 20,
                }}
              >
                <Svg width={22} height={22} viewBox="0 0 24 24">
                  <Path d="M21 3 L3 10.5 L11 13 L13.5 21 Z" fill={mode === 'gps' ? theme.onInk : theme.ink} />
                </Svg>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 2, color: mode === 'gps' ? theme.onInk : theme.muted }}
                  >
                    LOCALIZAÇÃO ATUAL
                  </Text>
                  <Text style={{ fontFamily: FONTS.title, fontSize: 22, color: mode === 'gps' ? theme.onInk : theme.ink, marginTop: 2 }}>
                    {mode === 'gps' ? location.name : 'Usar o GPS'}
                  </Text>
                  <Text
                    style={{ fontFamily: FONTS.body, fontSize: 14, color: mode === 'gps' ? theme.onInk : theme.muted, opacity: 0.85 }}
                  >
                    {gpsSubtitle}
                  </Text>
                </View>
                {mode === 'gps' && gpsStatus === 'ready' && !saved.some((p) => p.id === location.id) ? (
                  <Pressable
                    onPress={() => toggleSaved(location)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Guardar ${location.name}`}
                    style={{ borderWidth: 1.5, borderColor: theme.onInk, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}
                  >
                    <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: theme.onInk }}>+ Guardar</Text>
                  </Pressable>
                ) : null}
              </Pressable>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 28, marginBottom: 8 }}>
                <Text style={{ fontFamily: FONTS.mono, fontSize: 13, letterSpacing: 2, color: theme.muted }}>LUGARES GUARDADOS</Text>
                <Text style={{ fontFamily: FONTS.mono, fontSize: 13, letterSpacing: 2, color: theme.muted }}>{saved.length}</Text>
              </View>
            </>
          }
          ListEmptyComponent={<Hint text="Ainda não guardaste nenhum lugar. Procura um concelho e toca em + para o guardar." />}
          ListFooterComponent={
            <Pressable
              onPress={() => search.current?.focus()}
              accessibilityRole="button"
              style={{
                marginTop: 6,
                borderRadius: 24,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: theme.line,
                paddingVertical: 18,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: theme.ink }}>+ Adicionar lugar</Text>
            </Pressable>
          }
          renderItem={({ item }) => (
            <PlaceCard
              place={item}
              selected={mode === 'fixed' && item.id === location.id}
              onPress={() => pickAndBack(item)}
              onRemove={() => toggleSaved(item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

export function TopBar({ title }: { title: string }) {
  const { theme } = useSettings();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 }}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={12}>
        <Svg width={26} height={26} viewBox="0 0 24 24">
          <Path d="M20 12 H5 M11 5 L4 12 L11 19" stroke={theme.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      <Text style={{ flex: 1, textAlign: 'center', marginRight: 26, fontFamily: FONTS.title, fontSize: 20, color: theme.ink }}>{title}</Text>
    </View>
  );
}

function Hint({ text }: { text: string }) {
  const { theme } = useSettings();
  return <Text style={{ fontFamily: FONTS.body, fontSize: 16, lineHeight: 23, color: theme.muted, marginTop: 12 }}>{text}</Text>;
}

function PlaceRow({
  place,
  onPress,
  action,
  onAction,
}: {
  place: Location;
  onPress: () => void;
  action: 'add' | 'saved';
  onAction: () => void;
}) {
  const { theme } = useSettings();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.line }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 18, color: theme.ink }}>{place.name}</Text>
        {place.region ? <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: theme.muted }}>{place.region}</Text> : null}
      </View>
      <Pressable
        onPress={onAction}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={action === 'saved' ? `Remover ${place.name} dos guardados` : `Guardar ${place.name}`}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24">
          {action === 'saved' ? (
            <Path d="M5 12.5 L10 17 L19 7" stroke={theme.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <Path d="M12 5 V19 M5 12 H19" stroke={theme.ink} strokeWidth={2.2} strokeLinecap="round" />
          )}
        </Svg>
      </Pressable>
    </Pressable>
  );
}
