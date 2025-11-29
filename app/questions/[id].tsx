import MentorBadge from '@/components/MentorBadge';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function QuestionDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [replyText, setReplyText] = useState('');
    const [question, setQuestion] = useState<any>(null);
    const [answers, setAnswers] = useState<any[]>([]);
    const [answerComments, setAnswerComments] = useState<Record<string, any[]>>({});
    const [replyingToAnswer, setReplyingToAnswer] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        if (id) fetchQuestionDetails();
    }, [id]);

    const fetchQuestionDetails = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();

            // Fetch question
            const { data: qData, error: qError } = await supabase
                .from('questions')
                .select(`
                    *,
                    profiles:user_id (
                        full_name,
                        avatar_url,
                        grade,
                        is_mentor
                    )
                `)
                .eq('id', id)
                .single();

            if (qError) throw qError;
            setQuestion(qData);

            // Check if saved
            if (user) {
                const { data: savedData, error: savedError } = await supabase
                    .from('saved_questions')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('question_id', id)
                    .maybeSingle();

                if (savedError) console.error('Error checking saved status:', savedError);
                setIsSaved(!!savedData);
            }

            // Fetch answers
            const { data: aData, error: aError } = await supabase
                .from('answers')
                .select(`
                    *,
                    profiles:user_id (
                        full_name,
                        avatar_url,
                        grade,
                        is_mentor
                    )
                `)
                .eq('question_id', id)
                .order('created_at', { ascending: true });

            if (aError) throw aError;
            setAnswers(aData || []);

            // Fetch comments for all answers
            if (aData && aData.length > 0) {
                const answerIds = aData.map(a => a.id);
                const { data: cData, error: cError } = await supabase
                    .from('answer_comments')
                    .select(`
                        *,
                        profiles:user_id (
                            full_name,
                            avatar_url,
                            is_mentor
                        )
                    `)
                    .in('answer_id', answerIds)
                    .order('created_at', { ascending: true });

                if (cError) throw cError;

                // Group comments by answer_id
                const commentsMap: Record<string, any[]> = {};
                cData?.forEach(comment => {
                    if (!commentsMap[comment.answer_id]) {
                        commentsMap[comment.answer_id] = [];
                    }
                    commentsMap[comment.answer_id].push(comment);
                });
                setAnswerComments(commentsMap);
            }

        } catch (error) {
            console.error('Error fetching details:', error);
            Alert.alert('Error', 'Failed to load question details');
        } finally {
            setLoading(false);
        }
    };

    const toggleSave = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert('Error', 'You must be logged in to save questions');
                return;
            }

            if (isSaved) {
                // Unsave
                const { error } = await supabase
                    .from('saved_questions')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('question_id', id);

                if (error) {
                    console.error('Error removing saved question:', error);
                    throw error;
                }
                setIsSaved(false);
            } else {
                // Save
                const { error } = await supabase
                    .from('saved_questions')
                    .insert({ user_id: user.id, question_id: id });

                if (error) {
                    if (error.code === '23505') {
                        // Already saved
                        setIsSaved(true);
                        return;
                    }
                    console.error('Error saving question:', error);
                    throw error;
                }
                setIsSaved(true);
            }
        } catch (error: any) {
            console.error('Error toggling save:', error);
            Alert.alert('Error', `Failed to update save status: ${error.message}`);
        }
    };

    const handleShare = async () => {
        try {
            const result = await Share.share({
                message: `Check out this question on VersionLearn: ${question?.title}`,
            });

            if (result.action === Share.sharedAction) {
                if (result.activityType) {
                    // shared with activity type of result.activityType
                } else {
                    // shared
                }
            } else if (result.action === Share.dismissedAction) {
                // dismissed
            }
        } catch (error: any) {
            Alert.alert(error.message);
        }
    };

    const handlePost = async () => {
        if (!replyText.trim()) return;

        try {
            setSubmitting(true);
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                Alert.alert('Error', 'You must be logged in to reply');
                return;
            }

            if (replyingToAnswer) {
                // Post comment on answer
                const { error } = await supabase
                    .from('answer_comments')
                    .insert({
                        answer_id: replyingToAnswer.id,
                        user_id: user.id,
                        content: replyText.trim(),
                    });

                if (error) throw error;
            } else {
                // Post new answer
                const { error } = await supabase
                    .from('answers')
                    .insert({
                        question_id: id,
                        user_id: user.id,
                        body: replyText.trim(),
                    });

                if (error) throw error;
            }

            setReplyText('');
            setReplyingToAnswer(null);
            fetchQuestionDetails(); // Refresh content
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to post');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { borderBottomWidth: 0 }]}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text>Loading...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!question) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text>Question not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={handleShare}>
                        <Ionicons name="share-outline" size={24} color="#111" />
                    </TouchableOpacity>
                    <TouchableOpacity style={{ marginLeft: 16 }} onPress={toggleSave}>
                        <Ionicons
                            name={isSaved ? "bookmark" : "bookmark-outline"}
                            size={24}
                            color={isSaved ? "#2563EB" : "#111"}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Question */}
                <View style={styles.questionContainer}>
                    <TouchableOpacity style={styles.userInfo} onPress={() => router.push(`/profile/${question.user_id}` as any)}>
                        <Image
                            source={{ uri: question.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                            style={styles.avatar}
                        />
                        <View>
                            <View style={styles.nameRow}>
                                <Text style={styles.userName}>{question.profiles?.full_name || 'Anonymous'}</Text>
                                {question.profiles?.is_mentor && <MentorBadge size="small" />}
                            </View>
                            <Text style={styles.timeText}>{new Date(question.created_at).toLocaleDateString()}</Text>
                        </View>
                    </TouchableOpacity>

                    <Text style={styles.title}>{question.title}</Text>
                    <Text style={styles.body}>{question.body}</Text>

                    <View style={styles.tagsRow}>
                        {question.tags?.map((tag: string, index: number) => (
                            <View key={index} style={styles.tag}>
                                <Text style={styles.tagText}>{tag}</Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.statsRow}>
                        <TouchableOpacity style={styles.voteButton}>
                            <Ionicons name="arrow-up" size={20} color="#666" />
                            <Text style={styles.voteCount}>{question.upvotes}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.voteButton}>
                            <Ionicons name="arrow-down" size={20} color="#666" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.commentButton}>
                            <Ionicons name="chatbubble-outline" size={20} color="#666" />
                            <Text style={styles.statsCommentText}>{answers.length} Answers</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Answers Section */}
                <View style={styles.answersSection}>
                    <Text style={styles.sectionTitle}>Answers</Text>

                    {answers.length === 0 ? (
                        <Text style={{ color: '#666', fontStyle: 'italic' }}>No answers yet. Be the first to reply!</Text>
                    ) : (
                        answers.map((answer) => (
                            <Card key={answer.id} style={styles.answerCard} variant="elevated">
                                <View style={styles.answerHeader}>
                                    <TouchableOpacity style={styles.userInfo} onPress={() => router.push(`/profile/${answer.user_id}` as any)}>
                                        <Image
                                            source={{ uri: answer.profiles?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                                            style={styles.avatarSmall}
                                        />
                                        <View>
                                            <View style={styles.nameRow}>
                                                <Text style={styles.userNameSmall}>{answer.profiles?.full_name || 'Anonymous'}</Text>
                                                {answer.profiles?.is_mentor && <MentorBadge size="small" />}
                                            </View>
                                            <Text style={styles.timeText}>{new Date(answer.created_at).toLocaleDateString()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                    {answer.is_accepted && (
                                        <View style={styles.acceptedBadge}>
                                            <Ionicons name="checkmark" size={12} color="#fff" />
                                            <Text style={styles.acceptedText}>Accepted</Text>
                                        </View>
                                    )}
                                </View>

                                <Text style={styles.answerBody}>{answer.body}</Text>

                                <View style={styles.answerFooter}>
                                    <View style={styles.voteContainer}>
                                        <Ionicons name="arrow-up" size={16} color="#666" />
                                        <Text style={styles.voteCountSmall}>{answer.upvotes}</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => setReplyingToAnswer(answer)}>
                                        <Text style={styles.replyLink}>Reply</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Render Comments */}
                                {answerComments[answer.id]?.length > 0 && (
                                    <View style={styles.commentsSection}>
                                        {answerComments[answer.id].map((comment: any) => (
                                            <View key={comment.id} style={styles.commentItem}>
                                                <View style={styles.commentHeader}>
                                                    <Text style={styles.commentUser}>
                                                        {comment.profiles?.full_name}
                                                        {comment.profiles?.is_mentor && <MentorBadge size="small" />}
                                                    </Text>
                                                    <Text style={styles.commentTime}>
                                                        {new Date(comment.created_at).toLocaleDateString()}
                                                    </Text>
                                                </View>
                                                <Text style={styles.commentText}>{comment.content}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </Card>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Reply Input */}
            <View style={styles.inputContainer}>
                {replyingToAnswer && (
                    <View style={styles.replyingToBar}>
                        <Text style={styles.replyingToText}>
                            Replying to {replyingToAnswer.profiles?.full_name}
                        </Text>
                        <TouchableOpacity onPress={() => setReplyingToAnswer(null)}>
                            <Ionicons name="close-circle" size={20} color="#666" />
                        </TouchableOpacity>
                    </View>
                )}
                <View style={styles.inputRow}>
                    <TextInput
                        style={styles.input}
                        placeholder={replyingToAnswer ? "Write a reply..." : "Write an answer..."}
                        value={replyText}
                        onChangeText={setReplyText}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.sendButton, (!replyText.trim() || submitting) && styles.sendButtonDisabled]}
                        disabled={!replyText.trim() || submitting}
                        onPress={handlePost}
                    >
                        <Ionicons name="send" size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>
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
    headerActions: {
        flexDirection: 'row',
    },
    content: {
        paddingBottom: 80, // Space for input
    },
    questionContainer: {
        padding: Spacing.l,
        borderBottomWidth: 8,
        borderBottomColor: '#F9FAFB',
    },
    userInfo: {
        flexDirection: 'row',
        gap: Spacing.s,
        marginBottom: Spacing.m,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
    },
    avatarSmall: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
    },
    userNameSmall: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 12,
        gap: 2,
    },
    verifiedText: {
        fontSize: 10,
        color: '#10B981',
        fontWeight: '600',
    },
    timeText: {
        fontSize: 12,
        color: '#666',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.s,
    },
    body: {
        fontSize: 16,
        color: '#374151',
        lineHeight: 24,
        marginBottom: Spacing.m,
    },
    tagsRow: {
        flexDirection: 'row',
        marginBottom: Spacing.l,
    },
    tag: {
        backgroundColor: '#F3F4F6',
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 16,
    },
    tagText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#4B5563',
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.l,
        paddingTop: Spacing.m,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    voteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    voteCount: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    commentButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginLeft: 'auto',
    },
    statsCommentText: {
        fontSize: 14,
        color: '#666',
    },
    answersSection: {
        padding: Spacing.l,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
    },
    answerCard: {
        padding: Spacing.m,
        marginBottom: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    answerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.s,
    },
    acceptedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#10B981',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 12,
        gap: 4,
    },
    acceptedText: {
        fontSize: 10,
        color: '#fff',
        fontWeight: 'bold',
    },
    answerBody: {
        fontSize: 14,
        color: '#374151',
        lineHeight: 22,
        marginBottom: Spacing.m,
    },
    answerFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    voteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    voteCountSmall: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    replyLink: {
        fontSize: 12,
        fontWeight: '600',
        color: '#2563EB',
    },
    inputContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'column',
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: Spacing.m,
    },
    input: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 14,
        maxHeight: 100,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#2563EB',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: '#93C5FD',
    },
    commentsSection: {
        marginTop: Spacing.m,
        paddingTop: Spacing.m,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: Spacing.m,
    },
    commentItem: {
        backgroundColor: '#F9FAFB',
        padding: Spacing.s,
        borderRadius: 8,
    },
    commentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    commentUser: {
        fontSize: 12,
        fontWeight: '600',
        color: '#111',
        flexDirection: 'row',
        alignItems: 'center',
    },
    commentTime: {
        fontSize: 10,
        color: '#666',
    },
    commentText: {
        fontSize: 12,
        color: '#374151',
        lineHeight: 18,
    },
    replyingToBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: Spacing.s,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    replyingToText: {
        fontSize: 12,
        color: '#2563EB',
        fontWeight: '500',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
        width: '100%',
    },
});
