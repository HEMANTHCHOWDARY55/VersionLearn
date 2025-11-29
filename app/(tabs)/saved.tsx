import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Tab = 'Courses' | 'Questions';

export default function SavedScreen() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<Tab>('Courses');
    const [savedCourses, setSavedCourses] = useState<any[]>([]);
    const [savedQuestions, setSavedQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSavedItems();
    }, [activeTab]);

    const fetchSavedItems = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                setLoading(false);
                return;
            }

            if (activeTab === 'Courses') {
                // Fetch saved courses (bookmarks)
                const { data, error } = await supabase
                    .from('saved_courses')
                    .select(`
                        *,
                        learning_paths:course_id (
                            id,
                            title,
                            description,
                            difficulty,
                            estimated_hours,
                            subjects:subject_id (
                                icon,
                                color
                            )
                        )
                    `)
                    .eq('user_id', user.id);

                if (error) throw error;
                setSavedCourses(data || []);
            } else {
                // Fetch saved questions
                const { data, error } = await supabase
                    .from('saved_questions')
                    .select(`
                        *,
                        questions:question_id (
                            id,
                            title,
                            body,
                            upvotes,
                            created_at,
                            tags,
                            profiles:user_id (
                                full_name,
                                avatar_url
                            )
                        )
                    `)
                    .eq('user_id', user.id);

                if (error) throw error;
                setSavedQuestions(data || []);
            }
        } catch (error) {
            console.error('Error fetching saved items:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderCourseItem = ({ item }: { item: any }) => {
        const path = item.learning_paths;
        return (
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => router.push(`/path/${path.id}`)}
            >
                <Card style={styles.card} variant="elevated">
                    <View style={styles.cardHeader}>
                        <View style={[styles.iconContainer, { backgroundColor: path.subjects?.color + '20' }]}>
                            <Ionicons name={path.subjects?.icon || 'book'} size={24} color={path.subjects?.color} />
                        </View>
                        <View style={styles.badgeContainer}>
                            <View style={[styles.badge, { backgroundColor: '#E0E7FF' }]}>
                                <Text style={[styles.badgeText, { color: '#3730A3' }]}>{path.difficulty}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.cardTitle}>{path.title}</Text>
                    <Text style={styles.cardDescription} numberOfLines={2}>{path.description}</Text>

                    <View style={styles.cardFooter}>
                        <View style={styles.metaItem}>
                            <Ionicons name="time-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{path.estimated_hours}h</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="play-circle-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{item.status}</Text>
                        </View>
                    </View>
                </Card>
            </TouchableOpacity>
        );
    };

    const renderQuestionItem = ({ item }: { item: any }) => {
        const q = item.questions;
        if (!q) return null; // Handle case where question might be deleted

        return (
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => router.push(`/questions/${q.id}`)}
            >
                <Card style={styles.card} variant="elevated">
                    <View style={styles.qHeader}>
                        <View style={styles.userInfo}>
                            <Image
                                source={{ uri: q.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                                style={styles.avatar}
                            />
                            <View>
                                <Text style={styles.userName}>{q.profiles?.full_name || 'Anonymous'}</Text>
                                <Text style={styles.timeText}>{new Date(q.created_at).toLocaleDateString()}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.qTitle}>{q.title}</Text>
                    <Text style={styles.qBody} numberOfLines={2}>{q.body}</Text>

                    <View style={styles.qFooter}>
                        <View style={styles.tagContainer}>
                            <Text style={styles.tagText}>{q.tags?.[0] || 'General'}</Text>
                        </View>
                        <View style={styles.statsRow}>
                            <Ionicons name="arrow-up-outline" size={16} color="#666" />
                            <Text style={styles.statText}>{q.upvotes}</Text>
                        </View>
                    </View>
                </Card>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Saved Items</Text>
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {(['Courses', 'Questions'] as Tab[]).map((tab) => (
                    <TouchableOpacity
                        key={tab}
                        style={[styles.tab, activeTab === tab && styles.activeTab]}
                        onPress={() => setActiveTab(tab)}
                    >
                        <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                            {tab}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            ) : (
                <FlatList
                    data={activeTab === 'Courses' ? savedCourses : savedQuestions}
                    renderItem={activeTab === 'Courses' ? renderCourseItem : renderQuestionItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Text style={styles.emptyText}>No saved {activeTab.toLowerCase()} found.</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        padding: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
    },
    tabs: {
        flexDirection: 'row',
        padding: Spacing.m,
        gap: Spacing.m,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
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
    listContent: {
        padding: Spacing.m,
        gap: Spacing.m,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Spacing.xl,
    },
    emptyText: {
        color: '#666',
        fontSize: 16,
    },
    card: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    // Course Card Styles
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.m,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeContainer: {
        flexDirection: 'row',
        gap: Spacing.s,
    },
    badge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 4,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '600',
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: Spacing.s,
    },
    cardDescription: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: Spacing.m,
        lineHeight: 20,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 14,
        color: '#6B7280',
    },
    // Question Card Styles
    qHeader: {
        marginBottom: Spacing.s,
    },
    userInfo: {
        flexDirection: 'row',
        gap: Spacing.s,
        alignItems: 'center',
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    userName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111',
    },
    timeText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    qTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 8,
    },
    qBody: {
        fontSize: 14,
        color: '#666',
        marginBottom: Spacing.m,
    },
    qFooter: {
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
        gap: 4,
    },
    statText: {
        fontSize: 12,
        color: '#666',
    },
});
