import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic, native } from '../motion';
import { color, grid, palette } from '../theme';
import { Label } from './controls';

/**
 * "Tab bar": five labels, each with a stone rule on top. The red rule slides to the active tab
 * and squashes a little in flight, like a sticker being dragged.
 */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(state.index)).current;
  const stretch = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(x, { toValue: state.index, friction: 9, tension: 110, useNativeDriver: native }),
      Animated.sequence([
        Animated.timing(stretch, { toValue: 0.6, duration: 90, useNativeDriver: native }),
        Animated.spring(stretch, { toValue: 1, friction: 5, useNativeDriver: native }),
      ]),
    ]).start();
  }, [state.index, x, stretch]);

  const n = state.routes.length;
  const slot = (w - grid.gutter * (n - 1)) / n;

  return (
    <View
      style={{ backgroundColor: color.surface.canvas, paddingHorizontal: grid.margin, paddingBottom: Math.max(insets.bottom, 12), paddingTop: 4 }}
      onLayout={(e) => setW(e.nativeEvent.layout.width - grid.margin * 2)}
      accessibilityRole="tablist"
    >
      <View style={{ flexDirection: 'row', gap: grid.gutter }}>
        {state.routes.map((route) => (
          <View key={route.key} style={{ flex: 1, height: 3, backgroundColor: color.border.subtle }} />
        ))}
        {w > 0 && (
          <Animated.View
            style={{
              position: 'absolute',
              height: 3,
              width: slot,
              backgroundColor: palette.red,
              transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, slot + grid.gutter] }) }, { scaleX: stretch }],
            }}
          />
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: grid.gutter }}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const label = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              style={{ flex: 1, paddingTop: 10, paddingBottom: 6 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              onPress={() => {
                if (!focused) {
                  haptic.tap();
                  navigateToTab(route.key);
                }
              }}
            >
              <Label color={focused ? color.text.primary : color.text.muted}>{label}</Label>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
