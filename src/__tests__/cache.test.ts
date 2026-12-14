import { beforeEach, describe, expect, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { cached, clearMemoryCache } from '@/api/cache';

const T0 = 1_000_000;
const MIN = 60 * 1000;

beforeEach(async () => {
  clearMemoryCache();
  await AsyncStorage.clear();
});

describe('cached', () => {
  test('usa o valor guardado enquanto tem menos de 30 minutos', async () => {
    await cached('k', async () => 'primeiro', { now: T0 });
    const result = await cached('k', async () => 'segundo', { now: T0 + 29 * MIN });
    expect(result).toEqual({ value: 'primeiro', savedAt: T0, stale: false });
  });

  test('vai à rede quando o valor passou dos 30 minutos', async () => {
    await cached('k', async () => 'primeiro', { now: T0 });
    const result = await cached('k', async () => 'segundo', { now: T0 + 31 * MIN });
    expect(result.value).toBe('segundo');
    expect(result.stale).toBe(false);
  });

  test('se a rede falhar devolve o valor antigo marcado como stale', async () => {
    await cached('k', async () => 'primeiro', { now: T0 });
    const result = await cached(
      'k',
      async () => {
        throw new Error('sem rede');
      },
      { now: T0 + 5 * 60 * MIN },
    );
    expect(result).toEqual({ value: 'primeiro', savedAt: T0, stale: true });
  });

  test('lê do AsyncStorage depois de a app reiniciar', async () => {
    await cached('k', async () => ({ a: 1 }), { now: T0 });
    clearMemoryCache();
    const result = await cached('k', async () => ({ a: 2 }), { now: T0 + MIN });
    expect(result.value).toEqual({ a: 1 });
  });

  test('sem cache e sem rede, o erro sobe', async () => {
    await expect(
      cached('k', async () => {
        throw new Error('sem rede');
      }),
    ).rejects.toThrow('sem rede');
  });
});
