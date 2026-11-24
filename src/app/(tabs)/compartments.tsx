import { Pressable, Text, View } from 'react-native';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export default function CompartmentsScreen() {
    return (
            <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text>Compartments</Text>

      {LETTERS.map((letter) => (
        <Pressable key={letter} style={{ borderWidth: 1, padding: 12 }}>
          <Text>Compartment {letter}</Text>
        </Pressable>
      ))}
    </View>
    );
}