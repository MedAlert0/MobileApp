import { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../theme/colors';

type FieldProps = TextInputProps & { label: string; error?: string };

export function Field({ label, error, style, onFocus, onBlur, ...inputProps }: FieldProps) {
    const [isFocused, setIsFocused] = useState(false);

    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                accessibilityLabel={label}
                placeholderTextColor={colors.placeholdertext}
                onFocus={(e) => { setIsFocused(true); onFocus?.(e); }}
                onBlur={(e) => { setIsFocused(false); onBlur?.(e); }}
                style={[styles.input, isFocused && styles.inputFocused, error && styles.inputError, style]}
                {...inputProps}
            />
            {error && <Text style={styles.errorText}>⚠️ {error}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    field: { gap: 6 },
    label: {
        fontSize: 14,
        fontWeight: '500', // TODO: fonts.medium
        letterSpacing: -0.28,
        color: colors.textMuted,
    },
    input: {
        height: 52,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        fontSize: 16,
        fontWeight: '400', // TODO: fonts.regular
        letterSpacing: -0.32,
        color: colors.dark,
    },
    inputFocused: {
        borderWidth: 2,
        borderColor: colors.dark,
        paddingHorizontal: 15,
    },

    inputError: {
        borderWidth: 2,
        borderColor: colors.danger,
        paddingHorizontal: 15,
    },
    errorText: {
        fontSize: 12,
        color: colors.danger,
    },
});