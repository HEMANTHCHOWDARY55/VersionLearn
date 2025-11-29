import MentorBadge from '@/components/MentorBadge';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type TabType = 'feed' | 'chat' | 'members';

export default function HubDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const [hub, setHub] = useState<any>(null);
    const [isMember, setIsMember] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabType>('feed');
    const [refreshing, setRefreshing] = useState(false);

    // Feed state
    const [posts, setPosts] = useState<any[]>([]);
    const [newPost, setNewPost] = useState('');
    const [postingContent, setPostingContent] = useState(false);
    const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
    const [selectedPost, setSelectedPost] = useState<any>(null);
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [postingComment, setPostingComment] = useState(false);

    // Chat state
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);

    // Members state
    const [members, setMembers] = useState<any[]>([]);
    const [memberCount, setMemberCount] = useState<number>(0);


    useFocusEffect(
        useCallback(() => {
            fetchHubDetails();
            checkMembership();
        }, [id])
    );

    useFocusEffect(
        useCallback(() => {
            if (isMember) {
                if (activeTab === 'feed') {
                    fetchPosts();
                } else if (activeTab === 'chat') {
                    fetchMessages();
                    subscribeToMessages();
                } else if (activeTab === 'members') {
                    fetchMembers();
                }
            }
            return () => {
                supabase.removeAllChannels();
            };
        }, [activeTab, isMember])
    );

    const fetchHubDetails = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('hubs')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;

            console.log('Fetched hub details:', data);
            console.log('Member count:', data?.member_count);

            setHub(data);

            // Fetch real-time member count
            fetchMemberCount();
        } catch (error) {
            console.error('Error fetching hub details:', error);
            Alert.alert('Error', 'Failed to load hub details');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const checkMembership = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('hub_members')
                .select('id')
                .eq('hub_id', id)
                .eq('user_id', user.id)
                .single();

            setIsMember(!!data);
        } catch (error) {
            setIsMember(false);
        }
    };

    const fetchMemberCount = async () => {
        try {
            const { count, error } = await supabase
                .from('hub_members')
                .select('*', { count: 'exact', head: true })
                .eq('hub_id', id);

            if (error) throw error;
            setMemberCount(count || 0);
        } catch (error) {
            console.error('Error fetching member count:', error);
        }
    };

    const handleJoinHub = async () => {
        if (!user) {
            Alert.alert('Login Required', 'Please log in to join this hub');
            return;
        }

        try {
            const { error } = await supabase
                .from('hub_members')
                .insert({ hub_id: id, user_id: user.id });

            if (error) throw error;

            // Manually update member count since trigger might not be working
            const { error: updateError } = await supabase
                .from('hubs')
                .update({ member_count: (hub?.member_count || 0) + 1 })
                .eq('id', id);

            if (updateError) {
                console.error('Error updating member count:', updateError);
            }

            setIsMember(true);

            console.log('Successfully joined hub, refreshing details...');

            // Small delay to ensure updates complete
            await new Promise(resolve => setTimeout(resolve, 300));

            // Refresh hub details to get updated member count
            await fetchHubDetails();

            Alert.alert('Success', 'You have joined the hub!');
        } catch (error: any) {
            console.error('Error joining hub:', error);
            Alert.alert('Error', error.message || 'Failed to join hub');
        }
    };

    const handleLeaveHub = () => {
        Alert.alert(
            'Leave Hub',
            'Are you sure you want to leave this hub?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Leave',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const { error } = await supabase
                                .from('hub_members')
                                .delete()
                                .eq('hub_id', id)
                                .eq('user_id', user?.id);

                            if (error) throw error;

                            setIsMember(false);
                            Alert.alert('Success', 'You have left the hub');
                            router.back();
                        } catch (error: any) {
                            console.error('Error leaving hub:', error);
                            Alert.alert('Error', 'Failed to leave hub');
                        }
                    },
                },
            ]
        );
    };

    // Feed functions
    const fetchPosts = async () => {
        try {
            const { data, error } = await supabase
                .from('hub_posts')
                .select('*, profiles:user_id(full_name, avatar_url, is_mentor)')
                .eq('hub_id', id)
                .order('is_pinned', { ascending: false })
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPosts(data || []);

            // Fetch user's liked posts
            if (user) {
                const { data: likesData } = await supabase
                    .from('hub_post_likes')
                    .select('post_id')
                    .eq('user_id', user.id)
                    .in('post_id', (data || []).map(p => p.id));

                const likedIds = new Set(likesData?.map(l => l.post_id) || []);
                setLikedPosts(likedIds);
            }
        } catch (error) {
            console.error('Error fetching posts:', error);
        }
    };

    const handleCreatePost = async () => {
        if (!newPost.trim() || postingContent) return;

        try {
            setPostingContent(true);
            const { error } = await supabase
                .from('hub_posts')
                .insert({
                    hub_id: id,
                    user_id: user?.id,
                    content: newPost.trim(),
                });

            if (error) throw error;

            setNewPost('');
            fetchPosts();
        } catch (error: any) {
            console.error('Error creating post:', error);
            Alert.alert('Error', 'Failed to create post');
        } finally {
            setPostingContent(false);
        }
    };

    const handleLikePost = async (postId: string) => {
        if (!user) return;

        try {
            const isLiked = likedPosts.has(postId);

            if (isLiked) {
                // Unlike
                const { error } = await supabase
                    .from('hub_post_likes')
                    .delete()
                    .eq('post_id', postId)
                    .eq('user_id', user.id);

                if (error) throw error;

                setLikedPosts(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(postId);
                    return newSet;
                });
            } else {
                // Like
                const { error } = await supabase
                    .from('hub_post_likes')
                    .insert({ post_id: postId, user_id: user.id });

                if (error) throw error;

                setLikedPosts(prev => new Set([...prev, postId]));
            }

            fetchPosts();
        } catch (error) {
            console.error('Error toggling like:', error);
        }
    };

    const openComments = async (post: any) => {
        setSelectedPost(post);
        await fetchComments(post.id);
    };

    const closeComments = () => {
        setSelectedPost(null);
        setComments([]);
        setNewComment('');
    };

    const fetchComments = async (postId: string) => {
        try {
            const { data, error } = await supabase
                .from('hub_comments')
                .select('*, profiles:user_id(full_name, avatar_url)')
                .eq('post_id', postId)
                .order('created_at', { ascending: true });

            if (error) throw error;
            setComments(data || []);
        } catch (error) {
            console.error('Error fetching comments:', error);
        }
    };

    const handlePostComment = async () => {
        if (!newComment.trim() || postingComment || !selectedPost) return;

        try {
            setPostingComment(true);
            const { error } = await supabase
                .from('hub_comments')
                .insert({
                    post_id: selectedPost.id,
                    user_id: user?.id,
                    content: newComment.trim(),
                });

            if (error) throw error;

            setNewComment('');
            await fetchComments(selectedPost.id);
            fetchPosts(); // Refresh to update comment count
        } catch (error: any) {
            console.error('Error posting comment:', error);
            Alert.alert('Error', 'Failed to post comment');
        } finally {
            setPostingComment(false);
        }
    };

    // Chat functions
    const fetchMessages = async () => {
        try {
            const { data, error } = await supabase
                .from('hub_messages')
                .select('*, profiles:user_id(full_name, avatar_url)')
                .eq('hub_id', id)
                .order('created_at', { ascending: true })
                .limit(100);

            if (error) throw error;
            setMessages(data || []);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const subscribeToMessages = () => {
        const channel = supabase
            .channel(`hub:${id}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'hub_messages',
                filter: `hub_id=eq.${id}`
            }, (payload) => {
                setMessages(prev => [...prev, payload.new]);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || sendingMessage) return;

        try {
            setSendingMessage(true);
            const { error } = await supabase
                .from('hub_messages')
                .insert({
                    hub_id: id,
                    user_id: user?.id,
                    message: newMessage.trim(),
                });

            if (error) throw error;

            setNewMessage('');
        } catch (error: any) {
            console.error('Error sending message:', error);
            Alert.alert('Error', 'Failed to send message');
        } finally {
            setSendingMessage(false);
        }
    };

    // Members functions
    const fetchMembers = async () => {
        try {
            const { data, error } = await supabase
                .from('hub_members')
                .select(`
                    id,
                    joined_at,
                    profiles:user_id (
                        id,
                        full_name,
                        avatar_url,
                        is_mentor,
                        grade
                    )
                `)
                .eq('hub_id', id)
                .order('joined_at', { ascending: false });

            if (error) throw error;
            setMembers(data || []);
        } catch (error) {
            console.error('Error fetching members:', error);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchHubDetails();
        if (activeTab === 'feed') fetchPosts();
        else if (activeTab === 'chat') fetchMessages();
        else if (activeTab === 'members') fetchMembers();
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Hub Details</Text>
                    <View style={{ width: 24 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeAreaView>
        );
    }

    if (!hub) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Hub Details</Text>
                    <View style={{ width: 24 }} />
                </View>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Hub not found</Text>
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
                <Text style={styles.headerTitle}>{hub.name}</Text>
                <TouchableOpacity onPress={isMember ? handleLeaveHub : handleJoinHub}>
                    <Ionicons
                        name={isMember ? 'exit-outline' : 'add-circle'}
                        size={24}
                        color={isMember ? '#EF4444' : '#2563EB'}
                    />
                </TouchableOpacity>
            </View>

            {/* Hub Info */}
            <View style={styles.hubInfo}>
                <Text style={styles.hubDescription}>{hub.description}</Text>
                <View style={styles.hubStats}>
                    <View style={styles.stat}>
                        <Ionicons name="people" size={16} color="#666" />
                        <Text style={styles.statText}>{memberCount} members</Text>
                    </View>
                    <View style={[styles.categoryBadge, { backgroundColor: '#2563EB' }]}>
                        <Text style={styles.categoryText}>{hub.category}</Text>
                    </View>
                </View>
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'feed' && styles.tabActive]}
                    onPress={() => setActiveTab('feed')}
                >
                    <Text style={[styles.tabText, activeTab === 'feed' && styles.tabTextActive]}>Feed</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'chat' && styles.tabActive]}
                    onPress={() => setActiveTab('chat')}
                >
                    <Text style={[styles.tabText, activeTab === 'chat' && styles.tabTextActive]}>Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'members' && styles.tabActive]}
                    onPress={() => setActiveTab('members')}
                >
                    <Text style={[styles.tabText, activeTab === 'members' && styles.tabTextActive]}>Members</Text>
                </TouchableOpacity>
            </View>

            {!isMember ? (
                <View style={styles.joinPrompt}>
                    <Ionicons name="lock-closed-outline" size={48} color="#9CA3AF" />
                    <Text style={styles.joinPromptText}>Join this hub to see posts and chat</Text>
                    <TouchableOpacity style={styles.joinButton} onPress={handleJoinHub}>
                        <Text style={styles.joinButtonText}>Join Hub</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    keyboardVerticalOffset={100}
                >
                    {activeTab === 'feed' && (
                        <View style={{ flex: 1 }}>
                            <ScrollView
                                contentContainerStyle={styles.content}
                                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                            >
                                {/* Post Composer */}
                                <Card style={styles.postComposer}>
                                    <TextInput
                                        style={styles.postInput}
                                        placeholder="Share something with the hub..."
                                        value={newPost}
                                        onChangeText={setNewPost}
                                        multiline
                                        placeholderTextColor="#9CA3AF"
                                    />
                                    <TouchableOpacity
                                        style={[styles.postButton, !newPost.trim() && styles.postButtonDisabled]}
                                        onPress={handleCreatePost}
                                        disabled={!newPost.trim() || postingContent}
                                    >
                                        {postingContent ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <Text style={styles.postButtonText}>Post</Text>
                                        )}
                                    </TouchableOpacity>
                                </Card>

                                {/* Posts */}
                                {posts.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="chatbubbles-outline" size={48} color="#9CA3AF" />
                                        <Text style={styles.emptyText}>No posts yet</Text>
                                        <Text style={styles.emptySubtext}>Be the first to post!</Text>
                                    </View>
                                ) : (
                                    posts.map((post) => (
                                        <Card key={post.id} style={styles.postCard}>
                                            <View style={styles.postHeader}>
                                                <View style={styles.postAuthor}>
                                                    <View style={styles.avatar}>
                                                        <Ionicons name="person" size={20} color="#666" />
                                                    </View>
                                                    <View>
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                            <Text style={styles.authorName}>
                                                                {post.profiles?.full_name || 'Anonymous User'}
                                                            </Text>
                                                            {post.profiles?.is_mentor && <MentorBadge size="small" />}
                                                        </View>
                                                        <Text style={styles.postTime}>
                                                            {new Date(post.created_at).toLocaleDateString()}
                                                        </Text>
                                                    </View>
                                                </View>
                                                {post.is_pinned && (
                                                    <Ionicons name="pin" size={16} color="#2563EB" />
                                                )}
                                            </View>
                                            <Text style={styles.postContent}>{post.content}</Text>
                                            <View style={styles.postActions}>
                                                <TouchableOpacity
                                                    style={styles.postAction}
                                                    onPress={() => handleLikePost(post.id)}
                                                >
                                                    <Ionicons
                                                        name={likedPosts.has(post.id) ? 'heart' : 'heart-outline'}
                                                        size={20}
                                                        color={likedPosts.has(post.id) ? '#EF4444' : '#666'}
                                                    />
                                                    <Text style={styles.postActionText}>{post.likes_count}</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={styles.postAction}
                                                    onPress={() => openComments(post)}
                                                >
                                                    <Ionicons name="chatbubble-outline" size={20} color="#666" />
                                                    <Text style={styles.postActionText}>{post.comments_count}</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </Card>
                                    ))
                                )}
                            </ScrollView>
                        </View>
                    )}

                    {activeTab === 'chat' && (
                        <View style={{ flex: 1 }}>
                            <FlatList
                                data={messages}
                                keyExtractor={(item) => item.id}
                                contentContainerStyle={styles.chatContent}
                                renderItem={({ item }) => (
                                    <View style={[styles.messageContainer, item.user_id === user?.id && styles.messageContainerOwn]}>
                                        <View style={[styles.messageBubble, item.user_id === user?.id && styles.messageBubbleOwn]}>
                                            <Text style={[styles.messageText, item.user_id === user?.id && styles.messageTextOwn]}>
                                                {item.message}
                                            </Text>
                                            <Text style={[styles.messageTime, item.user_id === user?.id && styles.messageTimeOwn]}>
                                                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </Text>
                                        </View>
                                    </View>
                                )}
                                ListEmptyComponent={() => (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="chatbubbles-outline" size={48} color="#9CA3AF" />
                                        <Text style={styles.emptyText}>No messages yet</Text>
                                        <Text style={styles.emptySubtext}>Start the conversation!</Text>
                                    </View>
                                )}
                            />
                            <View style={styles.chatInput}>
                                <TextInput
                                    style={styles.messageInput}
                                    placeholder="Type a message..."
                                    value={newMessage}
                                    onChangeText={setNewMessage}
                                    placeholderTextColor="#9CA3AF"
                                />
                                <TouchableOpacity
                                    style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled]}
                                    onPress={handleSendMessage}
                                    disabled={!newMessage.trim() || sendingMessage}
                                >
                                    {sendingMessage ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <Ionicons name="send" size={20} color="#FFFFFF" />
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {activeTab === 'members' && (
                        <ScrollView
                            contentContainerStyle={styles.content}
                            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                        >
                            {members.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                                    <Text style={styles.emptyText}>No members yet</Text>
                                    <Text style={styles.emptySubtext}>Be the first to join!</Text>
                                </View>
                            ) : (
                                members.map((member) => (
                                    <TouchableOpacity key={member.id} onPress={() => router.push(`/profile/${member.profiles?.id}` as any)}>
                                        <Card style={styles.memberCard}>
                                            <View style={styles.memberInfo}>
                                                <View style={styles.memberAvatar}>
                                                    {member.profiles?.avatar_url ? (
                                                        <Image
                                                            source={{ uri: member.profiles.avatar_url }}
                                                            style={styles.memberAvatarImage}
                                                        />
                                                    ) : (
                                                        <Ionicons name="person" size={24} color="#666" />
                                                    )}
                                                </View>
                                                <View style={styles.memberDetails}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <Text style={styles.memberName}>
                                                            {member.profiles?.full_name || 'Anonymous User'}
                                                        </Text>
                                                        {member.profiles?.is_mentor && <MentorBadge size="small" />}
                                                    </View>
                                                    {member.profiles?.grade && (
                                                        <Text style={styles.memberGrade}>{member.profiles.grade}</Text>
                                                    )}
                                                    <Text style={styles.memberJoinDate}>
                                                        Joined {new Date(member.joined_at).toLocaleDateString()}
                                                    </Text>
                                                </View>
                                            </View>
                                        </Card>
                                    </TouchableOpacity>
                                ))
                            )}
                        </ScrollView>
                    )}

                </KeyboardAvoidingView>
            )
            }

            {/* Comments Modal */}
            <Modal
                visible={!!selectedPost}
                animationType="slide"
                onRequestClose={closeComments}
            >
                <SafeAreaView style={styles.container} edges={['top']}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={closeComments} style={styles.backButton}>
                            <Ionicons name="close" size={24} color="#111" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Comments</Text>
                        <View style={{ width: 24 }} />
                    </View>

                    <ScrollView contentContainerStyle={styles.content}>
                        {comments.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="chatbubble-outline" size={48} color="#9CA3AF" />
                                <Text style={styles.emptyText}>No comments yet</Text>
                                <Text style={styles.emptySubtext}>Be the first to comment!</Text>
                            </View>
                        ) : (
                            comments.map((comment) => (
                                <Card key={comment.id} style={styles.commentCard}>
                                    <View style={styles.commentHeader}>
                                        <View style={styles.avatar}>
                                            <Ionicons name="person" size={16} color="#666" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.commentAuthor}>
                                                {comment.profiles?.full_name || 'Anonymous User'}
                                            </Text>
                                            <Text style={styles.commentTime}>
                                                {new Date(comment.created_at).toLocaleDateString()}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.commentContent}>{comment.content}</Text>
                                </Card>
                            ))
                        )}
                    </ScrollView>

                    <View style={styles.commentInputContainer}>
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Write a comment..."
                            value={newComment}
                            onChangeText={setNewComment}
                            multiline
                            placeholderTextColor="#9CA3AF"
                        />
                        <TouchableOpacity
                            style={[styles.commentButton, !newComment.trim() && styles.commentButtonDisabled]}
                            onPress={handlePostComment}
                            disabled={!newComment.trim() || postingComment}
                        >
                            {postingComment ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Ionicons name="send" size={20} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>
        </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', flex: 1, textAlign: 'center' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl * 2 },
    emptyText: { fontSize: 18, fontWeight: '600', color: '#111', marginTop: Spacing.m },
    emptySubtext: { fontSize: 14, color: '#666', marginTop: 4 },
    hubInfo: { padding: Spacing.m, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    hubDescription: { fontSize: 14, color: '#666', marginBottom: Spacing.s },
    hubStats: { flexDirection: 'row', alignItems: 'center', gap: Spacing.m },
    stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statText: { fontSize: 12, color: '#666' },
    categoryBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
    categoryText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
    tabs: { flexDirection: 'row', borderBottomWidth: 2, borderBottomColor: '#F3F4F6' },
    tab: { flex: 1, paddingVertical: Spacing.m, alignItems: 'center' },
    tabActive: { borderBottomWidth: 2, borderBottomColor: '#2563EB' },
    tabText: { fontSize: 14, fontWeight: '600', color: '#666' },
    tabTextActive: { color: '#2563EB' },
    joinPrompt: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
    joinPromptText: { fontSize: 16, color: '#666', marginTop: Spacing.m, marginBottom: Spacing.l, textAlign: 'center' },
    joinButton: { backgroundColor: '#2563EB', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.m, borderRadius: 12 },
    joinButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
    content: { padding: Spacing.m },
    postComposer: { padding: Spacing.m, marginBottom: Spacing.m },
    postInput: { fontSize: 14, color: '#111', minHeight: 60, textAlignVertical: 'top', marginBottom: Spacing.s },
    postButton: { backgroundColor: '#2563EB', paddingVertical: Spacing.s, borderRadius: 8, alignItems: 'center' },
    postButtonDisabled: { backgroundColor: '#9CA3AF' },
    postButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
    postCard: { padding: Spacing.m, marginBottom: Spacing.m },
    postHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.s },
    postAuthor: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s },
    avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
    authorName: { fontSize: 14, fontWeight: '600', color: '#111' },
    postTime: { fontSize: 12, color: '#9CA3AF' },
    postContent: { fontSize: 14, color: '#111', lineHeight: 20, marginBottom: Spacing.m },
    postActions: { flexDirection: 'row', gap: Spacing.l, paddingTop: Spacing.s, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    postAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    postActionText: { fontSize: 12, color: '#666' },
    chatContent: { padding: Spacing.m, flexGrow: 1 },
    messageContainer: { marginBottom: Spacing.s, alignItems: 'flex-start' },
    messageContainerOwn: { alignItems: 'flex-end' },
    messageBubble: { backgroundColor: '#F3F4F6', padding: Spacing.m, borderRadius: 16, maxWidth: '75%' },
    messageBubbleOwn: { backgroundColor: '#2563EB' },
    messageText: { fontSize: 14, color: '#111', marginBottom: 4 },
    messageTextOwn: { color: '#FFFFFF' },
    messageTime: { fontSize: 11, color: '#9CA3AF' },
    messageTimeOwn: { color: '#FFFFFF', opacity: 0.8 },
    chatInput: { flexDirection: 'row', padding: Spacing.m, borderTopWidth: 1, borderTopColor: '#F3F4F6', gap: Spacing.s },
    messageInput: { flex: 1, backgroundColor: '#F9FAFB', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderRadius: 20, fontSize: 14, color: '#111' },
    sendButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center' },
    sendButtonDisabled: { backgroundColor: '#9CA3AF' },
    memberCard: { padding: Spacing.m, marginBottom: Spacing.s },
    memberInfo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.m },
    memberAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
    memberAvatarImage: { width: 40, height: 40, borderRadius: 20 },
    memberDetails: { flex: 1 },
    memberName: { fontSize: 14, fontWeight: '600', color: '#111' },
    memberGrade: { fontSize: 12, color: '#666', marginTop: 2 },
    memberJoinDate: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
    commentCard: { padding: Spacing.m, marginBottom: Spacing.s },
    commentHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s, marginBottom: Spacing.s },
    commentAuthor: { fontSize: 13, fontWeight: '600', color: '#111' },
    commentTime: { fontSize: 11, color: '#9CA3AF' },
    commentContent: { fontSize: 14, color: '#111', lineHeight: 20 },
    commentInputContainer: { flexDirection: 'row', padding: Spacing.m, borderTopWidth: 1, borderTopColor: '#F3F4F6', gap: Spacing.s },
    commentInput: { flex: 1, backgroundColor: '#F9FAFB', paddingHorizontal: Spacing.m, paddingVertical: Spacing.s, borderRadius: 12, fontSize: 14, color: '#111', maxHeight: 100 },
    commentButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center' },
    commentButtonDisabled: { backgroundColor: '#9CA3AF' },
});
