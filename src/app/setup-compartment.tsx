import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { Field } from '../components/Field';
import { PrimaryButton } from '../components/PrimaryButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StepHeader } from '../components/StepHeader';
import { colors } from '../theme/colors';
import { letterFor, MAX_PILLS } from '../logic/compartments';
import { saveMedication } from '../logic/saveMedication';
import { updateMedication } from '../logic/updateMedication';
import { ContextPill } from '../components/ContextPill';
import { Stepper } from '../components/Stepper';
import { Option } from '../components/Option';
import { Chip } from '../components/Chip';
import { TimePicker } from '../components/TimePicker';
import { DatePicker, fromDateText, shortDate } from '../components/DatePicker';
import { BackgroundCircles } from '../components/BackgroundCircles';
import { useMedications } from '../logic/useMedications';
import { setCompartmentsOpen } from '../logic/setCompartmentsOpen';
import { FillPromptModal } from '../components/FillPromptModal';

const MAX_PER_DOSE = 10;
const MAX_TIMES_PER_DAY = 10;
const MAX_NAME_LENGTH = 100;
const MAX_INTERVAL_DAYS = 30;
const MAX_SAFE_MINUTES = 12 * 60;
const SAFE_STEP_MINUTES = 15;

function toServerDate(text: string): string {
  const [day, month, year] = text.split('/');
  return `${year}-${month}-${day}`;
}

