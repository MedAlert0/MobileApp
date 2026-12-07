import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  visible: boolean;
  letter: string;
  name: string;
  pills: number;
  error: string;
  saving: boolean;
  onDone: () => void;
  onCancel: () => void;
};

// Shown while the lid is open during setup: tells the user what to put in. Same look as RefillModal.
export function FillPromptModal({ visible, letter, name, pills, error, saving, onDone, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.letterCircle}>
              <Text style={styles.letterText}>{letter}</Text>
            </View>
            <View style={styles.openBadge}>
              <View style={styles.dot} />
              <Text style={styles.openText}>LID OPEN</Text>
            </View>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Fill compartment {letter}</Text>
            <Text style={styles.subtitle}>The lid of compartment {letter} is open now.</Text>
          </View>

          <View style={styles.amountBox}>
            <Text style={styles.amountLabel}>Put in</Text>
            <Text style={styles.amount}>{pills} {pills === 1 ? 'pill' : 'pills'}</Text>
            <Text style={styles.amountName}>{name}</Text>
          </View>

          <Text style={styles.message}>Tap Done when the pills are in. The lid closes by itself.</Text>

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
              onPress={onDone}
              disabled={saving}
              style={({ pressed }) => [styles.button, styles.confirmButton, (pressed || saving) && styles.dimmed]}
            >
              {saving ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.confirmText}>Done</Text>}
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
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.cream,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  openText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.dark,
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
  amountBox: {
    alignItems: 'center',
    gap: 2,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  amountLabel: {
    fontSize: 14,
    color: colors.textMuted,
  },
  amount: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.dark,
  },
  amountName: {
    fontSize: 14,
    fontWeight: '600',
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
