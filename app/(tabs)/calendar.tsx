import AddTaskModal, { TaskData } from '@/components/AddTaskModal';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface CalendarTask {
    id: string;
    title: string;
    description: string;
    task_date: string;
    start_time: string | null;
    end_time: string | null;
    category: string;
    priority: string;
    color: string;
    completed: boolean;
    is_assignment?: boolean;
}

export default function CalendarScreen() {
    const router = useRouter(); // Added router
    const { user } = useAuth();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [tasks, setTasks] = useState<CalendarTask[]>([]);
    const [todayTasks, setTodayTasks] = useState<CalendarTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingTask, setEditingTask] = useState<CalendarTask | null>(null);
    const [profile, setProfile] = useState<any>(null);

    useFocusEffect(
        useCallback(() => {
            fetchProfile();
            fetchTasks();
        }, [currentDate])
    );

    const fetchProfile = async () => {
        if (!user) return;
        try {
            const { data } = await supabase
                .from('profiles')
                .select('avatar_url')
                .eq('id', user.id)
                .single();
            setProfile(data);
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const fetchTasks = async () => {
        if (!user) return;

        try {
            setLoading(true);
            const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
            const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

            // Fetch calendar tasks
            const { data: tasksData, error: tasksError } = await supabase
                .from('calendar_tasks')
                .select('*')
                .eq('user_id', user.id)
                .gte('task_date', startOfMonth.toISOString().split('T')[0])
                .lte('task_date', endOfMonth.toISOString().split('T')[0])
                .order('start_time', { ascending: true });

            if (tasksError) throw tasksError;

            // Fetch assignments due this month
            const { data: assignmentsData, error: assignmentsError } = await supabase
                .from('assignments')
                .select(`
                    id,
                    title,
                    description,
                    due_date,
                    learning_paths (title)
                `)
                .gte('due_date', startOfMonth.toISOString())
                .lte('due_date', endOfMonth.toISOString());

            if (assignmentsError) throw assignmentsError;

            // Map assignments to CalendarTask format
            const assignmentTasks: CalendarTask[] = (assignmentsData || []).map((assignment: any) => ({
                id: assignment.id,
                title: `Assignment: ${assignment.title}`,
                description: assignment.description || '',
                task_date: assignment.due_date.split('T')[0],
                start_time: '23:59:00', // Default to end of day
                end_time: null,
                category: 'study',
                priority: 'high',
                color: '#7C3AED', // Violet for assignments
                completed: false, // You might want to check submission status here if needed
                is_assignment: true, // Flag to distinguish
            }));

            const allTasks = [...(tasksData || []), ...assignmentTasks];
            setTasks(allTasks);
            filterTasksForSelectedDate(allTasks, selectedDate);
        } catch (error) {
            console.error('Error fetching tasks:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterTasksForSelectedDate = (allTasks: CalendarTask[], date: Date) => {
        const dateStr = date.toISOString().split('T')[0];
        const filtered = allTasks.filter(task => task.task_date === dateStr);
        setTodayTasks(filtered);
    };

    const generateCalendarDates = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const dates = [];

        // Add empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            dates.push({ day: 0, empty: true });
        }

        // Add actual days
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateStr = date.toISOString().split('T')[0];
            const dayTasks = tasks.filter(task => task.task_date === dateStr);
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const isToday = date.toDateString() === new Date().toDateString();

            dates.push({
                day,
                empty: false,
                selected: isSelected,
                isToday,
                hasEvents: dayTasks.length > 0,
                tasks: dayTasks,
            });
        }

        return dates;
    };

    const handleDateSelect = (day: number) => {
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        setSelectedDate(newDate);
        filterTasksForSelectedDate(tasks, newDate);
    };

    const handlePreviousMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
    };

    const handleSaveTask = async (taskData: TaskData) => {
        try {
            if (taskData.id) {
                // Update existing task
                const { error } = await supabase
                    .from('calendar_tasks')
                    .update({
                        title: taskData.title,
                        description: taskData.description,
                        task_date: taskData.task_date,
                        start_time: taskData.start_time,
                        end_time: taskData.end_time,
                        category: taskData.category,
                        priority: taskData.priority,
                        color: taskData.color,
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', taskData.id);

                if (error) throw error;
                Alert.alert('Success', 'Task updated successfully');
            } else {
                // Create new task
                const { error } = await supabase
                    .from('calendar_tasks')
                    .insert({
                        user_id: user?.id,
                        ...taskData,
                    });

                if (error) throw error;
                Alert.alert('Success', 'Task created successfully');
            }

            fetchTasks();
            setEditingTask(null);
        } catch (error) {
            console.error('Error saving task:', error);
            Alert.alert('Error', 'Failed to save task');
        }
    };

    const handleToggleComplete = async (taskId: string, completed: boolean) => {
        try {
            const { error } = await supabase
                .from('calendar_tasks')
                .update({ completed: !completed })
                .eq('id', taskId);

            if (error) throw error;
            fetchTasks();
        } catch (error) {
            console.error('Error toggling task:', error);
        }
    };

    const handleDeleteTask = (task: CalendarTask) => {
        if (task.is_assignment) {
            Alert.alert('Cannot Delete', 'Assignments cannot be deleted from the calendar.');
            return;
        }

        Alert.alert(
            'Delete Task',
            'Are you sure you want to delete this task?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const { error } = await supabase
                                .from('calendar_tasks')
                                .delete()
                                .eq('id', task.id);

                            if (error) throw error;
                            fetchTasks();
                        } catch (error) {
                            console.error('Error deleting task:', error);
                            Alert.alert('Error', 'Failed to delete task');
                        }
                    },
                },
            ]
        );
    };

    const handleTaskPress = (task: CalendarTask) => {
        if (task.is_assignment) {
            router.push(`/assignment/${task.id}`);
        } else {
            setEditingTask(task);
            setModalVisible(true);
        }
    };

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

    if (loading && tasks.length === 0) {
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
                    <View style={styles.monthNav}>
                        <TouchableOpacity onPress={handlePreviousMonth}>
                            <Ionicons name="chevron-back" size={24} color="#111" />
                        </TouchableOpacity>
                        <Text style={styles.monthTitle}>
                            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                        </Text>
                        <TouchableOpacity onPress={handleNextMonth}>
                            <Ionicons name="chevron-forward" size={24} color="#111" />
                        </TouchableOpacity>
                    </View>
                    <Image
                        source={{ uri: profile?.avatar_url || 'https://i.pravatar.cc/150?u=user' }}
                        style={styles.avatar}
                    />
                </View>

                {/* Calendar Grid */}
                <View style={styles.calendarContainer}>
                    <View style={styles.daysRow}>
                        {DAYS.map((day, index) => (
                            <Text key={index} style={styles.dayLabel}>{day}</Text>
                        ))}
                    </View>
                    <View style={styles.datesGrid}>
                        {generateCalendarDates().map((item, index) => (
                            <View key={index} style={styles.dateCell}>
                                {!item.empty && (
                                    <TouchableOpacity
                                        style={[
                                            styles.dateCircle,
                                            item.selected && styles.dateCircleSelected,
                                            item.isToday && !item.selected && styles.dateCircleToday,
                                        ]}
                                        onPress={() => handleDateSelect(item.day)}
                                    >
                                        <Text style={[
                                            styles.dateText,
                                            item.selected && styles.dateTextSelected,
                                            item.isToday && !item.selected && styles.dateTextToday,
                                        ]}>
                                            {item.day}
                                        </Text>
                                        {item.hasEvents && (
                                            <View style={styles.eventDots}>
                                                {item.tasks.slice(0, 3).map((task: any, idx: number) => (
                                                    <View
                                                        key={idx}
                                                        style={[styles.dot, { backgroundColor: item.selected ? '#fff' : task.color }]}
                                                    />
                                                ))}
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                )}
                            </View>
                        ))}
                    </View>
                </View>

                {/* Schedule */}
                <View style={styles.scheduleSection}>
                    <Text style={styles.sectionTitle}>
                        {selectedDate.toDateString() === new Date().toDateString()
                            ? "Today's Schedule"
                            : selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                    </Text>
                    <View style={styles.scheduleList}>
                        {todayTasks.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="calendar-outline" size={48} color="#9CA3AF" />
                                <Text style={styles.emptyText}>No tasks for this day</Text>
                                <Text style={styles.emptySubtext}>Tap + to add a new task</Text>
                            </View>
                        ) : (
                            todayTasks.map((task) => (
                                <TouchableOpacity
                                    key={task.id}
                                    onPress={() => handleTaskPress(task)}
                                    activeOpacity={0.7}
                                >
                                    <Card style={styles.eventCard}>
                                        <View style={[styles.eventColorStrip, { backgroundColor: task.color }]} />
                                        <View style={styles.eventContent}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                {task.is_assignment && (
                                                    <Ionicons name="school" size={16} color={task.color} />
                                                )}
                                                <Text style={[styles.eventTitle, task.completed && styles.completedText]}>
                                                    {task.title}
                                                </Text>
                                            </View>
                                            {task.start_time && (
                                                <View style={styles.eventMeta}>
                                                    <Ionicons name="time-outline" size={14} color="#666" />
                                                    <Text style={styles.eventMetaText}>
                                                        {task.start_time.slice(0, 5)}
                                                        {task.end_time && ` - ${task.end_time.slice(0, 5)}`}
                                                    </Text>
                                                </View>
                                            )}
                                            {task.description && (
                                                <Text style={styles.eventDescription} numberOfLines={2}>
                                                    {task.description}
                                                </Text>
                                            )}
                                        </View>
                                        <View style={styles.taskActions}>
                                            {!task.is_assignment && (
                                                <TouchableOpacity
                                                    style={styles.checkbox}
                                                    onPress={() => handleToggleComplete(task.id, task.completed)}
                                                >
                                                    <Ionicons
                                                        name={task.completed ? 'checkmark-circle' : 'ellipse-outline'}
                                                        size={24}
                                                        color={task.completed ? '#10B981' : '#9CA3AF'}
                                                    />
                                                </TouchableOpacity>
                                            )}
                                            <TouchableOpacity
                                                style={styles.deleteButton}
                                                onPress={() => handleDeleteTask(task)}
                                            >
                                                <Ionicons name="trash-outline" size={20} color="#EF4444" />
                                            </TouchableOpacity>
                                        </View>
                                    </Card>
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* FAB */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => {
                    setEditingTask(null);
                    setModalVisible(true);
                }}
            >
                <Ionicons name="add" size={32} color="#fff" />
            </TouchableOpacity>

            {/* Add/Edit Task Modal */}
            <AddTaskModal
                visible={modalVisible}
                onClose={() => {
                    setModalVisible(false);
                    setEditingTask(null);
                }}
                onSave={handleSaveTask}
                selectedDate={selectedDate}
                editTask={editingTask ? {
                    id: editingTask.id,
                    title: editingTask.title,
                    description: editingTask.description,
                    task_date: editingTask.task_date,
                    start_time: editingTask.start_time,
                    end_time: editingTask.end_time,
                    category: editingTask.category as 'work' | 'personal' | 'study' | 'other',
                    priority: editingTask.priority as 'low' | 'medium' | 'high',
                    color: editingTask.color,
                } : null}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: Spacing.m, paddingBottom: 80 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.l },
    monthNav: { flexDirection: 'row', alignItems: 'center', gap: Spacing.m },
    monthTitle: { fontSize: 20, fontWeight: 'bold', color: '#111', minWidth: 180, textAlign: 'center' },
    avatar: { width: 36, height: 36, borderRadius: 18 },
    calendarContainer: { marginBottom: Spacing.xl },
    daysRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Spacing.s },
    dayLabel: { width: 40, textAlign: 'center', color: '#9CA3AF', fontSize: 12, fontWeight: '500' },
    datesGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    dateCell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
    dateCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    dateCircleSelected: { backgroundColor: '#2563EB' },
    dateCircleToday: { borderWidth: 2, borderColor: '#2563EB' },
    dateText: { fontSize: 14, color: '#111', fontWeight: '500' },
    dateTextSelected: { color: '#fff', fontWeight: 'bold' },
    dateTextToday: { color: '#2563EB', fontWeight: 'bold' },
    eventDots: { flexDirection: 'row', gap: 2, position: 'absolute', bottom: 6 },
    dot: { width: 4, height: 4, borderRadius: 2 },
    scheduleSection: { flex: 1 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', marginBottom: Spacing.m },
    scheduleList: { gap: Spacing.m },
    eventCard: { flexDirection: 'row', padding: 0, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F3F4F6', borderRadius: BorderRadius.l },
    eventColorStrip: { width: 6, height: '100%' },
    eventContent: { flex: 1, padding: Spacing.m, gap: 4 },
    eventTitle: { fontSize: 16, fontWeight: 'bold', color: '#111' },
    completedText: { textDecorationLine: 'line-through', color: '#9CA3AF' },
    eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    eventMetaText: { fontSize: 12, color: '#666' },
    eventDescription: { fontSize: 13, color: '#666', marginTop: 2 },
    taskActions: { flexDirection: 'row', alignItems: 'center', paddingRight: Spacing.s },
    checkbox: { padding: Spacing.s },
    deleteButton: { padding: Spacing.s },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl },
    emptyText: { fontSize: 16, fontWeight: '600', color: '#111', marginTop: Spacing.m },
    emptySubtext: { fontSize: 14, color: '#666', marginTop: 4 },
    fab: { position: 'absolute', bottom: Spacing.l, right: Spacing.l, width: 56, height: 56, borderRadius: 28, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563EB', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
});
