import { useState } from 'react';
import { deleteMedication } from './deleteMedication';
import { setCompartmentsOpen } from './setCompartmentsOpen';

// Which compartment we are emptying.
export type EmptyTarget = {
  id: number;
  number: number;
  letter: string;
  name: string;
};

// 'confirm' = step 2 "Are you sure? The lid will open"
// 'check'   = step 3 "Did you take everything out?"
export type EmptyStep = 'confirm' | 'check';

export function useEmptyCompartment(onDone: () => void) {
  const [target, setTarget] = useState<EmptyTarget | null>(null);
  const [step, setStep] = useState<EmptyStep>('confirm');
  const [busy, setBusy] = useState(false); // true while waiting for the server
  const [error, setError] = useState('');

  // Step 1: the Empty button was pressed.
  function start(newTarget: EmptyTarget) {
    setTarget(newTarget);
    setStep('confirm');
    setError('');
  }

  // Step 2 Back: close the dialog, nothing happened yet.
  function cancel() {
    if (busy) return;
    setTarget(null);
    setError('');
  }

  // Step 2 Next: open the lid, then show step 3.
  async function openLid() {
    if (!target || busy) return;
    setBusy(true);
    setError('');

    const result = await setCompartmentsOpen(true, [target.number]);
    setBusy(false);

    if (result.ok) {
      setStep('check');
    } else {
      setError(result.message); // stay on step 2 so they can try again
    }
  }

  // Step 3 Back: close the lid again and go back to step 2.
  async function goBack() {
    if (!target || busy) return;
    setBusy(true);
    setError('');

    const result = await setCompartmentsOpen(false, [target.number]);
    setBusy(false);

    if (!result.ok) setError('The lid could not be closed. Please try again later.');

    setStep('confirm');
  }

  // Step 3 Yes: delete the medication from the schedule, then close the lid.
  async function finish() {
    if (!target || busy) return;
    setBusy(true);
    setError('');

    const deleted = await deleteMedication(target.id);
    if (!deleted.ok) {
      setBusy(false);
      setError(deleted.message); // stay on step 3, lid stays open
      return;
    }

    await setCompartmentsOpen(false, [target.number]);

    setBusy(false);
    setTarget(null);
    onDone();
  }

  return { target, step, busy, error, start, cancel, openLid, goBack, finish };
}
