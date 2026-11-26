import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  step: number;
  total?: number;
  onBack: () => void;
};

export function StepHeader({ step, total = 4, onBack }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Image
            source={require('../../assets/images/chevron-left.png')}
            style={styles.backIcon}
          />
        </Pressable>
        <Text style={styles.stepText}>
          Step {step} of {total}
        </Text>
      </View>

      <View style={styles.progress}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.segment, i < step && styles.segmentDone]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  back: {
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
  backIcon: {
    width: 20,
    height: 20,
    tintColor: colors.dark,
  },
  stepText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.dark,
  },
  progress: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.cream,
  },
  segmentDone: {
    backgroundColor: colors.dark,
  },
});