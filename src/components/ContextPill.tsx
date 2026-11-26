import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  letter: string;
  label: string;
};

export function ContextPill({ letter, label }: Props) {
  return (
    <View style={styles.pill}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{letter}</Text>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    height: 40,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: 20,
    backgroundColor: colors.cream,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.surface,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
  },
});