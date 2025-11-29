import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProgress } from '@/contexts/UserProgressContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CourseDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const { enrollInCourse, isEnrolled, isLessonComplete, toggleSaveCourse, isCourseSaved } = useUserProgress();
    const [courseRating, setCourseRating] = useState<{ avg: number | null; count: number }>({ avg: null, count: 0 });
    const [userHasReviewed, setUserHasReviewed] = useState(false);
    const [enrollmentCount, setEnrollmentCount] = useState(0);

    const course = COURSES.find(c => c.id === id);

    useFocusEffect(
        useCallback(() => {
            if (course) {
                fetchCourseStats();
            }
        }, [course?.id])
    );

    const fetchCourseStats = async () => {
        if (!course) return;

        try {
            // Fetch ratings
            const { data: reviews } = await supabase
                .from('course_reviews')
                .select('rating, user_id')
                .eq('course_id', course.id);

            if (reviews && reviews.length > 0) {
                const total = reviews.reduce((sum, r) => sum + r.rating, 0);
                setCourseRating({
                    avg: total / reviews.length,
                    count: reviews.length,
                });

                // Check if current user has reviewed
                if (user) {
                    setUserHasReviewed(reviews.some(r => r.user_id === user.id));
                }
            }

            // Fetch enrollment count
            const { data: enrollments } = await supabase
                .from('enrollments')
                .select('id')
                .eq('path_id', course.id);

            setEnrollmentCount(enrollments?.length || 0);
        } catch (error) {
            console.error('Error fetching course stats:', error);
        }
    };

    const handleEnroll = () => {
        if (course) {
            enrollInCourse(course.id);
        }
    };

    const handleShare = async () => {
        if (!course) return;
        try {
            await Share.share({
                message: `Check out this course: ${course.title} on VersionLearn!`,
                title: course.title,
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const handleAddReview = () => {
        Alert.alert(
            'Add Review',
            'Review submission feature coming soon!',
            [{ text: 'OK' }]
        );
    };

    const isSaved = course ? isCourseSaved(course.id) : false;
    const enrolled = course ? isEnrolled(course.id) : false;

    if (!course) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.center}>
                    <Text>Course not found</Text>
                    <Button title="Go Back" onPress={() => router.back()} style={{ marginTop: 20 }} />
                </View>
            </SafeAreaView>
        );
    }

    // Flatten modules to lessons for the curriculum view if needed, or render modules directly
    // The previous mock implementation likely iterated over modules. 
    // Let's check the previous file content or assume standard mock structure.
    // Based on MockData.ts, course has 'modules'.


    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={handleShare}>
                            <Ionicons name="share-outline" size={24} color="#111" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={{ marginLeft: 16 }}
                            onPress={() => toggleSaveCourse(course.id)}
                        >
                            <Ionicons
                                name={isSaved ? "bookmark" : "bookmark-outline"}
                                size={24}
                                color={isSaved ? "#2563EB" : "#111"}
                            />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Course Info */}
                <Image source={{ uri: course.image }} style={styles.courseImage} />
                <View style={styles.courseInfo}>
                    <View style={[styles.badge, { backgroundColor: (course.bgColor || '#DBEAFE') }]}>
                        <Text style={[styles.badgeText, { color: course.color || '#2563EB' }]}>{course.category || 'Course'}</Text>
                    </View>
                    <Text style={styles.title}>{course.title}</Text>
                    <Text style={styles.description}>{course.description}</Text>

                    <View style={styles.metaContainer}>
                        <View style={styles.metaItem}>
                            <Ionicons name="person-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>VersionLearn Team</Text>
                        </View>
                        {courseRating.avg !== null ? (
                            <View style={styles.metaItem}>
                                <Ionicons name="star" size={16} color="#F59E0B" />
                                <Text style={styles.metaText}>{courseRating.avg.toFixed(1)} ({courseRating.count})</Text>
                            </View>
                        ) : (
                            <Text style={styles.noReviewText}>No reviews yet</Text>
                        )}
                        <View style={styles.metaItem}>
                            <Ionicons name="people-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{enrollmentCount} enrolled</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="time-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{course.estimatedHours}h</Text>
                        </View>
                    </View>

                    {!enrolled ? (
                        <Button title="Enroll Now" onPress={handleEnroll} size="large" />
                    ) : (
                        <View>
                            <View style={styles.enrolledBanner}>
                                <Ionicons name="checkmark-circle" size={20} color="#059669" />
                                <Text style={styles.enrolledText}>You are enrolled in this course</Text>
                            </View>
                            {!userHasReviewed && (
                                <TouchableOpacity style={styles.reviewPrompt} onPress={handleAddReview}>
                                    <Ionicons name="star-outline" size={20} color="#2563EB" />
                                    <Text style={styles.reviewPromptText}>Rate this course</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                {/* Curriculum */}
                <View style={styles.curriculum}>
                    <Text style={styles.sectionTitle}>Curriculum</Text>

                    {/* Curriculum */}
                    {course.modules?.map((module: any, moduleIndex: number) => (
                        <View key={module.id} style={styles.moduleCard}>
                            <View style={styles.moduleHeader}>
                                <Text style={styles.moduleTitle}>{module.title}</Text>
                                <Text style={styles.moduleCount}>{module.lessons.length} Lessons</Text>
                            </View>
                            <View style={styles.lessonList}>
                                {module.lessons.map((lesson: any, lessonIndex: number) => {
                                    const completed = isLessonComplete(lesson.id);
                                    const locked = !enrolled && moduleIndex > 0; // Lock modules after the first one if not enrolled

                                    return (
                                        <TouchableOpacity
                                            key={lesson.id}
                                            style={[styles.lessonItem, locked && styles.lessonLocked]}
                                            disabled={locked}
                                            onPress={() => {
                                                if (enrolled || !locked) {
                                                    router.push(`/video/${lesson.id}`);
                                                }
                                            }}
                                        >
                                            <View style={styles.lessonIcon}>
                                                <Ionicons
                                                    name={lesson.type === 'video' ? 'play-circle' : 'document-text'}
                                                    size={24}
                                                    color={locked ? '#9CA3AF' : '#2563EB'}
                                                />
                                            </View>
                                            <View style={styles.lessonInfo}>
                                                <Text style={[styles.lessonTitle, locked && styles.textLocked]}>
                                                    {lesson.title}
                                                </Text>
                                                <Text style={styles.lessonDuration}>{lesson.duration}</Text>
                                            </View>
                                            {completed ? (
                                                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                                            ) : (
                                                locked ? <Ionicons name="lock-closed" size={16} color="#9CA3AF" /> : <Ionicons name="play" size={16} color="#2563EB" />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>
                    ))}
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
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        paddingBottom: Spacing.xl,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
    },
    backButton: {
        padding: 4,
    },
    headerActions: {
        flexDirection: 'row',
    },
    courseImage: {
        width: '100%',
        height: 200,
        resizeMode: 'cover',
        marginBottom: Spacing.m,
    },
    courseInfo: {
        paddingHorizontal: Spacing.l,
        marginBottom: Spacing.l,
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginBottom: Spacing.s,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: 'bold',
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
        marginBottom: Spacing.m,
    },
    metaContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.l,
        marginBottom: Spacing.l,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    enrollButton: {
        backgroundColor: '#2563EB',
    },
    enrolledBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#D1FAE5',
        padding: Spacing.m,
        borderRadius: 12,
    },
    enrolledText: {
        color: '#059669',
        fontWeight: 'bold',
        fontSize: 16,
    },
    curriculum: {
        paddingHorizontal: Spacing.l,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
    },
    moduleCard: {
        marginBottom: Spacing.m,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        overflow: 'hidden',
    },
    moduleHeader: {
        backgroundColor: '#F9FAFB',
        padding: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    moduleTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    moduleCount: {
        fontSize: 12,
        color: '#666',
    },
    lessonList: {
        backgroundColor: '#FFFFFF',
    },
    lessonItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    lessonLocked: {
        opacity: 0.7,
    },
    lessonIcon: {
        width: 32,
        alignItems: 'center',
        marginRight: Spacing.s,
    },
    lessonInfo: {
        flex: 1,
    },
    lessonTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#111',
        marginBottom: 2,
    },
    textLocked: {
        color: '#666',
    },
    lessonDuration: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    noReviewText: {
        fontSize: 12,
        color: '#9CA3AF',
        fontStyle: 'italic',
    },
    reviewPrompt: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#EFF6FF',
        padding: Spacing.m,
        borderRadius: 12,
        marginTop: Spacing.m,
    },
    reviewPromptText: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 14,
    },
});
