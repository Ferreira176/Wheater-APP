import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cache em dois níveis: memória (rápida, dura enquanto a app está aberta) e
 * AsyncStorage (sobrevive a reinícios, permite mostrar dados logo ao abrir).
 *
 * Regra: se houver um valor com menos de `ttlMs`, usa-se esse. Caso contrário
 * tenta-se a rede; se a rede falhar, devolve-se o último valor guardado, por
 * mais antigo que seja, e só se não houver nenhum é que o erro sobe.
 */

export const DEFAULT_TTL_MS = 30 * 60 * 1000;

const PREFIX = 'ipma-cache:v1:';

interface Entry<T> {
  savedAt: number;
  value: T;
}

const memory = new Map<string, Entry<unknown>>();

export interface CachedResult<T> {
  value: T;
  savedAt: number;
  /** true quando a rede falhou e estamos a mostrar dados antigos. */
  stale: boolean;
}

export async function readCache<T>(key: string): Promise<Entry<T> | null> {
  const inMemory = memory.get(key) as Entry<T> | undefined;
  if (inMemory) return inMemory;
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry<T>;
    if (typeof entry?.savedAt !== 'number') return null;
    memory.set(key, entry);
    return entry;
  } catch {
    return null;
  }
}

export async function writeCache<T>(key: string, value: T, now = Date.now()): Promise<void> {
  const entry: Entry<T> = { savedAt: now, value };
  memory.set(key, entry);
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Sem espaço ou armazenamento indisponível: a cache em memória chega.
  }
}

export async function cached<T>(
  key: string,
  load: () => Promise<T>,
  { ttlMs = DEFAULT_TTL_MS, now = Date.now() }: { ttlMs?: number; now?: number } = {},
): Promise<CachedResult<T>> {
  const existing = await readCache<T>(key);
  if (existing && now - existing.savedAt < ttlMs) {
    return { value: existing.value, savedAt: existing.savedAt, stale: false };
  }
  try {
    const value = await load();
    await writeCache(key, value, now);
    return { value, savedAt: now, stale: false };
  } catch (error) {
    if (existing) return { value: existing.value, savedAt: existing.savedAt, stale: true };
    throw error;
  }
}

/** Só para testes. */
export function clearMemoryCache() {
  memory.clear();
}
