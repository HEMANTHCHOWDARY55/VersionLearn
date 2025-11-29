import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MOCK_PATHS = [
    {
        id: '1',
        title: 'React Native Fundamentals',
        description: 'Learn the basics of React Native, including components, state, and props.',
        difficulty: 'Beginner',
        estimated_hours: 10,
    },
    {
        id: '2',
        title: 'Advanced Navigation',
        description: 'Master React Navigation v6 and deep linking.',
        difficulty: 'Intermediate',
        estimated_hours: 8,
    },
    {
        id: '3',
        title: 'State Management with Redux',
        description: 'Understand global state management using Redux Toolkit.',
        difficulty: 'Advanced',
        estimated_hours: 12,
    },
];

export default function SubjectDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const renderPath = ({ item }: { item: typeof MOCK_PATHS[0] }) => (
        <TouchableOpacity
            onPress={() => router.push(`/path/${item.id}`)}
            activeOpacity={0.7}
        >
            <Card style={styles.pathCard} variant="elevated">
                <View style={styles.pathHeader}>
                    <Text style={styles.pathTitle}>{item.title}</Text>
                    <View style={[
                        styles.badge,
                        item.difficulty === 'Beginner' ? styles.badgeGreen :
                            item.difficulty === 'Intermediate' ? styles.badgeYellow : styles.badgeRed
                    ]}>
                        <Text style={styles.badgeText}>{item.difficulty}</Text>
                    </View>
                </View>
                <Text style={styles.pathDesc} numberOfLines={2}>{item.description}</Text>
                <View style={styles.pathFooter}>
                    <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={16} color="#666" />
                        <Text style={styles.metaText}>{item.estimated_hours} Hours</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color="#2563EB" />
                </View>
            </Card>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.topBar}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.screenTitle}>Learning Paths</Text>
                <View style={{ width: 24 }} />
            </View>

            <FlatList
                data={MOCK_PATHS}
                renderItem={renderPath}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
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
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    listContent: {
        padding: Spacing.l,
        gap: Spacing.m,
    },
    pathCard: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    pathHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.s,
    },
    pathTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        flex: 1,
        marginRight: Spacing.s,
    },
    pathDesc: {
        fontSize: 14,
        color: '#666',
        marginBottom: Spacing.m,
        lineHeight: 20,
    },
    pathFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 14,
        color: '#666',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeGreen: { backgroundColor: '#D1FAE5' },
    badgeYellow: { backgroundColor: '#FEF3C7' },
    badgeRed: { backgroundColor: '#FEE2E2' },
    badgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#374151',
    },
});
