import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { postJson } from '../api/client';
import { BackgroundCircles } from '../components/BackgroundCircles';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';
import { saveToken, saveUserId } from '../api/token';
import { getFcmToken } from '../notifications/push';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    if (!email.includes('@')) {
      setError('Please enter a valid email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError('');
    setBusy(true);

    try {
      // Asks for notification permission the first time; null if not allowed.
      const fcm_token = await getFcmToken();
      const { status, data } = await postJson('/api/auth/login/email', { email, password, fcm_token });

      if (status === 200) {
        await saveToken(data.token);
        if (typeof data?.userId === 'number') {
          await saveUserId(data.userId);
        }
        router.replace('/home');
      } else if (status === 401) {
        setError('Wrong email or password.');
      } else if (status === 429) {
        // Too many attempts: the server says how long to wait.
        setError(data?.error ?? 'Too many attempts. Please try again later.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError("Can't reach the server. Check your internet and try again.");
    }

    setBusy(false);
  }

  return (
    <View style={styles.screen}>
      <BackgroundCircles />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.content}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />

              <View style={styles.heading}>
                <Text style={styles.title}>Welcome back</Text>
                <Text style={styles.subtitle}>Log in to see today's doses and alerts.</Text>
              </View>

              <View style={styles.form}>
                <Field
                  label="Email"
                  placeholder="name@email.com"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Field
                  label="Password"
                  placeholder="Your password"
                  autoComplete="password"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

            </View>

            <View style={styles.actions}>
              {error ? <Text style={styles.error}>{error}</Text> : null}

              <PrimaryButton
                title={busy ? 'Logging in...' : 'Log in'}
                onPress={handleLogin}
                disabled={busy}
              />

              <Link href="/signup" asChild>
                <Pressable style={styles.switchRow}>
                  <Text style={styles.switchText}>New to MedAlert?</Text>
                  <Text style={styles.switchLink}>Create account</Text>
                </Pressable>
              </Link>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
  },
  content: {
    gap: 16,
  },
  logo: {
    width: 127,
    height: 38,
  },
  heading: {
    gap: 6,
    paddingTop: 28,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.dark,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
  },
  form: {
    gap: 16,
  },
  actions: {
    gap: 6,
    paddingTop: 24,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
  },
  switchRow: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  switchText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '300',
  },
  switchLink: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
    textDecorationLine: 'underline',
  }
});
