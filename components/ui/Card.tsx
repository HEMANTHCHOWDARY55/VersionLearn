import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import React from 'react';
import { StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';

interface CardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    onPress?: () => void;
    variant?: 'default' | 'outlined' | 'elevated';
}

export const Card: React.FC<CardProps> = ({ children, style, onPress, variant = 'default' }) => {
    const Container = onPress ? TouchableOpacity : View;

    const getStyle = () => {
        switch (variant) {
            case 'outlined':
                return { borderWidth: 1, borderColor: Colors.background.subtle, backgroundColor: 'transparent' };
            case 'elevated':
                return { backgroundColor: Colors.background.paper, elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } };
            default:
                return { backgroundColor: Colors.background.paper };
        }
    };

    return (
        <Container style={[styles.card, getStyle(), style]} activeOpacity={0.8} onPress={onPress}>
            {children}
        </Container>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: Spacing.m,
        borderRadius: BorderRadius.l,
        marginBottom: Spacing.m,
    },
});