function fromServerDate(text: string): string {
  const [year, month, day] = text.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

// 150 -> "2 h 30 min", 120 -> "2 h", 45 -> "45 min"
function hoursAndMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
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

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function SetupCompartmentScreen() {
  const params = useLocalSearchParams<{ compartment: string; id?: string }>();
  const compartment = Number(params.compartment);
  const letter = letterFor(compartment);
  const editing = params.id !== undefined;
  const id = Number(params.id);

  const [step, setStep] = useState(1);

  const [name, setName] = useState('');
  const [pillsPerDose, setPillsPerDose] = useState('1');
  const [times, setTimes] = useState('');
  const [everyDay, setEveryDay] = useState(true);
  const [intervalDays, setIntervalDays] = useState('2');
  const [safeMinutes, setSafeMinutes] = useState(120);
  // Keep it between 15 min and 12 h.
  const setSafe = (total: number) =>
    setSafeMinutes(Math.min(MAX_SAFE_MINUTES, Math.max(SAFE_STEP_MINUTES, total)));
  const [startDate, setStartDate] = useState('');
  const [ongoing, setOngoing] = useState<boolean | null>(null);
  const [endDate, setEndDate] = useState('');

  const [pills, setPills] = useState('');
  const [fewer, setFewer] = useState(false);

  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [filling, setFilling] = useState(false); // lid open, fill prompt showing
  const [saving, setSaving] = useState(false);
  const [fillError, setFillError] = useState('');
  const { medications } = useMedications();
  const medication = medications.find((m) => m.id === id);

  // The data arrives after the first render, so fill the form once it's here.
  useEffect(() => {
    if (!medication) return;
    const schedule = medication.schedules[0];

    setName(medication.name);
    setPillsPerDose(String(medication.dosagePerIntake));
    setTimes(medication.schedules.map((s) => s.time.slice(0, 5)).join(', '));
    setEveryDay(schedule?.frequencyType !== 'interval');
    setIntervalDays(String(schedule?.intervalDays || 2));
    setSafeMinutes(Math.round((medication.safe_timeframeHours ?? 2) * 60));
    setStartDate(fromServerDate(medication.startDate));
    setOngoing(medication.endDate === null);
    setEndDate(medication.endDate ? fromServerDate(medication.endDate) : '');
    setPills(String(medication.current_amount));
  }, [medication]);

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
        if (doseTime > now) doses++;
      }
    }
    return doses * Number(pillsPerDose);
  }

  // How many pills the user actually puts in the compartment
  function pillsToInsert(): number {
    if (ongoing || editing) return Number(pills);
    const needed = calcPillsNeeded();
    if (needed > MAX_PILLS) return MAX_PILLS; // doesn't fit: they fill it to the max
    return fewer ? Number(pills) : needed;
  }
  function checkStep(): string {
    if (step === 1) {
      if (name.trim() === '') return 'Please enter the medicine name.';
      if (name.trim().length > MAX_NAME_LENGTH) return `The medicine name can be at most ${MAX_NAME_LENGTH} characters.`;
      if (!isWholeNumber(pillsPerDose, 1) || Number(pillsPerDose) > MAX_PER_DOSE) {
        return `Pills per intake must be a whole number from 1 to ${MAX_PER_DOSE}.`;
      }
    }

    if (step === 2) {
      if (timeList.length === 0) return 'Add at least one time.';
      if (!timeList.every(isValidTime)) return 'One of the times is not valid.';
      if (timeList.length > MAX_TIMES_PER_DAY) return `You can add at most ${MAX_TIMES_PER_DAY} times per day.`;
      if (!everyDay && (!isWholeNumber(intervalDays, 2) || Number(intervalDays) > MAX_INTERVAL_DAYS)) {
        return `Every how many days must be a whole number from 2 to ${MAX_INTERVAL_DAYS}.`;
      }
    }

    if (step === 3) {
      if (startDate === '') return 'Choose a start date.';
      if (!isValidDate(startDate)) return 'Start date is not a real date.';
      if (ongoing === null) return 'Choose when it ends.';
      if (ongoing === false) {
        if (endDate === '') return 'Choose an end date.';
        if (!isValidDate(endDate)) return 'End date is not a real date.';
        if (toServerDate(endDate) < toServerDate(startDate)) return 'The end date is before the start date.';
        if (calcPillsNeeded() === 0) return 'All doses in this period are already in the past.';
      }
    }

    if (step === 4) {
      if (ongoing || editing) {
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
      setError(problem);
      return;
    }
    if (step === 3 && pills === '') {
      setPills(ongoing ? '30' : String(Math.max(calcPillsNeeded() - 1, 1)));
    }
    setError('');
    setStep(step + 1);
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
    setError('');
    if (step > 1) setStep(step - 1);
    else if (router.canGoBack()) router.back();
    // No history after a web refresh or deep link, so back would do nothing.
    else router.replace('/compartments');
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
    const problem = checkStep();
    if (problem !== '') {
      setError(problem);
      return;
    }
    setError('');

    // New setup: open the lid first and let the user fill it; Done in the prompt saves.
    if (!editing) {
      setFillError('');
      const opened = await setCompartmentsOpen(true, [compartment]);
      if (opened.ok) setFilling(true);
      else setError(opened.message);
      return;
    }
    await save();
  }

  // Cancel in the fill prompt: close the lid again, stay on step 4.
  async function cancelFill() {
    setFilling(false);
    const closed = await setCompartmentsOpen(false, [compartment]);
    if (!closed.ok) setError(closed.message);
  }

  async function save() {
    const inserted = pillsToInsert();

    const body = {
      name: name.trim(),
      compartment: compartment,
      dosagePerIntake: Number(pillsPerDose),
      // The server keeps hours; 30 minutes goes out as 0.5.
      safe_timeframeHours: safeMinutes / 60,
      startDate: toServerDate(startDate),
      endDate: ongoing ? null : toServerDate(endDate),
      scheduled_amount: ongoing ? inserted : calcPillsNeeded(),
      inserted_amount: inserted,
      // Only the PUT reads this; undefined is dropped from the JSON, so POST is unchanged.
      current_amount: editing ? inserted : undefined,
      frequencyType: everyDay ? 'daily' : 'interval',
      intervalDays: everyDay ? 0 : Number(intervalDays),
      intakeTimes: times.split(',').map((t) => t.trim()),
    };
    setSaving(true);
    const result = editing ? await updateMedication(id, body) : await saveMedication(body);
    setSaving(false);

    if (!result.ok) {
      if (filling) setFillError(result.message); // keep the prompt up, lid stays open
      else setError(result.message);
      return;
    }
    if (filling) {
      setFilling(false);
      const closed = await setCompartmentsOpen(false, [compartment]);
      if (!closed.ok) setError(closed.message);
    }
    setSaved(true);
  }

  if (saved) {
    const start = fromDateText(startDate);
    const end = fromDateText(endDate);
    const howOften = everyDay ? 'every day' : `every ${intervalDays} days`;
    const howLong = ongoing
      ? `From ${start ? shortDate(start) : ''} · ongoing`
      : `${start ? shortDate(start) : ''} – ${end ? shortDate(end) : ''}`;
    const inCompartment = pillsToInsert(); // what actually went in, never more than MAX_PILLS

    return (
      <SafeAreaView style={styles.screen}>
        <BackgroundCircles />

        <ScrollView contentContainerStyle={styles.doneContent}>
          <View style={styles.doneTop}>
            <Image source={require('../../assets/images/Check.png')} style={styles.checkIcon} />
            <Text style={styles.doneTitle}>Compartment {letter} is {editing ? 'updated' : 'set up'}</Text>
            <Text style={styles.doneText}>
              MedAlert will send the reminders and let you know if a dose is missed.
            </Text>
          </View>

          <View style={styles.summary}>
            <ContextPill letter={letter} label={pillLabel} />
            <SummaryRow label="When" value={`${timeList.join(', ')} · ${howOften}`} />
            <SummaryRow label="How long" value={howLong} />
            <SummaryRow label="Missed alert after" value={hoursAndMinutes(safeMinutes)} />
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
              <Text style={styles.title}>
                {editing ? `Edit compartment ${letter}` : `What goes in compartment ${letter}?`}
              </Text>
            </View>

            <Field label="Medicine name" placeholder="e.g. Vitamin D" value={name} onChangeText={setName} />

            <View style={styles.group}>
              <Text style={styles.label}>Pills per intake</Text>
              <Stepper
                value={Number(pillsPerDose)}
                onChange={(n) => setPillsPerDose(String(n))}
                min={1}
                max={MAX_PER_DOSE}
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

              {showTimes && (
                <TimePicker
                  onAdd={(time) => {
                    addTime(time);
                    setShowTimes(false);
                  }}
                />
              )}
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

            <View style={styles.group}>
              <Text style={styles.label}>Missed dose alert</Text>
              <View style={styles.alertCard}>
                <Text style={styles.cardSmall}>Alert me if it's not taken within</Text>
                <View style={styles.alertRow}>
                  <Pressable
                    accessibilityLabel="15 minutes less"
                    onPress={() => setSafe(safeMinutes - SAFE_STEP_MINUTES)}
                    disabled={safeMinutes <= SAFE_STEP_MINUTES}
                    style={({ pressed }) => [
                      styles.roundButton,
                      pressed && styles.dimmed,
                      safeMinutes <= SAFE_STEP_MINUTES && styles.faded,
                    ]}
                  >
                    <Text style={styles.roundButtonText}>−</Text>
                  </Pressable>
                  <Text style={styles.alertValue} numberOfLines={1}>{hoursAndMinutes(safeMinutes)}</Text>
                  <Pressable
                    accessibilityLabel="15 minutes more"
                    onPress={() => setSafe(safeMinutes + SAFE_STEP_MINUTES)}
                    disabled={safeMinutes >= MAX_SAFE_MINUTES}
                    style={({ pressed }) => [
                      styles.roundButton,
                      pressed && styles.dimmed,
                      safeMinutes >= MAX_SAFE_MINUTES && styles.faded,
                    ]}
                  >
                    <Text style={styles.roundButtonText}>+</Text>
                  </Pressable>
                </View>
                <Text style={styles.cardSmall}>after the dose time</Text>
              </View>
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
              <Text style={styles.title}>{editing ? `Pills in compartment ${letter}` : `Fill compartment ${letter}`}</Text>
            </View>

            {(ongoing || editing) && (
              <View style={styles.group}>
                <Text style={styles.label}>
                  {editing ? 'How many pills are in the compartment right now?' : 'How many pills are you putting in?'}
                </Text>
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

            {!ongoing && !editing && (
              <>
                <View style={styles.card}>
                  {/* More than fits: show what to put in (the max), not the total needed */}
                  <Text style={styles.cardSmall}>{calcPillsNeeded() > MAX_PILLS ? 'Put in' : 'You need'}</Text>
                  <Text style={styles.cardBig}>{Math.min(calcPillsNeeded(), MAX_PILLS)} pills</Text>
                </View>

                {calcPillsNeeded() > MAX_PILLS ? (
                  <Text style={styles.hint}>
                    Compartment {letter} holds at most {MAX_PILLS} pills. You will get notified when they run low.
                  </Text>
                ) : (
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
                )}
              </>
            )}
          </>
        )}

        {!editing && step === 4 && (
          <Text style={styles.hint}>When you tap Save, the lid of compartment {letter} opens so you can put the pills in.</Text>
        )}

        {error !== '' && <Text style={styles.error}>{error}</Text>}

      </ScrollView>

      <View style={styles.footer}>
        {step < 4 ? (
          <PrimaryButton title="Next" onPress={goNext} />
        ) : (
          <PrimaryButton title={editing ? 'Save' : 'Open lid and fill'} onPress={handleSave} />
        )}
      </View>

      <FillPromptModal
        visible={filling}
        letter={letter}
        name={name.trim()}
        pills={step === 4 ? pillsToInsert() : 0}
        error={fillError}
        saving={saving}
        onDone={save}
        onCancel={cancelFill}
      />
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
  alertCard: {
    padding: 20,
    gap: 8,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: colors.cream,
  },
  alertRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  alertValue: {
    flex: 1,
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
    color: colors.dark,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  roundButtonText: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.dark,
  },
  dimmed: {
    opacity: 0.8,
  },
  faded: {
    opacity: 0.4,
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
    color: colors.danger,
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