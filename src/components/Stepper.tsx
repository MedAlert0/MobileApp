import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHoldRepeat } from '../logic/useHoldRepeat';
import { colors } from '../theme/colors';

type Props = {
  value: number;
  onChange: (newValue: number) => void;
  min?: number;
  max?: number;
};

export function Stepper({ value, onChange, min = 1, max }: Props) {
  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;
  // false stops a held button at the limit
  const minus = useHoldRepeat(() => { if (value <= min) return false; onChange(value - 1); });
  const plus = useHoldRepeat(() => { if (max !== undefined && value >= max) return false; onChange(value + 1); });

  return (
    <View style={styles.stepper}>
      <Pressable
        {...minus}
        disabled={atMin}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
          atMin && styles.disabled,
        ]}
      >
        <Text style={styles.buttonText}>−</Text>
      </Pressable>

      <Text style={styles.value}>{value}</Text>

      <Pressable
        {...plus}
        disabled={atMax}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
          atMax && styles.disabled,
        ]}
      >
        <Text style={styles.buttonText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: 160,
    height: 40,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.dark,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark,
  },
});