import type { DailyForecast, ForecastBundle, HourlyForecast, Warning } from '@/api/ipma.types';
import { localIsoDate } from '@/api/ipma';

import { weatherType } from './weatherTypes';

/**
 * Frases do ecrã principal.
 *
 * Em vez de uma frase fixa por temperatura, juntam-se "candidatas" (chuva,
 * frio, calor, vento, nevoeiro, mudança de temperatura para amanhã...), cada
 * uma com uma prioridade. Fica a mais importante e, se couber, uma segunda.
 * Cada candidata tem várias versões; a escolhida muda de dia para dia (e de
 * localidade para localidade) mas fica igual durante o mesmo dia.
 */

export interface PhraseInput {
  day: DailyForecast;
  /** Dia anterior (para comparar temperaturas). */
  prev?: DailyForecast;
  /** Dia seguinte (para avisar que amanhã arrefece/aquece). */
  next?: DailyForecast;
  /** Horas que ainda interessam nesse dia (para "vai chover a partir das 15h"). */
  hours: HourlyForecast[];
  warnings: Warning[];
  /** "Hoje", "Amanhã" ou o nome do dia. */
  when: string;
  /** Muda a versão escolhida de cada frase (dia do ano + localidade). */
  seed: number;
}

interface Candidate {
  key: string;
  priority: number;
  texts: string[];
}

