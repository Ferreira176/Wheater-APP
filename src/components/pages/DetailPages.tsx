import { sunTimes } from '@/domain/sun';
import { moonPhase, moonPhaseName, sunElevation } from '@/domain/astro';
import { formatTemp } from '@/domain/format';
import { beaufort, dewPoint, directionName, rainIntensityName, uvLevel, windClassName } from '@/domain/meteo';
import { dayOf, hoursOfDay, mean, nightAt } from '@/domain/timeline';
import { weatherType } from '@/domain/weatherTypes';
import { useTheme } from '@/state/SettingsContext';

import { BigTemperature } from '../BigTemperature';
import { DetailPage, type Row } from '../DetailPage';
import { Droplet, Umbrella, Windsock } from '../illustrations/Objects';
import { WeatherIllustration } from '../illustrations/WeatherIllustration';
import { LineChart } from '../LineChart';
import { deg, hhmm, hpa, kmh, mm, pct, type PageProps } from './shared';

const RAIN = '#4C8DF6';

export function TemperaturePage({ bundle, timeline, index }: PageProps) {
  if (timeline.mode === 'semana') {
    const d = timeline.days[index];
    const rows: Row[] = [
      { label: 'Máxima', value: deg(d?.max) },
      { label: 'Mínima', value: deg(d?.min) },
      { label: 'Amplitude', value: d?.max != null && d?.min != null ? `${Math.round(d.max - d.min)}°C` : '–' },
    ];
    return (
      <DetailPage
        art={<BigTemperature value={d?.max ?? null} size={140} />}
        title="Temperatura"
        rows={rows}
        chart={
          <LineChart
            series={[
              { values: timeline.days.map((x) => x.max), label: 'Máxima' },
              { values: timeline.days.map((x) => x.min), secondary: true, label: 'Mínima' },
            ]}
            labels={timeline.labels}
            selected={index}
          />
        }
      />
    );
  }
  const h = timeline.hours[index];
  const temp = index === 0 ? bundle.current.temperature : (h?.temperature ?? null);
  const day = h ? dayOf(bundle, h.time) : bundle.daily[0];
  const rows: Row[] = [
    { label: 'Temperatura', value: deg(temp) },
    { label: 'Sensação', value: deg(h?.feelsLike) },
    { label: 'Máxima do dia', value: deg(day?.max) },
    { label: 'Mínima do dia', value: deg(day?.min) },
    { label: 'Humidade', value: pct(h?.humidity) },
  ];
  if (temp != null && h?.humidity != null) rows.push({ label: 'Ponto de orvalho', value: deg(dewPoint(temp, h.humidity)) });
  const obs = bundle.current.observation;
  if (index === 0 && obs) rows.push({ label: 'Medida em', value: `${obs.stationName}, ${hhmm(obs.time)}` });
  else if (index === 0 && bundle.current.source === 'model') rows.push({ label: 'Fonte', value: `Open-Meteo, ${hhmm(bundle.current.time)}` });
  return (
    <DetailPage
      art={<BigTemperature value={temp} size={140} />}
      title="Temperatura"
      rows={rows}
      chart={
        <LineChart
          series={[
            { values: timeline.hours.map((x) => x.temperature), label: 'Temperatura' },
            { values: timeline.hours.map((x) => x.feelsLike), secondary: true, label: 'Sensação' },
          ]}
          labels={timeline.labels}
          selected={index}
        />
      }
    />
  );
}

/** Há chuva numa hora: mm previstos (se houver) ou probabilidade alta. */
const wetHour = (h: { precipMm?: number | null; precipProbability: number | null }) =>
  h.precipMm != null ? h.precipMm >= 0.1 : (h.precipProbability ?? 0) >= 50;

/** Tipo de chuva pelo tipo de tempo do IPMA, ou pela intensidade. */
function rainKind(type: number | null | undefined, intensity: number | null | undefined, wet: boolean): string {
  if (!wet) return 'Sem chuva';
  const info = weatherType(type);
  if (info && (info.icon === 'rain' || info.icon === 'drizzle' || info.icon === 'storm' || info.icon === 'snow')) return info.short;
  return rainIntensityName(intensity ?? 1) ?? 'Chuva';
}

