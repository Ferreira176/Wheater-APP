/**
 * Tipos da API do IPMA em duas camadas:
 *
 * 1. `Raw*`: o que vem da rede. Tudo opcional e com tipos largos, porque o IPMA
 *    envia números como texto ("14.3"), usa -99 para "sem dado" e o endpoint
 *    horário (public-data/forecast/aggregate) não é documentado.
 * 2. Tipos normalizados: números reais, `null` em vez de -99 e `Date` em vez de
 *    texto. É só com estes que o resto da app trabalha.
 */

type NumLike = number | string | null | undefined;

// ---------------------------------------------------------------------------
// Respostas cruas
// ---------------------------------------------------------------------------

interface RawLocationItem {
  globalIdLocal?: NumLike;
  local?: string;
  latitude?: NumLike;
  longitude?: NumLike;
  idAreaAviso?: string;
  idDistrito?: NumLike;
  idRegiao?: NumLike;
}

/**
 * public-data/forecast/locations.json (array com ~420 concelhos, não documentado)
 * ou open-data/distrits-islands.json (objeto com `data`, só 35 capitais e ilhas).
 */
export type RawLocationsResponse = RawLocationItem[] | { data?: RawLocationItem[] };

/** open-data/forecast/meteorology/cities/daily/{globalIdLocal}.json */
export interface RawDailyResponse {
  globalIdLocal?: NumLike;
  dataUpdate?: string;
  data?: {
    forecastDate?: string;
    tMin?: NumLike;
    tMax?: NumLike;
    precipitaProb?: NumLike;
    idWeatherType?: NumLike;
    classWindSpeed?: NumLike;
    predWindDir?: string;
    classPrecInt?: NumLike;
  }[];
}

/** Uma entrada de public-data/forecast/aggregate/{globalIdLocal}.json */
export interface RawAggregateEntry {
  /** 1 = horária, 3 = de 3 em 3 horas, 24 = resumo diário */
  idPeriodo?: NumLike;
  dataPrev?: string;
  dataUpdate?: string;
  globalIdLocal?: NumLike;
  idTipoTempo?: NumLike;
  probabilidadePrecipita?: NumLike;
  idIntensidadePrecipita?: NumLike;
  // horária e 3 em 3 horas
  tMed?: NumLike;
  hR?: NumLike;
  utci?: NumLike;
  ffVento?: NumLike;
  ddVento?: string;
  // diária
  tMin?: NumLike;
  tMax?: NumLike;
  iUv?: NumLike;
  idFfxVento?: NumLike;
}

/** open-data/weather-type-classe.json */
export interface RawWeatherTypesResponse {
  data?: { idWeatherType?: NumLike; descWeatherTypePT?: string }[];
}

/** open-data/wind-speed-daily-classe.json */
export interface RawWindClassesResponse {
  data?: { classWindSpeed?: NumLike; descClassWindSpeedDailyPT?: string }[];
}

/** open-data/observation/meteorology/stations/stations.json */
export type RawStationsResponse = {
  geometry?: { coordinates?: NumLike[] };
  properties?: { idEstacao?: NumLike; localEstacao?: string };
}[];

/** open-data/observation/meteorology/stations/observations.json: hora → estação → observação */
export type RawObservationsResponse = Record<
  string,
  Record<
    string,
    {
      temperatura?: NumLike;
      humidade?: NumLike;
      intensidadeVentoKM?: NumLike;
      precAcumulada?: NumLike;
    } | null
  >
>;

/** open-data/forecast/meteorology/uv/uv.json */
export type RawUvResponse = { globalIdLocal?: NumLike; data?: string; iUv?: NumLike }[];

/** open-data/forecast/warnings/warnings_www.json */
export type RawWarningsResponse = {
  idAreaAviso?: string;
  awarenessTypeName?: string;
  awarenessLevelID?: string;
  startTime?: string;
  endTime?: string;
  text?: string;
}[];

// ---------------------------------------------------------------------------
// Tipos normalizados
// ---------------------------------------------------------------------------

