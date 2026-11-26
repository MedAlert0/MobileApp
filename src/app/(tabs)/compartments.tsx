import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { describeTimes, getCompartmentSlots } from '../../logic/compartments';
import { useMedications } from '../../logic/useMedications';

export default function CompartmentsScreen() {
  const { medications, loading, reload } = useMedications();

  // Every time this screen comes into view, get the list from the server again.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  if (loading) {
    return <Text style={{ padding: 24, paddingTop: 64 }}>Loading…</Text>;
  }

  const slots = getCompartmentSlots(medications);

  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>Compartments</Text>

      {slots.map((slot) =>
        slot.medication ? (
          // Full: show what's in it.
          <View key={slot.letter} style={{ borderWidth: 1, padding: 12 }}>
            <Text>{slot.letter}</Text>
            <Text>{slot.medication.name}</Text>
            <Text>{describeTimes(slot.medication)}</Text>
          </View>
        ) : (
          // Empty: tap to set it up.
          <Pressable
            key={slot.letter}
            style={{ borderWidth: 1, borderStyle: 'dashed', padding: 12 }}
            onPress={() =>
              router.push({
                pathname: '/setup-compartment',
                params: { compartment: String(slot.number) },
              })
            }
          >
            <Text>+ Set up compartment {slot.letter}</Text>
          </Pressable>
        )
      )}
    </ScrollView>
  );
}