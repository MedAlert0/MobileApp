import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

export default function SignupScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleSignup() {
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
    router.replace('/home');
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
      >
        <Text>Create account</Text>
      </Pressable>

      <Link href="/login" style={{ marginTop: 24 }}>Already have an account? Log in</Link>
    </View>
  );
}