import { BorderRadius, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
    Alert,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface AddTaskModalProps {
    visible: boolean;
    onClose: () => void;
    onSave: (task: TaskData) => void;
    selectedDate: Date;
    editTask?: TaskData | null;
}

export interface TaskData {
    id?: string;
    title: string;
    description: string;
    task_date: string;
    start_time: string | null;
    end_time: string | null;
    category: 'work' | 'personal' | 'study' | 'other';
    priority: 'low' | 'medium' | 'high';
    color: string;
}

const CATEGORIES = [
    { value: 'work', label: 'Work', icon: 'briefcase', color: '#2563EB' },
    { value: 'personal', label: 'Personal', icon: 'person', color: '#10B981' },
    { value: 'study', label: 'Study', icon: 'book', color: '#8B5CF6' },
    { value: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280' },
];

const PRIORITIES = [
    { value: 'low', label: 'Low', color: '#10B981' },
    { value: 'medium', label: 'Medium', color: '#F59E0B' },
    { value: 'high', label: 'High', color: '#EF4444' },
];

export default function AddTaskModal({ visible, onClose, onSave, selectedDate, editTask }: AddTaskModalProps) {
    const [title, setTitle] = useState(editTask?.title || '');
    const [description, setDescription] = useState(editTask?.description || '');
    const [category, setCategory] = useState<'work' | 'personal' | 'study' | 'other'>(
        editTask?.category || 'personal'
    );
    const [priority, setPriority] = useState<'low' | 'medium' | 'high'>(editTask?.priority || 'medium');
    const [startTime, setStartTime] = useState<Date | null>(
        editTask?.start_time ? new Date(`2000-01-01T${editTask.start_time}`) : null
    );
    const [endTime, setEndTime] = useState<Date | null>(
        editTask?.end_time ? new Date(`2000-01-01T${editTask.end_time}`) : null
    );
    const [showStartPicker, setShowStartPicker] = useState(false);
    const [showEndPicker, setShowEndPicker] = useState(false);

    const selectedCategory = CATEGORIES.find((c) => c.value === category);
    const selectedPriority = PRIORITIES.find((p) => p.value === priority);

    const handleSave = () => {
        if (!title.trim()) {
            Alert.alert('Error', 'Please enter a task title');
            return;
        }

        const taskData: TaskData = {
            id: editTask?.id,
            title: title.trim(),
            description: description.trim(),
            task_date: selectedDate.toISOString().split('T')[0],
            start_time: startTime ? startTime.toTimeString().split(' ')[0] : null,
            end_time: endTime ? endTime.toTimeString().split(' ')[0] : null,
            category,
            priority,
            color: selectedCategory?.color || '#2563EB',
        };

        onSave(taskData);
        handleClose();
    };

    const handleClose = () => {
        setTitle('');
        setDescription('');
        setCategory('personal');
        setPriority('medium');
        setStartTime(null);
        setEndTime(null);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>{editTask ? 'Edit Task' : 'Add Task'}</Text>
                        <TouchableOpacity onPress={handleClose}>
                            <Ionicons name="close" size={24} color="#111" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        {/* Title */}
                        <View style={styles.field}>
                            <Text style={styles.label}>Title *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter task title"
                                value={title}
                                onChangeText={setTitle}
                                placeholderTextColor="#9CA3AF"
                            />
                        </View>

                        {/* Description */}
                        <View style={styles.field}>
                            <Text style={styles.label}>Description</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                placeholder="Add details..."
                                value={description}
                                onChangeText={setDescription}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                                placeholderTextColor="#9CA3AF"
                            />
                        </View>

                        {/* Date */}
                        <View style={styles.field}>
                            <Text style={styles.label}>Date</Text>
                            <View style={styles.dateDisplay}>
                                <Ionicons name="calendar-outline" size={20} color="#666" />
                                <Text style={styles.dateText}>{selectedDate.toLocaleDateString()}</Text>
                            </View>
                        </View>

                        {/* Time */}
                        <View style={styles.timeRow}>
                            <View style={[styles.field, { flex: 1 }]}>
                                <Text style={styles.label}>Start Time</Text>
                                <TouchableOpacity
                                    style={styles.timeButton}
                                    onPress={() => setShowStartPicker(true)}
                                >
                                    <Ionicons name="time-outline" size={20} color="#666" />
                                    <Text style={styles.timeText}>
                                        {startTime ? startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Set time'}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <View style={[styles.field, { flex: 1 }]}>
                                <Text style={styles.label}>End Time</Text>
                                <TouchableOpacity
                                    style={styles.timeButton}
                                    onPress={() => setShowEndPicker(true)}
                                >
                                    <Ionicons name="time-outline" size={20} color="#666" />
                                    <Text style={styles.timeText}>
                                        {endTime ? endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Set time'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Category */}
                        <View style={styles.field}>
                            <Text style={styles.label}>Category</Text>
                            <View style={styles.optionsRow}>
                                {CATEGORIES.map((cat) => (
                                    <TouchableOpacity
                                        key={cat.value}
                                        style={[
                                            styles.optionChip,
                                            category === cat.value && {
                                                backgroundColor: cat.color,
                                                borderColor: cat.color,
                                            },
                                        ]}
                                        onPress={() => setCategory(cat.value as any)}
                                    >
                                        <Ionicons
                                            name={cat.icon as any}
                                            size={16}
                                            color={category === cat.value ? '#fff' : '#666'}
                                        />
                                        <Text
                                            style={[
                                                styles.optionText,
                                                category === cat.value && styles.optionTextActive,
                                            ]}
                                        >
                                            {cat.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Priority */}
                        <View style={styles.field}>
                            <Text style={styles.label}>Priority</Text>
                            <View style={styles.optionsRow}>
                                {PRIORITIES.map((pri) => (
                                    <TouchableOpacity
                                        key={pri.value}
                                        style={[
                                            styles.optionChip,
                                            priority === pri.value && {
                                                backgroundColor: pri.color,
                                                borderColor: pri.color,
                                            },
                                        ]}
                                        onPress={() => setPriority(pri.value as any)}
                                    >
                                        <Text
                                            style={[
                                                styles.optionText,
                                                priority === pri.value && styles.optionTextActive,
                                            ]}
                                        >
                                            {pri.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    {/* Actions */}
                    <View style={styles.actions}>
                        <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveText}>{editTask ? 'Update' : 'Save'}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Time Pickers */}
                    {showStartPicker && (
                        <DateTimePicker
                            value={startTime || new Date()}
                            mode="time"
                            is24Hour={false}
                            onChange={(event, date) => {
                                setShowStartPicker(Platform.OS === 'ios');
                                if (date) setStartTime(date);
                            }}
                        />
                    )}
                    {showEndPicker && (
                        <DateTimePicker
                            value={endTime || new Date()}
                            mode="time"
                            is24Hour={false}
                            onChange={(event, date) => {
                                setShowEndPicker(Platform.OS === 'ios');
                                if (date) setEndTime(date);
                            }}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        maxHeight: '90%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111',
    },
    content: {
        padding: Spacing.m,
    },
    field: {
        marginBottom: Spacing.m,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
        marginBottom: Spacing.s,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
        padding: Spacing.m,
        fontSize: 16,
        color: '#111',
    },
    textArea: {
        height: 100,
    },
    dateDisplay: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
        padding: Spacing.m,
        backgroundColor: '#F9FAFB',
        borderRadius: BorderRadius.m,
    },
    dateText: {
        fontSize: 16,
        color: '#111',
    },
    timeRow: {
        flexDirection: 'row',
        gap: Spacing.m,
    },
    timeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
        padding: Spacing.m,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
    },
    timeText: {
        fontSize: 14,
        color: '#111',
    },
    optionsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.s,
    },
    optionChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: BorderRadius.round,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#F9FAFB',
    },
    optionText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#666',
    },
    optionTextActive: {
        color: '#fff',
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        gap: Spacing.m,
        padding: Spacing.m,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    cancelButton: {
        flex: 1,
        padding: Spacing.m,
        borderRadius: BorderRadius.m,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
    },
    saveButton: {
        flex: 1,
        padding: Spacing.m,
        borderRadius: BorderRadius.m,
        backgroundColor: '#2563EB',
        alignItems: 'center',
    },
    saveText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
