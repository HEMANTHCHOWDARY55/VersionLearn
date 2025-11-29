import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useUserProgress } from '@/contexts/UserProgressContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MyCoursesScreen() {
    const router = useRouter();
    const { enrolledCourseIds, getCourseProgress } = useUserProgress();

    // Filter courses based on enrollment
    const enrolledCourses = COURSES.filter(c => enrolledCourseIds.includes(c.id)).map(course => ({
        ...course,
        progress: getCourseProgress(course.id),
    }));

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Learning</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {enrolledCourses.length > 0 ? (
                    enrolledCourses.map((course) => (
                        <TouchableOpacity
                            key={course.id}
                            activeOpacity={0.8}
                            onPress={() => router.push(`/path/${course.id}`)}
                        >
                            <Card style={styles.courseCard} variant="elevated">
                                <View style={styles.courseHeader}>
                                    <View style={[styles.iconContainer, { backgroundColor: course.bgColor }]}>
                                        <Ionicons name={course.icon as any} size={24} color={course.color} />
                                    </View>
                                    <View style={styles.courseInfo}>
                                        <Text style={styles.courseTitle}>{course.title}</Text>
                                        <Text style={styles.courseSubtitle}>{course.modules.length} Modules • {course.estimatedHours}h</Text>
                                    </View>
                                </View>

                                <View style={styles.progressContainer}>
                                    <View style={styles.progressBar}>
                                        <View
                                            style={[
                                                styles.progressFill,
                                                { width: `${course.progress}%`, backgroundColor: course.color }
                                            ]}
                                        />
                                    </View>
                                    <Text style={styles.progressText}>{Math.round(course.progress)}% Complete</Text>
                                </View>
                            </Card>
                        </TouchableOpacity>
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="book-outline" size={48} color="#9CA3AF" />
                        <Text style={styles.emptyText}>You haven't enrolled in any courses yet.</Text>
                        <TouchableOpacity
                            style={styles.browseButton}
                            onPress={() => router.push('/(tabs)/search')}
                        >
                            <Text style={styles.browseButtonText}>Browse Courses</Text>
                        </TouchableOpacity>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    content: {
        padding: Spacing.m,
    },
    courseCard: {
        marginBottom: Spacing.m,
        padding: Spacing.m,
    },
    courseHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.m,
    },
    courseInfo: {
        flex: 1,
    },
    courseTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    courseSubtitle: {
        fontSize: 14,
        color: '#666',
    },
    progressContainer: {
        marginTop: Spacing.s,
    },
    progressBar: {
        height: 6,
        backgroundColor: '#F3F4F6',
        borderRadius: 3,
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    progressText: {
        fontSize: 12,
        color: '#666',
        textAlign: 'right',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        marginTop: Spacing.m,
        marginBottom: Spacing.l,
    },
    browseButton: {
        backgroundColor: '#2563EB',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.m,
        borderRadius: 8,
    },
    browseButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
