import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, supabaseUrl } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'txt', 'py', 'java', 'sql', 'md', 'js', 'ts', 'jsx', 'tsx', 'cpp', 'c', 'h'];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export default function UploadNoteScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [noteType, setNoteType] = useState<'document' | 'video' | 'code'>('document');
    const [selectedFile, setSelectedFile] = useState<any>(null);
    const [videoUrl, setVideoUrl] = useState('');
    const [selectedCourse, setSelectedCourse] = useState<string>('');
    const [tags, setTags] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*',
                copyToCacheDirectory: true,
            });

            if (result.canceled) return;

            const file = result.assets[0];
            const fileExtension = file.name.split('.').pop()?.toLowerCase();

            if (!fileExtension || !ALLOWED_EXTENSIONS.includes(fileExtension)) {
                Alert.alert('Invalid File Type', `Allowed types: ${ALLOWED_EXTENSIONS.join(', ')}`);
                return;
            }

            if (file.size && file.size > MAX_FILE_SIZE) {
                Alert.alert('File Too Large', 'Maximum file size is 50MB');
                return;
            }

            setSelectedFile(file);

            if (['py', 'java', 'sql', 'js', 'ts', 'jsx', 'tsx', 'cpp', 'c', 'h'].includes(fileExtension)) {
                setNoteType('code');
            } else {
                setNoteType('document');
            }

            if (!title) {
                setTitle(file.name.replace(/\.[^/.]+$/, ''));
            }
        } catch (error) {
            console.error('Error picking document:', error);
            Alert.alert('Error', 'Failed to pick document');
        }
    };

    const uploadFile = async (file: any): Promise<string | null> => {
        try {
            const fileExtension = file.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
            const filePath = `${user?.id}/${fileName}`;

            const formData = new FormData();
            formData.append('file', {
                uri: file.uri,
                name: file.name,
                type: file.mimeType || 'application/octet-stream',
            } as any);

            const { data: { session } } = await supabase.auth.getSession();

            if (!session) {
                throw new Error('No active session');
            }

            const response = await fetch(
                `${supabaseUrl}/storage/v1/object/study-notes/${filePath}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                    },
                    body: formData,
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Upload error:', errorText);

                if (errorText.includes('row-level security') || errorText.includes('Unauthorized')) {
                    throw new Error('Storage permissions not configured. Please run setup_storage_policies.sql in Supabase.');
                }

                throw new Error(`Upload failed: ${errorText}`);
            }

            const { data: { publicUrl } } = supabase.storage
                .from('study-notes')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error: any) {
            console.error('Error uploading file:', error);
            Alert.alert('Upload Error', error.message);
            return null;
        }
    };

    const handleSubmit = async () => {
        if (!title.trim()) {
            Alert.alert('Missing Title', 'Please enter a title');
            return;
        }

        if (noteType === 'video' && !videoUrl.trim()) {
            Alert.alert('Missing Video URL', 'Please enter a video URL');
            return;
        }

        if (noteType !== 'video' && !selectedFile) {
            Alert.alert('Missing File', 'Please select a file');
            return;
        }

        if (!user) {
            Alert.alert('Not Authenticated', 'Please log in');
            return;
        }

        setUploading(true);
        setUploadProgress(0);

        try {
            let fileUrl = null;
            let fileName = null;
            let fileSize = null;
            let fileExtension = null;

            if (noteType !== 'video' && selectedFile) {
                setUploadProgress(30);
                fileUrl = await uploadFile(selectedFile);

                if (!fileUrl) {
                    throw new Error('Failed to upload file');
                }

                fileName = selectedFile.name;
                fileSize = selectedFile.size;
                fileExtension = selectedFile.name.split('.').pop();
                setUploadProgress(60);
            }

            const tagsArray = tags.split(',').map(t => t.trim()).filter(t => t);

            const { error } = await supabase
                .from('study_notes')
                .insert({
                    user_id: user.id,
                    title: title.trim(),
                    description: description.trim() || null,
                    type: noteType,
                    file_url: fileUrl,
                    video_url: noteType === 'video' ? videoUrl.trim() : null,
                    file_name: fileName,
                    file_size: fileSize,
                    file_extension: fileExtension,
                    course_id: selectedCourse || null,
                    tags: tagsArray.length > 0 ? tagsArray : null,
                });

            if (error) throw error;

            setUploadProgress(100);

            Alert.alert(
                'Success!',
                'Note uploaded successfully',
                [
                    { text: 'View Notes', onPress: () => router.push('/notes') },
                    {
                        text: 'Upload Another',
                        onPress: () => {
                            setTitle('');
                            setDescription('');
                            setSelectedFile(null);
                            setVideoUrl('');
                            setTags('');
                            setUploadProgress(0);
                        },
                    },
                ]
            );
        } catch (error: any) {
            console.error('Error:', error);
            Alert.alert('Upload Failed', error.message || 'Failed to upload note');
        } finally {
            setUploading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Upload Note</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    <Card style={styles.card}>
                        <Text style={styles.label}>Note Type</Text>
                        <View style={styles.typeSelector}>
                            <TouchableOpacity
                                style={[styles.typeButton, noteType === 'document' && styles.typeButtonActive]}
                                onPress={() => setNoteType('document')}
                            >
                                <Ionicons name="document-text" size={24} color={noteType === 'document' ? '#2563EB' : '#666'} />
                                <Text style={[styles.typeText, noteType === 'document' && styles.typeTextActive]}>Document</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.typeButton, noteType === 'code' && styles.typeButtonActive]}
                                onPress={() => setNoteType('code')}
                            >
                                <Ionicons name="code-slash" size={24} color={noteType === 'code' ? '#2563EB' : '#666'} />
                                <Text style={[styles.typeText, noteType === 'code' && styles.typeTextActive]}>Code</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.typeButton, noteType === 'video' && styles.typeButtonActive]}
                                onPress={() => setNoteType('video')}
                            >
                                <Ionicons name="videocam" size={24} color={noteType === 'video' ? '#2563EB' : '#666'} />
                                <Text style={[styles.typeText, noteType === 'video' && styles.typeTextActive]}>Video</Text>
                            </TouchableOpacity>
                        </View>
                    </Card>

                    <Card style={styles.card}>
                        <Text style={styles.label}>Title *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter note title"
                            value={title}
                            onChangeText={setTitle}
                            placeholderTextColor="#9CA3AF"
                        />
                    </Card>

                    <Card style={styles.card}>
                        <Text style={styles.label}>Description (Optional)</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Add a description..."
                            value={description}
                            onChangeText={setDescription}
                            multiline
                            numberOfLines={4}
                            placeholderTextColor="#9CA3AF"
                        />
                    </Card>

                    {noteType === 'video' ? (
                        <Card style={styles.card}>
                            <Text style={styles.label}>Video URL *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="https://youtube.com/watch?v=..."
                                value={videoUrl}
                                onChangeText={setVideoUrl}
                                placeholderTextColor="#9CA3AF"
                                autoCapitalize="none"
                                keyboardType="url"
                            />
                            <Text style={styles.hint}>YouTube, Google Drive, Vimeo, etc.</Text>
                        </Card>
                    ) : (
                        <Card style={styles.card}>
                            <Text style={styles.label}>File *</Text>
                            {selectedFile ? (
                                <View style={styles.filePreview}>
                                    <Ionicons name="document" size={40} color="#2563EB" />
                                    <View style={styles.fileInfo}>
                                        <Text style={styles.fileName}>{selectedFile.name}</Text>
                                        <Text style={styles.fileSize}>
                                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                                        </Text>
                                    </View>
                                    <TouchableOpacity onPress={() => setSelectedFile(null)}>
                                        <Ionicons name="close-circle" size={24} color="#EF4444" />
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity style={styles.uploadButton} onPress={pickDocument}>
                                    <Ionicons name="cloud-upload-outline" size={32} color="#2563EB" />
                                    <Text style={styles.uploadText}>Choose File</Text>
                                    <Text style={styles.hint}>PDF, Word, Code files (Max 50MB)</Text>
                                </TouchableOpacity>
                            )}
                        </Card>
                    )}

                    <Card style={styles.card}>
                        <Text style={styles.label}>Related Course (Optional)</Text>
                        <View style={styles.pickerContainer}>
                            <TouchableOpacity
                                style={styles.picker}
                                onPress={() => {
                                    Alert.alert(
                                        'Select Course',
                                        '',
                                        [
                                            { text: 'None', onPress: () => setSelectedCourse('') },
                                            ...COURSES.map(course => ({
                                                text: course.title,
                                                onPress: () => setSelectedCourse(course.id),
                                            })),
                                        ]
                                    );
                                }}
                            >
                                <Text style={selectedCourse ? styles.pickerText : styles.pickerPlaceholder}>
                                    {selectedCourse ? COURSES.find(c => c.id === selectedCourse)?.title : 'Select a course'}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color="#666" />
                            </TouchableOpacity>
                        </View>
                    </Card>

                    <Card style={styles.card}>
                        <Text style={styles.label}>Tags (Optional)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="react, javascript (comma separated)"
                            value={tags}
                            onChangeText={setTags}
                            placeholderTextColor="#9CA3AF"
                            autoCapitalize="none"
                        />
                    </Card>

                    {uploading && (
                        <Card style={styles.card}>
                            <Text style={styles.label}>Uploading... {uploadProgress}%</Text>
                            <View style={styles.progressBar}>
                                <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
                            </View>
                        </Card>
                    )}

                    <Button
                        title={uploading ? 'Uploading...' : 'Upload Note'}
                        onPress={handleSubmit}
                        disabled={uploading}
                        size="large"
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    content: { padding: Spacing.m },
    card: { padding: Spacing.m, marginBottom: Spacing.m },
    label: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: Spacing.s },
    input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: Spacing.m, fontSize: 16, color: '#111' },
    textArea: { height: 100, textAlignVertical: 'top' },
    typeSelector: { flexDirection: 'row', gap: Spacing.m },
    typeButton: { flex: 1, alignItems: 'center', padding: Spacing.m, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8 },
    typeButtonActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
    typeText: { fontSize: 12, color: '#666', marginTop: 4 },
    typeTextActive: { color: '#2563EB', fontWeight: '600' },
    uploadButton: { alignItems: 'center', padding: Spacing.xl, borderWidth: 2, borderColor: '#E5E7EB', borderRadius: 8, borderStyle: 'dashed' },
    uploadText: { fontSize: 16, fontWeight: '600', color: '#2563EB', marginTop: Spacing.s },
    hint: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
    filePreview: { flexDirection: 'row', alignItems: 'center', padding: Spacing.m, backgroundColor: '#F9FAFB', borderRadius: 8, gap: Spacing.m },
    fileInfo: { flex: 1 },
    fileName: { fontSize: 14, fontWeight: '600', color: '#111' },
    fileSize: { fontSize: 12, color: '#666', marginTop: 2 },
    pickerContainer: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8 },
    picker: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.m },
    pickerText: { fontSize: 16, color: '#111' },
    pickerPlaceholder: { fontSize: 16, color: '#9CA3AF' },
    progressBar: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#2563EB' },
});
