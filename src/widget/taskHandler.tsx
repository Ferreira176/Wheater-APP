import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { loadWidgetData } from './data';
import { renderWidget } from './render';

/**
 * Chamado pelo Android quando um widget é adicionado, redimensionado ou
 * precisa de ser atualizado (de 30 em 30 minutos).
 */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const data = await loadWidgetData();
      props.renderWidget(renderWidget(props.widgetInfo.widgetName, data));
      break;
    }
    default:
      break;
  }
}
