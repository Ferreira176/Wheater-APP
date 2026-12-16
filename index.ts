/**
 * Ponto de entrada: regista os widgets do Android antes de arrancar o Expo Router.
 * Na Expo Go (sem o módulo nativo dos widgets) e fora do Android salta esse passo.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import type * as AndroidWidget from 'react-native-android-widget';

import type * as TaskHandler from './src/widget/taskHandler';

if (Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { registerWidgetTaskHandler } = require('react-native-android-widget') as typeof AndroidWidget;
  const { widgetTaskHandler } = require('./src/widget/taskHandler') as typeof TaskHandler;
  /* eslint-enable @typescript-eslint/no-require-imports */
  registerWidgetTaskHandler(widgetTaskHandler);
}

// Tarefa em segundo plano do resumo da manhã (tem de ser definida no arranque).
if (Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('./src/notifications/morning');
}

// Depois de registar os widgets (require para manter esta ordem).
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('expo-router/entry');
