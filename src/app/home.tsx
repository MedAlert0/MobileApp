import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

const SERVER = 'https://CHANGE-ME.example/api';

export default function HomeScreen() {

  const [message, setMessage] = useState('');

  const [busy, setBusy] = useState(false);

  async function handleOpen() {
    setBusy(true);
    setMessage('Opening...');

    try {
      const answer = await fetch(SERVER + '/dispenser/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compartment: 'A' }),
      });

      if (answer.ok) {
        setMessage('Compartment A is open.');
      } else {
        setMessage('The pill box did not open. Please try again.');
      }
    } catch {

      setMessage("Can't reach the server. Check your internet and try again.");
    }

    setBusy(false);
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Home</Text>

      <Pressable
        style={{ borderWidth: 1, padding: 12, marginTop: 12, alignItems: 'center' }}
        onPress={handleOpen}
        disabled={busy}
      >
        <Text>{busy ? 'Opening...' : 'Open compartment A'}</Text>
      </Pressable>

      {message ? <Text style={{ marginTop: 12 }}>{message}</Text> : null}
    </View>
  );
}
