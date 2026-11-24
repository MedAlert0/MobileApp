import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getJson } from '../../api/client';
import { useMedications } from '../../logic/useMedications';

export default function HomeScreen() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { medications, loading, error } = useMedications();

  async function handleTest() {
    setBusy(true);
    setMessage('Sending...');

    try {
      const { status } = await getJson('/test');

      if (status === 200) {
        setMessage('Test message sent to the pill box.');
      } else {
        setMessage('The pill box is not reachable right now.');
      }
    } catch {
      setMessage("Can't reach the server. Check your internet and try again.");
    }

    setBusy(false);
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Home</Text>
      <Text>
  {loading ? 'Loading...' : error ? error : medications.length + ' medication(s)'}
</Text>

      <Pressable
        style={{ borderWidth: 1, padding: 12, marginTop: 12, alignItems: 'center' }}
        onPress={handleTest}
        disabled={busy}
      >
        <Text>{busy ? 'Sending...' : 'Test pill box'}</Text>
      </Pressable>

      {message ? <Text style={{ marginTop: 12 }}>{message}</Text> : null}
    </View>
  );
}
