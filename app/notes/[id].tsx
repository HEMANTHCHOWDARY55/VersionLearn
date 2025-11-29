import MentorBadge from '@/components/MentorBadge';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NoteDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const [note, setNote] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [liked, setLiked] = useState(false);
    const [likeCount, setLikeCount] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editDescription, setEditDescription] = useState('');

    useFocusEffect(
        useCallback(() => {
            fetchNoteDetails();
        }, [id])
    );

    const fetchNoteDetails = async () => {
        try {
            setLoading(true);

            const { data: noteData, error: noteError } = await supabase
                .from('study_notes')
                .select('*, profiles:user_id(full_name, avatar_url, is_mentor, grade)')
                .eq('id', id)
                .single();

            if (noteError) throw noteError;
            setNote(noteData);
            setEditTitle(noteData.title);
            setEditDescription(noteData.description || '');

            const { count } = await supabase
                .from('note_likes')
                .select('*', { count: 'exact', head: true })
                .eq('note_id', id);

            setLikeCount(count || 0);

            if (user) {
                const { data: likeData } = await supabase
                    .from('note_likes')
                    .select('id')
                    .eq('note_id', id)
                    .eq('user_id', user.id)
                    .single();

                setLiked(!!likeData);
            }
        } catch (error) {
            console.error('Error fetching note details:', error);
            Alert.alert('Error', 'Failed to load note details');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!editTitle.trim()) {
            Alert.alert('Error', 'Title cannot be empty');
            return;
        }

        try {
            setLoading(true);
            const { error } = await supabase
                .from('study_notes')
                .update({
                    title: editTitle.trim(),
                    description: editDescription.trim(),
                    updated_at: new Date().toISOString(),
                })
                .eq('id', id);

            if (error) throw error;

            setNote({ ...note, title: editTitle.trim(), description: editDescription.trim() });
            setIsEditing(false);
            Alert.alert('Success', 'Note updated successfully');
        } catch (error) {
            console.error('Error updating note:', error);
            Alert.alert('Error', 'Failed to update note');
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async () => {
        if (!user) {
            Alert.alert('Login Required', 'Please log in to like notes');
            return;
        }

        try {
            if (liked) {
                await supabase
                    .from('note_likes')
                    .delete()
                    .eq('note_id', id)
                    .eq('user_id', user.id);

                setLiked(false);
                setLikeCount(prev => prev - 1);
            } else {
                await supabase
                    .from('note_likes')
                    .insert({ note_id: id, user_id: user.id });

                setLiked(true);
                setLikeCount(prev => prev + 1);
            }
        } catch (error) {
            console.error('Error toggling like:', error);
        }
    };

    const handleCancel = () => {
        setEditTitle(note.title);
        setEditDescription(note.description || '');
        setIsEditing(false);
    };

    const handleDownload = async () => {
        if (!note) return;

        if (note.type === 'video') {
            if (note.video_url) {
                await Linking.openURL(note.video_url);

                // Increment view count for videos
                await supabase
                    .from('study_notes')
                    .update({ downloads: (note.downloads || 0) + 1 })
                    .eq('id', id);
            }
        } else {
            if (note.file_url) {
                await Linking.openURL(note.file_url);

                // Increment download count
                await supabase
                    .from('study_notes')
                    .update({ downloads: (note.downloads || 0) + 1 })
                    .eq('id', id);
            }
        }
    };

    const handleShare = async () => {
        if (!note) return;

        try {
            await Share.share({
                message: `Check out this note: ${note.title}\n\n${note.description || ''}`,
                title: note.title,
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const handleDelete = () => {
        if (!note || note.user_id !== user?.id) return;

        Alert.alert(
            'Delete Note',
            'Are you sure you want to delete this note? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            if (note.file_url) {
                                const filePath = note.file_url.split('/study-notes/')[1];
                                if (filePath) {
                                    await supabase.storage
                                        .from('study-notes')
                                        .remove([filePath]);
                                }
                            }

                            await supabase
                                .from('study_notes')
                                .delete()
                                .eq('id', id);

                            Alert.alert('Success', 'Note deleted successfully');
                            router.back();
                        } catch (error) {
                            console.error('Error deleting note:', error);
                            Alert.alert('Error', 'Failed to delete note');
                        }
                    },
                },
            ]
        );
    };

    const getFileIcon = () => {
        if (!note) return 'document-outline';
        if (note.type === 'video') return 'videocam';
        if (note.type === 'code') return 'code-slash';

        const ext = note.file_extension?.toLowerCase();
        if (ext === 'pdf') return 'document-text';
        if (['doc', 'docx'].includes(ext || '')) return 'document';
        return 'document-outline';
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Note Details</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    if (!note) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Note Details</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Note not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const relatedCourse = note.course_id ? COURSES.find(c => c.id === note.course_id) : null;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Note Details</Text>
                <View style={styles.headerActions}>
                    {isEditing ? (
                        <TouchableOpacity onPress={handleSave} style={{ marginRight: 16 }}>
                            <Text style={{ color: '#2563EB', fontWeight: '600' }}>Save</Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={handleShare} style={{ marginRight: 16 }}>
                            <Ionicons name="share-outline" size={24} color="#111" />
                        </TouchableOpacity>
                    )}

                    {note.user_id === user?.id && (
                        <>
                            {!isEditing && (
                                <TouchableOpacity onPress={() => setIsEditing(true)} style={{ marginRight: 16 }}>
                                    <Ionicons name="create-outline" size={24} color="#111" />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity onPress={isEditing ? handleCancel : handleDelete}>
                                <Ionicons name={isEditing ? "close" : "trash-outline"} size={24} color="#EF4444" />
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name={getFileIcon()} size={64} color="#2563EB" />
                </View>

                {isEditing ? (
                    <TextInput
                        style={styles.titleInput}
                        value={editTitle}
                        onChangeText={setEditTitle}
                        placeholder="Note Title"
                        multiline
                    />
                ) : (
                    <Text style={styles.title}>{note.title}</Text>
                )}



                <TouchableOpacity
                    style={styles.authorContainer}
                    onPress={() => router.push(`/profile/${note.user_id}` as any)}
                >
                    <Image
                        source={{ uri: note.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                        style={styles.avatar}
                    />
                    <View>
                        <View style={styles.nameRow}>
                            <Text style={styles.userName}>{note.profiles?.full_name || 'Anonymous'}</Text>
                            {note.profiles?.is_mentor && <MentorBadge size="small" />}
                        </View>
                        <Text style={styles.userGrade}>{note.profiles?.grade}</Text>
                    </View>
                </TouchableOpacity>

                <View style={styles.metaContainer}>
                    <View style={styles.metaItem}>
                        <Ionicons name="file-tray-outline" size={16} color="#666" />
                        <Text style={styles.metaText}>{note.type.charAt(0).toUpperCase() + note.type.slice(1)}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Ionicons name="calendar-outline" size={16} color="#666" />
                        <Text style={styles.metaText}>{new Date(note.created_at).toLocaleDateString()}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Ionicons name={note.type === 'video' ? 'eye-outline' : 'download-outline'} size={16} color="#666" />
                        <Text style={styles.metaText}>
                            {note.downloads || 0} {note.type === 'video' ? 'views' : 'downloads'}
                        </Text>
                    </View>
                </View>

                {(note.description || isEditing) && (
                    <Card style={styles.card}>
                        <Text style={styles.sectionTitle}>Description</Text>
                        {isEditing ? (
                            <TextInput
                                style={styles.descriptionInput}
                                value={editDescription}
                                onChangeText={setEditDescription}
                                placeholder="Add a description..."
                                multiline
                                textAlignVertical="top"
                            />
                        ) : (
                            <Text style={styles.description}>{note.description}</Text>
                        )}
                    </Card>
                )}

                {note.type !== 'video' && (
                    <Card style={styles.card}>
                        <Text style={styles.sectionTitle}>File Information</Text>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>File Name:</Text>
                            <Text style={styles.infoValue}>{note.file_name}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Type:</Text>
                            <Text style={styles.infoValue}>{note.file_extension?.toUpperCase()}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Size:</Text>
                            <Text style={styles.infoValue}>
                                {note.file_size ? `${(note.file_size / 1024 / 1024).toFixed(2)} MB` : 'N/A'}
                            </Text>
                        </View>
                    </Card>
                )}

                {note.type === 'video' && note.video_url && (
                    <Card style={styles.card}>
                        <Text style={styles.sectionTitle}>Video URL</Text>
                        <Text style={styles.videoUrl} numberOfLines={2}>{note.video_url}</Text>
                    </Card>
                )}

                {relatedCourse && (
                    <Card style={styles.card}>
                        <Text style={styles.sectionTitle}>Related Course</Text>
                        <TouchableOpacity
                            style={styles.courseLink}
                            onPress={() => router.push(`/path/${relatedCourse.id}`)}
                        >
                            <Text style={styles.courseName}>{relatedCourse.title}</Text>
                            <Ionicons name="chevron-forward" size={20} color="#2563EB" />
                        </TouchableOpacity>
                    </Card>
                )}

                {note.tags && note.tags.length > 0 && (
                    <Card style={styles.card}>
                        <Text style={styles.sectionTitle}>Tags</Text>
                        <View style={styles.tagsContainer}>
                            {note.tags.map((tag: string, index: number) => (
                                <View key={index} style={styles.tag}>
                                    <Text style={styles.tagText}>{tag}</Text>
                                </View>
                            ))}
                        </View>
                    </Card>
                )}

                <View style={styles.actionsContainer}>
                    <TouchableOpacity style={styles.likeButton} onPress={handleLike}>
                        <Ionicons
                            name={liked ? 'heart' : 'heart-outline'}
                            size={24}
                            color={liked ? '#EF4444' : '#666'}
                        />
                        <Text style={styles.likeText}>{likeCount}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                        <Ionicons
                            name={note.type === 'video' ? 'play-circle' : 'download'}
                            size={20}
                            color="#FFFFFF"
                        />
                        <Text style={styles.downloadButtonText}>
                            {note.type === 'video' ? 'Watch Video' : 'Download File'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    headerActions: { flexDirection: 'row', alignItems: 'center' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: 16, color: '#666' },
    content: { padding: Spacing.m },
    iconContainer: { alignSelf: 'center', width: 120, height: 120, borderRadius: 60, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.m },
    title: { fontSize: 24, fontWeight: 'bold', color: '#111', textAlign: 'center', marginBottom: Spacing.m },
    metaContainer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: Spacing.m, marginBottom: Spacing.l },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaText: { fontSize: 14, color: '#666' },
    card: { padding: Spacing.m, marginBottom: Spacing.m },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: Spacing.s },
    description: { fontSize: 14, color: '#666', lineHeight: 22 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    infoLabel: { fontSize: 14, color: '#666' },
    infoValue: { fontSize: 14, fontWeight: '600', color: '#111' },
    videoUrl: { fontSize: 14, color: '#2563EB' },
    courseLink: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.m, backgroundColor: '#F9FAFB', borderRadius: 8 },
    courseName: { fontSize: 14, fontWeight: '600', color: '#111', flex: 1 },
    tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tag: { backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    tagText: { fontSize: 12, color: '#2563EB', fontWeight: '600' },
    actionsContainer: { flexDirection: 'row', gap: Spacing.m, marginTop: Spacing.m },
    likeButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: Spacing.m, paddingVertical: Spacing.m, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB' },
    likeText: { fontSize: 16, fontWeight: '600', color: '#111' },
    downloadButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#2563EB', paddingVertical: Spacing.m, borderRadius: 12 },
    downloadButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
    titleInput: { fontSize: 24, fontWeight: 'bold', color: '#111', textAlign: 'center', marginBottom: Spacing.m, borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingBottom: 8 },
    descriptionInput: { fontSize: 14, color: '#111', lineHeight: 22, minHeight: 100, textAlignVertical: 'top' },
    authorContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.s, marginBottom: Spacing.m },
    avatar: { width: 40, height: 40, borderRadius: 20 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    userName: { fontSize: 16, fontWeight: '600', color: '#111' },
    userGrade: { fontSize: 12, color: '#666' },
});
