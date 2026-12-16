import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import type { ForecastBundle } from '@/api/ipma.types';
import { HumidityPage, RainPage, SkyPage, SunPage, TemperaturePage, WindPage } from '@/components/pages/DetailPages';
import { NowPage } from '@/components/pages/NowPage';
import { WarningsPage } from '@/components/pages/WarningsPage';
import type { PageProps } from '@/components/pages/shared';
import { Scrubber } from '@/components/Scrubber';
import { formatTime } from '@/domain/format';
import { buildTimeline, weekdayShort, type TimelineMode } from '@/domain/timeline';
import { useForecast } from '@/hooks/useForecast';
import { useActiveLocation } from '@/state/LocationContext';
import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

const PAGES: { key: string; Component: (p: PageProps) => React.ReactNode; available?: (b: ForecastBundle) => boolean }[] = [
  { key: 'agora', Component: NowPage },
  { key: 'temperatura', Component: TemperaturePage },
  { key: 'chuva', Component: RainPage },
  { key: 'vento', Component: WindPage },
  { key: 'sol', Component: SunPage },
  // Nuvens e pressão só existem com o Open-Meteo.
  { key: 'ceu', Component: SkyPage, available: (b) => b.openMeteo },
  { key: 'humidade', Component: HumidityPage },
  { key: 'avisos', Component: WarningsPage },
];

export default function Home() {
  const { theme, settings, tick } = useSettings();
  const { width } = useWindowDimensions();
  const { location, mode: locMode, gpsStatus } = useActiveLocation();
  const { status, data, error, refreshing, refresh } = useForecast(location, { syncWidgets: true });

  const [page, setPage] = useState(0);
  // Hora/dia escolhidos no slider; voltam a "agora" ao mudar de localidade.
  const [pick, setPick] = useState({ locationId: location.id, mode: 'dia' as TimelineMode, index: 0 });
  const current = pick.locationId === location.id ? pick : { locationId: location.id, mode: 'dia' as TimelineMode, index: 0 };
  // Sem previsão horária (endpoint em falha) só há o modo semana.
  const mode: TimelineMode = data && data.hourly.length === 0 ? 'semana' : current.mode;
  const timeline = data ? buildTimeline(data, mode) : null;
  const index = timeline ? Math.min(current.index, Math.max(timeline.length - 1, 0)) : 0;
  const setIndex = (i: number) => setPick({ locationId: location.id, mode, index: i });
  const setMode = (m: TimelineMode) => {
    tick();
    setPick({ locationId: location.id, mode: m, index: 0 });
  };

  const pages = settings.minimal ? PAGES.slice(0, 1) : PAGES.filter((p) => !data || !p.available || p.available(data));
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) {
      setPage(p);
      tick();
    }
  };
  const now = new Date();

  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const openPage = (key: string) => {
    const p = pages.findIndex((x) => x.key === key);
    if (p < 0) return;
    pager.current?.scrollTo({ x: p * width, animated: true });
    setPage(p);
    tick();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Header name={location.name} gps={locMode === 'gps'} locating={gpsStatus === 'locating'} />
      {pages.length > 1 ? <Dots count={pages.length} active={page} /> : null}

      {data && timeline ? (
        <>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
            onScroll={onScrollEnd}
            scrollEventThrottle={100}
            style={{ flex: 1 }}
          >
            {pages.map(({ key, Component }) => (
              <ScrollView
                key={key}
                style={{ width }}
                contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 }}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.muted} />}
              >
                <Component bundle={data} timeline={timeline} index={index} now={now} openPage={openPage} />
              </ScrollView>
            ))}
          </ScrollView>

          <View style={{ paddingHorizontal: 24, paddingTop: 4 }}>
            {timeline.length > 1 ? <Scrubber
                length={timeline.length}
                value={index}
                onChange={setIndex}
                label={(i) =>
                  timeline.mode === 'semana'
                    ? i === 0
                      ? 'Hoje'
                      : weekdayShort(timeline.days[i]?.date ?? '')
                    : i === 0
                      ? 'Agora'
                      : `${String(timeline.hours[i]?.time.getHours() ?? 0).padStart(2, '0')}h`
                }
              /> : null}
            <ModeToggle mode={mode} onChange={setMode} disabled={data.hourly.length === 0} />
            <Footer stale={status === 'error'} updatedAt={data.current.time ?? data.updatedAt} bundle={data} />
          </View>
        </>
      ) : status === 'loading' ? (
        <Text style={{ fontFamily: FONTS.bodyLight, fontSize: 18, color: theme.muted, textAlign: 'center', marginTop: 120 }}>
          A carregar…
        </Text>
      ) : (
        <Pressable onPress={refresh} accessibilityRole="button" style={{ paddingHorizontal: 24, paddingTop: 120 }}>
          <Text style={{ fontFamily: FONTS.title, fontSize: 26, color: theme.ink, textAlign: 'center' }}>Sem ligação ao IPMA.</Text>
          <Text style={{ fontFamily: FONTS.body, fontSize: 15, color: theme.muted, textAlign: 'center', marginTop: 8 }}>
            Toca para tentar outra vez.
          </Text>
          {__DEV__ && error ? (
            <Text style={{ fontSize: 11, color: theme.muted, textAlign: 'center', marginTop: 16 }}>{error.message}</Text>
          ) : null}
        </Pressable>
      )}
    </SafeAreaView>
  );
}

