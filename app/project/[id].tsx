import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MOCK_PROJECT = {
    id: '1',
    title: 'Hello World App',
    description: 'Create your first React Native app.',
    content: '1. Open your terminal.\n2. Run npx create-expo-app my-app.\n3. Open App.js and change the text.',
    starter_code: 'export default function App() {\n  return <Text>Hello World</Text>;\n}',
};

export default function ProjectDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [isCompleted, setIsCompleted] = useState(false);

    const handleComplete = () => {
        setIsCompleted(true);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.topBar}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.screenTitle}>Project Workspace</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.title}>{MOCK_PROJECT.title}</Text>
                    <Text style={styles.description}>{MOCK_PROJECT.description}</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Instructions</Text>
                    <Text style={styles.instructionText}>
                        {MOCK_PROJECT.content}
                    </Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Starter Code</Text>
                    <View style={styles.codeBlock}>
                        <Text style={styles.codeText}>{MOCK_PROJECT.starter_code}</Text>
                    </View>
                </View>

                {!isCompleted ? (
                    <Button
                        title="Mark as Complete"
                        onPress={handleComplete}
                        size="large"
                        style={styles.completeButton}
                    />
                ) : (
                    <View style={styles.completedBadge}>
                        <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                        <Text style={styles.completedText}>Project Completed</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backButton: {
        padding: 4,
    },
    screenTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111',
    },
    content: {
        padding: Spacing.l,
        paddingBottom: Spacing.xl,
    },
    header: {
        marginBottom: Spacing.l,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.s,
    },
    description: {
        fontSize: 16,
        color: '#666',
        lineHeight: 24,
    },
    card: {
        backgroundColor: '#F9FAFB',
        padding: Spacing.m,
        borderRadius: 12,
        marginBottom: Spacing.l,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
    },
    instructionText: {
        fontSize: 16,
        color: '#374151',
        lineHeight: 24,
    },
    codeBlock: {
        backgroundColor: '#1F2937',
        padding: Spacing.m,
        borderRadius: 8,
    },
    codeText: {
        fontFamily: 'SpaceMono',
        color: '#E5E7EB',
        fontSize: 14,
    },
    completeButton: {
        backgroundColor: '#2563EB',
        marginTop: Spacing.m,
    },
    completedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#D1FAE5',
        padding: Spacing.l,
        borderRadius: 12,
        marginTop: Spacing.m,
    },
    completedText: {
        color: '#059669',
        fontWeight: 'bold',
        fontSize: 18,
    },
});
