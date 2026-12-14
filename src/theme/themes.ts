/**
 * Temas de cor. Cada tema define poucas cores: fundo, tinta, texto secundário,
 * superfície (cartões, trilho do slider) e a cor das ilustrações escuras.
 */
export interface Theme {
  id: ThemeId;
  name: string;
  dark: boolean;
  bg: string;
  ink: string;
  muted: string;
  /** Linhas e trilhos */
  line: string;
  surface: string;
  /** Texto sobre `ink` (ex.: linha destacada, botão) */
  onInk: string;
  accent: string;
  /** Cores das esferas escuras das ilustrações (brilho, base, sombra) */
  clay: [string, string, string];
}

export type ThemeId =
  | 'papel'
  | 'meia-noite'
  | 'areia'
  | 'salvia'
  | 'nevoa'
  | 'tijolo'
  | 'oceano'
  | 'rosa'
  | 'lavanda'
  | 'limao'
  | 'ceu'
  | 'menta'
  | 'cobalto'
  | 'floresta'
  | 'ameixa';

export const THEMES: Record<ThemeId, Theme> = {
  papel: {
    id: 'papel',
    name: 'Papel',
    dark: false,
    bg: '#FFFFFF',
    ink: '#141414',
    muted: '#6E6E73',
    line: '#E4E4E6',
    surface: '#F0F0F1',
    onInk: '#FFFFFF',
    accent: '#F0362A',
    clay: ['#8C8C92', '#3A3A3F', '#0E0E10'],
  },
  'meia-noite': {
    id: 'meia-noite',
    name: 'Meia-noite',
    dark: true,
    bg: '#0F0F11',
    ink: '#F2F2EF',
    muted: '#8D8D93',
    line: '#2A2A2E',
    surface: '#1C1C20',
    onInk: '#0F0F11',
    accent: '#FF5A4A',
    clay: ['#B9B9C0', '#6C6C74', '#2C2C32'],
  },
  areia: {
    id: 'areia',
    name: 'Areia',
    dark: false,
    bg: '#F4E9D8',
    ink: '#2A2118',
    muted: '#7D6E5C',
    line: '#E3D5BF',
    surface: '#EADBC4',
    onInk: '#F4E9D8',
    accent: '#D9542B',
    clay: ['#9C8A74', '#4E4234', '#1F1912'],
  },
  salvia: {
    id: 'salvia',
    name: 'Sálvia',
    dark: false,
    bg: '#DDE8DC',
    ink: '#18261A',
    muted: '#5E7262',
    line: '#C7D8C6',
    surface: '#CFDECE',
    onInk: '#DDE8DC',
    accent: '#E0563A',
    clay: ['#7E9481', '#35473A', '#121C15'],
  },
  nevoa: {
    id: 'nevoa',
    name: 'Névoa',
    dark: false,
    bg: '#E3E6F2',
    ink: '#1A1D33',
    muted: '#646A88',
    line: '#CDD2E6',
    surface: '#D5DAEC',
    onInk: '#E3E6F2',
    accent: '#F0503C',
    clay: ['#8B90AC', '#3B3F5C', '#141629'],
  },
  tijolo: {
    id: 'tijolo',
    name: 'Tijolo',
    dark: true,
    bg: '#C8452F',
    ink: '#FFF4EC',
    muted: '#F4C2B3',
    line: '#D9654F',
    surface: '#B63B27',
    onInk: '#C8452F',
    accent: '#FFD166',
    clay: ['#7A2A1D', '#3D130C', '#1A0603'],
  },
  oceano: {
    id: 'oceano',
    name: 'Oceano',
    dark: true,
    bg: '#0E1A3A',
    ink: '#EEF2FF',
    muted: '#93A0C8',
    line: '#22305A',
    surface: '#18254B',
    onInk: '#0E1A3A',
    accent: '#FFC94A',
    clay: ['#B5C0E0', '#6271A0', '#2A3561'],
  },
  rosa: {
    id: 'rosa',
    name: 'Rosa',
    dark: false,
    bg: '#F8DDE2',
    ink: '#2E1419',
    muted: '#86606A',
    line: '#EDC6CE',
    surface: '#F0CDD4',
    onInk: '#F8DDE2',
    accent: '#E8432E',
    clay: ['#A47C86', '#5A3640', '#241015'],
  },
  lavanda: {
    id: 'lavanda',
    name: 'Lavanda',
    dark: false,
    bg: '#E6DDF5',
    ink: '#1F1633',
    muted: '#6C6088',
    line: '#D3C7EB',
    surface: '#DACFEF',
    onInk: '#E6DDF5',
    accent: '#F2573C',
    clay: ['#9586B4', '#463A66', '#18112B'],
  },
  limao: {
    id: 'limao',
    name: 'Limão',
    dark: false,
    bg: '#F6F0B8',
    ink: '#24220E',
    muted: '#76703F',
    line: '#E6DE98',
    surface: '#EDE5A4',
    onInk: '#F6F0B8',
    accent: '#E5482C',
    clay: ['#9A9468', '#4A4629', '#1C1A0B'],
  },
  ceu: {
    id: 'ceu',
    name: 'Céu',
    dark: false,
    bg: '#D3E9F8',
    ink: '#0F2333',
    muted: '#57728A',
    line: '#BAD8EE',
    surface: '#C4DFF2',
    onInk: '#D3E9F8',
    accent: '#F04A32',
    clay: ['#7895AE', '#2F4A62', '#0D1B28'],
  },
  menta: {
    id: 'menta',
    name: 'Menta',
    dark: false,
    bg: '#D2F2E6',
    ink: '#0E2A20',
    muted: '#547B6C',
    line: '#B6E4D2',
    surface: '#C2EADB',
    onInk: '#D2F2E6',
    accent: '#EE4A35',
    clay: ['#74A091', '#2C5446', '#0C2019'],
  },
  cobalto: {
    id: 'cobalto',
    name: 'Cobalto',
    dark: true,
    bg: '#2F4FD8',
    ink: '#F2F5FF',
    muted: '#BFCBFA',
    line: '#4864E2',
    surface: '#2643C2',
    onInk: '#2F4FD8',
    accent: '#FFD24A',
    clay: ['#1E2F86', '#101A52', '#060A24'],
  },
  floresta: {
    id: 'floresta',
    name: 'Floresta',
    dark: true,
    bg: '#12291E',
    ink: '#EAF4EC',
    muted: '#8FAE9A',
    line: '#21402F',
    surface: '#1A3627',
    onInk: '#12291E',
    accent: '#FF8A4C',
    clay: ['#A9C7B2', '#5B806A', '#25412F'],
  },
  ameixa: {
    id: 'ameixa',
    name: 'Ameixa',
    dark: true,
    bg: '#2A1430',
    ink: '#F7ECF8',
    muted: '#B394BA',
    line: '#40234A',
    surface: '#361C3E',
    onInk: '#2A1430',
    accent: '#FF6B5A',
    clay: ['#C3A6CA', '#79567F', '#3A1F40'],
  },
};

export const THEME_ORDER: ThemeId[] = [
  'papel',
  'meia-noite',
  'areia',
  'rosa',
  'lavanda',
  'limao',
  'salvia',
  'menta',
  'ceu',
  'nevoa',
  'tijolo',
  'cobalto',
  'oceano',
  'floresta',
  'ameixa',
];