export interface Location {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  /** Código da área de avisos (ex.: "LSB"). */
  warningArea: string | null;
  /** Só nas ilhas, para distinguir nomes repetidos (há uma Calheta na Madeira e outra nos Açores). */
  region?: 'Madeira' | 'Açores';
}

export interface DailyForecast {
  /** Dia no formato AAAA-MM-DD. */
  date: string;
  min: number | null;
  max: number | null;
  /** 0 a 100 */
  precipProbability: number | null;
  weatherType: number | null;
  /** Classe IPMA de 1 (fraco) a 4 (muito forte). */
  windClass: number | null;
  windDirection: string | null;
  uvIndex: number | null;
  /** Do Open-Meteo, quando disponível: chuva total do dia (mm). */
  precipSum?: number | null;
  /** Do Open-Meteo: rajada máxima do dia (km/h). */
  windGustMax?: number | null;
  /** Do Open-Meteo: nebulosidade média do dia (%). */
  cloudCover?: number | null;
}

export interface HourlyForecast {
  time: Date;
  /** Intervalo que a entrada representa: 1 ou 3 horas. */
  periodHours: 1 | 3;
  temperature: number | null;
  feelsLike: number | null;
  precipProbability: number | null;
  /** Classe IPMA da intensidade: 1 fraca, 2 moderada, 3 forte. */
  precipIntensity: number | null;
  weatherType: number | null;
  /** km/h (unidade assumida: o endpoint não é documentado). */
  windSpeed: number | null;
  windDirection: string | null;
  humidity: number | null;
  // Complementos do Open-Meteo (ausentes ou null quando o Open-Meteo falha).
  /** Nebulosidade, 0 a 100 %. */
  cloudCover?: number | null;
  /** Nuvens baixas (inclui nevoeiro), 0 a 100 %. */
  cloudLow?: number | null;
  /** Visibilidade, em metros. */
  visibility?: number | null;
  /** Pressão ao nível do mar, hPa. */
  pressure?: number | null;
  uvIndex?: number | null;
  /** Chuva prevista no período, mm. */
  precipMm?: number | null;
  /** Rajada, km/h. */
  windGust?: number | null;
}

export interface Station {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface Observation {
  stationId: number;
  stationName: string;
  /** Distância do local à estação, em km. */
  distanceKm: number;
  time: Date;
  temperature: number;
  humidity: number | null;
}

export type WarningLevel = 'yellow' | 'orange' | 'red';

export interface Warning {
  area: string;
  type: string;
  level: WarningLevel;
  start: Date;
  end: Date;
  text: string;
}

/** Tudo o que o ecrã principal precisa para uma localidade. */
export interface ForecastBundle {
  location: Location;
  /** Temperatura "agora": estação mais próxima ou, em último caso, a previsão da hora atual. */
  current: {
    temperature: number | null;
    /**
     * station: leitura recente de uma estação do IPMA; model: valor "agora" do
     * Open-Meteo (atualizado de 15 em 15 min), usado quando a estação está atrasada;
     * forecast: previsão da hora atual.
     */
    source: 'station' | 'model' | 'forecast' | 'none';
    /** Hora a que o valor se refere. */
    time?: Date | null;
    observation: Observation | null;
  };
  /** Próximas 24 horas. Vazio se o endpoint horário falhar. */
  hourly: HourlyForecast[];
  /** Todas as horas futuras (horárias nos primeiros dias, de 3 em 3 horas depois). */
  hourlyAll: HourlyForecast[];
  daily: DailyForecast[];
  warnings: Warning[];
  /**
   * Fonte da previsão: o endpoint horário do IPMA, a previsão diária documentada
   * do IPMA, ou o Open-Meteo como reserva quando o IPMA não responde.
   */
  forecastSource: 'aggregate' | 'daily' | 'openmeteo';
  /** Se os complementos do Open-Meteo (nuvens, pressão, UV, mm, rajadas) estão presentes. */
  openMeteo: boolean;
  updatedAt: Date | null;
}
