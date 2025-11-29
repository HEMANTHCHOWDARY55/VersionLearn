import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, supabaseUrl } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AssignmentDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const [assignment, setAssignment] = useState<any>(null);
    const [submission, setSubmission] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submissionText, setSubmissionText] = useState('');
    const [selectedFile, setSelectedFile] = useState<any>(null);

    useFocusEffect(
        useCallback(() => {
            fetchAssignmentDetails();
        }, [id])
    );

    const fetchAssignmentDetails = async () => {
        if (!user) return;

        try {
            setLoading(true);

            // Fetch assignment details
            const { data: assignmentData, error: assignmentError } = await supabase
                .from('assignments')
                .select('*, learning_paths(title, difficulty)')
                .eq('id', id)
                .single();

            if (assignmentError) throw assignmentError;

            setAssignment(assignmentData);

            // Fetch user's submission if exists
            const { data: submissionData, error: submissionError } = await supabase
                .from('assignment_submissions')
                .select('*')
                .eq('assignment_id', id)
                .eq('user_id', user.id)
                .maybeSingle();

            if (submissionError && submissionError.code !== 'PGRST116') {
                throw submissionError;
            }

            if (submissionData) {
                setSubmission(submissionData);
                setSubmissionText(submissionData.submission_text || '');
            }
        } catch (error) {
            console.error('Error fetching assignment:', error);
            Alert.alert('Error', 'Failed to load assignment details');
        } finally {
            setLoading(false);
        }
    };

    const handlePickFile = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/*'],
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setSelectedFile(result.assets[0]);
            }
        } catch (error) {
            console.error('Error picking file:', error);
            Alert.alert('Error', 'Failed to pick file');
        }
    };

    const uploadFile = async (file: any): Promise<string | null> => {
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${user!.id}/${Date.now()}.${fileExt}`;

            // Create FormData for file upload
            const formData = new FormData();
            formData.append('file', {
                uri: file.uri,
                name: file.name,
                type: file.mimeType || 'application/octet-stream',
            } as any);

            // Upload to Supabase storage
            const response = await fetch(
                `${supabaseUrl}/storage/v1/object/assignment-files/${fileName}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
                    },
                    body: formData,
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Upload error:', errorText);
                throw new Error('File upload failed');
            }

            return fileName;
        } catch (error) {
            console.error('Error uploading file:', error);
            return null;
        }
    };

    const handleSubmit = async () => {
        if (!submissionText.trim() && !selectedFile) {
            Alert.alert('Error', 'Please provide either text or attach a file');
            return;
        }

        try {
            setSubmitting(true);

            let attachmentUrl = null;

            // Upload file if selected
            if (selectedFile) {
                const fileName = await uploadFile(selectedFile);
                if (fileName) {
                    attachmentUrl = fileName;
                } else {
                    throw new Error('File upload failed');
                }
            }

            // Create or update submission
            const submissionData = {
                assignment_id: id,
                user_id: user!.id,
                submission_text: submissionText.trim() || null,
                attachment_url: attachmentUrl,
                status: 'submitted',
                submitted_at: new Date().toISOString(),
            };

            const { error } = submission
                ? await supabase
                    .from('assignment_submissions')
                    .update(submissionData)
                    .eq('id', submission.id)
                : await supabase
                    .from('assignment_submissions')
                    .insert(submissionData);

            if (error) throw error;

            Alert.alert('Success', 'Assignment submitted successfully!', [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error: any) {
            console.error('Error submitting assignment:', error);
            Alert.alert('Error', error.message || 'Failed to submit assignment');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDownloadAttachment = async (url: string) => {
        try {
            const publicUrl = `${supabaseUrl}/storage/v1/object/public/assignment-files/${url}`;
            await Linking.openURL(publicUrl);
        } catch (error) {
            console.error('Error opening attachment:', error);
            Alert.alert('Error', 'Failed to open attachment');
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    if (!assignment) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Assignment</Text>
                    <View style={{ width: 24 }} />
                </View>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Assignment not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const dueDate = new Date(assignment.due_date);
    const isOverdue = dueDate < new Date();
    const canSubmit = !submission || submission.status !== 'graded';

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Assignment Details</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Assignment Info */}
                <Card style={styles.infoCard}>
                    <Text style={styles.courseText}>{assignment.learning_paths?.title}</Text>
                    <Text style={styles.titleText}>{assignment.title}</Text>

                    <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                            <Ionicons name="calendar-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>
                                Due: {dueDate.toLocaleDateString()}
                            </Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="star-outline" size={16} color="#666" />
                            <Text style={styles.metaText}>{assignment.total_points} points</Text>
                        </View>
                    </View>

                    {isOverdue && !submission && (
                        <View style={styles.overdueWarning}>
                            <Ionicons name="warning" size={16} color="#EF4444" />
                            <Text style={styles.overdueText}>This assignment is overdue</Text>
                        </View>
                    )}
                </Card>

                {/* Description */}
                <Card style={styles.descriptionCard}>
                    <Text style={styles.sectionTitle}>Description</Text>
                    <Text style={styles.descriptionText}>{assignment.description}</Text>

                    {assignment.attachment_url && (
                        <TouchableOpacity
                            style={styles.attachmentButton}
                            onPress={() => handleDownloadAttachment(assignment.attachment_url)}
                        >
                            <Ionicons name="document-attach" size={20} color="#2563EB" />
                            <Text style={styles.attachmentText}>View Assignment File</Text>
                        </TouchableOpacity>
                    )}
                </Card>

                {/* Submission Status */}
                {submission && (
                    <Card style={styles.submissionCard}>
                        <View style={styles.submissionHeader}>
                            <Text style={styles.sectionTitle}>Your Submission</Text>
                            <View style={[
                                styles.statusBadge,
                                { backgroundColor: submission.status === 'graded' ? '#D1FAE5' : '#DBEAFE' }
                            ]}>
                                <Text style={[
                                    styles.statusText,
                                    { color: submission.status === 'graded' ? '#10B981' : '#3B82F6' }
                                ]}>
                                    {submission.status === 'graded' ? 'Graded' : 'Submitted'}
                                </Text>
                            </View>
                        </View>

                        {submission.submitted_at && (
                            <Text style={styles.submittedText}>
                                Submitted on {new Date(submission.submitted_at).toLocaleString()}
                            </Text>
                        )}

                        {submission.submission_text && (
                            <View style={styles.submissionContent}>
                                <Text style={styles.submissionLabel}>Text Submission:</Text>
                                <Text style={styles.submissionTextDisplay}>{submission.submission_text}</Text>
                            </View>
                        )}

                        {submission.attachment_url && (
                            <TouchableOpacity
                                style={styles.attachmentButton}
                                onPress={() => handleDownloadAttachment(submission.attachment_url)}
                            >
                                <Ionicons name="document" size={20} color="#2563EB" />
                                <Text style={styles.attachmentText}>View Submitted File</Text>
                            </TouchableOpacity>
                        )}

                        {submission.grade !== null && (
                            <View style={styles.gradeSection}>
                                <View style={styles.gradeHeader}>
                                    <Ionicons name="star" size={24} color="#F59E0B" />
                                    <Text style={styles.gradeText}>
                                        {submission.grade}/{assignment.total_points}
                                    </Text>
                                </View>
                                {submission.feedback && (
                                    <View style={styles.feedbackSection}>
                                        <Text style={styles.feedbackLabel}>Feedback:</Text>
                                        <Text style={styles.feedbackText}>{submission.feedback}</Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </Card>
                )}

                {/* Submission Form */}
                {canSubmit && (
                    <Card style={styles.formCard}>
                        <Text style={styles.sectionTitle}>
                            {submission ? 'Update Submission' : 'Submit Assignment'}
                        </Text>

                        <Text style={styles.inputLabel}>Written Response</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Type your answer here..."
                            value={submissionText}
                            onChangeText={setSubmissionText}
                            multiline
                            numberOfLines={6}
                            textAlignVertical="top"
                            placeholderTextColor="#9CA3AF"
                        />

                        <Text style={styles.inputLabel}>Attach File (Optional)</Text>
                        <TouchableOpacity style={styles.filePickerButton} onPress={handlePickFile}>
                            <Ionicons name="cloud-upload-outline" size={24} color="#2563EB" />
                            <Text style={styles.filePickerText}>
                                {selectedFile ? selectedFile.name : 'Choose File'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                                    <Text style={styles.submitButtonText}>Submit Assignment</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </Card>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', flex: 1, textAlign: 'center' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: 18, fontWeight: '600', color: '#666' },
    content: { padding: Spacing.m },
    infoCard: { padding: Spacing.m, marginBottom: Spacing.m },
    courseText: { fontSize: 12, color: '#666', marginBottom: 4 },
    titleText: { fontSize: 20, fontWeight: 'bold', color: '#111', marginBottom: Spacing.m },
    metaRow: { flexDirection: 'row', gap: Spacing.l },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontSize: 14, color: '#666' },
    overdueWarning: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing.m, padding: Spacing.s, backgroundColor: '#FEE2E2', borderRadius: BorderRadius.s },
    overdueText: { fontSize: 13, color: '#EF4444', fontWeight: '600' },
    descriptionCard: { padding: Spacing.m, marginBottom: Spacing.m },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: Spacing.s },
    descriptionText: { fontSize: 14, color: '#111', lineHeight: 22 },
    attachmentButton: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: Spacing.m, padding: Spacing.s, backgroundColor: '#EFF6FF', borderRadius: BorderRadius.s },
    attachmentText: { fontSize: 14, color: '#2563EB', fontWeight: '600' },
    submissionCard: { padding: Spacing.m, marginBottom: Spacing.m, backgroundColor: '#F9FAFB' },
    submissionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.s },
    statusBadge: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12 },
    statusText: { fontSize: 12, fontWeight: '600' },
    submittedText: { fontSize: 12, color: '#666', marginBottom: Spacing.m },
    submissionContent: { marginBottom: Spacing.m },
    submissionLabel: { fontSize: 13, fontWeight: '600', color: '#111', marginBottom: 4 },
    submissionTextDisplay: { fontSize: 14, color: '#111', lineHeight: 20, padding: Spacing.s, backgroundColor: '#FFFFFF', borderRadius: BorderRadius.s },
    gradeSection: { marginTop: Spacing.m, padding: Spacing.m, backgroundColor: '#FFFFFF', borderRadius: BorderRadius.m },
    gradeHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s, marginBottom: Spacing.s },
    gradeText: { fontSize: 24, fontWeight: 'bold', color: '#111' },
    feedbackSection: { marginTop: Spacing.s },
    feedbackLabel: { fontSize: 13, fontWeight: '600', color: '#111', marginBottom: 4 },
    feedbackText: { fontSize: 14, color: '#111', lineHeight: 20 },
    formCard: { padding: Spacing.m, marginBottom: Spacing.m },
    inputLabel: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: Spacing.s, marginTop: Spacing.m },
    textInput: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: BorderRadius.m, padding: Spacing.m, fontSize: 14, color: '#111', minHeight: 120 },
    filePickerButton: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s, padding: Spacing.m, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: BorderRadius.m, borderStyle: 'dashed' },
    filePickerText: { fontSize: 14, color: '#2563EB', fontWeight: '500' },
    submitButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.s, backgroundColor: '#2563EB', padding: Spacing.m, borderRadius: BorderRadius.m, marginTop: Spacing.l },
    submitButtonDisabled: { backgroundColor: '#9CA3AF' },
    submitButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
