import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface CourseStats {
    enrollmentCount: number;
    averageRating: number | null;
    reviewCount: number;
}

export default function AllCoursesScreen() {
    const router = useRouter();
    const [courseStats, setCourseStats] = useState<Record<string, CourseStats>>({});
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            fetchCourseStats();
        }, [])
    );

    const fetchCourseStats = async () => {
        try {
            setLoading(true);
            const stats: Record<string, CourseStats> = {};

            // Fetch enrollment counts for all courses
            const { data: enrollments } = await supabase
                .from('enrollments')
                .select('path_id');

            // Count enrollments per course
            const enrollmentCounts: Record<string, number> = {};
            enrollments?.forEach(e => {
                enrollmentCounts[e.path_id] = (enrollmentCounts[e.path_id] || 0) + 1;
            });

            // Fetch reviews and calculate average ratings
            const { data: reviews } = await supabase
                .from('course_reviews')
                .select('course_id, rating');

            const ratingData: Record<string, { total: number; count: number }> = {};
            reviews?.forEach(r => {
                if (!ratingData[r.course_id]) {
                    ratingData[r.course_id] = { total: 0, count: 0 };
                }
                ratingData[r.course_id].total += r.rating;
                ratingData[r.course_id].count += 1;
            });

            // For each course, set stats
            COURSES.forEach(course => {
                const ratingInfo = ratingData[course.id];
                stats[course.id] = {
                    enrollmentCount: enrollmentCounts[course.id] || 0,
                    averageRating: ratingInfo ? ratingInfo.total / ratingInfo.count : null,
                    reviewCount: ratingInfo?.count || 0,
                };
            });

            setCourseStats(stats);
        } catch (error) {
            console.error('Error fetching course stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>All Courses</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>All Courses</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {COURSES.map((course) => {
                    const stats = courseStats[course.id] || { enrollmentCount: 0, averageRating: null, reviewCount: 0 };
                    return (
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
                                    <Text style={styles.courseDescription} numberOfLines={2}>{course.description}</Text>
                                    <View style={styles.courseMeta}>
                                        {stats.averageRating !== null ? (
                                            <View style={styles.metaItem}>
                                                <Ionicons name="star" size={14} color="#F59E0B" />
                                                <Text style={styles.metaText}>{stats.averageRating.toFixed(1)} ({stats.reviewCount})</Text>
                                            </View>
                                        ) : (
                                            <Text style={styles.noReviewText}>No reviews yet</Text>
                                        )}
                                        <View style={styles.metaItem}>
                                            <Ionicons name="people" size={14} color="#666" />
                                            <Text style={styles.metaText}>{stats.enrollmentCount}</Text>
                                        </View>
                                        <View style={styles.metaItem}>
                                            <Ionicons name="time-outline" size={14} color="#666" />
                                            <Text style={styles.metaText}>{course.estimatedHours}h</Text>
                                        </View>
                                    </View>
                                </View>
                            </Card>
                        </TouchableOpacity>
                    );
                })}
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
        width: 120,
        height: 120,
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
        marginBottom: 6,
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
    courseDescription: {
        fontSize: 12,
        color: '#666',
        marginBottom: 8,
    },
    courseMeta: {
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
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    noReviewText: {
        fontSize: 11,
        color: '#9CA3AF',
        fontStyle: 'italic',
    },
});
