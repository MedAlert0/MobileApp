import { StyleSheet, Text, View } from 'react-native';
import { letterFor } from '../logic/compartments';
import { formatLocalTime } from '../logic/dates';
import { CalendarDose } from '../logic/types';
import { colors } from '../theme/colors';

type Props = {
  dose: CalendarDose;
};

// One scheduled dose in the calendar. Layout/spacing only; final visuals TBD.
export function DoseCard({ dose }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.time}>{formatLocalTime(dose.at)}</Text>
        <Text style={styles.status}>{dose.status}</Text>
      </View>
      {dose.pills.map((pill) => (
        <Text key={pill.id} style={styles.pill}>
          {pill.name} x{pill.quantity} · {letterFor(pill.compartment)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1  
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  time: {
    fontWeight: '600',
  },
  status: {
  },
  pill: {
  },
});
