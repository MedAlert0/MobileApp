import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  label: string;
  variant?: 'filled' | 'add';
  onPress: () => void;
};

export function Chip({ label, variant = 'filled', onPress }: Props) {
  const isAdd = variant === 'add';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        isAdd ? styles.chipAdd : styles.chipFilled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, isAdd ? styles.labelAdd : styles.labelFilled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipFilled: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  chipAdd: {
    backgroundColor: colors.cream,
    borderColor: colors.placeholdertext,
    borderStyle: 'dashed',
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  labelFilled: {
    color: colors.surface,
  },
  labelAdd: {
    color: colors.dark,
  },
});