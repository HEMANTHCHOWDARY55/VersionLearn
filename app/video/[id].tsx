import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useUserProgress } from '@/contexts/UserProgressContext';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import YoutubePlayer from 'react-native-youtube-iframe';

export default function VideoLessonScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { markLessonComplete, isLessonComplete } = useUserProgress();
    const [playing, setPlaying] = useState(false);

    // Find the lesson and its course/module
    let lesson: any;
    let moduleTitle = '';
    let courseTitle = '';

    for (const course of COURSES) {
        for (const module of course.modules) {
            const foundLesson = module.lessons.find(l => l.id === id);
            if (foundLesson) {
                lesson = foundLesson;
                moduleTitle = module.title;
                courseTitle = course.title;
                break;
            }
        }
        if (lesson) break;
    }

    if (!lesson) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.center}>
                    <Text>Lesson not found</Text>
                    <Button title="Go Back" onPress={() => router.back()} />
                </View>
            </SafeAreaView>
        );
    }

    const isCompleted = isLessonComplete(lesson.id);

    const onStateChange = useCallback((state: string) => {
        if (state === 'ended') {
            setPlaying(false);
            markLessonComplete(lesson.id);
        }
    }, [lesson.id, markLessonComplete]);

    const handleComplete = () => {
        markLessonComplete(lesson.id);
        Alert.alert('Success', 'Lesson marked as complete!');
    };

    const getVideoId = (url: string) => {
        const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
        const match = url.match(regex);
        return match ? match[1] : null;
    };

    const videoId = getVideoId(lesson.videoUrl || '');

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topBar}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.screenTitle}>Video Lesson</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {videoId ? (
                    <View style={styles.videoContainer}>
                        <YoutubePlayer
                            height={220}
                            play={playing}
                            videoId={videoId}
                            onChangeState={onStateChange}
                        />
                    </View>
                ) : (
                    <View style={styles.errorContainer}>
                        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
                        <Text style={styles.errorText}>Video unavailable</Text>
                    </View>
                )}

                <View style={styles.lessonInfo}>
                    <Text style={styles.courseTitle}>{courseTitle}</Text>
                    <Text style={styles.moduleTitle}>{moduleTitle}</Text>
                    <Text style={styles.lessonTitle}>{lesson.title}</Text>

                    <View style={styles.metaContainer}>
                        <View style={styles.metaItem}>
                            <Ionicons name="time-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{lesson.duration}</Text>
                        </View>
                    </View>

                    <Text style={styles.description}>{lesson.description}</Text>

                    {!isCompleted ? (
                        <Button
                            title="Mark as Complete"
                            onPress={handleComplete}
                            size="large"
                            style={styles.completeButton}
                        />
                    ) : (
                        <View style={styles.completedBadge}>
                            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                            <Text style={styles.completedText}>Lesson Completed</Text>
                        </View>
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
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
        fontSize: 16,
        fontWeight: '600',
        color: '#111',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: Spacing.m,
    },
    content: {
        paddingBottom: Spacing.xl,
    },
    videoContainer: {
        width: '100%',
        backgroundColor: '#000',
        minHeight: 220,
    },
    errorContainer: {
        height: 220,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FEE2E2',
    },
    errorText: {
        marginTop: 8,
        color: '#EF4444',
        fontWeight: '500',
    },
    lessonInfo: {
        padding: Spacing.l,
    },
    courseTitle: {
        fontSize: 14,
        color: '#2563EB',
        fontWeight: '600',
        marginBottom: 4,
    },
    moduleTitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: Spacing.s,
    },
    lessonTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
    },
    metaContainer: {
        flexDirection: 'row',
        gap: Spacing.l,
        marginBottom: Spacing.l,
        paddingBottom: Spacing.l,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        fontSize: 14,
        color: '#666',
    },
    description: {
        fontSize: 16,
        color: '#374151',
        lineHeight: 24,
        marginBottom: Spacing.xl,
    },
    completeButton: {
        backgroundColor: '#2563EB',
    },
    completedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#D1FAE5',
        padding: Spacing.l,
        borderRadius: 12,
    },
    completedText: {
        color: '#059669',
        fontWeight: 'bold',
        fontSize: 18,
    },
});
