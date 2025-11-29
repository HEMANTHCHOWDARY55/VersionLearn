import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface MentorBadgeProps {
    size?: 'small' | 'medium' | 'large';
    showLabel?: boolean;
}

export default function MentorBadge({ size = 'small', showLabel = false }: MentorBadgeProps) {
    const iconSize = size === 'small' ? 14 : size === 'medium' ? 16 : 18;
    const fontSize = size === 'small' ? 10 : size === 'medium' ? 11 : 12;

    return (
        <View style={styles.container}>
            <View style={[
                styles.badge,
                size === 'small' ? styles.badgeSmall : size === 'medium' ? styles.badgeMedium : styles.badgeLarge
            ]}>
                <Ionicons name="shield-checkmark" size={iconSize} color="#fff" />
            </View>
            {showLabel && <Text style={[styles.label, { fontSize }]}>Mentor</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    badge: {
        backgroundColor: '#10B981',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#fff',
    },
    badgeSmall: {
        width: 18,
        height: 18,
    },
    badgeMedium: {
        width: 20,
        height: 20,
    },
    badgeLarge: {
        width: 24,
        height: 24,
    },
    label: {
        fontWeight: '600',
        color: '#10B981',
    },
});
