import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { postJson } from '../api/client';
import { saveUserId } from '../api/token';
import { getFcmToken } from '../notifications/push';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';
import { BackgroundCircles } from '../components/BackgroundCircles';

export default function SignupScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSignup() {
    if (username.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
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
      const { status, data } = await postJson('/api/auth/register', {
        username,
        email,
        password,
        fcm_token,
      });

      if (status === 201) {
        if (typeof data?.userId === 'number') {
          await saveUserId(data.userId);
        }
        // Signing up doesn't log you in (no token yet), so go to the login screen
        router.replace('/login');
      } else if (status === 409) {
        setError('That username or email is already taken.');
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
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

            {/* Content */}
            <View style={styles.content}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.logo}
                accessibilityLabel="MedAlert"
              />

              {/* Heading */}
              <View style={styles.heading}>
                <Text style={styles.title} accessibilityRole="header">Create your account</Text>
                <Text style={styles.subtitle}>
                  You only need this once. Then you can set up the dispenser.
                </Text>
              </View>

              {/* Form */}
              <View style={styles.form}>
                <Field
                  label="Username"
                  placeholder="e.g. alex_k"
                  autoCapitalize="none"
                  autoComplete="username"
                  value={username}
                  onChangeText={setUsername}
                />
                <Field
                  label="Email"
                  placeholder="name@email.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                />
                <Field
                  label="Password"
                  placeholder="At least 8 characters"
                  secureTextEntry
                  autoComplete="new-password"
                  value={password}
                  onChangeText={setPassword}
                />
                <Text style={styles.helper}>Use 8 or more characters, with at least one number.</Text>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              {error ? (
                <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
              ) : null}

              <PrimaryButton
                title={busy ? 'Creating account...' : 'Create account'}
                onPress={handleSignup}
                disabled={busy}
              />

              <Link href="/login" asChild>
                <Pressable style={styles.switchRow} accessibilityRole="link">
                  <Text style={styles.switchText}>Already have an account?</Text>
                  <Text style={styles.switchLink}>Log in</Text>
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
  error: {
    fontSize: 14,
    color: colors.danger,
    textAlign: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    height: 44,
  },
  switchText: {
    fontSize: 14,
    fontWeight: '300', // TODO: fonts.light
    color: colors.textMuted,
  },
  switchLink: {
    fontSize: 14,
    fontWeight: '600', // TODO: fonts.semiBold
    color: colors.dark,
    textDecorationLine: 'underline',
  },
  screen: { 
    flex: 1, 
    backgroundColor: colors.background 
  },
  flex: { 
    flex: 1 
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between', // Content at the top, Actions at the bottom
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
  },
  content: { 
    gap: 16 
  },
  logo: { 
    width: 127, 
    height: 38, 
    resizeMode: 'contain' 
  },
  heading: { 
    gap: 6, 
    paddingTop: 28, 
    paddingBottom: 8 
  },
  title: {
    fontSize: 28,
    fontWeight: '600', // TODO: fonts.semiBold
    color: colors.dark,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '300', // TODO: fonts.light
    color: colors.textMuted,
  },
  form: { 
    gap: 16 
  },
  helper: {
    fontSize: 12,
    fontWeight: '300', // TODO: fonts.light
    color: colors.textMuted,
  },
  actions: { 
    gap: 6, 
    paddingTop: 24 
  },
});
