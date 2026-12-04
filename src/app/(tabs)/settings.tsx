import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, Image} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { logOut } from '../../logic/logout';
import { colors } from '../../theme/colors';
import { BackgroundCircles } from '../../components/BackgroundCircles';

export default function SettingsScreen() {
  return (
    <View style={styles.screen}>
      <BackgroundCircles />
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={styles.content}>
          <Text style={styles.title}>Settings</Text>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>PILL BOX</Text>
            <View style={styles.card}>
              <Pressable
                onPress={() => router.push('/wifi-setup')}
                style={({ pressed }) => [styles.row, styles.linkRow, pressed && styles.pressed]}
              >
                <View style={styles.rowTextBox}>
                  <Text style={styles.rowTitle}>Wi-Fi setup</Text>
                  <Text style={styles.rowSubtitle}>Connect the pill box to Wi-Fi</Text>
                </View>
                <Image source={require('../../../assets/images/chevron-left.png')} style={styles.chevron} />
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ACCOUNT</Text>
            <View style={styles.card}>
              <Pressable
                onPress={logOut}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <Text style={styles.logOutText}>Log out</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <Pressable
              onPress={() => router.push('/wifi-setup')}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Text>Pill box Wi-Fi</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.dark,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.textMuted,
    paddingLeft: 4,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  row: {
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  pressed: {
    opacity: 0.6,
  },
  logOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.danger,
  },
  flex: {
    flex: 1,
  },
    linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowTextBox: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark,
  },
  rowSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
  },
  chevron: {
    width: 16,
    height: 16,
    tintColor: colors.textMuted,
    transform: [{ scaleX: -1 }],
  },
});