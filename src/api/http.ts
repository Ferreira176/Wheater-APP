/**
 * Pedidos JSON com timeout e erros tipados, partilhados pelo IPMA e pelo Open-Meteo.
 */

const TIMEOUT_MS = 10_000;

export type IpmaErrorKind = 'network' | 'timeout' | 'http' | 'format';

export class IpmaError extends Error {
  constructor(
    public readonly kind: IpmaErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'IpmaError';
  }
}

/** Pedido JSON com timeout e erros tipados (também usado para o Open-Meteo). */
export async function fetchJson<T>(url: string): Promise<T> {
  const path = url.replace(/^https:\/\/[^/]+/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const aborted = (error as { name?: string })?.name === 'AbortError';
    throw new IpmaError(aborted ? 'timeout' : 'network', `${path}: ${String(error)}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new IpmaError('http', `${path}: HTTP ${response.status}`, response.status);
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new IpmaError('format', `${path}: resposta não é JSON`);
  }
}
