import { useRef, useState } from 'react';
import { Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { useSettings } from '@/state/SettingsContext';
import { FONTS } from '@/theme/fonts';

const THUMB = 40;
/** Largura do botão: mais largo que alto, para caber a hora ou o dia. */
const THUMB_W = 60;

interface Props {
  length: number;
  value: number;
  onChange: (index: number) => void;
  /** Texto dentro do botão (ex.: "21h", "Agora", "Qui"). */
  label?: (index: number) => string;
}

/**
 * Slider partilhado por todas as páginas: arrastar o botão escolhe a hora (ou o
 * dia, no modo semana) e todas as páginas acompanham.
 */
export function Scrubber({ length, value, onChange, label }: Props) {
  const { theme, tick } = useSettings();
  const [width, setWidth] = useState(0);
  const touch = useRef({ x0: 0, page0: 0 });
  const last = useRef(value);
  const track = Math.max(width - THUMB_W, 1);
  const n = Math.max(length, 1);

  const pick = (x: number) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - THUMB_W / 2) / track) * (n - 1))));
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
          marginHorizontal: THUMB_W / 2 - 8,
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
          width: THUMB_W,
          height: THUMB,
          borderRadius: THUMB / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.ink,
          borderWidth: 3,
          borderColor: theme.bg,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 4,
        }}
      >
        {label ? (
          <Text numberOfLines={1} style={{ fontFamily: FONTS.monoMedium, fontSize: 13, color: theme.bg, letterSpacing: -0.3 }}>
            {label(value)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
