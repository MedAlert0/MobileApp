import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { letterFor } from '../logic/compartments';
import { saveMedication } from '../logic/saveMedication';

const MAX_PILLS = 70;
const MAX_PER_DOSE = 10;
const MAX_TIMES_PER_DAY = 10;
const MAX_NAME_LENGTH = 100;
const MAX_INTERVAL_DAYS = 30;

function toServerDate(text: string): string {
  const [day, month, year] = text.split('/');
  return `${year}-${month}-${day}`;
}

function isValidDate(text: string): boolean {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function isWholeNumber(text: string, min: number): boolean {
  return /^\d+$/.test(text) && Number(text) >= min;
}

function isValidTime(text: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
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

  // Counts the pills needed from start date to end date.
  // Doses whose time has already passed (e.g. today's 08:00 when it's now 10:00) are not counted.
  function calcPillsNeeded(): number {
    const [startDay, startMonth, startYear] = startDate.split('/').map(Number);
    const [endDay, endMonth, endYear] = endDate.split('/').map(Number);
    const lastDay = new Date(endYear, endMonth - 1, endDay);
    const every = everyDay ? 1 : Number(intervalDays);
    const timeList = times.split(',').map((t) => t.trim());
    const now = new Date();

    let doses = 0;
    // start on the start date and jump `every` days each round, until we pass the end date
    for (let day = new Date(startYear, startMonth - 1, startDay); day <= lastDay; day.setDate(day.getDate() + every)) {
      for (const time of timeList) {
        const [hour, minute] = time.split(':').map(Number);
        const doseTime = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
        if (doseTime > now) doses++; // only count doses still in the future
      }
    }
    return doses * Number(pillsPerDose);
  }

  // How many pills the user actually puts in the compartment
  function pillsToInsert(): number {
    if (ongoing) return Number(pills);
    const needed = calcPillsNeeded();
    if (needed > MAX_PILLS) return MAX_PILLS; // doesn't fit: they fill it to the max
    return fewer ? Number(pills) : needed;
  }

  // Checks the fields of the current step.
  // Returns the problem as text, or '' if everything is OK.
  function checkStep(): string {
    if (step === 1) {
      if (name.trim() === '') return 'Please enter the medicine name.';
      if (name.trim().length > MAX_NAME_LENGTH) return `The medicine name can be at most ${MAX_NAME_LENGTH} characters.`;
      if (!isWholeNumber(pillsPerDose, 1) || Number(pillsPerDose) > MAX_PER_DOSE) {
        return `Pills per dose must be a whole number from 1 to ${MAX_PER_DOSE}.`;
      }
    }

    if (step === 2) {
      const timeList = times.split(',').map((t) => t.trim());
      if (!timeList.every(isValidTime)) return 'Write the times like 08:00, 20:00 (24-hour clock, separated by commas).';
      if (timeList.length > MAX_TIMES_PER_DAY) return `You can add at most ${MAX_TIMES_PER_DAY} times per day.`;
      if (new Set(timeList).size !== timeList.length) return 'Each time can only be added once.';
      if (!everyDay && (!isWholeNumber(intervalDays, 2) || Number(intervalDays) > MAX_INTERVAL_DAYS)) {
        return `Every how many days must be a whole number from 2 to ${MAX_INTERVAL_DAYS}.`;
      }
    }

    if (step === 3) {
      if (!isValidDate(startDate)) return 'Start date must be a real date written as dd/mm/yyyy.';
      if (!ongoing) {
        if (!isValidDate(endDate)) return 'End date must be a real date written as dd/mm/yyyy.';
        if (toServerDate(endDate) < toServerDate(startDate)) return 'End date can\'t be before the start date.';
        if (calcPillsNeeded() === 0) return 'All doses in this period are already in the past.';
      }
    }

    if (step === 4) {
      if (ongoing) {
        if (!isWholeNumber(pills, 1) || Number(pills) > MAX_PILLS) {
          return `Enter how many pills you are putting in (1 to ${MAX_PILLS}).`;
        }
      } else {
        const needed = calcPillsNeeded();
        if (needed <= MAX_PILLS && fewer && (!isWholeNumber(pills, 1) || Number(pills) > needed)) {
          return `Enter how many pills you are putting in (1 to ${needed}).`;
        }
      }
    }

    return '';
  }

  function goNext() {
    const problem = checkStep();
    if (problem !== '') {
      setError(problem); // show the problem and stay on this step
      return;
    }
    setError('');
    setStep(step + 1);
  }

  function goBack() {
    setError('');
    if (step > 1) setStep(step - 1);
    else router.back();
  }

  async function handleSave() {
    const problem = checkStep();
    if (problem !== '') {
      setError(problem);
      return;
    }
    setError('');

    const inserted = pillsToInsert();

    const result = await saveMedication({
      name: name.trim(),
      compartment: compartment,
      dosagePerIntake: Number(pillsPerDose),
      safe_timeframeHours: 2,
      startDate: toServerDate(startDate),
      endDate: ongoing ? null : toServerDate(endDate),
      scheduled_amount: ongoing ? inserted : calcPillsNeeded(),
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

          {!ongoing && calcPillsNeeded() > MAX_PILLS && (
            <>
              <Text>You need {calcPillsNeeded()} pills, but a compartment holds at most {MAX_PILLS}.</Text>
              <Text>Put in {MAX_PILLS} pills.</Text>
            </>
          )}

          {!ongoing && calcPillsNeeded() <= MAX_PILLS && (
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
        <PrimaryButton title="Next" onPress={goNext} />
      ) : (
        <PrimaryButton title="Save" onPress={handleSave} />
      )}
    </ScrollView>
  );
}