export function RainPage({ bundle, timeline, index }: PageProps) {
  const theme = useTheme();
  const art = <Umbrella clay={theme.clay} size={210} />;
  const hasMm = bundle.openMeteo;
  if (timeline.mode === 'semana') {
    const d = timeline.days[index];
    const rainyDays = timeline.days.filter((x) => (x.precipSum != null ? x.precipSum >= 1 : (x.precipProbability ?? 0) >= 50)).length;
    const useMm = hasMm && timeline.days.some((x) => x.precipSum != null);
    const maxMm = Math.max(1, ...timeline.days.map((x) => x.precipSum ?? 0));
    return (
      <DetailPage
        art={art}
        title="Chuva"
        rows={[
          ...(d?.precipSum != null ? [{ label: 'Quantidade', value: mm(d.precipSum) }] : []),
          { label: 'Probabilidade', value: pct(d?.precipProbability) },
          { label: 'Tipo', value: rainKind(d?.weatherType, null, (d?.precipSum ?? 0) >= 0.1 || (d?.precipProbability ?? 0) >= 50) },
          { label: 'Dias com chuva', value: `${rainyDays} de ${timeline.days.length}` },
        ]}
        chart={
          useMm ? (
            <LineChart
              series={[{ values: timeline.days.map((x) => x.precipSum ?? null), bars: true, color: RAIN }]}
              labels={timeline.labels}
              selected={index}
              min={0}
              max={Math.ceil(maxMm)}
              unit="mm"
            />
          ) : (
            <LineChart
              series={[{ values: timeline.days.map((x) => x.precipProbability), bars: true, color: RAIN }]}
              labels={timeline.labels}
              selected={index}
              min={0}
              max={100}
              unit="%"
            />
          )
        }
      />
    );
  }
  const h = timeline.hours[index];
  const wetHours = timeline.hours.filter(wetHour).length;
  const today = bundle.daily[0];
  const todayMm = today?.precipSum ?? null;
  const useMm = hasMm && timeline.hours.some((x) => x.precipMm != null);
  const maxMm = Math.max(1, ...timeline.hours.map((x) => x.precipMm ?? 0));
  const wet = h ? wetHour(h) : false;
  const rows: Row[] = [
    useMm
      ? { label: index === 0 ? 'Próxima hora' : 'Nesta hora', value: mm(h?.precipMm) }
      : { label: 'Probabilidade', value: pct(h?.precipProbability) },
    ...(useMm ? [{ label: 'Probabilidade', value: pct(h?.precipProbability) }] : []),
    { label: 'Tipo', value: rainKind(h?.weatherType, h?.precipIntensity, wet) },
    { label: 'Horas de chuva', value: `${wetHours} h` },
    { label: 'Hoje', value: todayMm != null ? `${mm(todayMm)} · ${pct(today?.precipProbability)}` : pct(today?.precipProbability) },
  ];
  return (
    <DetailPage
      art={art}
      title="Chuva"
      rows={rows}
      chart={
        useMm ? (
          <LineChart
            series={[{ values: timeline.hours.map((x) => x.precipMm ?? null), bars: true, color: RAIN }]}
            labels={timeline.labels}
            selected={index}
            min={0}
            max={Math.ceil(maxMm * 10) / 10}
            unit="mm"
          />
        ) : (
          <LineChart
            series={[{ values: timeline.hours.map((x) => x.precipProbability), bars: true, color: RAIN }]}
            labels={timeline.labels}
            selected={index}
            min={0}
            max={100}
            unit="%"
          />
        )
      }
    />
  );
}

