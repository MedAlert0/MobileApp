import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { Chip } from './Chip';

type Props = {
  letter: string;
  name: string;
  times: string;
  isOpen: boolean;
  onToggle: () => void;
  onEmpty: () => void;
  onEdit: () => void;
};

export function MedicationCard({ letter, name, times, isOpen, onToggle, onEmpty, onEdit }: Props) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onEdit} style={({ pressed }) => [styles.top, pressed && styles.pressed]}>
        <View style={styles.letterCircle}>
          <Text style={styles.letterText}>{letter}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.times}>{times}</Text>
        </View>
        <Image source={require('../../assets/images/arrow-right.png')} style={styles.arrow} />
      </Pressable>

      <View style={styles.actions}>
        <Chip label={isOpen ? 'Close' : 'Open'} onPress={onToggle} />
        <Pressable onPress={onEmpty} style={styles.emptyButton}>
          <Text style={styles.emptyText}>Remove</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 16,
    borderRadius: 24,
    backgroundColor: colors.background,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  letterCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark,
  },
  letterText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.dark,
  },
  times: {
    fontSize: 14,
    color: colors.dark,
    opacity: 0.7,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  emptyButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
    arrow: {
    width: 15,
    height: 20,
    tintColor: colors.dark,
  },
  pressed: {
    opacity: 0.6,
  },
});