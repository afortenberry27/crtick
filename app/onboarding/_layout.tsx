import { Stack } from 'expo-router';
import { color } from '../../src/theme';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.surface.canvas }, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="done" options={{ animation: 'fade', gestureEnabled: false }} />
    </Stack>
  );
}
