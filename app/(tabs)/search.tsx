import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CATEGORIES = [
    { id: '1', name: 'Development', icon: 'code-slash', color: '#2563EB', bgColor: '#DBEAFE' },
    { id: '2', name: 'Design', icon: 'color-palette', color: '#EC4899', bgColor: '#FCE7F3' },
    { id: '3', name: 'Business', icon: 'briefcase', color: '#8B5CF6', bgColor: '#EDE9FE' },
    { id: '4', name: 'Marketing', icon: 'megaphone', color: '#10B981', bgColor: '#D1FAE5' },
    { id: '5', name: 'Data Science', icon: 'bar-chart', color: '#F59E0B', bgColor: '#FEF3C7' },
    { id: '6', name: 'Photography', icon: 'camera', color: '#EF4444', bgColor: '#FEE2E2' },
];

export default function SearchScreen() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [recentSearches, setRecentSearches] = useState<string[]>(['React Native', 'UI Design', 'Python']);

    const [searchResults, setSearchResults] = useState({
        courses: [],
        questions: [],
        hubs: [],
        notes: [],
        users: []
    });

    const handleSearch = async (text: string) => {
        setSearchQuery(text);
        setSelectedCategory(null);

        if (text.length === 0) {
            setIsSearching(false);
            setSearchResults({ courses: [], questions: [], hubs: [], notes: [], users: [] });
            return;
        }

        setIsSearching(true);
        setLoading(true);

        try {
            // Search courses
            const { data: courses } = await supabase
                .from('courses')
                .select('*')
                .or(`title.ilike.%${text}%,description.ilike.%${text}%`)
                .limit(5);

            // Search questions
            const { data: questions } = await supabase
                .from('questions')
                .select('*, profiles:user_id(full_name, is_mentor)')
                .or(`title.ilike.%${text}%,content.ilike.%${text}%`)
                .limit(5);

            // Search hubs
            const { data: hubs } = await supabase
                .from('hubs')
                .select('*')
                .or(`name.ilike.%${text}%,description.ilike.%${text}%`)
                .limit(5);

            // Search notes
            const { data: notes } = await supabase
                .from('notes')
                .select('*, profiles:user_id(full_name)')
                .or(`title.ilike.%${text}%,content.ilike.%${text}%`)
                .limit(5);

            // Search users (mentors)
            const { data: users } = await supabase
                .from('profiles')
                .select('id, full_name, avatar_url, is_mentor, grade')
                .ilike('full_name', `%${text}%`)
                .eq('is_mentor', true)
                .limit(5);

            setSearchResults({
                courses: courses || [],
                questions: questions || [],
                hubs: hubs || [],
                notes: notes || [],
                users: users || []
            });

            // Add to recent searches
            if (!recentSearches.includes(text) && text.trim().length > 0) {
                setRecentSearches(prev => [text, ...prev.slice(0, 4)]);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCategoryClick = async (categoryName: string) => {
        setSelectedCategory(categoryName);
        setIsSearching(true);
        setSearchQuery('');
        setLoading(true);

        try {
            const { data: courses } = await supabase
                .from('courses')
                .select('*')
                .eq('category', categoryName);

            setSearchResults({
                courses: courses || [],
                questions: [],
                hubs: [],
                notes: [],
                users: []
            });
        } catch (error) {
            console.error('Category search error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleClearRecentSearches = () => {
        setRecentSearches([]);
    };

    const hasResults = Object.values(searchResults).some(arr => arr.length > 0);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.searchContainer}>
                    <Ionicons name="search-outline" size={20} color="#666" style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search courses, mentors..."
                        placeholderTextColor="#9CA3AF"
                        value={searchQuery}
                        onChangeText={handleSearch}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => handleSearch('')}>
                            <Ionicons name="close-circle" size={20} color="#666" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {isSearching ? (
                    <View>
                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>
                                {selectedCategory ? `${selectedCategory} Courses` : 'Search Results'}
                            </Text>
                            {(searchQuery || selectedCategory) && (
                                <TouchableOpacity onPress={() => {
                                    setIsSearching(false);
                                    setSearchQuery('');
                                    setSelectedCategory(null);
                                    setSearchResults({ courses: [], questions: [], hubs: [], notes: [], users: [] });
                                }}>
                                    <Text style={styles.clearText}>Clear</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {loading ? (
                            <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 20 }} />
                        ) : hasResults ? (
                            <View>
                                {/* Courses */}
                                {searchResults.courses.length > 0 && (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.subSectionTitle}>Courses</Text>
                                        {searchResults.courses.map((course: any) => (
                                            <TouchableOpacity
                                                key={course.id}
                                                activeOpacity={0.8}
                                                onPress={() => router.push(`/course/${course.id}`)}
                                            >
                                                <Card style={styles.resultCard} variant="elevated">
                                                    <Image source={{ uri: course.image_url || 'https://via.placeholder.com/100' }} style={styles.resultImage} />
                                                    <View style={styles.resultInfo}>
                                                        <View style={[styles.badge, { backgroundColor: '#DBEAFE' }]}>
                                                            <Text style={[styles.badgeText, { color: '#2563EB' }]}>{course.category}</Text>
                                                        </View>
                                                        <Text style={styles.resultTitle}>{course.title}</Text>
                                                        <View style={styles.metaContainer}>
                                                            <View style={styles.metaItem}>
                                                                <Ionicons name="time-outline" size={14} color="#666" />
                                                                <Text style={styles.metaText}>{course.duration || '2h'}</Text>
                                                            </View>
                                                        </View>
                                                    </View>
                                                </Card>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}

                                {/* Questions */}
                                {searchResults.questions.length > 0 && (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.subSectionTitle}>Questions</Text>
                                        {searchResults.questions.map((question: any) => (
                                            <TouchableOpacity
                                                key={question.id}
                                                onPress={() => router.push(`/questions/${question.id}`)}
                                            >
                                                <Card style={styles.textResultCard}>
                                                    <View style={styles.iconCircle}>
                                                        <Ionicons name="help-circle" size={20} color="#F59E0B" />
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.textResultTitle} numberOfLines={1}>{question.title}</Text>
                                                        <Text style={styles.textResultSubtitle}>
                                                            by {question.profiles?.full_name || 'Anonymous'}
                                                        </Text>
                                                    </View>
                                                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                                </Card>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}

                                {/* Hubs */}
                                {searchResults.hubs.length > 0 && (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.subSectionTitle}>Hubs</Text>
                                        {searchResults.hubs.map((hub: any) => (
                                            <TouchableOpacity
                                                key={hub.id}
                                                onPress={() => router.push(`/hubs/${hub.id}`)}
                                            >
                                                <Card style={styles.textResultCard}>
                                                    <View style={[styles.iconCircle, { backgroundColor: '#EDE9FE' }]}>
                                                        <Ionicons name="people" size={20} color="#8B5CF6" />
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.textResultTitle}>{hub.name}</Text>
                                                        <Text style={styles.textResultSubtitle} numberOfLines={1}>
                                                            {hub.description}
                                                        </Text>
                                                    </View>
                                                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                                </Card>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}

                                {/* Mentors */}
                                {searchResults.users.length > 0 && (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.subSectionTitle}>Mentors</Text>
                                        {searchResults.users.map((user: any) => (
                                            <TouchableOpacity
                                                key={user.id}
                                                onPress={() => router.push(`/profile/${user.id}`)}
                                            >
                                                <Card style={styles.textResultCard}>
                                                    <Image
                                                        source={{ uri: user.avatar_url || 'https://via.placeholder.com/40' }}
                                                        style={styles.smallAvatar}
                                                    />
                                                    <View style={{ flex: 1 }}>
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                            <Text style={styles.textResultTitle}>{user.full_name}</Text>
                                                            <Ionicons name="checkmark-circle" size={14} color="#2563EB" />
                                                        </View>
                                                        <Text style={styles.textResultSubtitle}>{user.grade || 'Mentor'}</Text>
                                                    </View>
                                                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                                </Card>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No results found matching "{searchQuery}"</Text>
                            </View>
                        )}
                    </View>
                ) : (
                    <>
                        {/* Categories */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Categories</Text>
                            <View style={styles.categoriesGrid}>
                                {CATEGORIES.map((category) => (
                                    <TouchableOpacity
                                        key={category.id}
                                        style={[styles.categoryCard, { backgroundColor: category.bgColor }]}
                                        onPress={() => handleCategoryClick(category.name)}
                                    >
                                        <Ionicons name={category.icon as any} size={24} color={category.color} />
                                        <Text style={[styles.categoryName, { color: category.color }]}>{category.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Recent Searches */}
                        {recentSearches.length > 0 && (
                            <View style={styles.section}>
                                <View style={styles.sectionHeader}>
                                    <Text style={styles.sectionTitle}>Recent Searches</Text>
                                    <TouchableOpacity onPress={handleClearRecentSearches}>
                                        <Text style={styles.clearText}>Clear All</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.recentSearches}>
                                    {recentSearches.map((term, index) => (
                                        <TouchableOpacity key={index} style={styles.recentChip} onPress={() => handleSearch(term)}>
                                            <Ionicons name="time-outline" size={16} color="#666" />
                                            <Text style={styles.recentText}>{term}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}
                    </>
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
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingHorizontal: Spacing.m,
        height: 48,
    },
    searchIcon: {
        marginRight: Spacing.s,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: '#111',
    },
    content: {
        padding: Spacing.m,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
    },
    resultsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    clearText: {
        fontSize: 14,
        color: '#666',
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.m,
    },
    categoryCard: {
        width: '47%',
        padding: Spacing.m,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    categoryName: {
        fontSize: 14,
        fontWeight: '600',
    },
    recentSearches: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.s,
    },
    recentChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    recentText: {
        fontSize: 14,
        color: '#666',
    },
    popularCard: {
        flexDirection: 'row',
        padding: 0,
        overflow: 'hidden',
        marginBottom: Spacing.m,
        borderRadius: 12,
    },
    popularImage: {
        width: 100,
        height: 100,
        resizeMode: 'cover',
    },
    popularContent: {
        flex: 1,
        padding: Spacing.m,
    },
    popularBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginBottom: 8,
    },
    popularBadgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    popularTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 8,
    },
    popularMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    resultCard: {
        flexDirection: 'row',
        padding: 0,
        overflow: 'hidden',
        marginBottom: Spacing.m,
        borderRadius: 12,
    },
    resultImage: {
        width: 100,
        height: 100,
        resizeMode: 'cover',
    },
    resultInfo: {
        flex: 1,
        padding: Spacing.m,
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginBottom: 8,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    resultTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 8,
    },
    metaContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.xl,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
    },
    resultSection: {
        marginBottom: Spacing.l,
    },
    subSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#4B5563',
        marginBottom: Spacing.s,
        marginLeft: 4,
    },
    textResultCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.m,
        marginBottom: Spacing.s,
        gap: Spacing.m,
    },
    textResultTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111',
        marginBottom: 2,
    },
    textResultSubtitle: {
        fontSize: 14,
        color: '#666',
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FEF3C7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    smallAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
    },
});
