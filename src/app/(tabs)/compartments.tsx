import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { describeTimes, getCompartmentSlots } from '../../logic/compartments';
import { useMedications } from '../../logic/useMedications';
import { useEmptyCompartment } from '@/logic/useEmptyCompartment';
import { EmptyCompartmentDialog } from '../../components/EmptyCompartmentDialog';
import { ALL_COMPARTMENTS, setCompartmentsOpen } from '@/logic/setCompartmentsOpen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundCircles } from '../../components/BackgroundCircles';
import { CompartmentCard } from '../../components/CompartmentCard';
import { Chip } from '../../components/Chip';
import { colors } from '../../theme/colors';
import { MedicationCard } from '../../components/MedicationCard';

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

  // The "Empty compartment" flow 
  const emptyFlow = useEmptyCompartment(reload);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.loading}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const slots = getCompartmentSlots(medications);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <BackgroundCircles />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Compartments</Text>
          <Chip label={isOpen ? 'Close all' : 'Open all'} variant="add" onPress={toggleAllCompartments} />
        </View>

        {error !== '' && <Text style={styles.error}>{error}</Text>}

        {slots.map((slot) =>
          slot.medication ? (
            // Full: show what's in it.
            <MedicationCard
              key={slot.letter}
              letter={slot.letter}
              name={slot.medication.name}
              times={describeTimes(slot.medication)}
              isOpen={openNumbers.includes(slot.number)}
              onToggle={() => toggleCompartment(slot.number)}
              onEmpty={() =>
                emptyFlow.start({
                  id: slot.medication!.id,
                  number: slot.number,
                  letter: slot.letter,
                  name: slot.medication!.name,
                })
              }
              onEdit={() =>
                  router.push({
                    pathname: '/setup-compartment',
                    params: {
                      compartment: String(slot.number),
                      id: String(slot.medication!.id),
                    },
                  })
              }
            />

          ) : (
            <CompartmentCard
              key={slot.letter}
              letter={slot.letter}
              onPress={() =>
                router.push({
                  pathname: '/setup-compartment',
                  params: { compartment: String(slot.number) },
                })
              }
            />
          )
        )}
      </ScrollView>

      <EmptyCompartmentDialog
        target={emptyFlow.target}
        step={emptyFlow.step}
        busy={emptyFlow.busy}
        error={emptyFlow.error}
        onCancel={emptyFlow.cancel}
        onNext={emptyFlow.openLid}
        onGoBack={emptyFlow.goBack}
        onYes={emptyFlow.finish}
      />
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
    paddingTop: 32,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.dark,
  },
  error: {
    fontSize: 14,
    color: colors.accent,
  },
  loading: {
    padding: 24,
    fontSize: 15,
    color: colors.dark,
  },
});