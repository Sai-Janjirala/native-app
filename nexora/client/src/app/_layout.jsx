import React, { useEffect, useState } from 'react';
import { DefaultTheme, ThemeProvider, Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AuthScreen } from '@/components/auth-screen';
import { FloatingTabBar } from '@/components/app-tabs';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { TaskProvider } from '@/context/TaskContext';

/* ─── Error Boundary ─── */
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={layoutStyles.errorContainer}>
          <Text style={layoutStyles.errorText}>App failed to start:</Text>
          <Text style={layoutStyles.errorDetail}>
            {String(this.state.error?.message || this.state.error)}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

SplashScreen.preventAutoHideAsync().catch(() => {});

/* ─── Auth Gate ─── */
function AuthGate({ children }) {
  const { user } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        await SplashScreen.hideAsync();
      } catch {
        // Ignore splash hide errors
      } finally {
        setSplashDone(true);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!splashDone) {
    return (
      <View style={layoutStyles.loader}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return children;
}

/* ─── Root Layout (default export) ─── */
export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="auto" />
      <AuthProvider>
        <TaskProvider>
          <ErrorBoundary>
            <AuthGate>
              <Tabs
                tabBar={(props) => <FloatingTabBar {...props} />}
                screenOptions={{ headerShown: false }}>
                <Tabs.Screen name="index" options={{ title: 'Home' }} />
                <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
                <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
                <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
                <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
              </Tabs>
            </AuthGate>
          </ErrorBoundary>
        </TaskProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

/* ─── Styles ─── */
const layoutStyles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.danger,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorDetail: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