export function WindPage({ bundle, timeline, index }: PageProps) {
  const theme = useTheme();
  if (timeline.mode === 'semana') {
    const d = timeline.days[index];
    const maxOf = (date: string) => {
      const v = hoursOfDay(bundle, date)
        .map((x) => x.windSpeed)
        .filter((x): x is number => x !== null);
      return v.length ? Math.max(...v) : null;
    };
    const maxima = timeline.days.map((x) => maxOf(x.date));
    return (
      <DetailPage
        art={<Windsock clay={theme.clay} accent={theme.accent} size={210} strength={(maxima[index] ?? 15) / 40} />}
        title="Vento"
        rows={[
          { label: 'Máximo previsto', value: kmh(maxima[index]) },
          ...(d?.windGustMax != null ? [{ label: 'Rajada máxima', value: kmh(d.windGustMax) }] : []),
          { label: 'Classe', value: windClassName(d?.windClass ?? null) ?? '–' },
          { label: 'Direção', value: directionName(d?.windDirection) ?? '–' },
        ]}
        chart={<LineChart series={[{ values: maxima }]} labels={timeline.labels} selected={index} min={0} />}
      />
    );
  }
  const h = timeline.hours[index];
  const speed = h?.windSpeed ?? null;
  const bf = speed !== null ? beaufort(speed) : null;
  return (
    <DetailPage
      art={<Windsock clay={theme.clay} accent={theme.accent} size={210} strength={(speed ?? 10) / 40} />}
      title="Vento"
      rows={[
        { label: 'Velocidade', value: kmh(speed) },
        ...(h?.windGust != null ? [{ label: 'Rajadas', value: kmh(h.windGust) }] : []),
        { label: 'Direção', value: directionName(h?.windDirection) ?? '–' },
        { label: 'Força', value: bf ? `Beaufort ${bf.force}` : '–' },
        { label: 'Descrição', value: bf?.name ?? '–' },
      ]}
      chart={
        <LineChart
          series={[
            { values: timeline.hours.map((x) => x.windSpeed), label: 'Vento' },
            ...(timeline.hours.some((x) => x.windGust != null)
              ? [{ values: timeline.hours.map((x) => x.windGust ?? null), secondary: true, label: 'Rajadas' }]
              : []),
          ]}
          labels={timeline.labels}
          selected={index}
          min={0}
        />
      }
    />
  );
}

export function SunPage({ bundle, timeline, index, now }: PageProps) {
  const theme = useTheme();
  const { latitude, longitude } = bundle.location;
  const week = timeline.mode === 'semana';
  const ref = week ? (timeline.days[index] ? new Date(`${timeline.days[index].date}T12:00:00`) : now) : (timeline.hours[index]?.time ?? now);
  const day = week ? timeline.days[index] : dayOf(bundle, ref);
  const sun = sunTimes(ref, latitude, longitude);
  const daylight = sun ? (sun.sunset.getTime() - sun.sunrise.getTime()) / 60000 : null;
  const night = !week && nightAt(bundle, ref);
  const uv = day?.uvIndex ?? null;
  const uvText = (v: number) => `${v.toFixed(1).replace('.', ',')} · ${uvLevel(v)}`;
  const hourUv = week ? null : (timeline.hours[index]?.uvIndex ?? null);
  const rows: Row[] = [
    { label: week ? 'Índice UV' : 'UV máximo do dia', value: uv !== null ? uvText(uv) : '–' },
    ...(hourUv !== null ? [{ label: 'UV a esta hora', value: uvText(hourUv) }] : []),
    { label: 'Nascer do sol', value: hhmm(sun?.sunrise) },
    { label: 'Pôr do sol', value: hhmm(sun?.sunset) },
    { label: 'Luz do dia', value: daylight !== null ? `${Math.floor(daylight / 60)} h ${Math.round(daylight % 60)} min` : '–' },
    { label: 'Lua', value: moonPhaseName(moonPhase(ref)) },
  ];
  return (
    <DetailPage
      art={<WeatherIllustration icon="clear" night={night} clay={theme.clay} size={210} animated />}
      title="Sol e lua"
      rows={rows}
      chart={
        week ? (
          <LineChart series={[{ values: timeline.days.map((x) => x.uvIndex) }]} labels={timeline.labels} selected={index} min={0} />
        ) : (
          <LineChart
            // Abaixo do horizonte a curva fica achatada em -5°, só para mostrar que é noite.
            series={[{ values: timeline.hours.map((x) => Math.max(-5, Math.round(sunElevation(x.time, latitude, longitude)))) }]}
            labels={timeline.labels}
            selected={index}
            min={-5}
            zero={0}
            unit="°"
          />
        )
      }
    />
  );
}

export function HumidityPage({ bundle, timeline, index }: PageProps) {
  const theme = useTheme();
  const art = <Droplet clay={theme.clay} size={200} />;
  if (timeline.mode === 'semana') {
    const means = timeline.days.map((d) => mean(hoursOfDay(bundle, d.date).map((x) => x.humidity)));
    return (
      <DetailPage
        art={art}
        title="Humidade"
        rows={[{ label: 'Humidade média', value: pct(means[index]) }]}
        chart={<LineChart series={[{ values: means }]} labels={timeline.labels} selected={index} min={0} max={100} unit="%" />}
      />
    );
  }
  const h = timeline.hours[index];
  return (
    <DetailPage
      art={art}
      title="Humidade"
      rows={[
        { label: 'Humidade', value: pct(h?.humidity) },
        {
          label: 'Ponto de orvalho',
          value: h?.temperature != null && h?.humidity != null ? deg(dewPoint(h.temperature, h.humidity)) : '–',
        },
        { label: 'Sensação', value: formatTemp(h?.feelsLike) },
      ]}
      chart={
        <LineChart series={[{ values: timeline.hours.map((x) => x.humidity) }]} labels={timeline.labels} selected={index} min={0} max={100} unit="%" />
      }
    />
  );
}

