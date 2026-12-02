import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { letterFor } from '../logic/compartments';
import { formatLocalTime } from '../logic/dates';
import { CalendarDose } from '../logic/types';
import { colors, compartmentColors } from '../theme/colors';

type Props = {
  dose: CalendarDose;
};
// Set to false to show only the icons, without the status words.
const SHOW_STATUS_TEXT = true;

const STATUS_TEXT: Record<string, string> = {
  upcoming: 'Upcoming',
  pending: 'Due now',
  started: 'Taking now',
  taken: 'Taken',
  missed: 'Missed',
};

// One scheduled dose in the calendar. Layout/spacing only; final visuals TBD.
export function DoseCard({ dose }: Props) {
  const time = formatLocalTime(dose.at);
  const status = dose.status;

  return (
    <View style={styles.list}>
      {dose.pills.map((pill) => {
        const letter = letterFor(pill.compartment);

        return (
          <View
            key={pill.id}
            style={[
              styles.card,
              status === 'missed' && styles.cardMissed,
              status === 'taken' && styles.cardTaken,
              status === 'pending' && styles.cardPending,
            ]}
          >
            <View style={[styles.stripe, { backgroundColor: compartmentColors[letter] ?? colors.dark }]} />
            <Text style={styles.time}>{time}</Text>
            <View style={styles.info}>
              <Text style={styles.name}>{pill.name}</Text>
              <Text style={styles.detail}>
                Compartment {letter} · {pill.quantity} {pill.quantity === 1 ? 'pill' : 'pills'}
              </Text>
            </View>
            {SHOW_STATUS_TEXT && (
              <Text
                style={[
                  styles.statusText,
                  status === 'missed' && styles.statusTextMissed,
                  status === 'pending' && styles.statusTextPending,
                ]}
              >                {STATUS_TEXT[status] ?? status}
              </Text>
            )}
            <View
              style={[
                styles.icon,
                status === 'taken' && styles.iconTaken,
                status === 'missed' && styles.iconMissed,
                status === 'upcoming' && styles.iconUpcoming,
                status === 'pending' && styles.iconPending,
                status === 'started' && styles.iconStarted,
              ]}
            >
              {status === 'taken' && <Text style={styles.iconText}>✓</Text>}
              {status === 'missed' && <Text style={styles.iconText}>!</Text>}
              {status === 'pending' && <View style={styles.pendingDot} />}
              {status === 'started' && <ActivityIndicator size="small" color={colors.surface} />}
               </View>
          </View>
        );

      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 12,
    paddingVertical: 11,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  stripe: {
    width: 5,
    alignSelf: 'stretch',
    marginVertical: -11,
  },
  time: {
    width: 48,
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
  },
  detail: {
    fontSize: 11,
    color: colors.dark,
    opacity: 0.6,
  },
  cardMissed: {
    backgroundColor: colors.missedTint,
  },
  cardTaken: {
    opacity: 0.65,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.dark,
    opacity: 0.5,
  },
  statusTextMissed: {
    color: colors.danger,
    fontWeight: '600',
    opacity: 1,
  },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTaken: {
    backgroundColor: colors.dark,
  },
  iconMissed: {
    backgroundColor: colors.danger,
  },
  iconUpcoming: {
    borderWidth: 1.5,
    borderColor: colors.dark,
    opacity: 0.35,
  },
  iconText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.surface,
  },
  cardPending: {
    borderWidth: 1.5,
    borderColor: colors.dark,
  },
  statusTextPending: {
    fontWeight: '600',
    opacity: 1,
  },
  iconPending: {
    borderWidth: 2,
    borderColor: colors.dark,
  },
  pendingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.dark,
  },
  iconStarted: {
    borderWidth: 3,
    borderColor: colors.dark,
    borderTopColor: 'transparent',
  },
});
