'use no memo';
// O React Compiler transforma os componentes e a biblioteca dos widgets deixa de os
// conseguir ler (o widget fica transparente). Este ficheiro fica de fora do compilador.

import { FlexWidget, TextWidget, type WidgetTaskHandlerProps } from 'react-native-android-widget';

import { rescheduleMorning } from '@/notifications/morning';

import { loadWidgetData, widgetLocation, widgetTheme } from './data';
import { renderWidget } from './render';

/** Se a previsão demorar, desenha logo o widget com o lugar e "A carregar…". */
const QUICK_MS = 4000;

function ErrorWidget({ message }: { message: string }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#141414', borderRadius: 26, padding: 14 }}
    >
      <TextWidget text="AlphaWeather" style={{ fontSize: 14, color: '#FFFFFF', fontFamily: 'InterSemiBold' }} />
      <TextWidget text={`Erro: ${message}`} maxLines={4} style={{ fontSize: 11, color: '#B9B9C0', fontFamily: 'Inter', marginTop: 6 }} />
    </FlexWidget>
  );
}

/**
 * Chamado pelo Android quando um widget é adicionado, redimensionado ou
 * precisa de ser atualizado (de 30 em 30 minutos).
 */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === 'WIDGET_DELETED' || props.widgetAction === 'WIDGET_CLICK') return;
  const name = props.widgetInfo.widgetName;
  try {
    const full = loadWidgetData();
    const quick = await Promise.race([full, new Promise<null>((resolve) => setTimeout(() => resolve(null), QUICK_MS))]);
    if (quick === null) {
      // Ainda sem previsão: mostrar já o lugar, para o widget nunca ficar vazio.
      const [{ location, gps }, theme] = await Promise.all([widgetLocation(), widgetTheme()]);
      props.renderWidget(renderWidget(name, { bundle: null, location, gps, theme, loading: true }));
    }
    const data = await full;
    props.renderWidget(renderWidget(name, data));
    if (data.bundle) await rescheduleMorning({ bundle: data.bundle });
  } catch (error) {
    props.renderWidget(<ErrorWidget message={String((error as Error)?.message ?? error).slice(0, 160)} />);
  }
}
