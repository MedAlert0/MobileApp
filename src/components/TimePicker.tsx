import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHoldRepeat } from '../logic/useHoldRepeat';
import { colors } from '../theme/colors';
import { Chip } from './Chip';

type Props = {
  onAdd: (time: string) => void;
};

function pad(n: number) {
  return String(n).padStart(2, '0');
}

// One column: – value +
function Unit({ value, onMinus, onPlus }: { value: number; onMinus: () => void; onPlus: () => void }) {
  const minus = useHoldRepeat(onMinus);
  const plus = useHoldRepeat(onPlus);
  return (
    <View style={styles.unit}>
      <Pressable {...minus} style={styles.button}>
        <Text style={styles.buttonText}>–</Text>
      </Pressable>
      <Text style={styles.value}>{pad(value)}</Text>
      <Pressable {...plus} style={styles.button}>
        <Text style={styles.buttonText}>+</Text>
      </Pressable>
    </View>
  );
}

export function TimePicker({ onAdd }: Props) {
  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);

  const time = `${pad(hour)}:${pad(minute)}`;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Unit
          value={hour}
          onMinus={() => setHour((h) => (h + 23) % 24)}
          onPlus={() => setHour((h) => (h + 1) % 24)}
        />
        <Text style={styles.colon}>:</Text>
        <Unit
          value={minute}
          onMinus={() => setMinute((m) => (m + 55) % 60)}
          onPlus={() => setMinute((m) => (m + 5) % 60)}
        />
      </View>
      <Chip label={`Add ${time}`} onPress={() => onAdd(time)} />
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 16,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  unit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.dark,
  },
  value: {
    minWidth: 36,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: colors.dark,
  },
  colon: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.dark,
  },
});