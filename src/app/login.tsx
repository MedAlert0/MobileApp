import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleLogin() {
    if (!email.includes('@')) {
      setError('Please enter a valid email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError('');
    router.replace('/home');
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Welcome back</Text>

      <TextInput
        style={{ borderWidth: 1, padding: 12, marginTop: 12 }}
        placeholder="Email"
        autoCapitalize="none"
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
      >
        <Text>Log in</Text>
      </Pressable>
    </View>
  );
}