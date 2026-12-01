import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  label: string;
  value: string; // 'dd/mm/yyyy', or '' if nothing is chosen
  onChange: (value: string) => void;
  minDate?: Date;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

// Date → '26/11/2026'
export function toDateText(date: Date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

// '26/11/2026' → Date (or null if it's empty or wrong)
export function fromDateText(text: string): Date | null {
  const [day, month, year] = text.split('/').map(Number);
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Date → 'Today, 13 Nov' or '26 Nov 2026'
function niceText(date: Date) {
  if (sameDay(date, new Date())) return `Today, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function DatePicker({ label, value, onChange, minDate }: Props) {
  const selected = fromDateText(value);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => {
    const start = selected ?? new Date();
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });

  // Empty spots before day 1, so day 1 lands on the right weekday (Monday first)
  const emptySpots = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < emptySpots; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));

  const min = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : null;

  function changeMonth(by: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  }

  function pick(date: Date) {
    onChange(toDateText(date));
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
        <View style={styles.calendar}>
          <View style={styles.header}>
            <Pressable onPress={() => changeMonth(-1)} style={styles.arrow}>
              <Text style={styles.arrowText}>‹</Text>
            </Pressable>
            <Text style={styles.monthText}>
              {MONTHS[month.getMonth()]} {month.getFullYear()}
            </Text>
            <Pressable onPress={() => changeMonth(1)} style={styles.arrow}>
              <Text style={styles.arrowText}>›</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((w) => (
              <View key={w} style={styles.cell}>
                <Text style={styles.weekday}>{w}</Text>
              </View>
            ))}

            {cells.map((date, i) => {
              if (!date) return <View key={`empty-${i}`} style={styles.cell} />;
              const isSelected = selected !== null && sameDay(date, selected);
              const disabled = min !== null && date < min;
              return (
                <Pressable
                  key={i}
                  disabled={disabled}
                  onPress={() => pick(date)}
                  style={[styles.cell, isSelected && styles.cellSelected]}
                >
                  <Text style={[styles.day, isSelected && styles.daySelected, disabled && styles.dayDisabled]}>
                    {date.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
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
    padding: 12,
    gap: 8,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  arrowText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.dark,
  },
  monthText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  cellSelected: {
    backgroundColor: colors.dark,
  },
  weekday: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.placeholdertext,
  },
  day: {
    fontSize: 14,
    color: colors.dark,
  },
  daySelected: {
    color: colors.surface,
    fontWeight: '700',
  },
  dayDisabled: {
    opacity: 0.3,
  },
});