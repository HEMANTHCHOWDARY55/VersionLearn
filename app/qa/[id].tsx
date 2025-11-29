import { Card } from '@/components/ui/Card';
import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MOCK_QUESTIONS = [
    {
        id: '1',
        user: 'Sarah J.',
        avatar: '',
        question: 'How do I handle state updates in the FlatList?',
        description: 'I am trying to update the list when a new item is added, but it does not refresh immediately.',
        votes: 12,
        answers: 3,
        time: '2h ago',
    },
    {
        id: '2',
        user: 'Mike T.',
        avatar: '',
        question: 'Best practices for React Native folder structure?',
        description: 'Should I group by features or by file type (components, screens, etc.)?',
        votes: 8,
        answers: 5,
        time: '5h ago',
    },
];

export default function QAScreen() {
    const { id } = useLocalSearchParams();

    const renderQuestion = ({ item }: { item: typeof MOCK_QUESTIONS[0] }) => (
        <Card variant="elevated" style={styles.questionCard}>
            <View style={styles.questionHeader}>
                <View style={styles.userInfo}>
                    <View style={styles.avatar} />
                    <Text style={styles.userName}>{item.user}</Text>
                    <Text style={styles.timeText}>• {item.time}</Text>
                </View>
                <TouchableOpacity>
                    <Ionicons name="ellipsis-horizontal" size={20} color={Colors.text.secondary} />
                </TouchableOpacity>
            </View>

            <Text style={styles.questionTitle}>{item.question}</Text>
            <Text style={styles.questionDesc} numberOfLines={2}>{item.description}</Text>

            <View style={styles.cardFooter}>
                <View style={styles.voteContainer}>
                    <TouchableOpacity>
                        <Ionicons name="arrow-up-outline" size={20} color={Colors.text.secondary} />
                    </TouchableOpacity>
                    <Text style={styles.voteCount}>{item.votes}</Text>
                    <TouchableOpacity>
                        <Ionicons name="arrow-down-outline" size={20} color={Colors.text.secondary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.answerCount}>
                    <Ionicons name="chatbubble-outline" size={18} color={Colors.text.secondary} />
                    <Text style={styles.answerText}>{item.answers} Answers</Text>
                </View>
            </View>
        </Card>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <Stack.Screen options={{
                headerShown: true,
                title: 'Community Q&A',
                headerStyle: { backgroundColor: Colors.background.default },
                headerTintColor: Colors.text.primary,
                headerBackTitleVisible: false,
            }} />

            <FlatList
                data={MOCK_QUESTIONS}
                renderItem={renderQuestion}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                ListHeaderComponent={
                    <View style={styles.searchContainer}>
                        <View style={styles.searchBar}>
                            <Ionicons name="search-outline" size={20} color={Colors.text.secondary} />
                            <TextInput
                                placeholder="Search questions..."
                                placeholderTextColor={Colors.text.muted}
                                style={styles.searchInput}
                            />
                        </View>
                    </View>
                }
            />

            <TouchableOpacity style={styles.fab} activeOpacity={0.8}>
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background.default,
    },
    listContent: {
        padding: Spacing.m,
    },
    searchContainer: {
        marginBottom: Spacing.m,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background.paper,
        paddingHorizontal: Spacing.m,
        height: 48,
        borderRadius: BorderRadius.l,
        gap: Spacing.s,
    },
    searchInput: {
        flex: 1,
        color: Colors.text.primary,
        fontSize: 16,
    },
    questionCard: {
        marginBottom: Spacing.m,
    },
    questionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.s,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
    },
    avatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.background.subtle,
    },
    userName: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.primary,
    },
    timeText: {
        fontSize: 12,
        color: Colors.text.secondary,
    },
    questionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 4,
    },
    questionDesc: {
        fontSize: 14,
        color: Colors.text.secondary,
        marginBottom: Spacing.m,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: Colors.background.subtle,
        paddingTop: Spacing.s,
    },
    voteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
        backgroundColor: Colors.background.subtle,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: BorderRadius.round,
    },
    voteCount: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.primary,
    },
    answerCount: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    answerText: {
        fontSize: 14,
        color: Colors.text.secondary,
    },
    fab: {
        position: 'absolute',
        bottom: Spacing.l,
        right: Spacing.l,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
});
