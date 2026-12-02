import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  onPress: () => void;
};

// Brings the schedule back to the current time. Unstyled: positioning only.
export function JumpToNowButton({ onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.button} accessibilityRole="button">
      <Text style={styles.arrow}>↑</Text>
      <Text style={styles.label}>Back to now</Text>
      </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 16,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: colors.dark,
    boxShadow: '0px 4px 12px rgba(59, 0, 22, 0.25)',
  },
  arrow: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.surface,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.surface,
  },
});
