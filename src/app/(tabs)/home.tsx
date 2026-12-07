import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundCircles } from '../../components/BackgroundCircles';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getHomeInfo } from "../../logic/homeInfo";
import { useMedications } from '../../logic/useMedications';
import { TodayDose, useMissedDose } from '../../logic/useMissedDose';
import { usePillBoxFault } from '../../logic/usePillBoxFault';
import { colors } from '../../theme/colors';

const steps = [
  'Choose an empty compartment',
  'Add the medicine and times',
  'Get an alert if a dose is missed',
];

// When the pill box problem started: "07:12" if today, otherwise "10 Nov, 07:12"
function formatSince(since: Date, now: Date): string {
  const time = since.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (since.toDateString() === now.toDateString()) return time;
  const day = since.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${day}, ${time}`;
}

export default function HomeScreen() {
  const { medications, loading, error, reload } = useMedications();
  const server = useMissedDose();
  const { reload: reloadMissed } = server;
  const box = usePillBoxFault();
  const { reload: reloadBox } = box;

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reloadBox();
      reload();
      reloadMissed();
    }, [reload, reloadMissed, reloadBox])
  );

  // Wait for both the medicines and today's schedule, otherwise the screen
  // briefly shows "No doses today" and the wrong top card
  if (loading || !server.loaded || !box.loaded) {
    // Same loading screen as the Calendar: a spinner in the middle
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.dark} />
      </SafeAreaView>
    );
  }

  // Couldn't load the medicines at all: show the normal top of the screen and
  // the problem (like the Calendar), not "No medication set up yet"
  // (they might have medicine set up). Coming back to this tab tries again.
  if (error !== '' && medications.length === 0) {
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
              <View style={styles.greeting}>
                <Text style={styles.greetingSmall}>
                  {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.homeTitle}>Today's medication</Text>
              </View>
              <Text style={styles.error}>{error}</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  if (medications.length > 0) {
    const info = getHomeInfo(medications, now);

    // The server keeps old doses around: from a medicine that was deleted, or
    // from a time that was changed (e.g. bbbb moved from 10:20 to 10:22 → the
    // 10:20 dose is still on the server).
    const isStillPlanned = (dose: TodayDose) => {
      // Taken and missed doses really happened, so they always stay. A missed
      // dose at an old time is not a duplicate: the backend only removes doses
      // that hadn't started yet, so it was ringing and nobody took it.
      if (dose.status === 'taken' || dose.status === 'missed') return true;

      // Is there a medicine in that compartment with this name AND this time?
      return dose.pills.some((pill) =>
        medications.some(
          (m) =>
            m.compartment === pill.compartment &&
            m.name === pill.name &&
            m.schedules.some((s) => s.time.slice(0, 5) === dose.time), // "10:22:00" → "10:22"
        ),
      );
    };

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

    // All of today's missed doses. They stay on top for the rest of the day;
    // tomorrow the server sends a new day, so the card is gone by itself.
    const missedDoses = todayDoses.filter((d) => d.status === 'missed');
    // Every medicine name once, even if it was missed twice today:
    // flatMap = one list of all pill names, new Set = drop the doubles
    const missedNames = [...new Set(missedDoses.flatMap((d) => d.pills.map((pill) => pill.name)))].join(' · ');

    // For "2 of 4 doses taken"
    const takenCount = todayDoses.filter((d) => d.status === 'taken').length;

    // Shown under the big card when that card isn't the next dose card itself
    const smallNextDose = info.nextDose !== null && (
      <View style={styles.smallNext}>
        <View style={styles.smallNextText}>
          <Text style={styles.smallNextLabel}>Next dose</Text>
          <Text style={styles.smallNextTitle}>
            {info.nextDose.time} · {info.nextDose.items.map((item) => item.name).join(' · ')}
          </Text>
        </View>
        {/* "in 3 h 5 min" today, otherwise "Tomorrow" or a date, so it can't be mistaken for the dose that is due now */}
        <View style={styles.smallNextPill}>
          <Text style={styles.smallNextPillText}>
            {info.nextDose.countdown !== '' ? info.nextDose.countdown : info.nextDose.dayLabel}
          </Text>
        </View>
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
                <View style={styles.status}>
                  <View style={[styles.statusDot, box.fault.active && styles.statusDotProblem]} />
                  <Text style={styles.statusText}>
                    {box.fault.active ? 'Check smart box' : 'Smart box connected'}
                  </Text>
                </View>
              </View>

              {error !== '' && <Text style={styles.error}>{error}</Text>}

              <View style={styles.greeting}>
                <Text style={styles.greetingSmall}>{info.dateText}</Text>
                <Text style={styles.homeTitle}>Today's medication</Text>
              </View>

              {/* Pill box problem: above all other cards, only when there is one */}
              {box.fault.active && (
                <View style={styles.alertCard}>
                  <View style={styles.alertTitleRow}>
                    <View style={styles.alertIcon}>
                      <Text style={styles.alertIconText}>!</Text>
                    </View>
                    <View style={styles.alertTitleText}>
                      <Text style={styles.alertLabel}>PILL BOX PROBLEM</Text>
                      <Text style={styles.alertTitle}>Check the pill box</Text>
                    </View>
                  </View>
                  {box.fault.since !== null && (
                    <Text style={styles.alertDetail}>Since {formatSince(box.fault.since, now)}</Text>
                  )}
                </View>
              )}

              {/* First card, most important first: missed > due now > started > next dose */}
              {missedDoses.length > 0 ? (
                <>
                  {/* Missed doses card */}
                  <View style={styles.alertCard}>
                    <View style={styles.alertTitleRow}>
                      <View style={styles.alertIcon}>
                        <Text style={styles.alertIconText}>!</Text>
                      </View>
                      <View style={styles.alertTitleText}>
                        <Text style={styles.alertLabel}>NEEDS ATTENTION</Text>
                        <Text style={styles.alertTitle}>
                          {missedDoses.length === 1
                            ? `Missed the ${missedDoses[0].time} pills`
                            : `${missedDoses.length} doses missed today`}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.alertDetail}>{missedNames}</Text>
                  </View>
                  {smallNextDose}
                </>
              ) : currentDose !== null ? (
                <>
                  {/* Dose happening right now */}
                  <View style={styles.alertCard}>
                    <View style={styles.alertTitleRow}>
                      <View
                        style={[
                          styles.alertIcon,
                          currentDose.status === 'pending' ? styles.alertIconPending : styles.alertIconStarted,
                        ]}
                      >
                        {currentDose.status === 'pending' ? (
                          <View style={styles.alertDot} />
                        ) : (
                          <ActivityIndicator color={colors.dark} />
                        )}
                      </View>
                      <View style={styles.alertTitleText}>
                        <Text style={styles.alertLabel}>
                          {currentDose.status === 'pending' ? 'DUE NOW' : 'TAKING NOW'}
                        </Text>
                        <Text style={styles.alertTitle}>
                          {currentDose.status === 'pending'
                            ? `The ${currentDose.time} pills are due`
                            : `Taking the ${currentDose.time} pills`}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.alertDetail}>{currentDose.names}</Text>
                    {moreDue > 0 && <Text style={styles.alertDetail}>+ {moreDue} more due</Text>}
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
              {info.lowStock.map((low) => {
                const refillBy = new Date(
                  now.getFullYear(),
                  now.getMonth(),
                  now.getDate() + low.daysLeft
                ).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

                return (
                  <Pressable
                    key={low.letter}
                    style={({ pressed }) => [styles.lowCard, pressed && styles.lowPressed]}
                    onPress={() => router.push('/compartments')}
                  >
                    <View style={styles.lowLetter}>
                      <Text style={styles.lowLetterText}>{low.letter}</Text>
                    </View>
                    <View style={styles.lowText}>
                      <Text style={styles.lowTitle}>{low.name} runs low</Text>
                      <Text style={styles.lowSub}>
                        {low.pillsLeft} {low.pillsLeft === 1 ? 'pill' : 'pills'} left · refill by {refillBy}
                      </Text>
                    </View>
                    <Image
                      source={require('../../../assets/images/chevron-left.png')}
                      style={styles.lowArrow}
                    />
                  </Pressable>
                );
              })}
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
                <View style={[styles.statusDot, box.fault.active && styles.statusDotProblem]} />
                <Text style={styles.statusText}>
                  {box.fault.active ? 'Check smart box' : 'Smart box connected'}
                </Text>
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: colors.success,
  },
  statusDotProblem: {
    backgroundColor: colors.danger,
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
  alertCard: {
    gap: 14,
    padding: 20,
    borderRadius: 28,
    backgroundColor: colors.dark,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  alertIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  alertIconText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.surface,
  },
  alertIconPending: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: colors.cream,
  },
  alertIconStarted: {
    backgroundColor: colors.cream,
  },
  alertDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.cream,
  },
  alertTitleText: {
    flex: 1,
    gap: 2,
  },
  alertLabel: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.5,
    color: colors.cream,
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.surface,
  },
  alertDetail: {
    fontSize: 13,
    fontWeight: '300',
    color: colors.cream,
  },
  smallNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  smallNextText: {
    flex: 1,
    gap: 2,
  },
  smallNextLabel: {
    fontSize: 13,
    fontWeight: '300',
    color: colors.textMuted,
  },
  smallNextTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark,
  },
  smallNextPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.cream,
  },
  smallNextPillText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.dark,
  },
  lowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  lowPressed: {
    opacity: 0.6,
  },
  lowLetter: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  lowLetterText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.danger,
  },
  lowText: {
    flex: 1,
    gap: 2,
  },
  lowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark,
  },
  lowSub: {
    fontSize: 12,
    fontWeight: '300',
    color: colors.textMuted,
  },
  lowArrow: {
    width: 18,
    height: 18,
    tintColor: colors.dark,
    transform: [{ scaleX: -1 }],
  },
});