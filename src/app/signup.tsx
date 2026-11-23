import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { postJson } from '../api/client';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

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
      // fcm_token is for push notifications, which aren't set up yet
      const { status } = await postJson('/api/auth/register', {
        username,
        email,
        password,
        fcm_token: null,
      });

      if (status === 201) {
        router.replace('/home');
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
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Create your account</Text>

      <Field
  label="Username"
  placeholder="e.g. svetla_k"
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
<Text>Use 8 or more characters, with at least one number.</Text>

      {error ? <Text style={{ color: 'red', marginTop: 12 }}>{error}</Text> : null}

     <PrimaryButton
  title={busy ? 'Creating account...' : 'Create account'}
  onPress={handleSignup}
  disabled={busy}
/>

      <Link href="/login" style={{ marginTop: 24 }}>Already have an account? Log in</Link>
    </View>
  );
}
