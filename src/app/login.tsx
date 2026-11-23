import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { postJson } from '../api/client';
import { saveToken } from '../api/token';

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
      const { status, data } = await postJson('/api/auth/login/email', { email, password });

      if (status === 200) {
        //remove this if once the server sends the token
        if (data?.token) {
        await saveToken(data.token);
        }
        router.replace('/home');
      } else if (status === 401) {
        setError('Wrong email or password.');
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
      <Text>Welcome back</Text>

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
        onPress={handleLogin}
        disabled={busy}
      >
        <Text>{busy ? 'Logging in...' : 'Log in'}</Text>
      </Pressable>
    </View>
  );
}
