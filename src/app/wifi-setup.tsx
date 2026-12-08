// Pill box Wi-Fi (opened from Settings): sends the Wi-Fi name and password to the
// pill box over Bluetooth. 
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { sendWifiToBox, stopSearching, waitUntilOnline, WifiStep } from '../logic/boxWifi';
import { colors } from '../theme/colors';

// What the page says while it works
const STEP_TEXT: Record<WifiStep, string> = {
  searching: 'Looking for the pill box…',
  connecting: 'Pill box found, connecting…',
  sending: 'Sending the Wi-Fi details…',
  boxConnecting: 'The pill box is joining your Wi-Fi…',
};

export default function WifiSetupScreen() {
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  // Leaving the page: stop looking for the box, and stop waiting for it to come online
  // (otherwise router.back() would later close whatever screen is open then)
  const left = useRef(false);
  useEffect(() => () => {
    left.current = true;
    stopSearching();
  }, []);

  // Same limit as the box: a password is empty (open network) or at least 8 characters
  const passError = pass.length > 0 && pass.length < 8 ? 'A Wi-Fi password has at least 8 characters.' : undefined;

  async function send() {
    setBusy(true);
    const sentAt = Date.now();
    try {
      const ok = await sendWifiToBox(ssid, pass, (step) => setMessage(STEP_TEXT[step]));
      if (ok) {
        setMessage('Wi-Fi saved. Waiting for the pill box to come online…');
        if (await waitUntilOnline(sentAt, () => left.current)) {
          // shortcut: Android-only toast (the app ships on Android), add one for iOS if it ever ships there
          ToastAndroid.show('The pill box is online', ToastAndroid.LONG);
          router.back();
          return;
        }
        if (left.current) return;
        setDone(true);
        setMessage('The pill box saved your Wi-Fi but has not reached the server yet. Check again on the Home screen in a minute.');
      } else {
        setMessage('The pill box could not join this Wi-Fi. Check the name and password. Only 2.4 GHz networks work.');
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* Android is edge-to-edge (SDK 58), so the window no longer shrinks for the keyboard: pad on both platforms */}
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* No header bar in this app, so the page needs its own way back */}
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Image source={require('../../assets/images/chevron-left.png')} style={styles.backIcon} />
          </Pressable>

          <Text style={styles.title}>Pill box Wi-Fi</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Before you start</Text>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>
                Put the pill box in setup mode: hold Taken while switching it on, until the screen says "Wi-Fi setup".
              </Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>Keep your phone close to the box.</Text>
            </View>
          </View>

          <View style={styles.fields}>
            <Field label="Wi-Fi name" value={ssid} onChangeText={setSsid} autoCapitalize="none" autoCorrect={false} editable={!busy} />
            <Field label="Password" value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" editable={!busy} error={passError} />
            <Text style={styles.hint}>Only 2.4 GHz Wi-Fi networks work.</Text>
          </View>

          {message !== '' && (
            <View style={[styles.status, done && styles.statusDone, !busy && !done && styles.statusError]}>
              {busy && <ActivityIndicator color={colors.dark} />}
              {done && (
                <View style={styles.doneIcon}>
                  <Text style={styles.doneIconText}>✓</Text>
                </View>
              )}
              <Text style={[styles.statusText, !busy && !done && styles.statusTextError]}>{message}</Text>
            </View>
          )}

          {done ? (
            <PrimaryButton title="Done" onPress={() => router.back()} />
          ) : (
            <PrimaryButton
              title={busy ? 'Please wait…' : 'Send to pill box'}
              disabled={busy || ssid === '' || passError !== undefined}
              onPress={send}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    gap: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: colors.dark,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.dark,
  },
  card: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.dark,
  },
  fields: {
    gap: 12,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.cream,
  },
  statusDone: {
    backgroundColor: '#E6F2E8',
  },
  statusError: {
    backgroundColor: colors.missedTint,
  },
  statusText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.dark,
  },
  statusTextError: {
    color: colors.danger,
  },
  doneIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark,
  },
  doneIconText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.surface,
  },
});