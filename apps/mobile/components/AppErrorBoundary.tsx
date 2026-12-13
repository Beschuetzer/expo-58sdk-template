import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { COLORS } from 'theme-aware-expo-58';

import { useAppSettings } from '../utils/appSettings';
import { getMessage } from '../utils/i18n';

type AppErrorBoundaryProps = {
  children: ReactNode;
};

type AppErrorBoundaryState = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled mobile app rendering error.', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <AppErrorFallback onRetry={() => this.setState({ hasError: false })} />
      );
    }

    return this.props.children;
  }
}

function AppErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { locale, themeMode } = useAppSettings();
  const systemColorScheme = useColorScheme();
  const colorScheme =
    themeMode === 'system' ? systemColorScheme ?? 'light' : themeMode;
  const colors = COLORS[colorScheme];

  return (
    <View
      style={{
        ...styles.container,
        backgroundColor: colors.background,
      }}
    >
      <Text
        accessibilityRole="alert"
        style={{ color: colors.text, textAlign: 'center' }}
        testID="app-error-message"
      >
        {getMessage(locale, 'errors.unexpected')}
      </Text>
      <Pressable
        accessibilityLabel={getMessage(locale, 'errors.retry')}
        accessibilityRole="button"
        onPress={onRetry}
        style={{ ...styles.retryButton, borderColor: colors.border }}
      >
        <Text style={{ color: colors.text }}>
          {getMessage(locale, 'errors.retry')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    gap: 16,
    justifyContent: 'center',
    padding: 24,
  },
  retryButton: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
