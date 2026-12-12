import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { native } from '../motion';
import { color, grid, palette } from '../theme';

/** Two-or-more step progress: stone segments that fill red from the left as you advance. */
export function StepBar({ step, of }: { step: number; of: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: grid.gutter, paddingHorizontal: grid.margin }} accessibilityLabel={`Step ${step} of ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <Segment key={i} filled={i < step} delay={i === step - 1 ? 150 : 0} />
      ))}
    </View>
  );
}

function Segment({ filled, delay }: { filled: boolean; delay: number }) {
  const v = useRef(new Animated.Value(filled && delay === 0 ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: filled ? 1 : 0, duration: 450, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [filled, delay, v]);
  return (
    <View style={{ flex: 1, height: 4, backgroundColor: color.border.subtle, overflow: 'hidden' }}>
      <Animated.View
        style={{
          height: 4,
          backgroundColor: palette.red,
          transformOrigin: 'left',
          transform: [{ scaleX: v }],
        }}
      />
    </View>
  );
}
