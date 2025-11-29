import MentorBadge from '@/components/MentorBadge';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PublicProfileScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        questions: 0,
        answers: 0,
        hubs: 0,
    });
    const [activeTab, setActiveTab] = useState<'activity' | 'about'>('activity');
    const [activity, setActivity] = useState<{ questions: any[], answers: any[], notes: any[], posts: any[] }>({ questions: [], answers: [], notes: [], posts: [] });

    const [badges, setBadges] = useState<any[]>([]);

    useFocusEffect(
        useCallback(() => {
            fetchProfileData();
        }, [id])
    );

    const fetchProfileData = async () => {
        try {
            setLoading(true);

            // Fetch profile
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', id)
                .single();

            if (profileError) throw profileError;
            setProfile(profileData);

            // Fetch badges
            const { data: badgesData } = await supabase
                .from('user_badges')
                .select('*, badges(*)')
                .eq('user_id', id)
                .order('awarded_at', { ascending: false });

            setBadges(badgesData || []);

            // Fetch stats and activity
            const [questionsCount, answersCount, hubsCount, recentQuestions, recentAnswers, recentNotes, recentPosts] = await Promise.all([
                supabase.from('questions').select('*', { count: 'exact', head: true }).eq('user_id', id),
                supabase.from('answers').select('*', { count: 'exact', head: true }).eq('user_id', id),
                supabase.from('hub_members').select('*', { count: 'exact', head: true }).eq('user_id', id),
                supabase.from('questions').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
                supabase.from('answers').select('*, question:questions(title)').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
                supabase.from('study_notes').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
                supabase.from('hub_posts').select('*, hubs(name)').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
            ]);

            setStats({
                questions: questionsCount.count || 0,
                answers: answersCount.count || 0,
                hubs: hubsCount.count || 0,
            });

            setActivity({
                questions: recentQuestions.data || [],
                answers: recentAnswers.data || [],
                notes: recentNotes.data || [],
                posts: recentPosts.data || [],
            });

        } catch (error) {
            console.error('Error fetching profile:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    if (!profile) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                </View>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>User not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Profile</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Profile Header */}
                <View style={styles.profileHeader}>
                    <View style={styles.avatarContainer}>
                        {profile.avatar_url ? (
                            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
                        ) : (
                            <View style={[styles.avatar, styles.avatarPlaceholder]}>
                                <Ionicons name="person" size={48} color="#9CA3AF" />
                            </View>
                        )}
                    </View>
                    <View style={styles.nameContainer}>
                        <Text style={styles.name}>{profile.full_name}</Text>
                        {profile.is_mentor && <MentorBadge size="medium" />}
                    </View>
                    <Text style={styles.grade}>{profile.grade} • {profile.school}</Text>

                    {/* Points Display */}
                    <View style={styles.pointsContainer}>
                        <Ionicons name="ribbon" size={20} color="#F59E0B" />
                        <Text style={styles.pointsText}>{profile.points || 0} Points</Text>
                    </View>
                </View>

                {/* Stats Row */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{stats.questions}</Text>
                        <Text style={styles.statLabel}>Questions</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{stats.answers}</Text>
                        <Text style={styles.statLabel}>Answers</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{stats.hubs}</Text>
                        <Text style={styles.statLabel}>Hubs</Text>
                    </View>
                </View>

                {/* Tabs */}
                <View style={styles.tabs}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'activity' && styles.activeTab]}
                        onPress={() => setActiveTab('activity')}
                    >
                        <Text style={[styles.tabText, activeTab === 'activity' && styles.activeTabText]}>Activity</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'about' && styles.activeTab]}
                        onPress={() => setActiveTab('about')}
                    >
                        <Text style={[styles.tabText, activeTab === 'about' && styles.activeTabText]}>About</Text>
                    </TouchableOpacity>
                </View>

                {/* Content */}
                {activeTab === 'about' ? (
                    <View style={{ gap: Spacing.m }}>
                        {/* Badges Section */}
                        <Card style={styles.card}>
                            <Text style={styles.sectionTitle}>Badges</Text>
                            {badges.length === 0 ? (
                                <Text style={styles.emptyText}>No badges earned yet.</Text>
                            ) : (
                                <View style={styles.badgesGrid}>
                                    {badges.map((badge) => (
                                        <View key={badge.id} style={styles.badgeItem}>
                                            <View style={[styles.badgeIcon, { backgroundColor: badge.badges.color + '20' }]}>
                                                <Ionicons name={badge.badges.icon} size={24} color={badge.badges.color} />
                                            </View>
                                            <Text style={styles.badgeName}>{badge.badges.name}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </Card>

                        <Card style={styles.card}>
                            <Text style={styles.sectionTitle}>Bio</Text>
                            <Text style={styles.bioText}>{profile.bio || 'No bio available.'}</Text>
                        </Card>
                    </View>
                ) : (
                    <View style={styles.activityList}>
                        {activity.questions.length === 0 && activity.answers.length === 0 && activity.notes.length === 0 && activity.posts.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="pulse-outline" size={48} color="#9CA3AF" />
                                <Text style={styles.emptyText}>No recent activity</Text>
                            </View>
                        ) : (
                            <>
                                {activity.questions.map((q) => (
                                    <TouchableOpacity
                                        key={`q-${q.id}`}
                                        style={styles.activityCard}
                                        onPress={() => router.push(`/questions/${q.id}`)}
                                    >
                                        <View style={styles.activityIcon}>
                                            <Ionicons name="help-circle" size={20} color="#2563EB" />
                                        </View>
                                        <View style={styles.activityContent}>
                                            <Text style={styles.activityTitle} numberOfLines={2}>{q.title}</Text>
                                            <Text style={styles.activityMeta}>Asked a question • {new Date(q.created_at).toLocaleDateString()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                                {activity.answers.map((a) => (
                                    <TouchableOpacity
                                        key={`a-${a.id}`}
                                        style={styles.activityCard}
                                        onPress={() => router.push(`/questions/${a.question_id}`)}
                                    >
                                        <View style={[styles.activityIcon, { backgroundColor: '#ECFDF5' }]}>
                                            <Ionicons name="chatbubble-ellipses" size={20} color="#10B981" />
                                        </View>
                                        <View style={styles.activityContent}>
                                            <Text style={styles.activityTitle} numberOfLines={2}>Answered: {a.question?.title}</Text>
                                            <Text style={styles.activityMeta}>Posted an answer • {new Date(a.created_at).toLocaleDateString()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                                {activity.notes.map((n) => (
                                    <TouchableOpacity
                                        key={`n-${n.id}`}
                                        style={styles.activityCard}
                                        onPress={() => router.push(`/notes/${n.id}`)}
                                    >
                                        <View style={[styles.activityIcon, { backgroundColor: '#DBEAFE' }]}>
                                            <Ionicons name="document-text" size={20} color="#2563EB" />
                                        </View>
                                        <View style={styles.activityContent}>
                                            <Text style={styles.activityTitle} numberOfLines={2}>{n.title}</Text>
                                            <Text style={styles.activityMeta}>Shared a note • {new Date(n.created_at).toLocaleDateString()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                                {activity.posts.map((p) => (
                                    <TouchableOpacity
                                        key={`p-${p.id}`}
                                        style={styles.activityCard}
                                        onPress={() => router.push(`/hubs/${p.hub_id}`)}
                                    >
                                        <View style={[styles.activityIcon, { backgroundColor: '#EDE9FE' }]}>
                                            <Ionicons name="people" size={20} color="#8B5CF6" />
                                        </View>
                                        <View style={styles.activityContent}>
                                            <Text style={styles.activityTitle} numberOfLines={2}>{p.content}</Text>
                                            <Text style={styles.activityMeta}>Posted in {p.hubs?.name} • {new Date(p.created_at).toLocaleDateString()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </>
                        )}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    content: { paddingBottom: 80 },
    profileHeader: { alignItems: 'center', padding: Spacing.l, backgroundColor: '#FFFFFF' },
    avatarContainer: { marginBottom: Spacing.m },
    avatar: { width: 100, height: 100, borderRadius: 50 },
    avatarPlaceholder: { backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
    nameContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    name: { fontSize: 24, fontWeight: 'bold', color: '#111' },
    grade: { fontSize: 14, color: '#666' },
    pointsContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, backgroundColor: '#FFFBEB', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    pointsText: { fontSize: 14, fontWeight: 'bold', color: '#B45309' },
    statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: Spacing.l, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F3F4F6', marginBottom: Spacing.m },
    statItem: { alignItems: 'center', paddingHorizontal: Spacing.xl },
    statValue: { fontSize: 20, fontWeight: 'bold', color: '#111' },
    statLabel: { fontSize: 12, color: '#666', marginTop: 2 },
    statDivider: { width: 1, height: 24, backgroundColor: '#E5E7EB' },
    tabs: { flexDirection: 'row', paddingHorizontal: Spacing.m, marginBottom: Spacing.m },
    tab: { flex: 1, paddingVertical: Spacing.m, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    activeTab: { borderBottomColor: '#2563EB' },
    tabText: { fontSize: 16, fontWeight: '600', color: '#666' },
    activeTabText: { color: '#2563EB' },
    card: { marginHorizontal: Spacing.m, marginBottom: Spacing.m, padding: Spacing.m },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: Spacing.s },
    bioText: { fontSize: 14, color: '#4B5563', lineHeight: 22 },
    badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.m },
    badgeItem: { alignItems: 'center', width: '30%' },
    badgeIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
    badgeName: { fontSize: 12, color: '#111', textAlign: 'center' },
    activityList: { padding: Spacing.m, gap: Spacing.m },
    activityCard: { flexDirection: 'row', gap: Spacing.m, padding: Spacing.m, backgroundColor: '#FFFFFF', borderRadius: BorderRadius.m, borderWidth: 1, borderColor: '#F3F4F6' },
    activityIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
    activityContent: { flex: 1, justifyContent: 'center' },
    activityTitle: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: 2 },
    activityMeta: { fontSize: 12, color: '#666' },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xl },
    emptyText: { fontSize: 16, color: '#666', marginTop: Spacing.m },
});
