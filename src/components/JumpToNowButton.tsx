import { Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  onPress: () => void;
};

// Brings the schedule back to the current time. Unstyled: positioning only.
export function JumpToNowButton({ onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.button} accessibilityRole="button">
      <Text>Now</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
