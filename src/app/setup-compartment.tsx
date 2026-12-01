import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StepHeader } from '../components/StepHeader';
import { colors } from '../theme/colors';
import { letterFor } from '../logic/compartments';
import { saveMedication } from '../logic/saveMedication';
import { ContextPill } from '../components/ContextPill';
import { Stepper } from '../components/Stepper';
import { Option } from '../components/Option';
import { Chip } from '../components/Chip';
import { TimePicker } from '../components/TimePicker';
import { DatePicker, fromDateText, shortDate } from '../components/DatePicker';
import { BackgroundCircles } from '../components/BackgroundCircles';

function toServerDate(text: string): string {
  const [day, month, year] = text.split('/');
  return `${year}-${month}-${day}`;
}

// One row in the summary card: label left, value right
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function SetupCompartmentScreen() {
  const params = useLocalSearchParams<{ compartment: string }>();
  const compartment = Number(params.compartment);
  const letter = letterFor(compartment);

  const [step, setStep] = useState(1);

  const [name, setName] = useState('');
  const [pillsPerDose, setPillsPerDose] = useState('1');
  const [times, setTimes] = useState('');
  const [everyDay, setEveryDay] = useState(true);
  const [intervalDays, setIntervalDays] = useState('2');
  const [startDate, setStartDate] = useState('');
  const [ongoing, setOngoing] = useState<boolean | null>(null);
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

  const pillLabel = `${name} · ${pillsPerDose} ${pillsPerDose === '1' ? 'pill' : 'pills'}`;
  const [showTimes, setShowTimes] = useState(false);

  const timeList = times.split(',').map((t) => t.trim()).filter((t) => t !== '');

  function removeTime(time: string) {
    setTimes(timeList.filter((t) => t !== time).join(', '));
  }

  function addTime(time: string) {
    if (!timeList.includes(time)) {
      setTimes([...timeList, time].sort().join(', '));
    }
    setShowTimes(false);
  }

  function goBack() {
    if (step > 1) setStep(step - 1);
    else if (router.canGoBack()) router.back();
    // No history after a web refresh or deep link, so back would do nothing.
    else router.replace('/compartments');
  }

  function goNext() {
    if (step === 2 && timeList.length === 0) {
      setError('Add at least one time');
      return;
    }
    if (step === 3 && startDate === '') {
      setError('Choose a start date');
      return;
    }
    if (step === 3 && ongoing === null) {
      setError('Choose when it ends');
      return;
    }
    if (step === 3 && ongoing === false && endDate === '') {
      setError('Choose an end date');
      return;
    }
    const start = fromDateText(startDate);
    const end = fromDateText(endDate);
    if (step === 3 && ongoing === false && start && end && end < start) {
      setError('The end date is before the start date');
      return;
    }
    if (step === 3 && pills === '') {
      setPills(ongoing ? '30' : String(Math.max(calcPillsNeeded() - 1, 1)));
    }
    setError('');
    setStep(step + 1);
  }


  function summaryText() {
    const start = fromDateText(startDate);
    const end = fromDateText(endDate);
    if (!start || !end) return '';
    const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    const every = everyDay ? 1 : Number(intervalDays);
    const doses = Math.ceil(days / every) * timeList.length;
    return `${days} ${days === 1 ? 'day' : 'days'} · ${doses} doses in total`;
  }

  function enoughUntil() {
    const start = fromDateText(startDate);
    if (!start) return null;
    const perDay = Number(pillsPerDose) * timeList.length;
    const intakeDays = Math.floor(Number(pills) / perDay);
    if (intakeDays === 0) return null;
    const every = everyDay ? 1 : Number(intervalDays);

    const last = new Date(start);
    last.setDate(start.getDate() + (intakeDays - 1) * every);
    return last;
  }

  const enough = ongoing ? enoughUntil() : null;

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
    const start = fromDateText(startDate);
    const end = fromDateText(endDate);
    const howOften = everyDay ? 'every day' : `every ${intervalDays} days`;
    const howLong = ongoing
      ? `From ${start ? shortDate(start) : ''} · ongoing`
      : `${start ? shortDate(start) : ''} – ${end ? shortDate(end) : ''}`;
    const inCompartment = ongoing || fewer ? Number(pills) : calcPillsNeeded();

    return (
      <SafeAreaView style={styles.screen}>
        <BackgroundCircles />

        <ScrollView contentContainerStyle={styles.doneContent}>
          <View style={styles.doneTop}>
            <Image source={require('../../assets/images/Check.png')} style={styles.checkIcon} />
            <Text style={styles.doneTitle}>Compartment {letter} is set up</Text>
            <Text style={styles.doneText}>
              MedAlert will send the reminders and let you know if a dose is missed.
            </Text>
          </View>

          <View style={styles.summary}>
            <ContextPill letter={letter} label={pillLabel} />
            <SummaryRow label="When" value={`${timeList.join(', ')} · ${howOften}`} />
            <SummaryRow label="How long" value={howLong} />
            <SummaryRow label="In compartment" value={`${inCompartment} pills`} />
          </View>
        </ScrollView>

        <View style={styles.doneFooter}>
          <PrimaryButton title="Go to Home" onPress={() => router.replace('/home')} />
          <Pressable onPress={() => router.replace('/compartments')} style={styles.linkButton}>
            <Text style={styles.link}>Set up another compartment</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <StepHeader step={step} onBack={goBack} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>

        {step === 1 && (
          <>
            <View style={styles.intro}>
              <ContextPill letter={letter} label={`Compartment ${letter}`} />
              <Text style={styles.title}>What goes in compartment {letter}?</Text>
            </View>

            <Field label="Medicine name" placeholder="e.g. Vitamin D" value={name} onChangeText={setName} />

            <View style={styles.group}>
              <Text style={styles.label}>Pills per dose</Text>
              <Stepper
                value={Number(pillsPerDose)}
                onChange={(n) => setPillsPerDose(String(n))}
                min={1}
              />
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <View style={styles.intro}>
              <ContextPill letter={letter} label={pillLabel} />
              <Text style={styles.title}>When should it be taken?</Text>
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>Times</Text>
              <View style={styles.chips}>
                {timeList.map((time) => (
                  <Chip key={time} label={`${time} ×`} onPress={() => removeTime(time)} />
                ))}
                <Chip label="+ Add time" variant="add" onPress={() => setShowTimes(!showTimes)} />
              </View>

              {(showTimes || timeList.length === 0) && <TimePicker onAdd={addTime} />}

            </View>
            <View style={styles.group}>
              <Text style={styles.label}>How often</Text>
              <Option label="Every day" selected={everyDay} onPress={() => setEveryDay(true)} />
              <Option label="Every few days" selected={!everyDay} onPress={() => setEveryDay(false)} />
              {!everyDay && (
                <View style={styles.interval}>
                  <Text style={styles.intervalText}>Every</Text>
                  <Stepper
                    value={Number(intervalDays)}
                    onChange={(n) => setIntervalDays(String(n))}
                    min={2}
                  />
                  <Text style={styles.intervalText}>days</Text>
                </View>
              )}
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <View style={styles.intro}>
              <ContextPill letter={letter} label={pillLabel} />
              <Text style={styles.title}>For how long?</Text>
            </View>

            <DatePicker label="Start date" value={startDate} onChange={setStartDate} minDate={new Date()} />

            <View style={styles.group}>
              <Text style={styles.label}>End</Text>
              <Option label="On a specific date" selected={ongoing === false} onPress={() => setOngoing(false)} />
              {ongoing === false && (
                <>
                  <DatePicker
                    label="End date"
                    value={endDate}
                    onChange={setEndDate}
                    minDate={fromDateText(startDate) ?? new Date()}
                  />
                  {startDate !== '' && endDate !== '' && <Text style={styles.hint}>{summaryText()}</Text>}
                </>
              )}

              <Option label="Ongoing" selected={ongoing === true} onPress={() => setOngoing(true)} />
              {ongoing === true && <Text style={styles.hint}>No end date. You can stop it any time.</Text>}
            </View>
          </>
        )}

        {step === 4 && (
          <>
            <View style={styles.intro}>
              <ContextPill letter={letter} label={pillLabel} />
              <Text style={styles.title}>Fill compartment {letter}</Text>
            </View>

            {ongoing && (
              <View style={styles.group}>
                <Text style={styles.label}>How many pills are you putting in?</Text>
                <View style={styles.card}>
                  <Stepper value={Number(pills)} onChange={(n) => setPills(String(n))} min={1} />
                  <Text style={styles.cardSmall}>pills</Text>
                </View>
                {enough && (
                  <View style={styles.enough}>
                    <Text style={styles.enoughTitle}>Enough until {shortDate(enough)}</Text>
                  </View>
                )}
              </View>
            )}

            {!ongoing && (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardSmall}>You need</Text>
                  <Text style={styles.cardBig}>{calcPillsNeeded()} pills</Text>
                </View>

                <View style={styles.group}>
                  <Text style={styles.label}>Are you putting in all {calcPillsNeeded()}?</Text>
                  <Option
                    label={`Yes, I'll put in ${calcPillsNeeded()}`}
                    selected={!fewer}
                    onPress={() => setFewer(false)}
                  />
                  <Option label="No, I'll put in fewer" selected={fewer} onPress={() => setFewer(true)} />
                  {fewer && (
                    <View style={styles.fewer}>
                      <Text style={styles.hint}>How many are you putting in?</Text>
                      <View style={styles.interval}>
                        <Stepper value={Number(pills)} onChange={(n) => setPills(String(n))} min={1} />
                        <Text style={styles.intervalText}>pills</Text>
                      </View>
                    </View>
                  )}
                </View>
              </>
            )}
          </>
        )}

        {error !== '' && <Text style={{ color: 'red' }}>{error}</Text>}

      </ScrollView>

      <View style={styles.footer}>
        {step < 4 ? (
          <PrimaryButton title="Next" onPress={goNext} />
        ) : (
          <PrimaryButton title="Save" onPress={handleSave} />
        )}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  content: {
    padding: 24,
    gap: 24,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  intro: {
    gap: 16,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.dark,
  },
  group: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.dark,
  },
  interval: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  intervalText: {
    fontSize: 14,
    color: colors.dark,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hint: {
    fontSize: 13,
    color: colors.dark,
    opacity: 0.7,
  },
  error: {
    fontSize: 14,
    color: colors.accent,
  },
  card: {
    padding: 20,
    gap: 4,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: colors.cream,
  },
  cardSmall: {
    fontSize: 14,
    color: colors.dark,
    opacity: 0.7,
  },
  cardBig: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.dark,
  },
  fewer: {
    gap: 8,
    paddingHorizontal: 16,
  },
  enough: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FDE3C8',
  },
  enoughTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  doneContent: {
    padding: 24,
    paddingTop: 100,
    gap: 20,
  },
  doneTop: {
    alignItems: 'center',
    gap: 12,
  },

  checkIcon: {
    width: 88,
    height: 88,
  },
  doneTitle: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.dark,
  },
  doneText: {
    fontSize: 15,
    textAlign: 'center',
    color: colors.dark,
    opacity: 0.7,
  },
  summary: {
    padding: 20,
    gap: 12,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    fontSize: 14,
    color: colors.dark,
    opacity: 0.7,
  },
  rowValue: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
    color: colors.dark,
  },
  doneFooter: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 8,
  },
  linkButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  link: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
});