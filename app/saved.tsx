import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useUserProgress } from '@/contexts/UserProgressContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SavedScreen() {
    const router = useRouter();
    const { savedCourseIds } = useUserProgress();
    const [activeTab, setActiveTab] = useState<'courses' | 'questions'>('courses');
    const [savedQuestions, setSavedQuestions] = useState<any[]>([]);
    const [loadingQuestions, setLoadingQuestions] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Filter saved courses from Mock Data
    console.log('Saved Course IDs:', savedCourseIds);
    const savedCourses = COURSES.filter(c => savedCourseIds.includes(c.id));
    console.log('Filtered Saved Courses:', savedCourses.length);

    const fetchSavedQuestions = async () => {
        try {
            setLoadingQuestions(true);
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('saved_questions')
                .select(`
                    question:questions (
                        id,
                        title,
                        body,
                        upvotes,
                        created_at,
                        profiles:user_id (
                            full_name,
                            avatar_url
                        )
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Flatten the structure
            const questions = data?.map(item => item.question) || [];
            setSavedQuestions(questions);

        } catch (error) {
            console.error('Error fetching saved questions:', error);
        } finally {
            setLoadingQuestions(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'questions') {
            fetchSavedQuestions();
        }
    }, [activeTab]);

    const onRefresh = () => {
        setRefreshing(true);
        if (activeTab === 'questions') {
            fetchSavedQuestions();
        } else {
            // For courses, context handles it, just wait a bit
            setTimeout(() => setRefreshing(false), 1000);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Saved Items</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'courses' && styles.activeTab]}
                    onPress={() => setActiveTab('courses')}
                >
                    <Text style={[styles.tabText, activeTab === 'courses' && styles.activeTabText]}>Courses</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'questions' && styles.activeTab]}
                    onPress={() => setActiveTab('questions')}
                >
                    <Text style={[styles.tabText, activeTab === 'questions' && styles.activeTabText]}>Questions</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {activeTab === 'courses' ? (
                    savedCourses.length > 0 ? (
                        savedCourses.map((course) => (
                            <TouchableOpacity
                                key={course.id}
                                activeOpacity={0.8}
                                onPress={() => router.push(`/path/${course.id}`)}
                            >
                                <Card style={styles.courseCard} variant="elevated">
                                    <Image source={{ uri: course.image }} style={styles.courseImage} />
                                    <View style={styles.courseInfo}>
                                        <View style={[styles.badge, { backgroundColor: course.bgColor }]}>
                                            <Text style={[styles.badgeText, { color: course.color }]}>{course.category}</Text>
                                        </View>
                                        <Text style={styles.courseTitle}>{course.title}</Text>
                                        <Text style={styles.courseSubtitle}>{course.modules.length} Modules • {course.estimatedHours}h</Text>
                                    </View>
                                </Card>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="bookmark-outline" size={48} color="#9CA3AF" />
                            <Text style={styles.emptyText}>No saved courses yet</Text>
                        </View>
                    )
                ) : (
                    loadingQuestions ? (
                        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 20 }} />
                    ) : savedQuestions.length > 0 ? (
                        savedQuestions.map((q: any) => (
                            <TouchableOpacity
                                key={q.id}
                                activeOpacity={0.8}
                                onPress={() => router.push(`/questions/${q.id}`)}
                            >
                                <Card style={styles.questionCard} variant="elevated">
                                    <View style={styles.questionHeader}>
                                        <Image
                                            source={{ uri: q.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                                            style={styles.avatar}
                                        />
                                        <Text style={styles.userName}>{q.profiles?.full_name || 'Anonymous'}</Text>
                                        <Text style={styles.timeText}>{new Date(q.created_at).toLocaleDateString()}</Text>
                                    </View>
                                    <Text style={styles.questionTitle} numberOfLines={2}>{q.title}</Text>
                                    <Text style={styles.questionBody} numberOfLines={2}>{q.body}</Text>
                                    <View style={styles.questionFooter}>
                                        <View style={styles.stat}>
                                            <Ionicons name="arrow-up" size={16} color="#666" />
                                            <Text style={styles.statText}>{q.upvotes}</Text>
                                        </View>
                                    </View>
                                </Card>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="bookmark-outline" size={48} color="#9CA3AF" />
                            <Text style={styles.emptyText}>No saved questions yet</Text>
                        </View>
                    )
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
    header: {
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
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    tabs: {
        flexDirection: 'row',
        padding: Spacing.m,
        gap: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    tab: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
    },
    activeTab: {
        backgroundColor: '#2563EB',
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    activeTabText: {
        color: '#FFFFFF',
    },
    content: {
        padding: Spacing.m,
    },
    courseCard: {
        flexDirection: 'row',
        padding: 0,
        overflow: 'hidden',
        marginBottom: Spacing.m,
        borderRadius: 12,
    },
    courseImage: {
        width: 100,
        height: 100,
        resizeMode: 'cover',
    },
    courseInfo: {
        flex: 1,
        padding: Spacing.m,
        justifyContent: 'center',
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginBottom: 8,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    courseTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    courseSubtitle: {
        fontSize: 12,
        color: '#666',
    },
    questionCard: {
        padding: Spacing.m,
        marginBottom: Spacing.m,
    },
    questionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.s,
        gap: 8,
    },
    avatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
    },
    userName: {
        fontSize: 12,
        fontWeight: '600',
        color: '#111',
    },
    timeText: {
        fontSize: 12,
        color: '#9CA3AF',
        marginLeft: 'auto',
    },
    questionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    questionBody: {
        fontSize: 14,
        color: '#666',
        marginBottom: Spacing.m,
    },
    questionFooter: {
        flexDirection: 'row',
        gap: Spacing.m,
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 12,
        color: '#666',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.xl,
        marginTop: Spacing.xl,
    },
    emptyText: {
        marginTop: Spacing.m,
        fontSize: 16,
        color: '#666',
    },
});
