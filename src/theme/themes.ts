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
  | 'ambar'
  | 'coral'
  | 'pessego'
  | 'pistacio'
  | 'gelo'
  | 'alpha'
  | 'tempestade'
  | 'aurora'
  | 'vinho'
  | 'ultravioleta'
  | 'grafite';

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
  ambar: {
    id: 'ambar',
    name: 'Âmbar',
    dark: false,
    bg: '#FFD45C',
    ink: '#211800',
    muted: '#7E6727',
    line: '#E0BA4F',
    surface: '#EDC555',
    onInk: '#FFD45C',
    accent: '#C2410C',
    clay: ['#9D8E66', '#5C4300', '#201700'],
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    dark: false,
    bg: '#FF8466',
    ink: '#230A04',
    muted: '#7F3D2D',
    line: '#E07358',
    surface: '#ED7A5E',
    onInk: '#FF8466',
    accent: '#FFE14D',
    clay: ['#A67970', '#6B2010', '#250B06'],
  },
  pessego: {
    id: 'pessego',
    name: 'Pêssego',
    dark: false,
    bg: '#FFE6D5',
    ink: '#2E160C',
    muted: '#866D60',
    line: '#E2C9B9',
    surface: '#EED5C5',
    onInk: '#FFE6D5',
    accent: '#F25C2A',
    clay: ['#AF9286', '#7A4A36', '#2B1A13'],
  },
  pistacio: {
    id: 'pistacio',
    name: 'Pistácio',
    dark: false,
    bg: '#CFE8AE',
    ink: '#14210B',
    muted: '#63754F',
    line: '#B5CC97',
    surface: '#C0D8A1',
    onInk: '#CFE8AE',
    accent: '#E4572E',
    clay: ['#8C9C7F', '#3F5A2A', '#161F0F'],
  },
  gelo: {
    id: 'gelo',
    name: 'Gelo',
    dark: false,
    bg: '#DDEBFA',
    ink: '#0C1B2E',
    muted: '#647284',
    line: '#C0CEDD',
    surface: '#CCDAEA',
    onInk: '#DDEBFA',
    accent: '#FF6B3D',
    clay: ['#899AAD', '#3A5677', '#141E2A'],
  },
  alpha: {
    id: 'alpha',
    name: 'Alpha',
    dark: true,
    bg: '#10172A',
    ink: '#F5F1E6',
    muted: '#8E8F91',
    line: '#353A48',
    surface: '#252B3B',
    onInk: '#10172A',
    accent: '#F0AE1E',
    clay: ['#B1B8CC', '#8792B0', '#343C52'],
  },
  tempestade: {
    id: 'tempestade',
    name: 'Tempestade',
    dark: true,
    bg: '#232A38',
    ink: '#E8EDF5',
    muted: '#8F95A0',
    line: '#434956',
    surface: '#353C49',
    onInk: '#232A38',
    accent: '#FFC247',
    clay: ['#B3BBCA', '#8A96AD', '#424A5B'],
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora',
    dark: true,
    bg: '#0A2A2B',
    ink: '#E6FFF6',
    muted: '#839F9B',
    line: '#2D4C4B',
    surface: '#1E3D3D',
    onInk: '#0A2A2B',
    accent: '#3FE0A0',
    clay: ['#A1C7C2', '#6FA9A1', '#28504E'],
  },
  vinho: {
    id: 'vinho',
    name: 'Vinho',
    dark: true,
    bg: '#2B0F19',
    ink: '#FCE9EF',
    muted: '#9E878F',
    line: '#4C323B',
    surface: '#3E232C',
    onInk: '#2B0F19',
    accent: '#FF6B8A',
    clay: ['#C6A8B3', '#A8798A', '#502F3B'],
  },
  ultravioleta: {
    id: 'ultravioleta',
    name: 'Ultravioleta',
    dark: true,
    bg: '#1B0F3B',
    ink: '#EEE6FF',
    muted: '#8F85A7',
    line: '#3D315A',
    surface: '#2E224D',
    onInk: '#1B0F3B',
    accent: '#B98CFF',
    clay: ['#B6AAD6', '#8E7CC0', '#3E3063'],
  },
  grafite: {
    id: 'grafite',
    name: 'Grafite e ouro',
    dark: true,
    bg: '#161616',
    ink: '#F3C34B',
    muted: '#907533',
    line: '#39321E',
    surface: '#2A261B',
    onInk: '#161616',
    accent: '#F3C34B',
    clay: ['#B3ADA2', '#8A8170', '#393631'],
  },
};

export const THEME_ORDER: ThemeId[] = [
  'papel',
  'meia-noite',
  'ambar',
  'coral',
  'pessego',
  'pistacio',
  'gelo',
  'alpha',
  'tempestade',
  'aurora',
  'vinho',
  'ultravioleta',
  'grafite',
];
