import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

// Top right of the home screen: is the smart box connected?
// online = null means we don't know yet, so nothing is shown.
export function SmartBoxStatus({ online }: { online: boolean | null }) {
  if (online === null) return null;

  return (
    <Text style={styles.text}>
      {online ? 'Smart box connected' : 'Smart box offline'}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.dark,
  },
});
