import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    containerStyle?: ViewStyle;
    inputContainerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
    label,
    error,
    leftIcon,
    rightIcon,
    containerStyle,
    inputContainerStyle,
    style,
    ...props
}) => {
    return (
        <View style={[styles.container, containerStyle]}>
            {label && <Text style={styles.label}>{label}</Text>}
            <View style={[styles.inputContainer, inputContainerStyle, error ? styles.inputError : null]}>
                {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
                <TextInput
                    style={[styles.input, style]}
                    placeholderTextColor={Colors.text.muted}
                    selectionColor={Colors.primary}
                    {...props}
                />
                {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
            </View>
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: Spacing.m,
    },
    label: {
        color: Colors.text.secondary,
        marginBottom: Spacing.xs,
        fontSize: 14,
        fontWeight: '500',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background.paper,
        borderRadius: BorderRadius.m,
        borderWidth: 1,
        borderColor: Colors.background.subtle,
        height: 50,
    },
    input: {
        flex: 1,
        color: Colors.text.primary,
        paddingHorizontal: Spacing.m,
        fontSize: 16,
        height: '100%',
    },
    inputError: {
        borderColor: Colors.error,
    },
    iconLeft: {
        paddingLeft: Spacing.m,
    },
    iconRight: {
        paddingRight: Spacing.m,
    },
    errorText: {
        color: Colors.error,
        fontSize: 12,
        marginTop: Spacing.xs,
    },
});
