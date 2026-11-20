import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { postJson } from '../api/client';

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

      <TextInput
        style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
        placeholder="Username"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />

      <TextInput
        style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error ? <Text style={{ color: 'red', marginTop: 12 }}>{error}</Text> : null}

      <Pressable
        style={{ borderWidth: 1, padding: 12, marginTop: 12, alignItems: 'center' }}
        onPress={handleSignup}
        disabled={busy}
      >
        <Text>{busy ? 'Creating account...' : 'Create account'}</Text>
      </Pressable>

      <Link href="/login" style={{ marginTop: 24 }}>Already have an account? Log in</Link>
    </View>
  );
}
