import { Bungee_400Regular } from '@expo-google-fonts/bungee';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold, Inter_900Black } from '@expo-google-fonts/inter';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../src/store';
import { color } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready } = useStore();
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    Inter_900Black,
    Shrikhand_400Regular,
    Bungee_400Regular,
  });
  const loaded = fontsLoaded && ready;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.surface.canvas },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="restaurant/[id]" />
        <Stack.Screen name="rate/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="banger/[id]" />
        <Stack.Screen name="picked/[id]" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="add" />
        <Stack.Screen name="bangers" />
        <Stack.Screen name="showdown/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="notes/[id]" />
        <Stack.Screen name="compare/[id]" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="rubric/[cuisine]" />
        <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
