/** Sem notificações fora do Android/iOS (web). */
export async function rescheduleMorning(_options: { ask?: 'never' | 'once' | 'always'; bundle?: unknown } = {}): Promise<void> {}
export async function registerMorningTask(): Promise<void> {}
export async function morningStatus(): Promise<{ permission: boolean; next: Date | null }> {
  return { permission: false, next: null };
}
export async function sendTestNotification(): Promise<string> {
  return 'As notificações só funcionam no telemóvel.';
}
