import { StyleSheet, Text, View } from 'react-native';
import { localDayKey } from '../logic/dates';
import { colors } from '../theme/colors';

type Props = {
  day: Date;
};

// Weekday + day number shown in the left column of the calendar.
export function DayLabel({ day }: Props) {
  const isToday = localDayKey(day) === localDayKey(new Date());
  const weekday = day.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase();

  return (
    <View style={styles.container}>
      <Text style={styles.weekday}>{weekday}</Text>
      <View style={[styles.number, isToday && styles.today]}>
        <Text style={[styles.numberText, isToday && styles.todayText]}>{day.getDate()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 2,
  },
  weekday: {
    fontSize: 11,
  },
  number: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 20,
  },
  today: {
  },
  todayText: {
  },
});
