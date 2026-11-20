import { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../theme/colors';

type FieldProps = TextInputProps & { label: string };

export function Field({ label, style, onFocus, onBlur, ...inputProps }: FieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.placeholdertext}
        onFocus={(e) => { setIsFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setIsFocused(false); onBlur?.(e); }}
        style={[styles.input, isFocused && styles.inputFocused, style]}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: ___ },
  label: {
    fontSize: 14,
    fontWeight: '500', // TODO: fonts.medium
    letterSpacing: -0.28,
    color: colors.___,
  },
  input: {
    height: 52,
    backgroundColor: colors.___,
    borderWidth: 1,
    borderColor: colors.___,
    borderRadius: ___,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '400', // TODO: fonts.regular
    letterSpacing: -0.32,
    color: colors.___,
  },
  inputFocused: {
    borderWidth: 2,
    borderColor: colors.___,
    paddingHorizontal: ___,
  },
});