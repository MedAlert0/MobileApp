import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { letterFor } from '../logic/compartments';
import { saveMedication } from '../logic/saveMedication';

function toServerDate(text: string): string {
  const [day, month, year] = text.split('/');
  return `${year}-${month}-${day}`;
}

// Button for selecting a choice
function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingVertical: 8 }}>
      <Text>{selected ? '●' : '○'} {label}</Text>
    </Pressable>
  );
}

export default function SetupCompartmentScreen() {
  const params = useLocalSearchParams<{ compartment: string }>();
  const compartment = Number(params.compartment);
  const letter = letterFor(compartment);

  const [step, setStep] = useState(1);

  const [name, setName] = useState('');
  const [pillsPerDose, setPillsPerDose] = useState('1');
  const [times, setTimes] = useState('08:00, 20:00');
  const [everyDay, setEveryDay] = useState(true);
  const [intervalDays, setIntervalDays] = useState('2');
  const [startDate, setStartDate] = useState('');
  const [ongoing, setOngoing] = useState(false);
  const [endDate, setEndDate] = useState('');
  const [pills, setPills] = useState('');
  const [fewer, setFewer] = useState(false);

  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  function calcPillsNeeded(): number {
    const start = new Date(toServerDate(startDate)).getTime();
    const end = new Date(toServerDate(endDate)).getTime();
    const days = Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1;
    const every = everyDay ? 1 : Number(intervalDays);
    const intakeDays = Math.ceil(days / every);
    const timesPerDay = times.split(',').length;
    return intakeDays * timesPerDay * Number(pillsPerDose);
  }

  function goBack() {
    if (step > 1) setStep(step - 1);
    else router.back();
  }

  async function handleSave() {
    const needed = calcPillsNeeded();
    const inserted = ongoing || fewer ? Number(pills) : needed;

    const result = await saveMedication({
      name: name,
      compartment: compartment,
      dosagePerIntake: Number(pillsPerDose),
      safe_timeframeHours: 2,
      startDate: toServerDate(startDate),
      endDate: ongoing ? null : toServerDate(endDate),
      scheduled_amount: ongoing ? inserted : needed,
      inserted_amount: inserted,
      frequencyType: everyDay ? 'daily' : 'interval',
      intervalDays: everyDay ? 0 : Number(intervalDays),
      intakeTimes: times.split(',').map((t) => t.trim()),
    });

    if (result.ok) setSaved(true);
    else setError(result.message);
  }

  if (saved) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
        <Text style={{ fontSize: 22, fontWeight: '700' }}>Compartment {letter} is set up</Text>
        <PrimaryButton title="Go to Home" onPress={() => router.replace('/home')} />
        <Pressable onPress={() => router.replace('/compartments')}>
          <Text>Set up another compartment</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 12 }}>
      <Pressable onPress={goBack}>
        <Text>‹ Back</Text>
      </Pressable>
      <Text>Step {step} of 4</Text>

      {step === 1 && (
        <>
          <Text style={{ fontWeight: '700' }}>What goes in compartment {letter}?</Text>
          <Field label="Medicine name" placeholder="Vitamin D" value={name} onChangeText={setName} />
          <Field label="Pills per dose" keyboardType="number-pad" value={pillsPerDose} onChangeText={setPillsPerDose} />
        </>
      )}

      {step === 2 && (
        <>
          <Text style={{ fontWeight: '700' }}>When should it be taken?</Text>
          <Field label="Times (separate with commas)" placeholder="08:00, 20:00" value={times} onChangeText={setTimes} />
          <Choice label="Every day" selected={everyDay} onPress={() => setEveryDay(true)} />
          <Choice label="Every few days" selected={!everyDay} onPress={() => setEveryDay(false)} />
          {!everyDay && (
            <Field label="Every how many days?" keyboardType="number-pad" value={intervalDays} onChangeText={setIntervalDays} />
          )}
        </>
      )}

      {step === 3 && (
        <>
          <Text style={{ fontWeight: '700' }}>For how long?</Text>
          <Field label="Start date" placeholder="dd/mm/yyyy" value={startDate} onChangeText={setStartDate} />
          <Choice label="On a specific date" selected={!ongoing} onPress={() => setOngoing(false)} />
          {!ongoing && <Field label="End date" placeholder="dd/mm/yyyy" value={endDate} onChangeText={setEndDate} />}
          <Choice label="Ongoing" selected={ongoing} onPress={() => setOngoing(true)} />
        </>
      )}

      {step === 4 && (
        <>
          <Text style={{ fontWeight: '700' }}>Fill compartment {letter}</Text>

          {ongoing && (
            <Field label="How many pills are you putting in?" keyboardType="number-pad" value={pills} onChangeText={setPills} />
          )}

          {!ongoing && (
            <>
              <Text>You need {calcPillsNeeded()} pills</Text>
              <Text>Are you putting in all {calcPillsNeeded()}?</Text>
              <Choice label="Yes" selected={!fewer} onPress={() => setFewer(false)} />
              <Choice label="No, I'll put in fewer" selected={fewer} onPress={() => setFewer(true)} />
              {fewer && (
                <Field label="How many pills are you putting in?" keyboardType="number-pad" value={pills} onChangeText={setPills} />
              )}
            </>
          )}
        </>
      )}

      {error !== '' && <Text style={{ color: 'red' }}>{error}</Text>}

      {step < 4 ? (
        <PrimaryButton title="Next" onPress={() => setStep(step + 1)} />
      ) : (
        <PrimaryButton title="Save" onPress={handleSave} />
      )}
    </ScrollView>
  );
}