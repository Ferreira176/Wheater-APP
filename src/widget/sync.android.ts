import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * Redesenha os widgets com os dados mais recentes (a previsão vem da cache,
 * por isso não faz pedidos a mais). Chamado quando a app atualiza a previsão
 * ou muda de lugar ou de tema.
 *
 * Na Expo Go o módulo dos widgets não existe: aí não faz nada.
 */
export async function updateWidgets(): Promise<void> {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
  try {
    const { requestWidgetUpdate } = await import('react-native-android-widget');
    const { loadWidgetData } = await import('./data');
    const { renderWidget } = await import('./render');
    const { WIDGET_NAMES } = await import('./WeatherWidgets');
    const data = await loadWidgetData();
    await Promise.all(WIDGET_NAMES.map((widgetName) => requestWidgetUpdate({ widgetName, renderWidget: () => renderWidget(widgetName, data) })));
  } catch {
    // Sem widgets no ecrã ou módulo indisponível: nada a fazer.
  }
}
