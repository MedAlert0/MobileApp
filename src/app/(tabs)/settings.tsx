import { Pressable, Text, View } from 'react-native';
import { logOut } from '../../logic/logout';

export default function SettingsScreen() {
    return (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text>Settings</Text>

      <Pressable
        style={{ borderWidth: 1, padding: 12, marginTop: 12, alignItems: 'center' }}
        onPress={logOut}
      >
        <Text>Log out</Text>
      </Pressable>
    </View>
    );
}