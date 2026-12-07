import { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ActiveBoxProvider } from '@/box/BoxContext';
import { useColors, useIsDark } from '@/theme';

export default function RootLayout() {
  const c = useColors();
  const dark = useIsDark();
  const [fontsLoaded, fontError] = useFonts({ Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  // Kurz leer bis die Schrift da ist; schlägt das Laden fehl, eben mit Systemschrift weiter
  if (!fontsLoaded && !fontError) return <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ActiveBoxProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="box" />
          <Stack.Screen name="anleitung" />
          <Stack.Screen name="impressum" />
          <Stack.Screen name="token-edit" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="spotify-setup" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="dateien" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="wlan" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="log" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
        </Stack>
      </ActiveBoxProvider>
    </GestureHandlerRootView>
  );
}
