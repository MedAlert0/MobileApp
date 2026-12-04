import { Modal, Pressable, Text, View } from 'react-native';
import { EmptyStep, EmptyTarget } from '../logic/useEmptyCompartment';

type Props = {
  target: EmptyTarget | null; // null = dialog hidden
  step: EmptyStep;
  busy: boolean;
  error: string;
  onCancel: () => void;  // step 1 Back
  onNext: () => void;    // step 1 Next (opens the lid)
  onGoBack: () => void;  // step 2 Back (closes the lid)
  onYes: () => void;     // step 2 Yes (deletes the medication)
};

export function EmptyCompartmentDialog({
  target, step, busy, error, onCancel, onNext, onGoBack, onYes,
}: Props) {
  if (!target) return null;

  const isConfirm = step === 'confirm';

  const title = isConfirm ? `Empty compartment ${target.letter}?` : null;

  const message = isConfirm
    ? `Are you sure? The lid of compartment ${target.letter} will open so you can take out the ${target.name}.`
    : `Did you take out all the ${target.name}? This will delete ${target.name} from the schedule.`;

  const backAction = isConfirm ? onCancel : onGoBack;
  const mainAction = isConfirm ? onNext : onYes;
  const mainLabel = busy ? 'Please wait…' : isConfirm ? 'Next' : 'Yes';

  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={backAction} // Android back button acts like "Back"
    >
      <View>
        <Text>Step {isConfirm ? 1 : 2} of 2</Text>
        {title !== null && <Text>{title}</Text>}
        <Text>{message}</Text>

        {error !== '' && <Text>{error}</Text>}

        <View>
          <Pressable onPress={backAction} disabled={busy}>
            <Text>Back</Text>
          </Pressable>
          <Pressable onPress={mainAction} disabled={busy}>
            <Text>{mainLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