const WARNING_LEVEL = {
  yellow: 'amarelo',
  orange: 'laranja',
  red: 'vermelho',
} as const;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function candidates(input: PhraseInput): Candidate[] {
  const { day, prev, next, hours, warnings, when } = input;
  const w = when.toLowerCase();
  const isToday = when === 'Hoje';
  const out: Candidate[] = [];
  const icon = weatherType(day.weatherType)?.icon;
  const max = day.max;
  const min = day.min;
  // Com previsão hora a hora, conta só o que ela diz (a % do dia inteiro inclui a noite).
  const rain = hours.length ? Math.max(0, ...hours.map((h) => h.precipProbability ?? 0)) : (day.precipProbability ?? 0);
  const rainHour = hours.find((h) => (h.precipProbability ?? 0) >= 50);
  // Chuva que só começa à noite (20h ou mais tarde): não é preciso guarda-chuva durante o dia.
  const lateRain = !!rainHour && rainHour.time.getHours() >= 20;
  const wind = Math.max(0, ...hours.map((h) => h.windSpeed ?? 0));
  const hasStorm = icon === 'storm' || hours.some((h) => weatherType(h.weatherType)?.icon === 'storm');

  const serious = warnings.find((x) => x.level !== 'yellow');
  if (serious) {
    out.push({
      key: 'aviso',
      priority: 100,
      texts: [
        `Aviso ${WARNING_LEVEL[serious.level]} de ${serious.type.toLowerCase()}. Fica atento ao IPMA.`,
        `Há aviso ${WARNING_LEVEL[serious.level]} de ${serious.type.toLowerCase()}. Cuidado lá fora.`,
      ],
    });
  }

  // Hora em que começa (texto "15h"); "agora" se já está a chover na primeira hora.
  const startOf = (h: HourlyForecast | undefined) =>
    h ? (hours[0] === h && isToday ? 'agora' : `${String(h.time.getHours()).padStart(2, '0')}h`) : null;
  // "a partir das 15h" / "amanhã a partir das 9h"
  const fromText = (t: string) => (isToday ? `a partir das ${t}` : `${w} a partir das ${t}`);

  if (hasStorm) {
    const t = startOf(hours.find((h) => weatherType(h.weatherType)?.icon === 'storm'));
    out.push({
      key: 'trovoada',
      priority: 90,
      texts:
        t === 'agora'
          ? ['Há trovoada por perto. Se puderes, fica por casa.', 'Trovoada agora: guarda-chuva e longe de zonas abertas.']
          : t
            ? [
                `Trovoada ${fromText(t)}. Se puderes, fica por casa.`,
                `Vem aí trovoada por volta das ${t}: leva guarda-chuva e evita zonas abertas.`,
              ]
            : ['Vem aí trovoada. Se puderes, fica por casa.', 'Trovoada à vista: leva guarda-chuva e evita zonas abertas.'],
    });
  } else if (rain >= 50 && lateRain && isToday) {
    const t = startOf(rainHour)!;
    out.push({
      key: 'chuva-noite',
      priority: 50,
      texts: [
        `Durante o dia fica seco. A chuva só chega por volta das ${t}.`,
        `Chuva só à noite, a partir das ${t}. Se voltares tarde, leva guarda-chuva.`,
      ],
    });
  } else if (rain >= 50) {
    const t = startOf(rainHour);
    const end = rainHour ? hours.slice(hours.indexOf(rainHour)).find((h) => (h.precipProbability ?? 0) < 30) : undefined;
    const until = end ? ` até às ${String(end.time.getHours()).padStart(2, '0')}h` : '';
    out.push({
      key: 'chuva',
      priority: 85,
      texts:
        t === 'agora'
          ? [
              `Está a chover${until ? `, e continua${until}` : ''}. Leva guarda-chuva.`,
              `Chuva agora${until}. Não saias sem guarda-chuva.`,
            ]
          : t
            ? [
                `Leva guarda-chuva, vai chover ${fromText(t)}.`,
                `Chuva a caminho por volta das ${t}. Guarda-chuva na mala.`,
                `${isToday ? 'Às' : `${when} às`} ${t} começa a chover. Não saias sem guarda-chuva.`,
              ]
            : [
                `Leva guarda-chuva, ${w} vai chover.`,
                `${when} é dia de chuva. Guarda-chuva à porta.`,
                `${when} a chuva vai marcar o dia. Não te esqueças do guarda-chuva.`,
              ],
    });
  } else if (rain >= 30) {
    const t = startOf(hours.find((h) => (h.precipProbability ?? 0) >= 30));
    out.push({
      key: 'aguaceiro',
      priority: 60,
      texts:
        t && t !== 'agora'
          ? [
              `Pode cair um aguaceiro por volta das ${t}. Um guarda-chuva pequeno não pesa.`,
              `${when} pode chover um pouco ${fromText(t).replace(`${w} `, '')}. Leva guarda-chuva por precaução.`,
            ]
          : [
              'Pode cair um aguaceiro. Um guarda-chuva pequeno não pesa.',
              `${when} pode chover um pouco. Leva guarda-chuva por precaução.`,
            ],
    });
  }

  if (max !== null && max < 10) {
    out.push({
      key: 'frio',
      priority: 78,
      texts: [
        `Leva casaco, ${w} vai estar frio.`,
        'Frio a sério. Casaco quente, cachecol e luvas.',
        `${when} o frio não perdoa. Agasalha-te bem.`,
      ],
    });
  } else if (min !== null && min <= 3) {
    out.push({
      key: 'gelado',
      priority: 75,
      texts: ['Manhã gelada. Leva casaco quente.', `${when} começa gelado. Agasalha-te antes de sair.`],
    });
  }

  if (max !== null && max >= 32) {
    out.push({
      key: 'calor-forte',
      priority: 80,
      texts: [
        'Calor a sério. Bebe muita água e foge do sol do meio-dia.',
        `${when} vai estar muito calor. Sombra e água por perto.`,
      ],
    });
  } else if (max !== null && max >= 26) {
    out.push({
      key: 'calor',
      priority: 55,
      texts: ['Dia quente: roupa leve e protetor solar.', `${when} vai estar calor, aproveita a esplanada.`],
    });
  }

  // Comparação com o dia seguinte (frase de hoje) ou com o anterior (frase de amanhã)
  if (isToday && next?.max != null && max !== null) {
    const delta = Math.round(next.max - max);
    if (delta <= -3)
      out.push({
        key: 'amanha-frio',
        priority: 70,
        texts: ['Amanhã vai estar mais frio, leva casaco.', `Amanhã arrefece ${-delta} graus. Prepara o casaco.`],
      });
    else if (delta >= 3)
      out.push({
        key: 'amanha-quente',
        priority: 50,
        texts: ['Amanhã aquece uns graus.', `Amanhã vai estar ${delta} graus mais quente.`],
      });
  } else if (!isToday && prev?.max != null && max !== null) {
    const delta = Math.round(max - prev.max);
    if (delta <= -3)
      out.push({
        key: 'mais-frio',
        priority: 72,
        texts: [`Leva casaco, ${w} vai estar mais frio do que hoje.`, `${when} arrefece ${-delta} graus. Casaco no cabide.`],
      });
    else if (delta >= 3)
      out.push({
        key: 'mais-quente',
        priority: 50,
        texts: [`${when} vai estar mais quente do que hoje.`],
      });
  }

  if (wind >= 40 || (day.windClass ?? 0) >= 3) {
    out.push({
      key: 'vento',
      priority: 65,
      texts: ['Vento forte, segura bem o chapéu.', `${when} vai ventar bastante. Cuidado com os guarda-chuvas.`],
    });
  }
  if (icon === 'fog') {
    out.push({
      key: 'nevoeiro',
      priority: 60,
      texts: ['Nevoeiro pela manhã, cuidado na estrada.', 'Dia de nevoeiro. Luzes acesas ao volante.'],
    });
  }
  if (icon === 'frost') {
    out.push({
      key: 'geada',
      priority: 62,
      texts: ['Pode haver geada. Atenção ao gelo nos carros e na estrada.'],
    });
  }
  if (max !== null && min !== null && max - min >= 10) {
    out.push({
      key: 'camadas',
      priority: 45,
      texts: ['Manhã fresca e tarde amena: veste por camadas.', 'Começa frio e aquece à tarde. Roupa por camadas.'],
    });
  }
  if ((day.uvIndex ?? 0) >= 6) {
    out.push({
      key: 'uv',
      priority: 40,
      texts: ['Sol forte, não te esqueças do protetor.'],
    });
  }

  // Frase de base, pela temperatura e pelo céu
  if (max !== null && max >= 10 && max < 26) {
    const sunny = icon === 'clear' || icon === 'partly';
    if (max < 15)
      out.push({
        key: 'fresco',
        priority: 30,
        texts: [
          `${when} vai estar fresco, leva um casaco.`,
          'Fresquinho. Um casaco dá jeito.',
          `Dia fresco, não saias sem casaco.`,
        ],
      });
    else if (max < 20)
      out.push({
        key: 'ameno',
        priority: 30,
        texts: sunny
          ? [
              'Dia ameno e com sol, bom para passear.',
              'Céu limpo e temperatura agradável. Aproveita.',
              'Sol e temperatura amena. Uma camisola chega.',
            ]
          : [
              'Dia ameno e cinzento. Uma camisola chega.',
              'Temperatura amena, sem grandes surpresas.',
              `${when} nem frio nem calor. Uma camisola resolve.`,
            ],
      });
    else
      out.push({
        key: 'agradavel',
        priority: 30,
        texts: sunny
          ? ['Está um dia ótimo para andar lá fora.', 'Temperatura perfeita e sol. Aproveita a rua.']
          : ['Temperatura agradável, mesmo com nuvens.', `${when} vai estar um dia agradável.`],
      });
  }
  return out;
}

