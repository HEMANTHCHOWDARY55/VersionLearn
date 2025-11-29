import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TABS = [
    { id: 'recent', label: 'Recent', icon: 'time' },
    { id: 'popular', label: 'Popular', icon: 'trending-up' },
    { id: 'saved', label: 'Saved', icon: 'bookmark' },
];

const SUBJECTS = ['All', 'Mathematics', 'Physics', 'Chemistry', 'History', 'Biology'];

const NOTES = [
    {
        id: '1',
        title: 'Advanced Calculus Notes - Part 1',
        tag: 'Mathematics',
        tagColor: '#DBEAFE',
        tagTextColor: '#2563EB',
        downloads: '234',
        views: '1.2 k',
        rating: '4.8',
        image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=500&auto=format&fit=crop&q=60',
    },
    {
        id: '2',
        title: 'Organic Chemistry - Reaction Mechanisms',
        tag: 'Chemistry',
        tagColor: '#DBEAFE',
        tagTextColor: '#2563EB',
        downloads: '156',
        views: '0.9 k',
        rating: '4.5',
        image: 'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?w=500&auto=format&fit=crop&q=60',
    },
    {
        id: '3',
        title: 'World War II - Complete Timeline',
        tag: 'History',
        tagColor: '#DBEAFE',
        tagTextColor: '#2563EB',
        downloads: '321',
        views: '1.5 k',
        rating: '4.9',
        image: 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=500&auto=format&fit=crop&q=60',
    },
    {
        id: '4',
        title: 'Cell Biology - Structure and Function',
        tag: 'Biology',
        tagColor: '#DBEAFE',
        tagTextColor: '#2563EB',
        downloads: '198',
        views: '0.8 k',
        rating: '4.6',
        image: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=500&auto=format&fit=crop&q=60',
    },
];

export default function StudyMaterialsScreen() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('recent');
    const [activeSubject, setActiveSubject] = useState('All');

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Study Materials</Text>
                <TouchableOpacity>
                    <Ionicons name="search-outline" size={24} color="#111" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Search Bar */}
                <Input
                    placeholder="Search notes, subjects, or tags"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    leftIcon={<Ionicons name="search-outline" size={20} color={Colors.text.secondary} />}
                    rightIcon={<Ionicons name="filter-outline" size={20} color={Colors.text.secondary} />}
                    containerStyle={styles.searchContainer}
                    inputContainerStyle={styles.searchInput}
                />

                {/* Tabs */}
                <View style={styles.tabsRow}>
                    {TABS.map((tab) => (
                        <TouchableOpacity
                            key={tab.id}
                            style={[
                                styles.tabButton,
                                activeTab === tab.id && styles.tabButtonActive
                            ]}
                            onPress={() => setActiveTab(tab.id)}
                        >
                            <Ionicons
                                name={tab.icon as any}
                                size={16}
                                color={activeTab === tab.id ? '#fff' : '#666'}
                            />
                            <Text style={[
                                styles.tabText,
                                activeTab === tab.id && styles.tabTextActive
                            ]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Upload Section */}
                <TouchableOpacity style={styles.uploadContainer}>
                    <Ionicons name="cloud-upload-outline" size={32} color="#2563EB" />
                    <Text style={styles.uploadText}>Upload New Notes</Text>
                </TouchableOpacity>

                {/* Subject Filters */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
                    {SUBJECTS.map((subject) => (
                        <TouchableOpacity
                            key={subject}
                            style={[
                                styles.subjectChip,
                                activeSubject === subject && styles.subjectChipActive
                            ]}
                            onPress={() => setActiveSubject(subject)}
                        >
                            <Text style={[
                                styles.subjectText,
                                activeSubject === subject && styles.subjectTextActive
                            ]}>
                                {subject}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Notes Grid */}
                <View style={styles.gridContainer}>
                    {NOTES.map((note) => (
                        <Card key={note.id} style={styles.noteCard} variant="elevated">
                            <View style={styles.imageContainer}>
                                <Image source={{ uri: note.image }} style={styles.noteImage} />
                            </View>
                            <View style={styles.noteContent}>
                                <Text style={styles.noteTitle} numberOfLines={2}>{note.title}</Text>
                                <TouchableOpacity style={styles.bookmarkButton}>
                                    <Ionicons name="bookmark-outline" size={20} color="#666" />
                                </TouchableOpacity>

                                <View style={styles.tagContainer}>
                                    <Text style={styles.tagText}>{note.tag}</Text>
                                </View>

                                <View style={styles.statsRow}>
                                    <View style={styles.statItem}>
                                        <Ionicons name="download-outline" size={12} color="#666" />
                                        <Text style={styles.statText}>{note.downloads}</Text>
                                    </View>
                                    <View style={styles.statItem}>
                                        <Ionicons name="eye-outline" size={12} color="#666" />
                                        <Text style={styles.statText}>{note.views}</Text>
                                    </View>
                                    <View style={styles.statItem}>
                                        <Ionicons name="star" size={12} color="#F59E0B" />
                                        <Text style={styles.statText}>{note.rating}</Text>
                                    </View>
                                </View>
                            </View>
                        </Card>
                    ))}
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
        padding: Spacing.m,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
    },
    content: {
        padding: Spacing.m,
        paddingBottom: Spacing.xl,
    },
    searchContainer: {
        marginBottom: Spacing.m,
    },
    searchInput: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.l,
        height: 44,
    },
    tabsRow: {
        flexDirection: 'row',
        gap: Spacing.m,
        marginBottom: Spacing.l,
    },
    tabButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: BorderRadius.round,
        backgroundColor: '#F3F4F6',
    },
    tabButtonActive: {
        backgroundColor: '#2563EB',
    },
    tabText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#666',
    },
    tabTextActive: {
        color: '#fff',
    },
    uploadContainer: {
        borderWidth: 1,
        borderColor: '#93C5FD',
        borderStyle: 'dashed',
        borderRadius: BorderRadius.l,
        backgroundColor: '#EFF6FF',
        padding: Spacing.l,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: Spacing.l,
    },
    uploadText: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '500',
    },
    subjectScroll: {
        marginBottom: Spacing.l,
    },
    subjectChip: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: BorderRadius.round,
        backgroundColor: '#F3F4F6',
        marginRight: Spacing.s,
    },
    subjectChipActive: {
        backgroundColor: '#2563EB',
    },
    subjectText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    subjectTextActive: {
        color: '#fff',
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.m,
    },
    noteCard: {
        width: '47%',
        padding: 0,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    imageContainer: {
        height: 100,
        width: '100%',
    },
    noteImage: {
        width: '100%',
        height: '100%',
    },
    noteContent: {
        padding: Spacing.m,
        position: 'relative',
    },
    noteTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
        height: 40,
    },
    bookmarkButton: {
        position: 'absolute',
        top: Spacing.m,
        right: Spacing.m,
    },
    tagContainer: {
        backgroundColor: '#EFF6FF',
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: 4,
        alignSelf: 'flex-start',
        marginBottom: 8,
    },
    tagText: {
        fontSize: 10,
        color: '#2563EB',
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    statText: {
        fontSize: 10,
        color: '#666',
    },
});
