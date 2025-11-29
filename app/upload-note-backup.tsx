import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type NoteType = 'all' | 'document' | 'video' | 'code';

export default function NotesLibraryScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [notes, setNotes] = useState<any[]>([]);
    const [filteredNotes, setFilteredNotes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filterType, setFilterType] = useState<NoteType>('all');
    const [searchQuery, setSearchQuery] = useState('');

    useFocusEffect(
        useCallback(() => {
            fetchNotes();
        }, [])
    );

    const fetchNotes = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('study_notes')
                .select(`
                    *,
                    profiles:user_id (
                        full_name,
                        avatar_url
                    ),
                    note_likes (count)
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            setNotes(data || []);
            applyFilters(data || [], filterType, searchQuery);
        } catch (error) {
            console.error('Error fetching notes:', error);
            Alert.alert('Error', 'Failed to load notes');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const applyFilters = (notesData: any[], type: NoteType, query: string) => {
        let filtered = notesData;

        // Filter by type
        if (type !== 'all') {
            filtered = filtered.filter(note => note.type === type);
        }

        // Filter by search query
        if (query.trim()) {
            const lowerQuery = query.toLowerCase();
            filtered = filtered.filter(note =>
                note.title.toLowerCase().includes(lowerQuery) ||
                note.description?.toLowerCase().includes(lowerQuery) ||
                note.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
            );
        }

        setFilteredNotes(filtered);
    };

    const handleFilterChange = (type: NoteType) => {
        setFilterType(type);
        applyFilters(notes, type, searchQuery);
    };

    const handleSearch = (query: string) => {
        setSearchQuery(query);
        applyFilters(notes, filterType, query);
    };

    const handleDownload = async (note: any) => {
        if (note.type === 'video') {
            // Open video URL
            if (note.video_url) {
                await Linking.openURL(note.video_url);
            }
        } else {
            // Download file
            if (note.file_url) {
                await Linking.openURL(note.file_url);

                // Increment download count
                await supabase
                    .from('study_notes')
                    .update({ downloads: (note.downloads || 0) + 1 })
                    .eq('id', note.id);
            }
        }
    };

    const getFileIcon = (note: any) => {
        if (note.type === 'video') return 'videocam';
        if (note.type === 'code') return 'code-slash';

        const ext = note.file_extension?.toLowerCase();
        if (ext === 'pdf') return 'document-text';
        if (['doc', 'docx'].includes(ext || '')) return 'document';
        return 'document-outline';
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchNotes();
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Study Notes</Text>
                    <TouchableOpacity onPress={() => router.push('/upload-note')}>
                        <Ionicons name="add-circle" size={28} color="#2563EB" />
                    </TouchableOpacity>
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Study Notes</Text>
                <TouchableOpacity onPress={() => router.push('/upload-note')}>
                    <Ionicons name="add-circle" size={28} color="#2563EB" />
                </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search notes..."
                    value={searchQuery}
                    onChangeText={handleSearch}
                    placeholderTextColor="#9CA3AF"
                />
            </View>

            {/* Filter Tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                <TouchableOpacity
                    style={[styles.filterTab, filterType === 'all' && styles.filterTabActive]}
                    onPress={() => handleFilterChange('all')}
                >
                    <Text style={[styles.filterText, filterType === 'all' && styles.filterTextActive]}>All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.filterTab, filterType === 'document' && styles.filterTabActive]}
                    onPress={() => handleFilterChange('document')}
                >
                    <Text style={[styles.filterText, filterType === 'document' && styles.filterTextActive]}>Documents</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.filterTab, filterType === 'code' && styles.filterTabActive]}
                    onPress={() => handleFilterChange('code')}
                >
                    <Text style={[styles.filterText, filterType === 'code' && styles.filterTextActive]}>Code</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.filterTab, filterType === 'video' && styles.filterTabActive]}
                    onPress={() => handleFilterChange('video')}
                >
                    <Text style={[styles.filterText, filterType === 'video' && styles.filterTextActive]}>Videos</Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Notes List */}
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {filteredNotes.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="folder-open-outline" size={64} color="#9CA3AF" />
                        <Text style={styles.emptyText}>No notes found</Text>
                        <Text style={styles.emptySubtext}>
                            {searchQuery ? 'Try a different search' : 'Upload your first note to get started'}
                        </Text>
                    </View>
                ) : (
                    filteredNotes.map((note) => (
                        <TouchableOpacity
                            key={note.id}
                            activeOpacity={0.8}
                            onPress={() => router.push(`/notes/${note.id}`)}
                        >
                            <Card style={styles.noteCard}>
                                <View style={styles.noteHeader}>
                                    <View style={styles.noteIcon}>
                                        <Ionicons name={getFileIcon(note)} size={32} color="#2563EB" />
                                    </View>
                                    <View style={styles.noteInfo}>
                                        <Text style={styles.noteTitle} numberOfLines={2}>{note.title}</Text>
                                        {note.description && (
                                            <Text style={styles.noteDescription} numberOfLines={2}>
                                                {note.description}
                                            </Text>
                                        )}
                                        <View style={styles.noteMeta}>
                                            <Text style={styles.metaText}>
                                                {note.profiles?.full_name || 'Anonymous'}
                                            </Text>
                                            <Text style={styles.metaDot}>•</Text>
                                            <Text style={styles.metaText}>
                                                {new Date(note.created_at).toLocaleDateString()}
                                            </Text>
                                        </View>
                                        {note.tags && note.tags.length > 0 && (
                                            <View style={styles.tagsContainer}>
                                                {note.tags.slice(0, 3).map((tag: string, index: number) => (
                                                    <View key={index} style={styles.tag}>
                                                        <Text style={styles.tagText}>{tag}</Text>
                                                    </View>
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                </View>
                                <View style={styles.noteActions}>
                                    <View style={styles.stat}>
                                        <Ionicons name="download-outline" size={16} color="#666" />
                                        <Text style={styles.statText}>{note.downloads || 0}</Text>
                                    </View>
                                    <TouchableOpacity
                                        style={styles.downloadButton}
                                        onPress={() => handleDownload(note)}
                                    >
                                        <Ionicons
                                            name={note.type === 'video' ? 'play-circle' : 'download'}
                                            size={20}
                                            color="#2563EB"
                                        />
                                        <Text style={styles.downloadText}>
                                            {note.type === 'video' ? 'Watch' : 'Download'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </Card>
                        </TouchableOpacity>
                    ))
                )}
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: Spacing.m,
        paddingHorizontal: Spacing.m,
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    searchIcon: {
        marginRight: Spacing.s,
    },
    searchInput: {
        flex: 1,
        paddingVertical: Spacing.m,
        fontSize: 16,
        color: '#111',
    },
    filterContainer: {
        paddingHorizontal: Spacing.m,
        marginBottom: Spacing.m,
    },
    filterTab: {
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
        marginRight: Spacing.s,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
    },
    filterTabActive: {
        backgroundColor: '#2563EB',
    },
    filterText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    filterTextActive: {
        color: '#FFFFFF',
    },
    content: {
        padding: Spacing.m,
    },
    noteCard: {
        padding: Spacing.m,
        marginBottom: Spacing.m,
    },
    noteHeader: {
        flexDirection: 'row',
        marginBottom: Spacing.m,
    },
    noteIcon: {
        width: 56,
        height: 56,
        borderRadius: 12,
        backgroundColor: '#EFF6FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.m,
    },
    noteInfo: {
        flex: 1,
    },
    noteTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    noteDescription: {
        fontSize: 14,
        color: '#666',
        marginBottom: 4,
    },
    noteMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    metaDot: {
        fontSize: 12,
        color: '#9CA3AF',
        marginHorizontal: 4,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 4,
    },
    tag: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    tagText: {
        fontSize: 11,
        color: '#666',
    },
    noteActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: Spacing.m,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 12,
        color: '#666',
    },
    downloadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#EFF6FF',
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
        borderRadius: 8,
    },
    downloadText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2563EB',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.xxl * 2,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        marginTop: Spacing.m,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#666',
        marginTop: Spacing.s,
        textAlign: 'center',
    },
});
