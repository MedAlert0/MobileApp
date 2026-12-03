import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MAX_PILLS } from '../logic/compartments';
import { Stepper } from './Stepper';

type Props = {
  visible: boolean;
  letter: string;
  name: string;
  currentPills: number;
  error: string;
  saving: boolean;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
};

// Popup asking how many pills are being put into a compartment. Unstyled.
export function RefillModal({
  visible,
  letter,
  name,
  currentPills,
  error,
  saving,
  onConfirm,
  onCancel,
}: Props) {
  // A compartment can't hold more than MAX_PILLS in total.
  const max = Math.max(1, MAX_PILLS - currentPills);
  const [amount, setAmount] = useState(1);

  // Start from 1 each time the popup opens.
  useEffect(() => {
    if (visible) setAmount(1);
  }, [visible]);

  const full = currentPills >= MAX_PILLS;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View>
        <Text>Refill compartment {letter}</Text>
        <Text>{name}</Text>
        <Text>{currentPills} pills left now</Text>

        {full ? (
          <Text>This compartment is full ({MAX_PILLS} pills).</Text>
        ) : (
          <>
            <Text>How many pills are you putting in?</Text>
            <Stepper value={amount} onChange={setAmount} min={1} max={max} />
            <Text>After refill: {currentPills + amount} pills</Text>
          </>
        )}

        {error !== '' && <Text>{error}</Text>}

        <Pressable onPress={onCancel} disabled={saving}>
          <Text>Cancel</Text>
        </Pressable>
        <Pressable onPress={() => onConfirm(amount)} disabled={saving || full}>
          <Text>{saving ? 'Saving…' : 'Confirm'}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
