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
      <View style={{ padding: 24, paddingTop: 64, gap: 12 }}>
        <Text>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        <Text>Today's medication</Text>
        <Text style={{ color: colors.danger }}>{error}</Text>
      </View>
    );
  }

  if (medications.length > 0) {
    const info = getHomeInfo(medications, now);

    // The server keeps old doses around: from a medicine that was deleted, or
    // from a time that was changed (e.g. bbbb moved from 10:20 to 10:22 → the
    // 10:20 dose is still on the server, and later even turns into 'missed').
    const isStillPlanned = (dose: TodayDose) => {
      // Taken: someone really took those pills, so it always stays
      if (dose.status === 'taken') return true;

      // Is there a medicine in that compartment with this name AND this time?
      const matches = dose.pills.some((pill) =>
        medications.some(
          (m) =>
            m.compartment === pill.compartment &&
            m.name === pill.name &&
            m.schedules.some((s) => s.time.slice(0, 5) === dose.time), // "10:22:00" → "10:22"
        ),
      );
      if (matches) return true;

      if (dose.status === 'missed') {
        // A missed dose of a deleted medicine stays (it really was missed).
        // Only hide it if the medicine is still there but at another time:
        // then it's the old time's leftover (the "duplicate").
        const sameMedicineOtherTime = dose.pills.some((pill) =>
          medications.some((m) => m.compartment === pill.compartment && m.name === pill.name),
        );
        return !sameMedicineOtherTime;
      }
      return false;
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
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 12 }}>
        {error !== '' && <Text style={{ color: 'red' }}>{error}</Text>}

        {/* Pill box problem: above everything else, only when there is one */}
        {box.fault.active && (
          <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
            <Text style={{ fontWeight: '700' }}>PILL BOX PROBLEM</Text>
            {box.fault.since !== null && <Text>Since {formatSince(box.fault.since, now)}</Text>}
          </View>
        )}

        <Text>{info.dateText}</Text>
        <Text>Today's medication</Text>

        {/* First card, most important first: missed > due now > started > next dose */}
        {missedDoses.length > 0 ? (
          <>
            {/* Missed doses card: just the names, e.g. "Amoxiclav · Meow" */}
            <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
              <Text>MISSED</Text>
              <Text>{missedNames}</Text>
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
            <View style={{ borderWidth: 1, padding: 12, gap: 4 }}>
              <Text>
                NEXT DOSE{info.nextDose.countdown !== '' && ` · ${info.nextDose.countdown.toUpperCase()}`}
              </Text>
              <Text>{info.nextDose.dayLabel} · {info.nextDose.time}</Text>
              {info.nextDose.items.map((item) => (
                <Text key={item.letter}>
                  {item.letter} · {item.name} · {item.pills} {item.pills === 1 ? 'pill' : 'pills'}
                </Text>
              ))}
            </View>
          )
        )}

        {/* Today's list */}
        <View style={{ borderWidth: 1, padding: 12, gap: 8 }}>
          <Text style={{ fontWeight: '700' }}>Today</Text>
          {todayDoses.length === 0 && <Text>No doses today</Text>}
          {todayDoses.map((dose) => (
            <View key={dose.eventId}>
              <Text>
                {dose.status === 'missed' ? '!' : dose.status === 'taken' ? '●' : '○'} {dose.time}  {dose.names}
              </Text>
              {/* Only the end result goes here; "due now" / "started" is on the top card */}
              {dose.status === 'taken' && <Text>Taken</Text>}
              {dose.status === 'missed' && <Text>Missed</Text>}
            </View>
          ))}
        </View>

        {/* Runs low warnings */}
        {info.lowStock.map((low) => (
          <View key={low.letter} style={{ borderWidth: 1, borderColor: 'red', padding: 12 }}>
            <Text style={{ fontWeight: '700' }}>{low.name} runs low</Text>
            <Text>{low.pillsLeft} pills left · enough for {low.daysLeft} {low.daysLeft === 1 ? 'day' : 'days'}</Text>
          </View>
        ))}

      </ScrollView>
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
});