import { Button } from '@/components/ui/Button';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const INTERESTS = [
    'Web Development', 'Mobile Apps', 'Data Science',
    'Machine Learning', 'Game Dev', 'Cybersecurity',
    'Cloud Computing', 'UI/UX Design'
];

export default function InterestsScreen() {
    const router = useRouter();
    const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

    const toggleInterest = (interest: string) => {
        if (selectedInterests.includes(interest)) {
            setSelectedInterests(prev => prev.filter(i => i !== interest));
        } else {
            setSelectedInterests(prev => [...prev, interest]);
        }
    };

    const handleComplete = () => {
        router.replace('/(tabs)');
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.title}>What are you interested in?</Text>
                    <Text style={styles.subtitle}>Select topics to personalize your learning feed.</Text>
                </View>

                <ScrollView contentContainerStyle={styles.grid}>
                    {INTERESTS.map((interest) => (
                        <TouchableOpacity
                            key={interest}
                            style={[
                                styles.chip,
                                selectedInterests.includes(interest) && styles.chipSelected
                            ]}
                            onPress={() => toggleInterest(interest)}
                            activeOpacity={0.7}
                        >
                            <Text style={[
                                styles.chipText,
                                selectedInterests.includes(interest) && styles.chipTextSelected
                            ]}>
                                {interest}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <View style={styles.footer}>
                    <Button
                        title="Continue"
                        onPress={handleComplete}
                        size="large"
                        disabled={selectedInterests.length === 0}
                        style={styles.button}
                        textStyle={styles.buttonText}
                    />
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        flex: 1,
        padding: Spacing.l,
    },
    header: {
        marginBottom: Spacing.xl,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.s,
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.m,
    },
    chip: {
        paddingVertical: Spacing.s,
        paddingHorizontal: Spacing.m,
        borderRadius: BorderRadius.round,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#F3F4F6',
    },
    chipSelected: {
        backgroundColor: '#2563EB',
        borderColor: '#2563EB',
    },
    chipText: {
        color: '#374151',
        fontWeight: '500',
    },
    chipTextSelected: {
        color: '#fff',
    },
    footer: {
        marginTop: 'auto',
        paddingTop: Spacing.l,
    },
    button: {
        backgroundColor: '#2563EB',
        borderRadius: BorderRadius.l,
    },
    buttonText: {
        fontWeight: 'bold',
        fontSize: 16,
    },
});
