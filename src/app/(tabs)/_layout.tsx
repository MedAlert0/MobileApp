import { Tabs } from 'expo-router';
import { Image, ImageSourcePropType, StyleSheet, Text, View, ColorValue} from 'react-native';
import { colors } from '../../theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Tab icon with a cream pill behind it when the tab is active
function TabIcon({ source, color, focused }: { source: ImageSourcePropType; color: ColorValue; focused: boolean }) {
  return (
    <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
      <Image source={source} style={[styles.icon, { tintColor: color }]} />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomSpace = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.dark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopWidth: 0,
          elevation: 0,
          paddingTop: 6,
          paddingBottom: bottomSpace,
          height: 60 + bottomSpace,
        },
        tabBarBackground: () => <View style={styles.barBackground} />,
        tabBarIconStyle: {
          width: 56,
          height: 30,
        },
        tabBarLabel: ({ focused, color, children }) => (
          <Text style={[styles.label, { color }, focused && styles.labelActive]}>{children}</Text>
        ),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon source={require('../../../assets/images/tab-home.png')} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon source={require('../../../assets/images/tab-calendar.png')} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="compartments"
        options={{
          title: 'Pills',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon source={require('../../../assets/images/tab-pills.png')} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon source={require('../../../assets/images/tab-settings.png')} color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 24,
    height: 24,
  },
  barBackground: {
    flex: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
    iconWrap: {
    width: 56,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.cream,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  labelActive: {
    fontWeight: '700',
  },
});