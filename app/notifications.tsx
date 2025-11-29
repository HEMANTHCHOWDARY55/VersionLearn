import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FILTERS = ['All', 'Q&A', 'Hubs', 'Assignments', 'Comments'];

// Map notification types to icons and colors
const getNotificationStyle = (type: string) => {
    switch (type) {
        case 'answer':
            return { icon: 'book', color: '#3B82F6' };
        case 'hub_post':
            return { icon: 'people', color: '#8B5CF6' };
        case 'hub_comment':
            return { icon: 'chatbubble', color: '#10B981' };
        case 'assignment':
            return { icon: 'document-text', color: '#F97316' };
        case 'mention':
            return { icon: 'at', color: '#EC4899' };
        default:
            return { icon: 'notifications', color: '#6B7280' };
    }
};

// Format time ago
const getTimeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return new Date(date).toLocaleDateString();
};

export default function NotificationsScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [notifications, setNotifications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);

    useFocusEffect(
        useCallback(() => {
            if (user) {
                fetchNotifications();
                subscribeToNotifications();
            }
            return () => {
                supabase.removeAllChannels();
            };
        }, [user])
    );

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user?.id)
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) throw error;
            setNotifications(data || []);
            setUnreadCount(data?.filter(n => !n.read).length || 0);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const subscribeToNotifications = () => {
        const channel = supabase
            .channel('notifications')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${user?.id}`
            }, (payload) => {
                setNotifications(prev => [payload.new, ...prev]);
                setUnreadCount(prev => prev + 1);
            })
            .subscribe();
    };

    const markAsRead = async (notificationId: string) => {
        try {
            await supabase
                .from('notifications')
                .update({ read: true })
                .eq('id', notificationId);

            setNotifications(prev =>
                prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const handleNotificationPress = async (notification: any) => {
        // Mark as read
        if (!notification.read) {
            await markAsRead(notification.id);
        }

        // Navigate to the relevant screen
        if (notification.link) {
            router.push(notification.link as any);
        }
    };

    const handleClearAll = async () => {
        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('user_id', user?.id);

            if (error) throw error;
            setNotifications([]);
            setUnreadCount(0);
        } catch (error) {
            console.error('Error clearing notifications:', error);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ read: true })
                .eq('user_id', user?.id)
                .eq('read', false);

            if (error) throw error;
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    // Filter notifications
    const filteredNotifications = notifications.filter(n => {
        const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            n.message.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = activeFilter === 'All' ||
            (activeFilter === 'Q&A' && n.type === 'answer') ||
            (activeFilter === 'Hubs' && (n.type === 'hub_post' || n.type === 'hub_comment')) ||
            (activeFilter === 'Assignments' && n.type === 'assignment') ||
            (activeFilter === 'Comments' && n.type === 'hub_comment');
        return matchesSearch && matchesFilter;
    });

    if (loading) {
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
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.headerTitle}>Notifications</Text>
                        {unreadCount > 0 && (
                            <Text style={styles.unreadBadge}>{unreadCount} unread</Text>
                        )}
                    </View>
                    <View style={styles.headerActions}>
                        {unreadCount > 0 && (
                            <TouchableOpacity onPress={handleMarkAllRead}>
                                <Text style={styles.clearAllText}>Mark All Read</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity onPress={handleClearAll}>
                            <Text style={styles.clearAllText}>Clear All</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Input
                    placeholder="Search notifications"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    leftIcon={<Ionicons name="search-outline" size={20} color={Colors.text.secondary} />}
                    containerStyle={styles.searchContainer}
                    inputContainerStyle={styles.searchInput}
                />

                <View style={styles.filterContainer}>
                    <FlatList
                        data={FILTERS}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filterList}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[
                                    styles.filterChip,
                                    activeFilter === item && styles.filterChipActive
                                ]}
                                onPress={() => setActiveFilter(item)}
                            >
                                <Text style={[
                                    styles.filterText,
                                    activeFilter === item && styles.filterTextActive
                                ]}>
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        )}
                        keyExtractor={item => item}
                    />
                </View>
            </View>

            <FlatList
                data={filteredNotifications}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                keyExtractor={item => item.id}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <Ionicons name="notifications-off-outline" size={48} color={Colors.text.secondary} />
                        </View>
                        <Text style={styles.emptyTitle}>No Notifications</Text>
                        <Text style={styles.emptySubtitle}>
                            You have no notifications at the moment. We'll let you know when something important happens.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => {
                    const style = getNotificationStyle(item.type);
                    return (
                        <TouchableOpacity onPress={() => handleNotificationPress(item)}>
                            <Card style={[styles.notificationCard, !item.read && styles.unreadCard]} variant="elevated">
                                <View style={styles.cardHeader}>
                                    <View style={[styles.iconContainer, { backgroundColor: style.color }]}>
                                        <Ionicons name={style.icon as any} size={20} color="#fff" />
                                    </View>
                                    <View style={styles.cardContent}>
                                        <View style={styles.titleRow}>
                                            <Text style={styles.cardTitle}>{item.title}</Text>
                                            {!item.read && <View style={styles.unreadDot} />}
                                        </View>
                                        <Text style={styles.cardDescription}>{item.message}</Text>
                                        <View style={styles.cardFooter}>
                                            <View style={styles.timeContainer}>
                                                <Ionicons name="time-outline" size={14} color={Colors.text.secondary} />
                                                <Text style={styles.timeText}>{getTimeAgo(item.created_at)}</Text>
                                            </View>
                                            {item.link && (
                                                <View style={styles.actionButton}>
                                                    <Text style={styles.actionText}>View</Text>
                                                    <Ionicons name="chevron-forward" size={16} color="#2563EB" />
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                </View>
                            </Card>
                        </TouchableOpacity>
                    );
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
    },
    clearAllText: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 14,
    },
    unreadBadge: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    searchContainer: {
        marginBottom: Spacing.m,
    },
    searchInput: {
        backgroundColor: '#F3F4F6',
        borderWidth: 0,
        borderRadius: BorderRadius.m,
    },
    filterContainer: {
        marginHorizontal: -Spacing.m,
    },
    filterList: {
        paddingHorizontal: Spacing.m,
        gap: Spacing.s,
    },
    filterChip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: BorderRadius.round,
        backgroundColor: '#F3F4F6',
    },
    filterChipActive: {
        backgroundColor: '#2563EB',
    },
    filterText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#4B5563',
    },
    filterTextActive: {
        color: '#FFFFFF',
    },
    listContent: {
        padding: Spacing.m,
        gap: Spacing.m,
    },
    notificationCard: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    unreadCard: {
        borderColor: '#2563EB',
        backgroundColor: '#F0F9FF',
    },
    cardHeader: {
        flexDirection: 'row',
        gap: Spacing.m,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardContent: {
        flex: 1,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 4,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        flex: 1,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#2563EB',
        marginTop: 6,
    },
    cardDescription: {
        fontSize: 14,
        color: '#4B5563',
        marginBottom: Spacing.s,
        lineHeight: 20,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    timeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    timeText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2563EB',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.xl,
        marginTop: Spacing.xl,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.s,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        lineHeight: 20,
    },
});
