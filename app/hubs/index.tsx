import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CategoryType = 'all' | 'Technology' | 'Science' | 'Business' | 'Arts';

export default function HubsListScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [hubs, setHubs] = useState<any[]>([]);
    const [filteredHubs, setFilteredHubs] = useState<any[]>([]);
    const [joinedHubIds, setJoinedHubIds] = useState<Set<string>>(new Set());
    const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [category, setCategory] = useState<CategoryType>('all');
    const [searchQuery, setSearchQuery] = useState('');

    useFocusEffect(
        useCallback(() => {
            fetchHubs();
            if (user) {
                fetchJoinedHubs();
            }
        }, [user])
    );

    const fetchHubs = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('hubs')
                .select('*')
                .eq('is_active', true)
                .order('member_count', { ascending: false });

            if (error) throw error;

            setHubs(data || []);
            applyFilters(data || [], category, searchQuery);

            // Fetch real-time member counts
            if (data && data.length > 0) {
                fetchMemberCounts(data.map(h => h.id));
            }
        } catch (error) {
            console.error('Error fetching hubs:', error);
            Alert.alert('Error', 'Failed to load hubs');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchJoinedHubs = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('hub_members')
                .select('hub_id')
                .eq('user_id', user.id);

            if (error) throw error;

            const joinedIds = new Set(data?.map(m => m.hub_id) || []);
            setJoinedHubIds(joinedIds);
        } catch (error) {
            console.error('Error fetching joined hubs:', error);
        }
    };

    const fetchMemberCounts = async (hubIds: string[]) => {
        try {
            const { data, error } = await supabase
                .from('hub_members')
                .select('hub_id')
                .in('hub_id', hubIds);

            if (error) throw error;

            // Count members per hub
            const counts: Record<string, number> = {};
            data?.forEach(member => {
                counts[member.hub_id] = (counts[member.hub_id] || 0) + 1;
            });

            setMemberCounts(counts);
        } catch (error) {
            console.error('Error fetching member counts:', error);
        }
    };

    const applyFilters = (hubsData: any[], cat: CategoryType, query: string) => {
        let filtered = hubsData;

        if (cat !== 'all') {
            filtered = filtered.filter(hub => hub.category === cat);
        }

        if (query.trim()) {
            const lowerQuery = query.toLowerCase();
            filtered = filtered.filter(hub =>
                hub.name.toLowerCase().includes(lowerQuery) ||
                hub.description?.toLowerCase().includes(lowerQuery) ||
                hub.subject?.toLowerCase().includes(lowerQuery)
            );
        }

        setFilteredHubs(filtered);
    };

    const handleCategoryChange = (cat: CategoryType) => {
        setCategory(cat);
        applyFilters(hubs, cat, searchQuery);
    };

    const handleSearch = (query: string) => {
        setSearchQuery(query);
        applyFilters(hubs, category, query);
    };

    const handleJoinHub = async (hubId: string) => {
        if (!user) {
            Alert.alert('Login Required', 'Please log in to join hubs');
            return;
        }

        try {
            const { error } = await supabase
                .from('hub_members')
                .insert({ hub_id: hubId, user_id: user.id });

            if (error) throw error;

            setJoinedHubIds(prev => new Set([...prev, hubId]));
            Alert.alert('Success', 'You have joined the hub!');
            fetchHubs();
        } catch (error: any) {
            console.error('Error joining hub:', error);
            Alert.alert('Error', error.message || 'Failed to join hub');
        }
    };

    const getCategoryColor = (cat: string) => {
        switch (cat) {
            case 'Technology': return '#3B82F6';
            case 'Science': return '#10B981';
            case 'Business': return '#F59E0B';
            case 'Arts': return '#8B5CF6';
            default: return '#6B7280';
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchHubs();
        if (user) fetchJoinedHubs();
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Join Hubs</Text>
                    <View style={{ width: 24 }} />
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
                <Text style={styles.headerTitle}>Join Hubs</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search hubs..."
                    value={searchQuery}
                    onChangeText={handleSearch}
                    placeholderTextColor="#9CA3AF"
                />
            </View>

            <View style={styles.filterWrapper}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContent}>
                    <TouchableOpacity
                        style={[styles.filterTab, category === 'all' && styles.filterTabActive]}
                        onPress={() => handleCategoryChange('all')}
                    >
                        <Text style={[styles.filterText, category === 'all' && styles.filterTextActive]}>All</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.filterTab, category === 'Technology' && styles.filterTabActive]}
                        onPress={() => handleCategoryChange('Technology')}
                    >
                        <Text style={[styles.filterText, category === 'Technology' && styles.filterTextActive]}>Technology</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.filterTab, category === 'Science' && styles.filterTabActive]}
                        onPress={() => handleCategoryChange('Science')}
                    >
                        <Text style={[styles.filterText, category === 'Science' && styles.filterTextActive]}>Science</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.filterTab, category === 'Business' && styles.filterTabActive]}
                        onPress={() => handleCategoryChange('Business')}
                    >
                        <Text style={[styles.filterText, category === 'Business' && styles.filterTextActive]}>Business</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.filterTab, category === 'Arts' && styles.filterTabActive]}
                        onPress={() => handleCategoryChange('Arts')}
                    >
                        <Text style={[styles.filterText, category === 'Arts' && styles.filterTextActive]}>Arts</Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {filteredHubs.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="people-outline" size={64} color="#9CA3AF" />
                        <Text style={styles.emptyText}>No hubs found</Text>
                        <Text style={styles.emptySubtext}>
                            {searchQuery ? 'Try a different search' : 'Check back later for new hubs'}
                        </Text>
                    </View>
                ) : (
                    filteredHubs.map((hub) => (
                        <TouchableOpacity
                            key={hub.id}
                            activeOpacity={0.8}
                            onPress={() => router.push(`/hubs/${hub.id}` as any)}
                        >
                            <Card style={styles.hubCard}>
                                <View style={styles.hubHeader}>
                                    <View style={[styles.hubIcon, { backgroundColor: `${getCategoryColor(hub.category)}15` }]}>
                                        <Ionicons name="people" size={32} color={getCategoryColor(hub.category)} />
                                    </View>
                                    <View style={styles.hubInfo}>
                                        <Text style={styles.hubName} numberOfLines={1}>{hub.name}</Text>
                                        {hub.description && (
                                            <Text style={styles.hubDescription} numberOfLines={2}>
                                                {hub.description}
                                            </Text>
                                        )}
                                        <View style={styles.hubMeta}>
                                            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(hub.category) }]}>
                                                <Text style={styles.categoryText}>{hub.category}</Text>
                                            </View>
                                            <View style={styles.memberCount}>
                                                <Ionicons name="people-outline" size={14} color="#666" />
                                                <Text style={styles.memberCountText}>
                                                    {memberCounts[hub.id] || 0} members
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                                <View style={styles.hubActions}>
                                    {joinedHubIds.has(hub.id) ? (
                                        <View style={styles.joinedBadge}>
                                            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                                            <Text style={styles.joinedText}>Joined</Text>
                                        </View>
                                    ) : (
                                        <TouchableOpacity
                                            style={styles.joinButton}
                                            onPress={() => handleJoinHub(hub.id)}
                                        >
                                            <Ionicons name="add" size={16} color="#FFFFFF" />
                                            <Text style={styles.joinButtonText}>Join</Text>
                                        </TouchableOpacity>
                                    )}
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
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    searchContainer: { flexDirection: 'row', alignItems: 'center', margin: Spacing.m, paddingHorizontal: Spacing.m, backgroundColor: '#F9FAFB', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB' },
    searchIcon: { marginRight: Spacing.s },
    searchInput: { flex: 1, paddingVertical: Spacing.m, fontSize: 16, color: '#111' },
    filterWrapper: { paddingHorizontal: Spacing.m, marginBottom: Spacing.m, marginTop: -4 },
    filterContent: { paddingVertical: 4 },
    filterTab: { paddingHorizontal: Spacing.m, paddingVertical: 8, marginRight: Spacing.s, borderRadius: 20, backgroundColor: '#F3F4F6', height: 36, justifyContent: 'center', alignItems: 'center' },
    filterTabActive: { backgroundColor: '#2563EB' },
    filterText: { fontSize: 14, fontWeight: '600', color: '#666', lineHeight: 20 },
    filterTextActive: { color: '#FFFFFF' },
    content: { padding: Spacing.m },
    hubCard: { padding: Spacing.m, marginBottom: Spacing.m },
    hubHeader: { flexDirection: 'row', marginBottom: Spacing.m },
    hubIcon: { width: 64, height: 64, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.m },
    hubInfo: { flex: 1 },
    hubName: { fontSize: 18, fontWeight: 'bold', color: '#111', marginBottom: 4 },
    hubDescription: { fontSize: 14, color: '#666', marginBottom: 8 },
    hubMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    categoryBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
    categoryText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
    memberCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    memberCountText: { fontSize: 12, color: '#666' },
    hubActions: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: Spacing.m, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    joinButton: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#2563EB', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderRadius: 8 },
    joinButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
    joinedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.m, paddingVertical: Spacing.s },
    joinedText: { fontSize: 14, fontWeight: '600', color: '#10B981' },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl * 2 },
    emptyText: { fontSize: 18, fontWeight: '600', color: '#111', marginTop: Spacing.m },
    emptySubtext: { fontSize: 14, color: '#666', marginTop: 4 },
});
