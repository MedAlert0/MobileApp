import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { describeTimes, getCompartmentSlots } from '../../logic/compartments';
import { useMedications } from '../../logic/useMedications';
import { deleteMedication } from '@/logic/deleteMedication';
import { ALL_COMPARTMENTS, setCompartmentsOpen } from '@/logic/setCompartmentsOpen';

export default function CompartmentsScreen() {
  const { medications, loading, reload } = useMedications();
  
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  // Numbers of the compartments that are currently open.
  const [openNumbers, setOpenNumbers] = useState<number[]>([]);

  async function toggleAllCompartments() {
    setError('');
    const result = await setCompartmentsOpen(!isOpen, ALL_COMPARTMENTS);
    if (result.ok) {
      setOpenNumbers(isOpen ? [] : ALL_COMPARTMENTS);
      setIsOpen(!isOpen);
    } else setError(result.message);
  }

  async function toggleCompartment(number: number) {
    setError('');
    const open = !openNumbers.includes(number);
    const result = await setCompartmentsOpen(open, [number]);
    if (result.ok) {
      setOpenNumbers((current) =>
        open ? [...current, number] : current.filter((n) => n !== number)
      );
    } else setError(result.message);
  }

  async function emptyCompartment(id: number) {
    setError('');
    const result = await deleteMedication(id);
    if (result.ok) reload();
    else setError(result.message);
  }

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
          <Pressable onPress={toggleAllCompartments}>
            <Text>{isOpen ? 'Close All' : 'Open All'}</Text>
          </Pressable>
            {error !== '' && <Text style={{ color: 'red' }}>{error}</Text>}

      {slots.map((slot) =>
        slot.medication ? (
          // Full: show what's in it.
          <View key={slot.letter} style={{ borderWidth: 1, padding: 12 }}>
            <Text>{slot.letter}</Text>
            <Text>{slot.medication.name}</Text>
            <Text>{describeTimes(slot.medication)}</Text>
            <Pressable onPress={() => toggleCompartment(slot.number)}>
              <Text>{openNumbers.includes(slot.number) ? 'Close' : 'Open'}</Text>
            </Pressable>
                        <Pressable onPress={() => emptyCompartment(slot.medication!.id)}>
              <Text>Empty compartment</Text>
            </Pressable>
          </View>
        ) : (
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