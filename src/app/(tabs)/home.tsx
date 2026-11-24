import { useState } from 'react';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getJson } from '../../api/client';
import { useMedications } from '../../logic/useMedications';
import { BackgroundCircles } from '../../components/BackgroundCircles';
import { PrimaryButton } from '../../components/PrimaryButton';
import { colors } from '../../theme/colors';

const steps = [
  'Choose an empty compartment',
  'Add the medicine and times',
  'Get an alert if a dose is missed',
];

export default function HomeScreen() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { medications, loading, error } = useMedications();

  async function handleTest() {
    setBusy(true);
    setMessage('Sending...');

    try {
      const { status } = await getJson('/test');

      if (status === 200) {
        setMessage('Test message sent to the pill box.');
      } else {
        setMessage('The pill box is not reachable right now.');
      }
    } catch {
      setMessage("Can't reach the server. Check your internet and try again.");
    }

    setBusy(false);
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


          {/* Test button: keep for now */}
          <Pressable
            style={({ pressed }) => [styles.testButton, pressed && styles.pressed]}
            onPress={handleTest}
            disabled={busy}
          >
            <Text style={styles.testButtonText}>
              {busy ? 'Sending...' : 'Test pill box'}
            </Text>
          </Pressable>

          {message ? <Text style={styles.testMessage}>{message}</Text> : null}

          {/* Temporary: shows that loading medications works */}
          <Text style={styles.testMessage}>
            {loading ? 'Loading...' : error ? error : medications.length + ' medication(s)'}
          </Text>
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
  testButton: {
    height: 44,
    marginTop: 24,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },
  pressed: {
    opacity: 0.8,
  },
  testMessage: {
    marginTop: 8,
    fontSize: 14,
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