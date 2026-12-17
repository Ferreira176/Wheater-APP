/**
 * Notificação da manhã: um resumo do dia agendado para a hora escolhida.
 *
 * O texto é calculado quando a notificação é agendada: ao abrir a app, quando
 * os widgets se atualizam e numa tarefa em segundo plano (mais ou menos de hora
 * a hora). Assim, à hora marcada, o resumo usa a previsão mais recente que o
 * telemóvel conseguiu buscar.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import { getForecastBundle, localIsoDate, type ForecastBundle } from '@/api/ipma';
import { DEFAULT_MORNING, SETTINGS_KEY, type Settings } from '@/state/settingsShared';
import { widgetLocation } from '@/widget/data';
import { updateWidgets } from '@/widget/sync';

import { buildMorningContent, nextOccurrence } from './content';

const CHANNEL = 'morning';
const ID_KEY = 'wheater:morning-notification-id:v1';
const ASKED_KEY = 'wheater:morning-permission-asked:v1';
export const MORNING_TASK = 'alphaweather-morning-refresh';

async function morningSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return { ...DEFAULT_MORNING, ...((raw && (JSON.parse(raw) as Partial<Settings>).morning) || {}) };
  } catch {
    return DEFAULT_MORNING;
  }
}

/**
 * `ask`: 'never' (segundo plano), 'once' (ao abrir a app, só da primeira vez)
 * ou 'always' (o utilizador acabou de ligar a notificação nas definições).
 */
type Ask = 'never' | 'once' | 'always';

async function ensurePermission(ask: Ask): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Resumo da manhã',
    description: 'Como vai estar o tempo hoje, todas as manhãs',
    importance: AndroidImportance.DEFAULT,
    lightColor: '#F0AE1E',
  });
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (ask === 'never' || !current.canAskAgain) return false;
  if (ask === 'once') {
    if (await AsyncStorage.getItem(ASKED_KEY)) return false;
    await AsyncStorage.setItem(ASKED_KEY, '1');
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Identificador fixo: agendar outra vez substitui a anterior em vez de juntar outra. */
const NOTIFICATION_ID = 'alphaweather-morning-summary';

/** Remove todas as notificações da manhã agendadas (incluindo as antigas, com ids aleatórios). */
async function cancelAllMorning() {
  const old = await AsyncStorage.getItem(ID_KEY);
  if (old) await Notifications.cancelScheduledNotificationAsync(old).catch(() => {});
  await AsyncStorage.removeItem(ID_KEY);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(
    scheduled
      .filter((n) => n.identifier === NOTIFICATION_ID || (n.content.data as { kind?: string } | null)?.kind === 'morning' || n.content.title?.includes(' hoje: '))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})),
  );
}

// A app e cada widget podem pedir para reagendar ao mesmo tempo: corre um de cada vez.
let queue: Promise<void> = Promise.resolve();

/**
 * Cancela a notificação anterior e agenda a próxima com a previsão mais recente.
 * `ask`: se pode mostrar o pedido de autorização (só com a app aberta).
 */
export function rescheduleMorning(options: { ask?: Ask; bundle?: ForecastBundle } = {}): Promise<void> {
  queue = queue.then(() => doReschedule(options));
  return queue;
}

async function doReschedule(options: { ask?: Ask; bundle?: ForecastBundle }): Promise<void> {
  try {
    const settings = await morningSettings();
    if (!settings.enabled) {
      await cancelAllMorning();
      return;
    }
    if (!(await ensurePermission(options.ask ?? 'never'))) return;

    const { location } = await widgetLocation();
    const bundle =
      options.bundle && options.bundle.location.id === location.id ? options.bundle : await getForecastBundle(location);
    const at = nextOccurrence(new Date(), settings.hour, settings.minute);
    const content = buildMorningContent(bundle, localIsoDate(at));
    if (!content) return;

    await cancelAllMorning();
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_ID,
      content: { title: content.title, body: content.body, color: '#F0AE1E', data: { kind: 'morning' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  } catch {
    // Sem rede ou sem previsão: fica a notificação que já estava agendada e tenta-se na próxima vez.
  }
}

// A tarefa tem de ser definida no arranque do JavaScript (fora de componentes).
TaskManager.defineTask(MORNING_TASK, async () => {
  try {
    await rescheduleMorning();
    await updateWidgets();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Regista a tarefa em segundo plano (o sistema corre-a mais ou menos de hora a hora). */
export async function registerMorningTask(): Promise<void> {
  try {
    if (await TaskManager.isTaskRegisteredAsync(MORNING_TASK)) return;
    await BackgroundTask.registerTaskAsync(MORNING_TASK, { minimumInterval: 60 });
  } catch {
    // Na Expo Go ou com as tarefas em segundo plano desligadas: fica só o reagendamento ao abrir a app.
  }
}

// Com a app aberta, mostrar a notificação na mesma.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
