import { Spacing } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SUBJECTS = ['Math', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'General'];

export default function AskQuestionScreen() {
    const router = useRouter();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!title.trim() || !body.trim() || !selectedSubject) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }

        try {
            setIsSubmitting(true);

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert('Error', 'You must be logged in to ask a question');
                return;
            }

            const { error } = await supabase
                .from('questions')
                .insert({
                    user_id: user.id,
                    title: title.trim(),
                    body: body.trim(),
                    tags: [selectedSubject],
                });

            if (error) throw error;

            Alert.alert('Success', 'Question posted successfully!', [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to post question');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="close" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Ask a Question</Text>
                <TouchableOpacity onPress={handleSubmit}>
                    <Text style={[styles.postButton, isSubmitting && { opacity: 0.5 }]}>
                        {isSubmitting ? 'Posting...' : 'Post'}
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Title</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="What's your question?"
                        value={title}
                        onChangeText={setTitle}
                        maxLength={100}
                    />
                    <Text style={styles.hint}>{title.length}/100</Text>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Subject</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
                        {SUBJECTS.map((subject) => (
                            <TouchableOpacity
                                key={subject}
                                style={[
                                    styles.subjectChip,
                                    selectedSubject === subject && styles.subjectChipActive
                                ]}
                                onPress={() => setSelectedSubject(subject)}
                            >
                                <Text style={[
                                    styles.subjectText,
                                    selectedSubject === subject && styles.subjectTextActive
                                ]}>
                                    {subject}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Description</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Describe your question in detail..."
                        value={body}
                        onChangeText={setBody}
                        multiline
                        textAlignVertical="top"
                    />
                </View>

                <View style={styles.tipsContainer}>
                    <Ionicons name="information-circle-outline" size={20} color="#2563EB" />
                    <Text style={styles.tipsText}>
                        Tips: Be specific, provide context, and check if a similar question has already been asked.
                    </Text>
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
    postButton: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2563EB',
    },
    content: {
        padding: Spacing.m,
    },
    formGroup: {
        marginBottom: Spacing.l,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
        color: '#111',
    },
    textArea: {
        height: 200,
        paddingTop: 12,
    },
    hint: {
        fontSize: 12,
        color: '#666',
        textAlign: 'right',
        marginTop: 4,
    },
    subjectScroll: {
        flexDirection: 'row',
    },
    subjectChip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        marginRight: 8,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    subjectChipActive: {
        backgroundColor: '#EFF6FF',
        borderColor: '#2563EB',
    },
    subjectText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    subjectTextActive: {
        color: '#2563EB',
        fontWeight: '600',
    },
    tipsContainer: {
        flexDirection: 'row',
        backgroundColor: '#EFF6FF',
        padding: Spacing.m,
        borderRadius: 12,
        gap: 8,
    },
    tipsText: {
        flex: 1,
        fontSize: 14,
        color: '#1E40AF',
        lineHeight: 20,
    },
});
