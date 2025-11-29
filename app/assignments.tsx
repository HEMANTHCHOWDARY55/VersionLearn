import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FILTERS = [
    { id: 'all', label: 'All', icon: 'documents-outline' },
    { id: 'pending', label: 'Pending', icon: 'time-outline' },
    { id: 'submitted', label: 'Submitted', icon: 'checkmark-circle-outline' },
    { id: 'graded', label: 'Graded', icon: 'star-outline' },
];

export default function AssignmentsScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [activeFilter, setActiveFilter] = useState('all');
    const [activeTab, setActiveTab] = useState('Assignments');
    const [assignments, setAssignments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ pending: 0, submitted: 0, graded: 0 });
    const [profile, setProfile] = useState<any>(null);

    useFocusEffect(
        useCallback(() => {
            fetchProfile();
            fetchAssignments();
        }, [activeFilter])
    );

    const fetchProfile = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('full_name, avatar_url')
                .eq('id', user.id)
                .single();

            if (error) throw error;
            setProfile(data);
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const fetchAssignments = async () => {
        if (!user) return;

        try {
            setLoading(true);

            // Fetch assignments with submission status
            const { data: assignmentsData, error } = await supabase
                .from('assignments')
                .select(`
                    *,
                    learning_paths(title, difficulty),
                    assignment_submissions!left(id, status, grade, submitted_at)
                `)
                .order('due_date', { ascending: true });

            if (error) throw error;

            // Process assignments to add submission info for current user
            const processedAssignments = assignmentsData?.map((assignment: any) => {
                const userSubmission = assignment.assignment_submissions?.find(
                    (sub: any) => sub.user_id === user.id
                );

                const dueDate = new Date(assignment.due_date);
                const now = new Date();
                const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

                let dueDateText = '';
                if (daysUntilDue < 0) {
                    dueDateText = 'Overdue';
                } else if (daysUntilDue === 0) {
                    dueDateText = 'Due Today';
                } else if (daysUntilDue === 1) {
                    dueDateText = 'Due Tomorrow';
                } else if (daysUntilDue <= 7) {
                    dueDateText = `Due in ${daysUntilDue} days`;
                } else {
                    dueDateText = `Due ${dueDate.toLocaleDateString()}`;
                }

                const status = userSubmission?.status || 'pending';
                const progress = userSubmission?.status === 'graded' ? '100%' :
                    userSubmission?.status === 'submitted' ? '100%' : '0%';

                return {
                    ...assignment,
                    subject: assignment.learning_paths?.title || 'General',
                    dueDate: dueDateText,
                    status: status === 'graded' ? 'Graded' :
                        status === 'submitted' ? 'Submitted' : 'Pending',
                    progress,
                    userSubmission,
                };
            }) || [];

            // Calculate stats
            const pending = processedAssignments.filter((a: any) => a.status === 'Pending').length;
            const submitted = processedAssignments.filter((a: any) => a.status === 'Submitted').length;
            const graded = processedAssignments.filter((a: any) => a.status === 'Graded').length;

            setStats({ pending, submitted, graded });

            // Filter assignments based on active filter
            let filteredAssignments = processedAssignments;
            if (activeFilter !== 'all') {
                filteredAssignments = processedAssignments.filter((a: any) =>
                    a.status.toLowerCase() === activeFilter
                );
            }

            setAssignments(filteredAssignments);
        } catch (error) {
            console.error('Error fetching assignments:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Pending': return { color: '#F59E0B', bg: '#FEF3C7' };
            case 'Submitted': return { color: '#3B82F6', bg: '#DBEAFE' };
            case 'Graded': return { color: '#10B981', bg: '#D1FAE5' };
            default: return { color: '#6B7280', bg: '#F3F4F6' };
        }
    };

    const getCourseIcon = (difficulty: string) => {
        const icons: any = {
            'Beginner': 'school',
            'Intermediate': 'trending-up',
            'Advanced': 'rocket',
        };
        return icons[difficulty] || 'document-text';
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

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.headerTitle}>Learning Hub</Text>
                        <Text style={styles.headerSubtitle}>Assignments & Quizzes</Text>
                    </View>
                    <Image
                        source={{ uri: profile?.avatar_url || 'https://i.pravatar.cc/150?u=user' }}
                        style={styles.avatar}
                    />
                </View>

                {/* Summary Card */}
                <View style={styles.summaryCard}>
                    <View style={styles.summaryHeader}>
                        <View style={styles.summaryDate}>
                            <Ionicons name="calendar-outline" size={16} color="#2563EB" />
                            <Text style={styles.summaryDateText}>This Week</Text>
                        </View>
                        <Ionicons name="notifications-outline" size={20} color="#2563EB" />
                    </View>
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{stats.pending}</Text>
                            <Text style={styles.statLabel}>Pending</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{stats.submitted}</Text>
                            <Text style={styles.statLabel}>Submitted</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{stats.graded}</Text>
                            <Text style={styles.statLabel}>Graded</Text>
                        </View>
                    </View>
                </View>

                {/* Filters */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                    {FILTERS.map((filter) => (
                        <TouchableOpacity
                            key={filter.id}
                            style={[
                                styles.filterChip,
                                activeFilter === filter.id && styles.filterChipActive
                            ]}
                            onPress={() => setActiveFilter(filter.id)}
                        >
                            <Ionicons
                                name={filter.icon as any}
                                size={16}
                                color={activeFilter === filter.id ? '#fff' : '#666'}
                                style={{ marginRight: 6 }}
                            />
                            <Text style={[
                                styles.filterText,
                                activeFilter === filter.id && styles.filterTextActive
                            ]}>
                                {filter.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Assignments List */}
                <View style={styles.listContainer}>
                    {assignments.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="document-text-outline" size={64} color="#9CA3AF" />
                            <Text style={styles.emptyText}>No assignments found</Text>
                            <Text style={styles.emptySubtext}>Check back later for new assignments</Text>
                        </View>
                    ) : (
                        assignments.map((item) => {
                            const statusColors = getStatusColor(item.status);
                            return (
                                <TouchableOpacity
                                    key={item.id}
                                    onPress={() => router.push(`/assignment/${item.id}`)}
                                >
                                    <Card style={styles.assignmentCard} variant="elevated">
                                        <View style={styles.cardHeader}>
                                            <View style={[styles.iconBox, { backgroundColor: '#E0E7FF' }]}>
                                                <Ionicons
                                                    name={getCourseIcon(item.learning_paths?.difficulty) as any}
                                                    size={24}
                                                    color="#4F46E5"
                                                />
                                            </View>
                                            <View style={styles.headerText}>
                                                <Text style={styles.subjectText}>{item.subject}</Text>
                                                <Text style={styles.titleText}>{item.title}</Text>
                                            </View>
                                            <Text style={[styles.progressText, { color: '#4F46E5' }]}>
                                                {item.progress}
                                            </Text>
                                        </View>

                                        <View style={styles.cardFooter}>
                                            <View style={styles.dateRow}>
                                                <Ionicons name="time-outline" size={16} color="#666" />
                                                <Text style={styles.dateText}>{item.dueDate}</Text>
                                            </View>
                                            <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                                                <Text style={[styles.statusText, { color: statusColors.color }]}>
                                                    {item.status}
                                                </Text>
                                            </View>
                                        </View>

                                        {item.userSubmission?.grade && (
                                            <View style={styles.gradeContainer}>
                                                <Ionicons name="star" size={16} color="#F59E0B" />
                                                <Text style={styles.gradeText}>
                                                    Grade: {item.userSubmission.grade}/{item.total_points}
                                                </Text>
                                            </View>
                                        )}
                                    </Card>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: Spacing.m, paddingBottom: Spacing.xl },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.l },
    headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#111' },
    headerSubtitle: { fontSize: 14, color: '#666' },
    avatar: { width: 40, height: 40, borderRadius: 20 },
    summaryCard: { backgroundColor: '#EFF6FF', borderRadius: BorderRadius.l, padding: Spacing.m, marginBottom: Spacing.l },
    summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.m },
    summaryDate: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    summaryDateText: { fontSize: 14, fontWeight: '600', color: '#111' },
    statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
    statItem: { alignItems: 'center' },
    statNumber: { fontSize: 24, fontWeight: 'bold', color: '#111', marginBottom: 4 },
    statLabel: { fontSize: 12, color: '#666' },
    filterScroll: { marginBottom: Spacing.l },
    filterChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: BorderRadius.round, backgroundColor: '#F3F4F6', marginRight: Spacing.s },
    filterChipActive: { backgroundColor: '#2563EB' },
    filterText: { fontSize: 14, color: '#666', fontWeight: '500' },
    filterTextActive: { color: '#fff' },
    listContainer: { gap: Spacing.m },
    assignmentCard: { padding: Spacing.m, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.m },
    iconBox: { width: 48, height: 48, borderRadius: BorderRadius.m, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.m },
    headerText: { flex: 1 },
    subjectText: { fontSize: 12, color: '#666', marginBottom: 4 },
    titleText: { fontSize: 16, fontWeight: 'bold', color: '#111' },
    progressText: { fontSize: 12, fontWeight: 'bold' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dateText: { fontSize: 12, color: '#666' },
    statusBadge: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12 },
    statusText: { fontSize: 12, fontWeight: '600' },
    gradeContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing.s, paddingTop: Spacing.s, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    gradeText: { fontSize: 13, fontWeight: '600', color: '#111' },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl * 2 },
    emptyText: { fontSize: 18, fontWeight: '600', color: '#111', marginTop: Spacing.m },
    emptySubtext: { fontSize: 14, color: '#666', marginTop: 4 },
});
