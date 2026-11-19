import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { colors } from '../theme/colors';

export default function WelcomeScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background }}>
      <Text style={{ color: colors.dark, }}>MedAlert </Text>
      <Text>Never miss a dose</Text>
      <Link href="/signup" style={{ marginTop: 24 }}>Create account</Link>
      <Link href="/login" style={{ marginTop: 24 }}>I already have an account</Link>
    </View>
  );
}
 