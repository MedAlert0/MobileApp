import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  letter: string;
  onPress: () => void;
};

export function CompartmentCard({ letter, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image
        source={require('../../assets/images/plus-circle.png')}
        style={styles.icon}
      />
      <Text style={styles.text}>Set up compartment {letter}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.dark,
  },
  pressed: {
    opacity: 0.6,
  },
  icon: {
    width: 28,
    height: 28,
    tintColor: colors.dark,
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.dark,
  },
});