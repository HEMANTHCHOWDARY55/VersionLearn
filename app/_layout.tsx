import { Colors } from '@/constants/Colors';
import { AuthProvider } from '@/contexts/AuthContext';
import { UserProgressProvider } from '@/contexts/UserProgressContext';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import 'react-native-reanimated';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  // Force Dark Mode for Premium Feel
  const premiumTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: Colors.background.default,
      card: Colors.background.paper,
      text: Colors.text.primary,
      primary: Colors.primary,
    },
  };

  return (
    <AuthProvider>
      <ThemeProvider value={premiumTheme}>
        <View style={{ flex: 1, backgroundColor: Colors.background.default }}>
          <UserProgressProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" />
            </Stack>
          </UserProgressProvider>
          <StatusBar style="light" />
        </View>
      </ThemeProvider>
    </AuthProvider>
  );
}
