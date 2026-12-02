import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// Placeholder shown for a day without scheduled doses.
export function EmptyDay() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>No doses</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  text: {
  },
});
