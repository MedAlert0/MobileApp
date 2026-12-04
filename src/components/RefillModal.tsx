import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_PILLS } from '../logic/compartments';
import { colors } from '../theme/colors';
import { Stepper } from './Stepper';

type Props = {
  visible: boolean;
  letter: string;
  name: string;
  currentPills: number;
  error: string;
  saving: boolean;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
};

// Popup asking how many pills are being put into a compartment. Unstyled.
export function RefillModal({
  visible,
  letter,
  name,
  currentPills,
  error,
  saving,
  onConfirm,
  onCancel,
}: Props) {
  // A compartment can't hold more than MAX_PILLS in total.
  const max = Math.max(1, MAX_PILLS - currentPills);
  const [amount, setAmount] = useState(1);

  // Start from 1 each time the popup opens.
  useEffect(() => {
    if (visible) setAmount(1);
  }, [visible]);

  const full = currentPills >= MAX_PILLS;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.letterCircle}>
              <Text style={styles.letterText}>{letter}</Text>
            </View>
            <Text style={styles.label}>REFILL</Text>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Refill compartment {letter}</Text>
            <Text style={styles.subtitle}>
              {name} · {currentPills} {currentPills === 1 ? 'pill' : 'pills'} left now
            </Text>
          </View>

          {full ? (
            <Text style={styles.message}>This compartment is full ({MAX_PILLS} pills).</Text>
          ) : (
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>How many pills are you putting in?</Text>
              <Stepper value={amount} onChange={setAmount} min={1} max={max} />
              <Text style={styles.after}>After refill: {currentPills + amount} pills</Text>
            </View>
          )}

          {error !== '' && <Text style={styles.error}>{error}</Text>}

          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              disabled={saving}
              style={({ pressed }) => [styles.button, styles.cancelButton, (pressed || saving) && styles.dimmed]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => onConfirm(amount)}
              disabled={saving || full}
              style={({ pressed }) => [
                styles.button,
                styles.confirmButton,
                (pressed || saving || full) && styles.dimmed,
              ]}
            >
              {saving ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.confirmText}>Confirm</Text>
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
    gap: 16,
    padding: 24,
    borderRadius: 28,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.textMuted,
  },
  titleBlock: {
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
  },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
  },
  amountBox: {
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.dark,
    textAlign: 'center',
  },
  after: {
    fontSize: 13,
    color: colors.textMuted,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: colors.cream,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  confirmButton: {
    backgroundColor: colors.dark,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.surface,
  },
  dimmed: {
    opacity: 0.6,
  },
});
