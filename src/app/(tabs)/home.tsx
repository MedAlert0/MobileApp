import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundCircles } from '../../components/BackgroundCircles';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getHomeInfo } from "../../logic/homeInfo";
import { useMedications } from '../../logic/useMedications';
import { TodayDose, useMissedDose } from '../../logic/useMissedDose';
import { colors } from '../../theme/colors';

const steps = [
  'Choose an empty compartment',
  'Add the medicine and times',
  'Get an alert if a dose is missed',
];

export default function HomeScreen() {
  const { medications, loading, error, reload } = useMedications();
  const server = useMissedDose();
  const { markHandled, reload: reloadMissed } = server;

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      reloadMissed();
    }, [reload, reloadMissed])
  );

  if (loading) {
    return <Text style={{ padding: 24, paddingTop: 64 }}>Loading…</Text>;
  }

  if (medications.length > 0) {
    const info = getHomeInfo(medications, now);

    // The server keeps old doses around: from a medicine that was deleted, or
    // from a time that was changed (e.g. bbbb moved from 10:20 to 10:22 → the
    // 10:20 dose is still on the server). Only keep a dose if a medicine in
    // that compartment still has that name AND still has that time.
    // Taken and missed doses really happened, so they always stay (even if the
    // medicine was deleted afterwards).
    const isStillPlanned = (dose: TodayDose) =>
      dose.status === 'taken' ||
      dose.status === 'missed' ||
      dose.pills.some((pill) =>
        medications.some(
          (m) =>
            m.compartment === pill.compartment &&
            m.name === pill.name &&
            m.schedules.some((s) => s.time.slice(0, 5) === dose.time), // "10:22:00" → "10:22"
        ),
      );

    // Everything about today comes from this one list, so the cards and the
    // "Today" list can't disagree anymore.
    const todayDoses = server.todayDoses.filter(isStillPlanned);

    // Dose happening right now: a dose that is due comes before one that was started
    const currentDose =
      todayDoses.find((d) => d.status === 'pending') ??
      todayDoses.find((d) => d.status === 'started') ??
      null;
    // How many more are due on top of that one (e.g. "+ 2 more due")
    const moreDue = todayDoses.filter(
      (d) => (d.status === 'pending' || d.status === 'started') && d !== currentDose,
    ).length;

    // Earliest missed dose that wasn't marked as handled yet
    const missedDose =
      todayDoses.find((d) => d.status === 'missed' && !server.handledIds.includes(d.eventId)) ?? null;

    // For "2 of 4 doses taken"
    const takenCount = todayDoses.filter((d) => d.status === 'taken').length;

    // Shown under the big card when that card isn't the next dose card itself
    const smallNextDose = info.nextDose !== null && (
      <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
        <Text>Next dose</Text>
        {/* Day first, so "Tomorrow · 10:05" can't be mistaken for the dose that is due now */}
        <Text>
          {info.nextDose.dayLabel} · {info.nextDose.time}
          {info.nextDose.countdown !== '' && ` · ${info.nextDose.countdown}`}
        </Text>
        <Text>{info.nextDose.items.map((item) => item.name).join(' · ')}</Text>
      </View>
    );

    return (
      <View style={styles.screen}>
        <BackgroundCircles />
        <SafeAreaView style={styles.flex}>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.content}>
              <View style={styles.topBar}>
                <Image
                  source={require('../../../assets/images/logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>

              {error !== '' && <Text style={styles.error}>{error}</Text>}

              <View style={styles.greeting}>
                <Text style={styles.greetingSmall}>{info.dateText}</Text>
                <Text style={styles.homeTitle}>Today's medication</Text>
              </View>

              {/* First card, most important first: missed > due now > started > next dose */}
              {missedDose !== null ? (
                <>
                  {/* Missed dose card */}
                  <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
                    <Text>MISSED</Text>
                    <Text>Missed the {missedDose.time} pills</Text>
                    <Text>{missedDose.names}</Text>
                    <Pressable onPress={() => markHandled(missedDose.eventId)}>
                      <Text>Mark as handled</Text>
                    </Pressable>
                  </View>
                  {smallNextDose}
                </>
              ) : currentDose !== null ? (
                <>
                  {/* Dose happening right now */}
                  <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
                    {currentDose.status === 'pending' ? (
                      <>
                        <Text>DUE NOW</Text>
                        <Text>The {currentDose.time} pills are due</Text>
                        <Text>{currentDose.names}</Text>
                        {moreDue > 0 && <Text>+ {moreDue} more due</Text>}
                      </>
                    ) : (
                      <>
                        <Text>STARTED</Text>
                        <Text>Taking the {currentDose.time} pills</Text>
                        <Text>{currentDose.names}</Text>
                      </>
                    )}
                  </View>
                  {smallNextDose}
                </>
              ) : (
                info.nextDose !== null && (
                  /* Next dose card */
                  <View style={styles.nextCard}>
                    <Text style={styles.nextLabel}>
                      NEXT DOSE ·{' '}
                      {info.nextDose.countdown !== ''
                        ? info.nextDose.countdown.toUpperCase()
                        : info.nextDose.dayLabel.toUpperCase()}
                    </Text>
                    <Text style={styles.nextTime}>{info.nextDose.time}</Text>
                    <View style={styles.badges}>
                      {info.nextDose.items.map((item) => (
                        <View key={item.letter} style={styles.badge}>
                          <View style={styles.badgeLetter}>
                            <Text style={styles.badgeLetterText}>{item.letter}</Text>
                          </View>
                          <Text style={styles.badgeText}>
                            {item.name} · {item.pills} {item.pills === 1 ? 'pill' : 'pills'}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )
              )}

              {/* Today's list */}
              <View style={styles.todayCard}>
                <View style={styles.todayHeader}>
                  <Text style={styles.todayTitle}>Today</Text>
                  <Text style={styles.todayCount}>
                    {takenCount} of {todayDoses.length} doses taken
                  </Text>
                </View>

                {todayDoses.length === 0 && <Text style={styles.doseSub}>No doses today</Text>}

                {todayDoses.map((dose) => {
                  const taken = dose.status === 'taken';
                  const missed = dose.status === 'missed';
                  return (
                    <View key={dose.eventId} style={styles.doseRow}>
                      <View
                        style={[
                          styles.doseIcon,
                          taken && styles.doseIconTaken,
                          missed && styles.doseIconMissed,
                          !taken && !missed && styles.doseIconUpcoming,
                        ]}
                      >
                        {taken && <Text style={styles.doseIconText}>✓</Text>}
                        {missed && <Text style={styles.doseIconText}>!</Text>}
                      </View>
                      <Text style={styles.doseTime}>{dose.time}</Text>
                      <View style={styles.doseText}>
                        <Text style={styles.doseNames}>{dose.names}</Text>
                        {/* Only the end result goes here; "due now" / "started" is on the top card */}
                        {taken && <Text style={styles.doseSub}>Taken</Text>}
                        {missed && <Text style={[styles.doseSub, styles.doseSubMissed]}>Missed · not taken</Text>}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Runs low warnings */}
              {info.lowStock.map((low) => (
                <View key={low.letter} style={{ borderWidth: 1, borderColor: 'red', padding: 12 }}>
                  <Text style={{ fontWeight: '700' }}>{low.name} runs low</Text>
                  <Text>{low.pillsLeft} pills left · enough for {low.daysLeft} {low.daysLeft === 1 ? 'day' : 'days'}</Text>
                </View>
              ))}

              {/* Free compartments */}
              {info.emptyCompartments > 0 ? (
                <Pressable
                  style={{ borderWidth: 1, borderStyle: 'dashed', padding: 12 }}
                  onPress={() => router.push('/compartments')}
                >
                  <Text style={{ fontWeight: '700' }}>+ Set up another compartment</Text>
                  <Text>{info.emptyCompartments} of 6 compartments are empty</Text>
                </Pressable>
              ) : (
                <Text>6 of 6 compartments are full</Text>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <BackgroundCircles />
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <View style={styles.topBar}>
              <Image
                source={require('../../../assets/images/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />

              <View style={styles.status}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Smart box connected</Text>
              </View>
            </View>

            <View style={styles.greeting}>
              <Text style={styles.greetingSmall}>Welcome to MedAlert</Text>
              <Text style={styles.greetingTitle}>Let's set up your smart box</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.illustration}>
                <Image
                  source={require('../../../assets/images/pill.png')}
                  style={styles.pillIcon}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.cardTitle}>No medication set up yet</Text>
              <Text style={styles.cardText}>
                Fill a compartment and set the times. MedAlert does the reminding.
              </Text>

              <PrimaryButton
                title="Set up first compartment"
                onPress={() => router.push('/compartments')}
              />
            </View>

            <View style={styles.howItWorks}>
              <Text style={styles.howTitle}>How it works</Text>

              {steps.map((step, index) => (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  content: {
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    width: 127,
    height: 38,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 27,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.dark,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.dark,
  },
  greeting: {
    gap: 2,
    paddingTop: 8,
  },
  greetingSmall: {
    fontSize: 14,
    color: colors.textMuted,
  },
  greetingTitle: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '700',
    color: colors.dark,
  },
  card: {
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  illustration: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  pillIcon: {
    width: 80,
    height: 80,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark,
    textAlign: 'center',
  },
  cardText: {
    fontSize: 14,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
  },
  howItWorks: {
    gap: 10,
    paddingTop: 4,
  },
  howTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: colors.dark,
  },
  homeTitle: {
    fontSize: 26,
    fontWeight: '600',
    color: colors.dark,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
  },
  nextCard: {
    gap: 12,
    padding: 20,
    borderRadius: 28,
    backgroundColor: colors.dark,
  },
  nextLabel: {
    fontSize: 13,
    fontWeight: '300',
    letterSpacing: 0.5,
    color: colors.cream,
  },
  nextTime: {
    fontSize: 44,
    fontWeight: '600',
    color: colors.surface,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: 14,
    backgroundColor: colors.cream,
  },
  badgeLetter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark,
  },
  badgeLetterText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.cream,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.dark,
  },
  todayCard: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark,
  },
  todayCount: {
    fontSize: 13,
    fontWeight: '300',
    color: colors.textMuted,
  },
  doseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  doseIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doseIconTaken: {
    backgroundColor: colors.dark,
  },
  doseIconMissed: {
    backgroundColor: colors.danger,
  },
  doseIconUpcoming: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.placeholdertext,
  },
  doseIconText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.surface,
  },
  doseTime: {
    width: 48,
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  doseText: {
    flex: 1,
    gap: 2,
  },
  doseNames: {
    fontSize: 14,
    color: colors.dark,
  },
  doseSub: {
    fontSize: 12,
    fontWeight: '300',
    color: colors.textMuted,
  },
  doseSubMissed: {
    color: colors.danger,
    fontWeight: '500',
  },
});