import type { WeatherIcon } from './weatherTypes';

/** Cor de fundo suave conforme a condição e o dia/noite. */
export function backgroundFor(icon: WeatherIcon, night: boolean, dark: boolean): string {
  if (dark || night) {
    if (icon === 'clear' || icon === 'partly' || icon === 'frost') return '#121318';
    return '#141518';
  }
  switch (icon) {
    case 'clear':
    case 'partly':
      return '#F6F2EC'; // quente
    case 'rain':
    case 'drizzle':
    case 'storm':
      return '#ECEEF1'; // frio
    case 'snow':
    case 'frost':
    case 'fog':
      return '#F1F2F4';
    default:
      return '#F2F1EF';
  }
}
