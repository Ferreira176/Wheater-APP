/** Temperatura arredondada com o símbolo de grau, ou um traço se não houver valor. */
export function formatTemp(value: number | null | undefined): string {
  return value == null ? '–' : `${Math.round(value)}°`;
}

export function formatPercent(value: number | null | undefined): string {
  return value == null ? '–' : `${Math.round(value)}%`;
}

/** Hora no formato 14:05. */
export function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
