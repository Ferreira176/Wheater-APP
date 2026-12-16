import '../global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { registerMorningTask } from '@/notifications/morning';
import { LocationProvider } from '@/state/LocationContext';
import { SettingsProvider, useTheme } from '@/state/SettingsContext';
import { appFonts } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    registerMorningTask();
  }, []);

  // Se as fontes falharem, seguimos com as do sistema em vez de bloquear a app.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SettingsProvider>
      <LocationProvider>
        <Screens />
      </LocationProvider>
    </SettingsProvider>
  );
}

function Screens() {
  const theme = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="places" options={{ animation: 'slide_from_left' }} />
      <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
