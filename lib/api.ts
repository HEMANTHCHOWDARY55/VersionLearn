import { supabase } from './supabase';

export interface Subject {
    id: string;
    title: string;
    description: string;
    icon: string;
    color: string;
}

export interface LearningPath {
    id: string;
    subject_id: string;
    title: string;
    description: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    estimated_hours: number;
}

export interface Project {
    id: string;
    path_id: string;
    title: string;
    description: string;
    content: string;
    starter_code: string;
    order_index: number;
}

export interface Enrollment {
    id: string;
    user_id: string;
    path_id: string;
    status: 'In Progress' | 'Completed';
    started_at: string;
    completed_at?: string;
    learning_path?: LearningPath; // Joined data
}

export const api = {
    // Subjects
    getSubjects: async () => {
        const { data, error } = await supabase
            .from('subjects')
            .select('*')
            .order('title');
        if (error) throw error;
        return data as Subject[];
    },

    // Paths
    getPathsBySubject: async (subjectId: string) => {
        const { data, error } = await supabase
            .from('learning_paths')
            .select('*')
            .eq('subject_id', subjectId)
            .order('title');
        if (error) throw error;
        return data as LearningPath[];
    },

    getPathDetails: async (pathId: string) => {
        const { data, error } = await supabase
            .from('learning_paths')
            .select('*')
            .eq('id', pathId)
            .single();
        if (error) throw error;
        return data as LearningPath;
    },

    // Projects
    getProjectsByPath: async (pathId: string) => {
        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('path_id', pathId)
            .order('order_index');
        if (error) throw error;
        return data as Project[];
    },

    getProjectDetails: async (projectId: string) => {
        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('id', projectId)
            .single();
        if (error) throw error;
        return data as Project;
    },

    // Enrollments & Progress
    enrollInPath: async (userId: string, pathId: string) => {
        const { data, error } = await supabase
            .from('enrollments')
            .insert({ user_id: userId, path_id: pathId })
            .select()
            .single();

        // Ignore duplicate key error (already enrolled)
        if (error && error.code !== '23505') throw error;
        return data;
    },

    getEnrollments: async (userId: string) => {
        const { data, error } = await supabase
            .from('enrollments')
            .select('*, learning_path:learning_paths(*)')
            .eq('user_id', userId);
        if (error) throw error;
        return data as any[]; // Type assertion needed due to join
    },

    markProjectComplete: async (userId: string, projectId: string) => {
        const { data, error } = await supabase
            .from('user_progress')
            .upsert({
                user_id: userId,
                project_id: projectId,
                status: 'Completed',
                completed_at: new Date().toISOString()
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    getProjectProgress: async (userId: string, projectId: string) => {
        const { data, error } = await supabase
            .from('user_progress')
            .select('*')
            .eq('user_id', userId)
            .eq('project_id', projectId)
            .single();

        if (error && error.code !== 'PGRST116') throw error; // Ignore not found
        return data;
    }
};
