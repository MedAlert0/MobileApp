import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundCircles } from '../../components/BackgroundCircles';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getHomeInfo } from "../../logic/homeInfo";
import { useMedications } from '../../logic/useMedications';
import { colors } from '../../theme/colors';

const steps = [
  'Choose an empty compartment',
  'Add the medicine and times',
  'Get an alert if a dose is missed',
];

export default function HomeScreen() {
  const { medications, loading, error } = useMedications();

if (medications.length > 0) {
  const info = getHomeInfo(medications);
  return (
      <View style={{ padding: 24 }}>
        <Text>{info.dateText}</Text>
        <Text>Today's medication</Text>
        <Text>{info.emptyCompartments} of 6 compartments are empty</Text>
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
});