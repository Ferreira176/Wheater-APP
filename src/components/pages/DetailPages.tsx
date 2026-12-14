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
import { deg, hhmm, kmh, pct, type PageProps } from './shared';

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
  if (index === 0 && obs) rows.push({ label: 'Medida em', value: obs.stationName });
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

export function RainPage({ bundle, timeline, index }: PageProps) {
  const theme = useTheme();
  const art = <Umbrella clay={theme.clay} size={210} />;
  if (timeline.mode === 'semana') {
    const d = timeline.days[index];
    const rainyDays = timeline.days.filter((x) => (x.precipProbability ?? 0) >= 50).length;
    return (
      <DetailPage
        art={art}
        title="Chuva"
        rows={[
          { label: 'Probabilidade', value: pct(d?.precipProbability) },
          { label: 'Tempo', value: weatherType(d?.weatherType)?.short ?? '–' },
          { label: 'Dias com chuva', value: `${rainyDays} de ${timeline.days.length}` },
        ]}
        chart={
          <LineChart
            series={[{ values: timeline.days.map((x) => x.precipProbability), bars: true, color: RAIN }]}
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
  const h = timeline.hours[index];
  const wetHours = timeline.hours.filter((x) => (x.precipProbability ?? 0) >= 50).length;
  const prob = h?.precipProbability ?? null;
  return (
    <DetailPage
      art={art}
      title="Chuva"
      rows={[
        { label: 'Probabilidade', value: pct(prob) },
        { label: 'Intensidade', value: (prob ?? 0) < 20 ? 'Sem chuva' : (rainIntensityName(h?.precipIntensity ?? null) ?? '–') },
        { label: 'Horas com chuva', value: `${wetHours} h` },
        { label: 'Hoje', value: pct(bundle.daily[0]?.precipProbability) },
      ]}
      chart={
        <LineChart
          series={[{ values: timeline.hours.map((x) => x.precipProbability), bars: true, color: RAIN }]}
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
        { label: 'Direção', value: directionName(h?.windDirection) ?? '–' },
        { label: 'Força', value: bf ? `Beaufort ${bf.force}` : '–' },
        { label: 'Descrição', value: bf?.name ?? '–' },
      ]}
      chart={<LineChart series={[{ values: timeline.hours.map((x) => x.windSpeed) }]} labels={timeline.labels} selected={index} min={0} />}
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
  const rows: Row[] = [
    { label: 'Índice UV', value: uv !== null ? `${uv.toFixed(1).replace('.', ',')} · ${uvLevel(uv)}` : '–' },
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
