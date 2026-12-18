import Constants from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Ellipse, Rect } from 'react-native-svg';

import { morningStatus, sendTestNotification } from '@/notifications/morning';
import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';
import { THEME_ORDER, THEMES, type ThemeId } from '@/theme/themes';

import { TopBar } from './places';

const APP_VERSION = Constants.expoConfig?.version ?? '?';

const MORNING_TIMES: [number, number][] = [
  [6, 0],
  [6, 30],
  [7, 0],
  [7, 30],
  [8, 0],
  [8, 30],
  [9, 0],
  [9, 30],
  [10, 0],
];

export default function SettingsScreen() {
  const { theme, settings, update, tick } = useSettings();

  const section = (title: string) => (
    <Text style={{ fontFamily: FONTS.mono, fontSize: 13, letterSpacing: 2, color: theme.muted, marginTop: 28, marginBottom: 10, paddingHorizontal: 24 }}>
      {title}
    </Text>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <TopBar title="Definições" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {section('ASPETO')}
        {[false, true].map((dark) => (
          <View key={String(dark)} style={{ marginBottom: dark ? 0 : 16 }}>
            <Text style={{ fontFamily: FONTS.medium, fontSize: 13, color: theme.muted, paddingHorizontal: 24, marginBottom: 8 }}>
              {dark ? 'Escuros' : 'Claros'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {dark ? null : (
                <ThemeCard id="auto" selected={settings.theme === 'auto'} onPress={() => (tick(), update({ theme: 'auto' }))} />
              )}
              {THEME_ORDER.filter((id) => THEMES[id].dark === dark).map((id) => (
                <ThemeCard key={id} id={id} selected={settings.theme === id} onPress={() => (tick(), update({ theme: id }))} />
              ))}
            </ScrollView>
          </View>
        ))}

        <Card>
          <ToggleRow
            title="Modo minimalista"
            subtitle="Só a ilustração, o número grande e a condição."
            value={settings.minimal}
            onChange={(v) => update({ minimal: v })}
          />
          <Divider />
          <ToggleRow title="Vibração" subtitle="Ao deslizar pelas horas e páginas." value={settings.haptics} onChange={(v) => update({ haptics: v })} />
        </Card>

        {section('NOTIFICAÇÕES')}
        <Card>
          <ToggleRow
            title="Resumo da manhã"
            subtitle="Todas as manhãs, como vai estar o tempo no teu lugar."
            value={settings.morning.enabled}
            onChange={(v) => update({ morning: { ...settings.morning, enabled: v } })}
          />
          {settings.morning.enabled ? (
            <>
              <Divider />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 14, gap: 8 }}>
                {MORNING_TIMES.map(([h, m]) => {
                  const selected = settings.morning.hour === h && settings.morning.minute === m;
                  return (
                    <Pressable
                      key={`${h}:${m}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => (tick(), update({ morning: { enabled: true, hour: h, minute: m } }))}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: selected ? theme.ink : 'transparent',
                        borderWidth: 1,
                        borderColor: selected ? theme.ink : theme.line,
                      }}
                    >
                      <Text style={{ fontFamily: FONTS.mono, fontSize: 14, color: selected ? theme.bg : theme.ink }}>
                        {`${h}:${String(m).padStart(2, '0')}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null}
          <Divider />
          <MorningTestRow />
        </Card>

        {section('SOBRE')}
        <Card>
          <LinkRow title="Dados do IPMA" subtitle="Instituto Português do Mar e da Atmosfera" url="https://www.ipma.pt" />
          <Divider />
          <LinkRow
            title="Dados do Open-Meteo"
            subtitle="Nuvens, pressão, UV, mm de chuva e rajadas · CC BY 4.0"
            url="https://open-meteo.com"
          />
          <Divider />
          <View style={{ padding: 18 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 17, color: theme.ink }}>
              AlphaWeather <Text style={{ fontFamily: FONTS.mono, fontSize: 13, color: theme.muted }}>v{APP_VERSION}</Text>
            </Text>
            <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: theme.muted, marginTop: 2 }}>
              Previsão do IPMA, com complementos do Open-Meteo, atualizada de 30 em 30 minutos.
            </Text>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function ThemeCard({ id, selected, onPress }: { id: ThemeId | 'auto'; selected: boolean; onPress: () => void }) {
  const { theme } = useSettings();
  const t = id === 'auto' ? THEMES.papel : THEMES[id];
  const t2 = THEMES['meia-noite'];
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }} style={{ alignItems: 'center' }}>
      <View
        style={{
          width: 92,
          height: 104,
          borderRadius: 18,
          overflow: 'hidden',
          borderWidth: selected ? 3 : 1,
          borderColor: selected ? theme.ink : theme.line,
          backgroundColor: t.bg,
        }}
      >
        {id === 'auto' ? <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 46, backgroundColor: t2.bg }} /> : null}
        <Svg width={92} height={60} viewBox="0 0 92 60">
          <Ellipse cx={34} cy={28} rx={15} ry={15} fill={t.accent} />
          <Rect x={30} y={30} width={42} height={18} rx={9} fill={t.clay[1]} />
        </Svg>
        <Text style={{ fontFamily: FONTS.number, fontSize: 24, color: id === 'auto' ? t.ink : t.ink, marginLeft: 12 }}>21°</Text>
      </View>
      <Text style={{ fontFamily: FONTS.medium, fontSize: 14, color: theme.ink, marginTop: 6 }}>{id === 'auto' ? 'Automático' : t.name}</Text>
    </Pressable>
  );
}

