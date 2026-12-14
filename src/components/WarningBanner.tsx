import { Text, View } from 'react-native';

import type { Warning } from '@/api/ipma.types';

const LEVEL = {
  yellow: { label: 'Aviso amarelo', color: '#E8B21F' },
  orange: { label: 'Aviso laranja', color: '#EE7D22' },
  red: { label: 'Aviso vermelho', color: '#E0362A' },
} as const;

const fmt = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}h`;

/** Só aparece quando o IPMA tem avisos acima de verde para a área. Mostra o mais grave. */
export function WarningBanner({ warnings }: { warnings: Warning[] }) {
  const w = warnings[0];
  if (!w) return null;
  const level = LEVEL[w.level];
  return (
    <View className="mx-6 flex-row gap-3 rounded-3xl bg-white/80 p-4 dark:bg-white/5">
      <View className="w-1.5 rounded-full" style={{ backgroundColor: level.color }} />
      <View className="flex-1">
        <Text className="font-medium text-sm text-ink dark:text-ink-dark">
          {level.label} · {w.type}
        </Text>
        <Text className="mt-0.5 font-sans text-xs text-muted dark:text-muted-dark">
          {fmt(w.start)} até {fmt(w.end)}
          {warnings.length > 1 ? ` · mais ${warnings.length - 1}` : ''}
        </Text>
        {w.text ? <Text className="mt-1 font-sans text-xs text-ink/80 dark:text-ink-dark/80">{w.text}</Text> : null}
      </View>
    </View>
  );
}
