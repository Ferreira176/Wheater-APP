import { beforeAll, describe, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isValidElement, type ReactElement, type ReactNode } from 'react';

import { clearMemoryCache } from '@/api/cache';
import { getForecastBundle, LISBOA, type ForecastBundle } from '@/api/ipma';
import { THEMES } from '@/theme/themes';
import { weatherSvg } from '@/widget/icons';
import { renderWidget } from '@/widget/render';
import { HoursWidget, NowWidget, WeekWidget, type WidgetProps } from '@/widget/WeatherWidgets';

import aggregate from './fixtures/aggregate-lisboa.json';
import ecmwf from './fixtures/ecmwf-lisboa.json';
import observations from './fixtures/observations.json';
import openmeteo from './fixtures/openmeteo-lisboa.json';
import stations from './fixtures/stations.json';
import uv from './fixtures/uv.json';
import warnings from './fixtures/warnings.json';

// O módulo nativo dos widgets não existe nos testes: usar só os componentes (JS puro) da biblioteca.
jest.mock('react-native-android-widget', () => {
  const lib = 'react-native-android-widget/lib/commonjs/widgets';
  return {
    FlexWidget: jest.requireActual<{ FlexWidget: unknown }>(`${lib}/FlexWidget`).FlexWidget,
    TextWidget: jest.requireActual<{ TextWidget: unknown }>(`${lib}/TextWidget`).TextWidget,
    SvgWidget: jest.requireActual<{ SvgWidget: unknown }>(`${lib}/SvgWidget`).SvgWidget,
  };
});

// A mesma função que a biblioteca usa para transformar o JSX no que o Android desenha.
const { buildWidgetTree } = jest.requireActual<{ buildWidgetTree: (el: ReactElement) => { type: string; children?: unknown[] } }>(
  'react-native-android-widget/lib/commonjs/api/build-widget-tree',
);

const NOW = new Date('2026-12-14T11:20:00');

/**
 * Converte a árvore do widget em HTML aproximado (flexbox), para pré-visualizar
 * e para os testes procurarem textos. Não é o desenho final do Android.
 */
function toHtml(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(toHtml).join('');
  if (!isValidElement(node)) return '';
  const el = node as ReactElement<Record<string, unknown> & { style?: Record<string, unknown>; children?: ReactNode }>;
  const type = el.type as { __name__?: string } & ((p: unknown) => ReactNode);
  const st = el.props.style ?? {};
  const px = (v: unknown) => (typeof v === 'number' ? `${v}px` : v === 'match_parent' ? '100%' : 'auto');
  const css = [
    st.width !== undefined ? `width:${px(st.width)}` : '',
    st.height !== undefined ? `height:${px(st.height)}` : '',
    st.backgroundColor ? `background:${st.backgroundColor}` : '',
    st.borderRadius ? `border-radius:${st.borderRadius}px` : '',
    st.padding ? `padding:${st.padding}px` : '',
    st.marginTop ? `margin-top:${st.marginTop}px` : '',
    st.marginBottom ? `margin-bottom:${st.marginBottom}px` : '',
    st.marginLeft ? `margin-left:${st.marginLeft}px` : '',
    st.marginRight ? `margin-right:${st.marginRight}px` : '',
    st.flex ? `flex:${st.flex};min-width:0` : '',
    st.color ? `color:${st.color}` : '',
    st.fontSize ? `font-size:${st.fontSize}px;line-height:1.15` : '',
    st.fontFamily ? `font-family:${st.fontFamily}` : '',
  ]
    .filter(Boolean)
    .join(';');
  switch (type.__name__) {
    case 'FlexWidget':
    case 'LinearLayoutWidget':
      return `<div style="display:flex;box-sizing:border-box;flex-direction:${st.flexDirection ?? 'column'};align-items:${st.alignItems ?? 'stretch'};justify-content:${st.justifyContent ?? 'flex-start'};${css}">${toHtml(el.props.children)}</div>`;
    case 'TextWidget':
      return `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${css}">${String(el.props.text)}</div>`;
    case 'SvgWidget':
      return `<div style="flex:none;${css}">${String(el.props.svg).replace('width="100" height="100"', 'width="100%" height="100%"')}</div>`;
    default:
      return toHtml(type(el.props));
  }
}

let bundle: ForecastBundle;

