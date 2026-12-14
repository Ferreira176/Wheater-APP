import type { Warning, WarningLevel } from '@/api/ipma.types';

export const LEVEL_NAME: Record<WarningLevel, string> = {
  yellow: 'Aviso amarelo',
  orange: 'Aviso laranja',
  red: 'Aviso vermelho',
};

export const LEVEL_COLOR: Record<WarningLevel, string> = {
  yellow: '#E8B21F',
  orange: '#EE7D22',
  red: '#E0362A',
};

/** O que cada nível quer dizer, segundo o IPMA. */
export const LEVEL_MEANING: Record<WarningLevel, string> = {
  yellow: 'Risco para algumas atividades que dependem do tempo.',
  orange: 'Tempo de risco moderado a elevado.',
  red: 'Tempo de risco extremo.',
};

/** Áreas de aviso do IPMA (distritos e regiões das ilhas). */
const AREAS: Record<string, string> = {
  AVR: 'Aveiro',
  BJA: 'Beja',
  BRG: 'Braga',
  BGC: 'Bragança',
  CBO: 'Castelo Branco',
  CBR: 'Coimbra',
  EVR: 'Évora',
  FAR: 'Faro',
  GDA: 'Guarda',
  LRA: 'Leiria',
  LSB: 'Lisboa',
  PTG: 'Portalegre',
  PTO: 'Porto',
  STM: 'Santarém',
  STB: 'Setúbal',
  VCT: 'Viana do Castelo',
  VRL: 'Vila Real',
  VIS: 'Viseu',
  MCN: 'Madeira, costa norte',
  MCS: 'Madeira, costa sul',
  MRM: 'Madeira, regiões montanhosas',
  MPS: 'Porto Santo',
  AOR: 'Açores, grupo oriental',
  ACE: 'Açores, grupo central',
  AOC: 'Açores, grupo ocidental',
};

export function areaName(code: string | null | undefined): string | null {
  if (!code) return null;
  return AREAS[code] ?? code;
}

export const isActiveAt = (w: Warning, time: Date) => w.start <= time && time < w.end;

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** "hoje", "amanhã" ou o dia da semana. */
function dayWord(d: Date, now: Date): string {
  if (sameDay(d, now)) return 'hoje';
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(d, tomorrow)) return 'amanhã';
  return WEEKDAYS[d.getDay()];
}

const hh = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Ex.: "Hoje 18:00 até amanhã 12:00", "Quarta 00:00 até 21:00". */
export function warningPeriod(w: Warning, now: Date): string {
  const start = dayWord(w.start, now);
  const end = sameDay(w.start, w.end) ? hh(w.end) : `${dayWord(w.end, now)} ${hh(w.end)}`;
  const text = `${start} ${hh(w.start)} até ${end}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Ex.: "Em vigor", "Começa daqui a 3 h", "Começa amanhã". */
export function warningStatus(w: Warning, now: Date): string {
  if (isActiveAt(w, now)) return 'Em vigor';
  const hours = Math.round((w.start.getTime() - now.getTime()) / 3_600_000);
  if (hours <= 0) return 'Em vigor';
  if (hours < 12) return `Daqui a ${hours} h`;
  return `Começa ${dayWord(w.start, now)}`;
}
