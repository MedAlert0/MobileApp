import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { colors } from '../theme/colors';

type Props = {
  label: string;
  value: string; // 'dd/mm/yyyy', or '' if nothing is chosen
  onChange: (value: string) => void;
  minDate?: Date;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

// Date → '26/11/2026' (Viktoria's format)
export function toDateText(date: Date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

// '26/11/2026' → Date (or null if it's empty or wrong)
export function fromDateText(text: string): Date | null {
  const [day, month, year] = text.split('/').map(Number);
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
}

// Date → '2026-11-26' (the Wix calendar's format)
function toKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Date → 'Today, 13 Nov' or '26 Nov 2026'
function niceText(date: Date) {
  if (sameDay(date, new Date())) return `Today, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// Date → '12 Dec'
export function shortDate(date: Date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function DatePicker({ label, value, onChange, minDate }: Props) {
  const selected = fromDateText(value);
  const [open, setOpen] = useState(false);

  function pick(day: DateData) {
    onChange(toDateText(new Date(day.year, day.month - 1, day.day)));
    setOpen(false);
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      <Pressable onPress={() => setOpen(!open)} style={[styles.box, open && styles.boxOpen]}>
        <Text style={selected ? styles.boxText : styles.placeholder}>
          {selected ? niceText(selected) : 'Choose a date'}
        </Text>
      </Pressable>

      {open && (
        <Calendar
          style={styles.calendar}
          current={toKey(selected ?? new Date())}
          minDate={minDate ? toKey(minDate) : undefined}
          firstDay={1}
          onDayPress={pick}
          markedDates={selected ? { [toKey(selected)]: { selected: true } } : {}}
          theme={{
            calendarBackground: colors.surface,
            monthTextColor: colors.dark,
            textMonthFontWeight: '700',
            arrowColor: colors.dark,
            textSectionTitleColor: colors.placeholdertext,
            dayTextColor: colors.dark,
            todayTextColor: colors.dark,
            textDisabledColor: colors.placeholdertext,
            selectedDayBackgroundColor: colors.dark,
            selectedDayTextColor: colors.surface,
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.dark,
  },
  box: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cream,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  boxOpen: {
    borderColor: colors.dark,
  },
  boxText: {
    fontSize: 16,
    color: colors.dark,
  },
  placeholder: {
    fontSize: 16,
    color: colors.placeholdertext,
  },
  calendar: {
    borderRadius: 16,
    overflow: 'hidden',
    paddingBottom: 8,
  },
});