beforeAll(async () => {
  clearMemoryCache();
  await AsyncStorage.clear();
  const responses: Record<string, unknown> = {
    '/public-data/forecast/aggregate/1110600.json': aggregate,
    '/open-data/observation/meteorology/stations/stations.json': stations,
    '/open-data/observation/meteorology/stations/observations.json': observations,
    '/open-data/forecast/warnings/warnings_www.json': warnings,
    '/open-data/forecast/meteorology/uv/uv.json': uv,
  };
  globalThis.fetch = jest.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('open-meteo.com')) return new Response(JSON.stringify(url.includes('/v1/ecmwf') ? ecmwf : openmeteo));
    const path = url.replace('https://api.ipma.pt', '');
    return path in responses ? new Response(JSON.stringify(responses[path])) : new Response('', { status: 503 });
  }) as typeof fetch;
  bundle = await getForecastBundle(LISBOA, NOW);
});

const props = (theme = THEMES.papel): WidgetProps => ({ bundle, location: LISBOA, gps: true, theme, now: NOW });

describe('widgets', () => {
  test('Agora mostra o lugar, a temperatura e a condição', () => {
    const html = toHtml(<NowWidget {...props()} />);
    expect(html).toContain('Lisboa');
    expect(html).toContain('12°');
    expect(html).toContain('Máx 15°');
  });

  test('Horas mostra 6 horas e Semana mostra 5 dias (os que houver)', () => {
    expect(toHtml(<HoursWidget {...props()} />).match(/\d\dh</g)?.length).toBe(6);
    const week = toHtml(<WeekWidget {...props()} />);
    expect(week).toContain('Hoje');
    expect(week).toContain('Ter');
  });

  test('sem dados mostra só o lugar e um aviso', () => {
    expect(toHtml(<NowWidget {...props()} bundle={null} />)).toContain('Sem dados');
  });

  test('a biblioteca consegue converter todos os widgets (senão ficam transparentes)', () => {
    for (const el of [<NowWidget key="a" {...props()} />, <HoursWidget key="h" {...props()} />, <WeekWidget key="w" {...props()} />]) {
      const tree = buildWidgetTree(el);
      expect(tree.type).toBeTruthy();
      expect(tree.children?.length).toBeGreaterThan(0);
    }
    expect(buildWidgetTree(<NowWidget {...props()} bundle={null} loading />).type).toBeTruthy();
  });

  test('tema automático dá versões clara e escura', () => {
    const r = renderWidget('Agora', { bundle, location: LISBOA, gps: true, theme: 'auto' }, NOW);
    expect('light' in r && 'dark' in r).toBe(true);
  });

  test('os ícones são SVG válido para todos os tipos de tempo', () => {
    for (const icon of ['clear', 'partly', 'cloudy', 'drizzle', 'rain', 'storm', 'snow', 'fog', 'frost'] as const) {
      for (const night of [false, true]) {
        const svg = weatherSvg(icon, night, THEMES.papel.clay, NOW);
        expect(svg.startsWith('<svg') && svg.endsWith('</svg>')).toBe(true);
        expect(svg).not.toContain('NaN');
      }
    }
  });

  // Pré-visualizações em HTML (para gerar as imagens do seletor de widgets): WIDGET_PREVIEW=pasta
  const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.WIDGET_PREVIEW;
  (out ? test : test.skip)('gera pré-visualizações', () => {
    const page = (body: string) =>
      `<html><head><style>@font-face{font-family:Anton;src:url(Anton.ttf)}@font-face{font-family:Inter;src:url(Inter.ttf)}@font-face{font-family:InterSemiBold;src:url(InterSemiBold.ttf)}body{margin:0;background:transparent}</style></head><body>${body}</body></html>`;
    const box = (w: number, h: number, inner: string) => `<div style="width:${w}px;height:${h}px;display:flex">${inner}</div>`;
    for (const [name, el, w, h] of [
      ['agora', <NowWidget key="a" {...props()} />, 170, 170],
      ['horas', <HoursWidget key="h" {...props()} />, 350, 170],
      ['semana', <WeekWidget key="s" {...props()} />, 350, 170],
      ['agora-escuro', <NowWidget key="ad" {...props(THEMES['meia-noite'])} />, 170, 170],
      ['horas-escuro', <HoursWidget key="hd" {...props(THEMES['meia-noite'])} />, 350, 170],
      ['semana-cobalto', <WeekWidget key="sc" {...props(THEMES.cobalto)} />, 350, 170],
    ] as const) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('fs') as { writeFileSync: (p: string, d: string) => void }).writeFileSync(`${out}/${name}.html`, page(box(w, h, toHtml(el))));
    }
  });
});