function Header({ name, gps, locating }: { name: string; gps: boolean; locating: boolean }) {
  const { theme } = useSettings();
  const c = theme.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
      <Link href="/places" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel="Lugares" hitSlop={12}>
          <Svg width={26} height={26} viewBox="0 0 24 24">
            {[6, 12, 18].map((y) => (
              <Line key={y} x1={8} x2={21} y1={y} y2={y} stroke={c} strokeWidth={2} strokeLinecap="round" />
            ))}
            {[6, 12, 18].map((y) => (
              <Circle key={`c${y}`} cx={3.5} cy={y} r={1.4} fill={c} />
            ))}
          </Svg>
        </Pressable>
      </Link>
      <Link href="/places" asChild>
        <Pressable accessibilityRole="button" accessibilityHint="Mudar de lugar" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {gps ? (
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M21 3 L3 10.5 L11 13 L13.5 21 Z" fill={locating ? theme.muted : c} />
            </Svg>
          ) : null}
          <Text style={{ fontFamily: FONTS.title, fontSize: 20, color: c }} numberOfLines={1}>
            {name}
          </Text>
        </Pressable>
      </Link>
      <Link href="/settings" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel="Definições" hitSlop={12}>
          <Svg width={26} height={26} viewBox="0 0 24 24">
            {[
              [5, 14],
              [12, 7],
              [19, 16],
            ].map(([x]) => (
              <Line key={x} x1={x} x2={x} y1={3} y2={21} stroke={c} strokeWidth={2} strokeLinecap="round" />
            ))}
            {[
              [5, 14],
              [12, 7],
              [19, 16],
            ].map(([x, k]) => (
              <Circle key={`k${x}`} cx={x} cy={k} r={2.6} fill={theme.bg} stroke={c} strokeWidth={2} />
            ))}
          </Svg>
        </Pressable>
      </Link>
    </View>
  );
}

function Dots({ count, active }: { count: number; active: number }) {
  const { theme } = useSettings();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === active ? 22 : 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: i === active ? theme.ink : theme.line,
          }}
        />
      ))}
    </View>
  );
}

function ModeToggle({ mode, onChange, disabled }: { mode: TimelineMode; onChange: (m: TimelineMode) => void; disabled: boolean }) {
  const { theme } = useSettings();
  const week = mode === 'semana';
  const label = (active: boolean) => ({
    fontFamily: FONTS.monoMedium,
    fontSize: 13,
    letterSpacing: 2,
    color: active ? theme.ink : theme.muted,
  });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 6 }}>
      <Text style={label(!week)}>DIA</Text>
      <Pressable
        disabled={disabled}
        onPress={() => onChange(week ? 'dia' : 'semana')}
        accessibilityRole="switch"
        accessibilityState={{ checked: week, disabled }}
        accessibilityLabel="Ver a semana"
        style={{ width: 64, height: 34, borderRadius: 17, backgroundColor: theme.surface, padding: 4 }}
      >
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: theme.ink,
            transform: [{ translateX: week ? 30 : 0 }],
          }}
        />
      </Pressable>
      <Text style={label(week)}>SEMANA</Text>
    </View>
  );
}

function Footer({ stale, updatedAt, bundle }: { stale: boolean; updatedAt: Date | null; bundle: ForecastBundle }) {
  const { theme } = useSettings();
  // O Open-Meteo pede atribuição (CC BY 4.0).
  const source =
    bundle.forecastSource === 'openmeteo' ? 'Dados: Open-Meteo (IPMA indisponível)' : bundle.openMeteo ? 'Dados: IPMA + Open-Meteo' : 'Dados: IPMA';
  const parts = [source, updatedAt ? `atualizado ${formatTime(updatedAt)}` : null].filter(Boolean);
  return (
    <View style={{ marginTop: 8, marginBottom: 4 }}>
      {stale ? (
        <Text style={{ fontFamily: FONTS.mono, fontSize: 11, color: '#E0A43A', textAlign: 'center' }}>
          Sem ligação: a mostrar os últimos dados guardados.
        </Text>
      ) : null}
      <Text style={{ fontFamily: FONTS.mono, fontSize: 11, color: theme.muted, textAlign: 'center' }} numberOfLines={1}>
        {parts.join(' · ')}
      </Text>
    </View>
  );
}
