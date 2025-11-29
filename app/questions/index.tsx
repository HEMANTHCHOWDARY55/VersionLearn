import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FILTERS = ['All', 'Math', 'Physics', 'Chemistry', 'Biology'];

export default function QuestionsScreen() {
    const router = useRouter();
    const [activeFilter, setActiveFilter] = useState('All');
    const [questions, setQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchQuestions();
        }, 500); // Debounce search

        return () => clearTimeout(timer);
    }, [activeFilter, searchQuery]);

    const fetchQuestions = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();

            let query = supabase
                .from('questions')
                .select(`
                    *,
                    profiles:user_id (
                        full_name,
                        avatar_url
                    )
                `)
                .order('created_at', { ascending: false });



            if (activeFilter !== 'All') {
                query = query.contains('tags', [activeFilter]);
            }

            if (searchQuery.trim()) {
                query = query.or(`title.ilike.%${searchQuery}%,body.ilike.%${searchQuery}%`);
            }

            const { data, error } = await query;

            if (error) throw error;

            // Fetch saved questions for current user to map 'is_saved'
            let savedIds = new Set();
            if (user) {
                const { data: savedData } = await supabase
                    .from('saved_questions')
                    .select('question_id')
                    .eq('user_id', user.id);

                if (savedData) {
                    savedData.forEach(s => savedIds.add(s.question_id));
                }
            }

            const formattedData = (data || []).map(q => ({
                ...q,
                is_saved: savedIds.has(q.id)
            }));

            setQuestions(formattedData);
        } catch (error) {
            console.error('Error fetching questions:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleSave = async (questionId: string, currentStatus: boolean) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            if (currentStatus) {
                // Unsave
                const { error } = await supabase
                    .from('saved_questions')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('question_id', questionId);

                if (error) throw error;
            } else {
                // Save
                const { error } = await supabase
                    .from('saved_questions')
                    .insert({ user_id: user.id, question_id: questionId });

                if (error) {
                    // Ignore duplicate key error (already saved)
                    if (error.code === '23505') {
                        // Already saved, just ensure UI reflects it
                    } else {
                        throw error;
                    }
                }
            }

            // Optimistic update
            setQuestions(prev => prev.map(q =>
                q.id === questionId ? { ...q, is_saved: !currentStatus } : q
            ));

        } catch (error: any) {
            console.error('Error toggling save:', error);
            // Revert optimistic update if needed, but for now just log
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                {isSearching ? (
                    <View style={styles.searchContainer}>
                        <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search questions..."
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoFocus
                        />
                        <TouchableOpacity onPress={() => {
                            setIsSearching(false);
                            setSearchQuery('');
                        }}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        <TouchableOpacity onPress={() => router.back()}>
                            <Ionicons name="chevron-back" size={24} color="#111" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Questions</Text>
                        <TouchableOpacity onPress={() => setIsSearching(true)}>
                            <Ionicons name="search-outline" size={24} color="#111" />
                        </TouchableOpacity>
                    </>
                )}
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Ask Question Button */}
                <TouchableOpacity
                    style={styles.askButton}
                    onPress={() => router.push('/questions/ask')}
                >
                    <Ionicons name="add" size={24} color="#fff" />
                    <Text style={styles.askButtonText}>Ask a Question</Text>
                </TouchableOpacity>

                {/* Filters */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                    {FILTERS.map((filter) => (
                        <TouchableOpacity
                            key={filter}
                            style={[
                                styles.filterChip,
                                activeFilter === filter && styles.filterChipActive
                            ]}
                            onPress={() => setActiveFilter(filter)}
                        >
                            <Text style={[
                                styles.filterText,
                                activeFilter === filter && styles.filterTextActive
                            ]}>
                                {filter}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Questions ListHeader */}
                <View style={styles.listHeader}>
                    <Text style={styles.questionCount}>{questions.length} Questions</Text>
                    <TouchableOpacity style={styles.sortButton}>
                        <Ionicons name="filter" size={16} color="#111" />
                        <Text style={styles.sortText}>Most Recent</Text>
                    </TouchableOpacity>
                </View>

                {/* Questions List */}
                <View style={styles.questionsList}>
                    {loading ? (
                        <Text style={{ textAlign: 'center', marginTop: 20, color: '#666' }}>Loading questions...</Text>
                    ) : questions.length === 0 ? (
                        <Text style={{ textAlign: 'center', marginTop: 20, color: '#666' }}>No questions found. Be the first to ask!</Text>
                    ) : (
                        questions.map((q) => (
                            <TouchableOpacity
                                key={q.id}
                                activeOpacity={0.9}
                                onPress={() => router.push(`/questions/${q.id}`)}
                            >
                                <Card style={styles.questionCard} variant="elevated">
                                    <View style={styles.cardHeader}>
                                        <View style={styles.userInfo}>
                                            <Image
                                                source={{ uri: q.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                                                style={styles.avatar}
                                            />
                                            <View>
                                                <View style={styles.nameRow}>
                                                    <Text style={styles.userName}>{q.profiles?.full_name || 'Anonymous'}</Text>
                                                </View>
                                                <Text style={styles.timeText}>{new Date(q.created_at).toLocaleDateString()}</Text>
                                            </View>
                                        </View>
                                    </View>

                                    <Text style={styles.questionTitle}>{q.title}</Text>
                                    <Text style={styles.questionBody} numberOfLines={3}>{q.body}</Text>

                                    <View style={styles.cardFooter}>
                                        <View style={styles.tagContainer}>
                                            <Text style={styles.tagText}>{q.tags?.[0] || 'General'}</Text>
                                        </View>
                                        <View style={styles.statsRow}>
                                            <View style={styles.statItem}>
                                                <Ionicons name="arrow-up-outline" size={16} color="#666" />
                                                <Text style={styles.statText}>{q.upvotes}</Text>
                                            </View>
                                        </View>
                                        <TouchableOpacity
                                            style={styles.bookmarkButton}
                                            onPress={() => toggleSave(q.id, q.is_saved)}
                                        >
                                            <Ionicons
                                                name={q.is_saved ? "bookmark" : "bookmark-outline"}
                                                size={20}
                                                color={q.is_saved ? "#2563EB" : "#666"}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </Card>
                            </TouchableOpacity>
                        ))
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    searchContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    searchIcon: {
        position: 'absolute',
        left: 12,
        zIndex: 1,
    },
    searchInput: {
        flex: 1,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        paddingVertical: 8,
        paddingLeft: 36,
        paddingRight: 12,
        fontSize: 16,
        color: '#111',
    },
    cancelText: {
        color: '#2563EB',
        fontSize: 16,
        fontWeight: '600',
    },
    content: {
        padding: Spacing.m,
        paddingBottom: Spacing.xl,
    },
    askButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#2563EB',
        paddingVertical: Spacing.m,
        borderRadius: BorderRadius.m,
        gap: 8,
        marginBottom: Spacing.m,
    },
    askButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    filterScroll: {
        marginBottom: Spacing.m,
    },
    filterChip: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: BorderRadius.round,
        backgroundColor: '#F3F4F6',
        marginRight: Spacing.s,
    },
    filterChipActive: {
        backgroundColor: '#2563EB',
    },
    filterText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    filterTextActive: {
        color: '#fff',
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    questionCount: {
        fontSize: 14,
        color: '#666',
    },
    sortButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    sortText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    questionsList: {
        gap: Spacing.m,
    },
    questionCard: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    cardHeader: {
        marginBottom: Spacing.s,
    },
    userInfo: {
        flexDirection: 'row',
        gap: Spacing.s,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    userName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 12,
        gap: 2,
    },
    verifiedText: {
        fontSize: 10,
        color: '#10B981',
        fontWeight: '600',
    },
    timeText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    questionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 8,
    },
    questionBody: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
        marginBottom: Spacing.m,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tagContainer: {
        backgroundColor: '#F3F4F6',
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 16,
        marginRight: 'auto',
    },
    tagText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#4B5563',
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
        marginRight: Spacing.m,
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 12,
        color: '#666',
    },
    bookmarkButton: {
        padding: 4,
    },
});
