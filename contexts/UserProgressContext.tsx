import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import React, { createContext, useContext, useEffect, useState } from 'react';

interface UserProgressContextType {
    enrolledCourseIds: string[];
    completedLessonIds: string[];
    savedCourseIds: string[];
    enrollInCourse: (courseId: string) => void;
    markLessonComplete: (lessonId: string) => void;
    toggleSaveCourse: (courseId: string) => void;
    isEnrolled: (courseId: string) => boolean;
    isLessonComplete: (lessonId: string) => boolean;
    isCourseSaved: (courseId: string) => boolean;
    getCourseProgress: (courseId: string) => number;
}

const UserProgressContext = createContext<UserProgressContextType>({
    enrolledCourseIds: [],
    completedLessonIds: [],
    savedCourseIds: [],
    enrollInCourse: () => { },
    markLessonComplete: () => { },
    toggleSaveCourse: () => { },
    isEnrolled: () => false,
    isLessonComplete: () => false,
    isCourseSaved: () => false,
    getCourseProgress: () => 0,
});

export const useUserProgress = () => useContext(UserProgressContext);

export const UserProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);
    const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
    const [savedCourseIds, setSavedCourseIds] = useState<string[]>([]);
    const [courseLessonMap, setCourseLessonMap] = useState<Record<string, string[]>>({});

    useEffect(() => {
        if (user) {
            fetchUserProgress();
        } else {
            setEnrolledCourseIds([]);
            setSavedCourseIds([]);
            setCompletedLessonIds([]);
            setCourseLessonMap({});
        }
    }, [user]);

    const fetchUserProgress = async () => {
        if (!user) return;
        try {
            // Fetch enrollments
            const { data: enrollments } = await supabase
                .from('enrollments')
                .select('path_id')
                .eq('user_id', user.id);

            const enrolledIds = enrollments?.map(e => e.path_id) || [];
            setEnrolledCourseIds(enrolledIds);

            // Fetch saved courses
            const { data: saved } = await supabase
                .from('saved_courses')
                .select('course_id')
                .eq('user_id', user.id);

            if (saved) {
                setSavedCourseIds(saved.map(s => s.course_id));
            }

            // Fetch completed lessons (user_progress)
            const { data: progress } = await supabase
                .from('user_progress')
                .select('project_id')
                .eq('user_id', user.id);

            if (progress) {
                setCompletedLessonIds(progress.map(p => p.project_id));
            }

            // Fetch lesson structure for enrolled courses to calculate progress
            if (enrolledIds.length > 0) {
                const { data: projects } = await supabase
                    .from('projects')
                    .select('id, path_id')
                    .in('path_id', enrolledIds);

                if (projects) {
                    const map: Record<string, string[]> = {};
                    projects.forEach(p => {
                        if (!map[p.path_id]) map[p.path_id] = [];
                        map[p.path_id].push(p.id);
                    });
                    setCourseLessonMap(map);
                }
            }

        } catch (error) {
            console.error('Error fetching user progress:', error);
        }
    };

    const enrollInCourse = async (courseId: string) => {
        if (!user) return;
        try {
            const { error } = await supabase
                .from('enrollments')
                .insert({ user_id: user.id, path_id: courseId });

            if (error) throw error;
            setEnrolledCourseIds(prev => [...prev, courseId]);

            // Fetch lessons for this new course to track progress
            const { data: projects } = await supabase
                .from('projects')
                .select('id, path_id')
                .eq('path_id', courseId);

            if (projects) {
                setCourseLessonMap(prev => ({
                    ...prev,
                    [courseId]: projects.map(p => p.id)
                }));
            }

        } catch (error) {
            console.error('Error enrolling in course:', error);
        }
    };

    const markLessonComplete = async (lessonId: string) => {
        if (!user) return;
        if (!completedLessonIds.includes(lessonId)) {
            try {
                const { error } = await supabase
                    .from('user_progress')
                    .insert({ user_id: user.id, project_id: lessonId, status: 'Completed' });

                if (error) throw error;
                setCompletedLessonIds(prev => [...prev, lessonId]);
            } catch (error) {
                console.error('Error marking lesson complete:', error);
            }
        }
    };

    const toggleSaveCourse = async (courseId: string) => {
        if (!user) return;
        try {
            if (savedCourseIds.includes(courseId)) {
                // Unsave
                const { error } = await supabase
                    .from('saved_courses')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('course_id', courseId);

                if (error) throw error;
                setSavedCourseIds(prev => prev.filter(id => id !== courseId));
            } else {
                // Save
                const { error } = await supabase
                    .from('saved_courses')
                    .insert({ user_id: user.id, course_id: courseId });

                if (error) throw error;
                setSavedCourseIds(prev => [...prev, courseId]);
            }
        } catch (error) {
            console.error('Error toggling saved course:', error);
            alert('Failed to save course. Please ensure you have run the setup_courses.sql script.');
        }
    };

    const isEnrolled = (courseId: string) => enrolledCourseIds.includes(courseId);

    const isLessonComplete = (lessonId: string) => completedLessonIds.includes(lessonId);

    const isCourseSaved = (courseId: string) => savedCourseIds.includes(courseId);

    const getCourseProgress = (courseId: string) => {
        const lessonIds = courseLessonMap[courseId];
        if (!lessonIds || lessonIds.length === 0) return 0;

        const completedCount = lessonIds.filter(id => completedLessonIds.includes(id)).length;
        return Math.round((completedCount / lessonIds.length) * 100);
    };

    return (
        <UserProgressContext.Provider
            value={{
                enrolledCourseIds,
                completedLessonIds,
                savedCourseIds,
                enrollInCourse,
                markLessonComplete,
                toggleSaveCourse,
                isEnrolled,
                isLessonComplete,
                isCourseSaved,
                getCourseProgress,
            }}
        >
            {children}
        </UserProgressContext.Provider>
    );
};
