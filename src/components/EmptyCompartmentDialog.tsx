import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyStep, EmptyTarget } from '../logic/useEmptyCompartment';
import { colors } from '../theme/colors';

type Props = {
  target: EmptyTarget | null; // null = dialog hidden
  step: EmptyStep;
  busy: boolean;
  error: string;
  onCancel: () => void;  // step 2 Back
  onNext: () => void;    // step 2 Next (opens the lid)
  onGoBack: () => void;  // step 3 Back (closes the lid)
  onYes: () => void;     // step 3 Yes (deletes the medication)
};

export function EmptyCompartmentDialog({
  target, step, busy, error, onCancel, onNext, onGoBack, onYes,
}: Props) {
  if (!target) return null;

  const isConfirm = step === 'confirm';

  const title = isConfirm
    ? `Empty compartment ${target.letter}?`
    : `Is compartment ${target.letter} empty?`;

  const message = isConfirm
    ? `Are you sure? The lid of compartment ${target.letter} will open so you can take out the ${target.name}.`
    : `Did you take out all the ${target.name}? This will delete ${target.name} from the schedule.`;

  const backAction = isConfirm ? onCancel : onGoBack;
  const mainAction = isConfirm ? onNext : onYes;
  const mainLabel = busy ? 'Please wait…' : isConfirm ? 'Next' : 'Yes';

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={backAction} // Android back button acts like "Back"
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.letterCircle}>
              <Text style={styles.letterText}>{target.letter}</Text>
            </View>
            <Text style={styles.step}>STEP {isConfirm ? 1 : 2} OF 2</Text>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {error !== '' && <Text style={styles.error}>{error}</Text>}

          <View style={styles.actions}>
            <Pressable
              onPress={backAction}
              disabled={busy}
              style={({ pressed }) => [styles.button, styles.backButton, (pressed || busy) && styles.dimmed]}
            >
              <Text style={styles.backText}>Back</Text>
            </Pressable>
            <Pressable
              onPress={mainAction}
              disabled={busy}
              style={({ pressed }) => [
                styles.button,
                isConfirm ? styles.nextButton : styles.yesButton,
                (pressed || busy) && styles.dimmed,
              ]}
            >
              {busy ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.mainText}>{mainLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(59, 0, 22, 0.45)',
  },
  card: {
    gap: 12,
    padding: 24,
    borderRadius: 28,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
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
  step: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.textMuted,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark,
  },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    backgroundColor: colors.cream,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  nextButton: {
    backgroundColor: colors.dark,
  },
  yesButton: {
    backgroundColor: colors.danger,
  },
  mainText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.surface,
  },
  dimmed: {
    opacity: 0.6,
  },
});