export function buildPhrase(input: PhraseInput): string | null {
  const list = candidates(input).sort((a, b) => b.priority - a.priority);
  if (list.length === 0) return null;
  const pick = (c: Candidate) => c.texts[(input.seed + hash(c.key)) % c.texts.length];
  const first = pick(list[0]);
  // Segunda frase: só se for relevante e a frase total não ficar longa.
  const second = list.slice(1).find((c) => c.priority >= 45);
  if (second) {
    const text = pick(second);
    if (first.length + text.length <= 84) return `${first} ${text}`;
  }
  return first;
}

function seedFor(bundle: ForecastBundle, date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const dayOfYear = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
  return dayOfYear * 7 + bundle.location.id;
}

/** Frase para o ecrã "Agora": fala de hoje, ou de amanhã depois das 20h. */
export function phraseForNow(bundle: ForecastBundle, now: Date, options: { noWarnings?: boolean } = {}): string | null {
  const useTomorrow = now.getHours() >= 20 && bundle.daily.length > 1;
  const i = useTomorrow ? 1 : 0;
  return phraseForDay(bundle, i, now, options);
}

/** Frase para um dia da previsão (0 = hoje). */
export function phraseForDay(
  bundle: ForecastBundle,
  index: number,
  now = new Date(),
  options: { when?: string; allHours?: boolean; noWarnings?: boolean } = {},
): string | null {
  const day = bundle.daily[index];
  if (!day) return null;
  const when = options.when ?? (index === 0 ? 'Hoje' : index === 1 ? 'Amanhã' : capitalize(weekday(day.date)));
  const hours =
    index === 0 && !options.allHours
      ? bundle.hourly.filter((h) => localIsoDate(h.time) === day.date && h.time.getTime() >= now.getTime() - 3_600_000)
      : // Outros dias (e o resumo da manhã): a partir das 6h, que a madrugada não conta.
        bundle.hourlyAll.filter((h) => localIsoDate(h.time) === day.date && h.time.getHours() >= 6);
  const warnings = options.noWarnings
    ? []
    : bundle.warnings.filter((w) => localIsoDate(w.start) <= day.date && localIsoDate(w.end) >= day.date);
  return buildPhrase({
    day,
    prev: bundle.daily[index - 1],
    next: bundle.daily[index + 1],
    hours,
    warnings,
    when,
    seed: seedFor(bundle, day.date),
  });
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function weekday(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d, 12).getDay()];
}
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