function MorningTestRow() {
  const { theme, settings } = useSettings();
  const [status, setStatus] = useState<{ permission: boolean; next: Date | null } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const refresh = useCallback(() => {
    morningStatus().then(setStatus).catch(() => {});
  }, []);
  useEffect(() => {
    refresh();
    const t = setTimeout(refresh, 1500);
    return () => clearTimeout(t);
  }, [refresh, settings.morning]);

  const next = status?.next;
  const line = !status
    ? 'A verificar…'
    : !status.permission
      ? 'Sem autorização para notificações.'
      : next
        ? `Próxima: ${sameDay(next, new Date()) ? 'hoje' : 'amanhã'} às ${String(next.getHours()).padStart(2, '0')}:${String(next.getMinutes()).padStart(2, '0')}`
        : settings.morning.enabled
          ? 'Ainda não agendada (abre a app com internet).'
          : 'Desligada.';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 17, color: theme.ink }}>Testar notificação</Text>
        <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: theme.muted, marginTop: 2 }}>{message ?? line}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setMessage('A enviar…');
          sendTestNotification()
            .then(setMessage)
            .catch(() => setMessage('Não foi possível enviar.'))
            .finally(() => setTimeout(refresh, 2500));
        }}
        style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: theme.ink }}
      >
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: theme.bg }}>Enviar</Text>
      </Pressable>
    </View>
  );
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function Card({ children }: { children: React.ReactNode }) {
  const { theme } = useSettings();
  return <View style={{ marginHorizontal: 20, marginTop: 16, borderRadius: 24, backgroundColor: theme.surface }}>{children}</View>;
}

function Divider() {
  const { theme } = useSettings();
  return <View style={{ height: 1, backgroundColor: theme.line, marginLeft: 18 }} />;
}

function ToggleRow({ title, subtitle, value, onChange }: { title: string; subtitle: string; value: boolean; onChange: (v: boolean) => void }) {
  const { theme } = useSettings();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 17, color: theme.ink }}>{title}</Text>
        <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: theme.muted, marginTop: 2 }}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.line, true: theme.ink }}
        thumbColor={theme.bg}
        ios_backgroundColor={theme.line}
      />
    </View>
  );
}

function LinkRow({ title, subtitle, url }: { title: string; subtitle: string; url: string }) {
  const { theme } = useSettings();
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" style={{ padding: 18 }}>
      <Text style={{ fontFamily: FONTS.semibold, fontSize: 17, color: theme.ink }}>{title}</Text>
      <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: theme.muted, marginTop: 2 }}>{subtitle}</Text>
    </Pressable>
  );
}
