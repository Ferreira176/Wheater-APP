import { useRef, useState } from 'react';
import { View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { useSettings } from '@/state/SettingsContext';

const THUMB = 40;

interface Props {
  length: number;
  value: number;
  onChange: (index: number) => void;
}

/**
 * Slider partilhado por todas as páginas: arrastar o botão escolhe a hora (ou o
 * dia, no modo semana) e todas as páginas acompanham.
 */
export function Scrubber({ length, value, onChange }: Props) {
  const { theme, tick } = useSettings();
  const [width, setWidth] = useState(0);
  const touch = useRef({ x0: 0, page0: 0 });
  const last = useRef(value);
  const track = Math.max(width - THUMB, 1);
  const n = Math.max(length, 1);

  const pick = (x: number) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - THUMB / 2) / track) * (n - 1))));
    if (i !== last.current) {
      last.current = i;
      tick();
      onChange(i);
    }
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const thumbX = n <= 1 ? 0 : (value / (n - 1)) * track;
  const dots = Math.min(n, 8);

  return (
    <View
      onLayout={onLayout}
      style={{ height: THUMB + 8, justifyContent: 'center' }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Escolher hora ou dia"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        onChange(Math.max(0, Math.min(n - 1, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))
      }
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponderCapture={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e: GestureResponderEvent) => {
        touch.current = { x0: e.nativeEvent.locationX, page0: e.nativeEvent.pageX };
        last.current = value;
        pick(touch.current.x0);
      }}
      onResponderMove={(e: GestureResponderEvent) => pick(touch.current.x0 + e.nativeEvent.pageX - touch.current.page0)}
    >
      <View
        pointerEvents="none"
        style={{
          height: 16,
          borderRadius: 8,
          backgroundColor: theme.surface,
          marginHorizontal: THUMB / 2 - 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        {Array.from({ length: dots }, (_, i) => (
          <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: theme.muted, opacity: 0.6 }} />
        ))}
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: thumbX,
          width: THUMB,
          height: THUMB,
          borderRadius: THUMB / 2,
          backgroundColor: theme.ink,
          borderWidth: 3,
          borderColor: theme.bg,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 4,
        }}
      />
    </View>
  );
}
