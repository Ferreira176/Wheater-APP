'use no memo';
// O React Compiler transforma os componentes e a biblioteca dos widgets deixa de os
// conseguir ler (o widget fica transparente). Este ficheiro fica de fora do compilador.

/**
 * Widgets do ecrã inicial (Android), feitos com react-native-android-widget.
 * Só aceitam FlexWidget, TextWidget e SvgWidget: nada de View/Text normais.
 */
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import type { ForecastBundle, HourlyForecast, Location } from '@/api/ipma';
import { nightAt, weekdayShort } from '@/domain/timeline';
import { LEVEL_COLOR } from '@/domain/warnings';
import { weatherType, type WeatherIcon } from '@/domain/weatherTypes';
import type { Theme } from '@/theme/themes';

import { weatherSvg } from './icons';

export const WIDGET_NAMES = ['Agora', 'Horas', 'Semana'] as const;
export type WidgetName = (typeof WIDGET_NAMES)[number];

export interface WidgetProps {
  bundle: ForecastBundle | null;
  location: Location;
  gps: boolean;
  theme: Theme;
  now: Date;
  loading?: boolean;
}

/** As cores do tema são hex simples (#RRGGBB). */
const col = (hex: string) => hex as `#${string}`;

const deg = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(v)}°`);
const hh = (d: Date) => `${String(d.getHours()).padStart(2, '0')}h`;

function iconFor(bundle: ForecastBundle, type: number | null | undefined, time: Date | null): { icon: WeatherIcon; night: boolean } {
  return { icon: weatherType(type)?.icon ?? 'cloudy', night: time ? nightAt(bundle, time) : false };
}

function Frame({ theme, children, label }: { theme: Theme; children: React.ReactNode; label: string }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={label}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: col(theme.bg),
        borderRadius: 26,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {children}
    </FlexWidget>
  );
}

function Place({ theme, location, gps, warningColor }: { theme: Theme; location: Location; gps: boolean; warningColor?: string }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
      {gps ? <TextWidget text="➤ " style={{ fontSize: 10, color: col(theme.ink), fontFamily: 'InterSemiBold' }} /> : null}
      <TextWidget
        text={location.name}
        maxLines={1}
        truncate="END"
        style={{ fontSize: 14, color: col(theme.ink), fontFamily: 'InterSemiBold' }}
      />
      {warningColor ? (
        <FlexWidget style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col(warningColor), marginLeft: 6 }} />
      ) : null}
    </FlexWidget>
  );
}

function NoData({ theme, loading }: { theme: Theme; loading?: boolean }) {
  return (
    <TextWidget
      text={loading ? 'A carregar…' : 'Sem dados. Toca para abrir.'}
      style={{ fontSize: 12, color: col(theme.muted), fontFamily: 'Inter' }}
      maxLines={2}
    />
  );
}

/** Pequeno (2×2): lugar, ícone, temperatura, condição e máx/mín. */
export function NowWidget({ bundle, location, gps, theme, now, loading }: WidgetProps) {
  const label = `AlphaWeather, ${location.name}`;
  if (!bundle) {
    return (
      <Frame theme={theme} label={label}>
        <Place theme={theme} location={location} gps={gps} />
        <NoData theme={theme} loading={loading} />
      </Frame>
    );
  }
  const h = bundle.hourly[0];
  const today = bundle.daily[0];
  const type = h?.weatherType ?? today?.weatherType;
  const { icon, night } = iconFor(bundle, type, h?.time ?? now);
  const warning = bundle.warnings.find((w) => w.start <= now && now < w.end);
  return (
    <Frame theme={theme} label={`${label}, ${deg(bundle.current.temperature)}, ${weatherType(type)?.short ?? ''}`}>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <FlexWidget style={{ flex: 1 }}>
          <Place theme={theme} location={location} gps={gps} warningColor={warning ? LEVEL_COLOR[warning.level] : undefined} />
        </FlexWidget>
        <SvgWidget svg={weatherSvg(icon, night, theme.clay, now)} style={{ width: 46, height: 46 }} />
      </FlexWidget>
      <TextWidget text={deg(bundle.current.temperature)} style={{ fontSize: 46, color: col(theme.ink), fontFamily: 'Anton' }} />
      <FlexWidget style={{ flexDirection: 'column' }}>
        <TextWidget
          text={weatherType(type)?.short ?? ''}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 13, color: col(theme.ink), fontFamily: 'InterSemiBold' }}
        />
        <TextWidget
          text={`Máx ${deg(today?.max)}  Mín ${deg(today?.min)}`}
          maxLines={1}
          style={{ fontSize: 11, color: col(theme.muted), fontFamily: 'Inter' }}
        />
      </FlexWidget>
    </Frame>
  );
}

/** Uma coluna (hora ou dia): rótulo, ícone e temperatura(s). */
function Column({ theme, label, svg, top, bottom, strong }: { theme: Theme; label: string; svg: string; top: string; bottom?: string; strong?: boolean }) {
  return (
    <FlexWidget style={{ flex: 1, flexDirection: 'column', alignItems: 'center' }}>
      <TextWidget text={label} style={{ fontSize: 11, color: strong ? col(theme.ink) : col(theme.muted), fontFamily: strong ? 'InterSemiBold' : 'Inter' }} />
      <SvgWidget svg={svg} style={{ width: 30, height: 30, marginTop: 2, marginBottom: 2 }} />
      <TextWidget text={top} style={{ fontSize: 14, color: col(theme.ink), fontFamily: 'InterSemiBold' }} />
      {bottom ? <TextWidget text={bottom} style={{ fontSize: 11, color: col(theme.muted), fontFamily: 'Inter' }} /> : null}
    </FlexWidget>
  );
}

/** Cabeçalho dos widgets largos: lugar e temperatura de agora com ícone. */
function WideHeader({ bundle, location, gps, theme, now }: WidgetProps & { bundle: ForecastBundle }) {
  const h = bundle.hourly[0];
  const type = h?.weatherType ?? bundle.daily[0]?.weatherType;
  const { icon, night } = iconFor(bundle, type, h?.time ?? now);
  const warning = bundle.warnings.find((w) => w.start <= now && now < w.end);
  return (
    <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center', justifyContent: 'space-between' }}>
      <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
        <Place theme={theme} location={location} gps={gps} warningColor={warning ? LEVEL_COLOR[warning.level] : undefined} />
        <TextWidget
          text={`${weatherType(type)?.short ?? ''} · Máx ${deg(bundle.daily[0]?.max)} Mín ${deg(bundle.daily[0]?.min)}`}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 11, color: col(theme.muted), fontFamily: 'Inter' }}
        />
      </FlexWidget>
      <TextWidget text={deg(bundle.current.temperature)} style={{ fontSize: 34, color: col(theme.ink), fontFamily: 'Anton', marginRight: 4 }} />
      <SvgWidget svg={weatherSvg(icon, night, theme.clay, now)} style={{ width: 40, height: 40 }} />
    </FlexWidget>
  );
}

/** Médio (4×2): agora e as próximas horas (de 2 em 2 h). */
export function HoursWidget(props: WidgetProps) {
  const { bundle, theme, location, now, loading } = props;
  if (!bundle) {
    return (
      <Frame theme={theme} label={`AlphaWeather, ${location.name}`}>
        <Place theme={theme} location={location} gps={props.gps} />
        <NoData theme={theme} loading={loading} />
      </Frame>
    );
  }
  const hours: HourlyForecast[] = bundle.hourly.filter((_, i) => i > 0 && i % 2 === 0).slice(0, 6);
  return (
    <Frame theme={theme} label={`AlphaWeather, ${location.name}, próximas horas`}>
      <WideHeader {...props} bundle={bundle} />
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', marginTop: 6 }}>
        {hours.map((h) => {
          const { icon, night } = iconFor(bundle, h.weatherType, h.time);
          return (
            <Column
              key={h.time.toISOString()}
              theme={theme}
              label={hh(h.time)}
              svg={weatherSvg(icon, night, theme.clay, now)}
              top={deg(h.temperature)}
              bottom={(h.precipProbability ?? 0) >= 30 ? `${Math.round(h.precipProbability ?? 0)}%` : undefined}
            />
          );
        })}
      </FlexWidget>
    </Frame>
  );
}

/** Médio (4×2): próximos dias com máxima e mínima. */
export function WeekWidget(props: WidgetProps) {
  const { bundle, theme, location, now, loading } = props;
  if (!bundle) {
    return (
      <Frame theme={theme} label={`AlphaWeather, ${location.name}`}>
        <Place theme={theme} location={location} gps={props.gps} />
        <NoData theme={theme} loading={loading} />
      </Frame>
    );
  }
  const days = bundle.daily.slice(0, 5);
  return (
    <Frame theme={theme} label={`AlphaWeather, ${location.name}, próximos dias`}>
      <WideHeader {...props} bundle={bundle} />
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', marginTop: 6 }}>
        {days.map((d, i) => (
          <Column
            key={d.date}
            theme={theme}
            strong={i === 0}
            label={i === 0 ? 'Hoje' : weekdayShort(d.date)}
            svg={weatherSvg(weatherType(d.weatherType)?.icon ?? 'cloudy', false, theme.clay, now)}
            top={deg(d.max)}
            bottom={deg(d.min)}
          />
        ))}
      </FlexWidget>
    </Frame>
  );
}

export function renderWidgetByName(name: string, props: WidgetProps) {
  switch (name) {
    case 'Horas':
      return <HoursWidget {...props} />;
    case 'Semana':
      return <WeekWidget {...props} />;
    default:
      return <NowWidget {...props} />;
  }
}
