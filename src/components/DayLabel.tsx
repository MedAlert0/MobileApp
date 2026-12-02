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
      <Text style={[styles.weekday, isToday && styles.todayWeekday]}>{weekday}</Text>
      <View style={[styles.number, isToday && styles.today]}>
        <Text style={[styles.numberText, isToday && styles.todayText]}>{day.getDate()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  weekday: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.dark,
    opacity: 0.6,
  },
  todayWeekday: {
    color: colors.danger,
    opacity: 1,
  },
  number: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark,
  },
  today: {
    borderRadius: 18,
    backgroundColor: colors.dark,
  },
  todayText: {
    fontSize: 17,
    color: colors.surface,
  },
});