/** Nome da nebulosidade em percentagem. */
export function cloudName(pct: number | null | undefined): string | null {
  if (pct == null) return null;
  if (pct < 15) return 'Céu limpo';
  if (pct < 45) return 'Pouco nublado';
  if (pct < 80) return 'Muito nublado';
  return 'Encoberto';
}

/** Tendência da pressão nas 3 horas seguintes. */
function pressureTrend(now: number | null | undefined, later: number | null | undefined): string | null {
  if (now == null || later == null) return null;
  const diff = later - now;
  if (diff > 1) return 'A subir';
  if (diff < -1) return 'A descer';
  return 'Estável';
}

/** Visibilidade em km, com aviso de nevoeiro/neblina. */
export function visibilityText(m: number | null | undefined): string {
  if (m == null) return '–';
  const km = m / 1000;
  const v = km < 10 ? km.toFixed(1).replace('.', ',') : String(Math.round(km));
  if (m < 1000) return `${v} km · nevoeiro`;
  if (m < 5000) return `${v} km · neblina`;
  return `${v} km`;
}

function skyIcon(cover: number | null, visibility: number | null | undefined) {
  if (visibility != null && visibility < 1000) return 'fog' as const;
  const c = cover ?? 50;
  return c < 15 ? ('clear' as const) : c < 60 ? ('partly' as const) : ('cloudy' as const);
}

/** Nuvens, nevoeiro e pressão (do Open-Meteo / ECMWF). */
export function SkyPage({ bundle, timeline, index, now }: PageProps) {
  const theme = useTheme();
  if (timeline.mode === 'semana') {
    const d = timeline.days[index];
    const pressures = timeline.days.map((x) => mean(hoursOfDay(bundle, x.date).map((h) => h.pressure ?? null)));
    const cover = d?.cloudCover ?? null;
    return (
      <DetailPage
        art={<WeatherIllustration icon={skyIcon(cover, null)} clay={theme.clay} size={210} />}
        title="Céu"
        rows={[
          { label: 'Nuvens (média)', value: pct(cover) },
          { label: 'Céu', value: cloudName(cover) ?? '–' },
          { label: 'Pressão média', value: hpa(pressures[index]) },
          { label: 'Lua', value: d ? moonPhaseName(moonPhase(new Date(`${d.date}T22:00:00`))) : '–' },
        ]}
        chart={
          <LineChart series={[{ values: timeline.days.map((x) => x.cloudCover ?? null), bars: true }]} labels={timeline.labels} selected={index} min={0} max={100} unit="%" />
        }
      />
    );
  }
  const h = timeline.hours[index];
  const cover = h?.cloudCover ?? null;
  const night = h ? nightAt(bundle, h.time) : false;
  const rows: Row[] = [
    { label: 'Nuvens', value: pct(cover) },
    ...(h?.cloudLow != null ? [{ label: 'Nuvens baixas', value: pct(h.cloudLow) }] : []),
    ...(h?.visibility != null ? [{ label: 'Visibilidade', value: visibilityText(h.visibility) }] : []),
    { label: 'Pressão', value: hpa(h?.pressure) },
    { label: 'Tendência', value: pressureTrend(h?.pressure, timeline.hours[index + 3]?.pressure) ?? '–' },
    { label: 'Lua', value: moonPhaseName(moonPhase(h?.time ?? now)) },
  ];
  return (
    <DetailPage
      art={<WeatherIllustration icon={skyIcon(cover, h?.visibility)} night={night} clay={theme.clay} size={210} date={h?.time} />}
      title="Céu"
      rows={rows}
      chart={
        <LineChart
          series={[
            { values: timeline.hours.map((x) => x.cloudCover ?? null), label: 'Nuvens' },
            ...(timeline.hours.some((x) => x.cloudLow != null)
              ? [{ values: timeline.hours.map((x) => x.cloudLow ?? null), secondary: true, label: 'Baixas' }]
              : []),
          ]}
          labels={timeline.labels}
          selected={index}
          min={0}
          max={100}
          unit="%"
        />
      }
    />
  );
}
