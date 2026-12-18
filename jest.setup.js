/* global jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Notificações e tarefas em segundo plano são nativas: nos testes não fazem nada.
jest.mock('./src/notifications/morning', () => ({
  rescheduleMorning: jest.fn(() => Promise.resolve()),
  registerMorningTask: jest.fn(() => Promise.resolve()),
  morningStatus: jest.fn(() => Promise.resolve({ permission: true, next: null })),
  sendTestNotification: jest.fn(() => Promise.resolve('ok')),
}));
