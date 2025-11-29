import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ACHIEVEMENTS = [
    {
        id: '1',
        title: 'Math Wizard',
        description: 'Completed Advanced Calculus',
        icon: 'calculator',
        color: '#2563EB',
        bg: '#DBEAFE',
    },
    {
        id: '2',
        title: 'Code Master',
        description: 'Built First Web App',
        icon: 'code-slash',
        color: '#4F46E5', // Indigo
        bg: '#E0E7FF',
    },
    {
        id: '3',
        title: 'Science Pro',
        description: 'Perfect Score in Physics',
        icon: 'flask',
        color: '#7C3AED', // Violet
        bg: '#EDE9FE',
    },
];

const SUBJECT_PROGRESS = [
    {
        id: '1',
        subject: 'Mathematics',
        progress: 0.75,
        color: '#2563EB',
        icon: 'calculator',
        iconBg: '#DBEAFE',
    },
    {
        id: '2',
        subject: 'Physics',
        progress: 0.60,
        color: '#9333EA', // Purple
        icon: 'flask',
        iconBg: '#F3E8FF',
    },
    {
        id: '3',
        subject: 'Programming',
        progress: 0.45,
        color: '#10B981', // Green
        icon: 'code-slash',
        iconBg: '#D1FAE5',
    },
];

const PERSONAL_INFO = [
    { label: 'Full Name', value: 'Sarah Johnson' },
    { label: 'Grade Level', value: 'Grade 11' },
    { label: 'Interests', value: 'Data Science, AI, Mathematics' },
    { label: 'Learning Goals', value: 'Master Advanced Statistics' },
];

export default function ProfileScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editName, setEditName] = useState('');
    const [editGrade, setEditGrade] = useState('');

    useEffect(() => {
        if (user) {
            getProfile();
        }
    }, [user]);

    async function getProfile() {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user?.id)
                .single();

            if (error) {
                console.error('Error fetching profile:', error);
            }

            if (data) {
                setProfile(data);
                setEditName(data.full_name || '');
                setEditGrade(data.grade || '');
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        } finally {
            setLoading(false);
        }
    }

    const handleImageSelection = () => {
        Alert.alert(
            "Change Profile Photo",
            "Choose an image from your device",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Choose from Library", onPress: pickImage },
                { text: "Choose from Drive", onPress: pickDocument }
            ]
        );
    };

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.5,
            });

            if (!result.canceled) {
                uploadAvatar(result.assets[0].uri);
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true,
            });

            if (!result.canceled) {
                uploadAvatar(result.assets[0].uri);
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to pick document');
        }
    };

    const uploadAvatar = async (uri: string) => {
        try {
            setUploading(true);

            const response = await fetch(uri);
            const blob = await response.blob();
            const arrayBuffer = await new Response(blob).arrayBuffer();
            const fileExt = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
            const fileName = `${user?.id}/${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, arrayBuffer, {
                    contentType: blob.type,
                    upsert: true,
                });

            if (uploadError) {
                throw uploadError;
            }

            const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);

            if (data) {
                await updateProfile({ avatar_url: data.publicUrl });
            }

        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setUploading(false);
        }
    };

    const updateProfile = async (updates: any) => {
        try {
            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', user?.id);

            if (error) {
                throw error;
            }

            setProfile({ ...profile, ...updates });
            Alert.alert('Success', 'Profile updated successfully');
            setShowEditModal(false);
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const handleUpdateProfile = () => {
        if (!editName || !editGrade) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }
        updateProfile({ full_name: editName, grade: editGrade });
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Top Bar */}
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.screenTitle}>Profile</Text>
                    <View style={{ width: 24 }} />
                </View>

                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.avatarContainer}>
                        <Image
                            source={{ uri: profile?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                            style={styles.avatar}
                        />
                        <TouchableOpacity style={styles.cameraButton} onPress={handleImageSelection} disabled={uploading}>
                            {uploading ? (
                                <Ionicons name="hourglass" size={14} color="#fff" />
                            ) : (
                                <Ionicons name="camera" size={14} color="#fff" />
                            )}
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.name}>{profile?.full_name || 'User'}</Text>
                    <Text style={styles.subtitle}>{profile?.grade || 'Student'} • Aspiring Data Scientist</Text>



                    <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                        <TouchableOpacity style={styles.editButton} onPress={() => setShowEditModal(true)}>
                            <Ionicons name="pencil" size={16} color="#2563EB" />
                            <Text style={styles.editButtonText}>Edit Profile</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.editButton} onPress={() => router.push('/saved')}>
                            <Ionicons name="bookmark" size={16} color="#2563EB" />
                            <Text style={styles.editButtonText}>Saved Items</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Tabs */}
                <View style={styles.tabsContainer}>
                    <TouchableOpacity style={[styles.tabItem, styles.tabItemActive]}>
                        <Ionicons name="school" size={20} color="#2563EB" />
                        <Text style={[styles.tabText, styles.tabTextActive]}>Overview</Text>
                        <View style={styles.activeIndicator} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tabItem}>
                        <Ionicons name="bar-chart-outline" size={20} color="#666" />
                        <Text style={styles.tabText}>Progress</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tabItem}>
                        <Ionicons name="trophy-outline" size={20} color="#666" />
                        <Text style={styles.tabText}>Achievements</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tabItem}>
                        <Ionicons name="settings-outline" size={20} color="#666" />
                        <Text style={styles.tabText}>Settings</Text>
                    </TouchableOpacity>
                </View>

                {/* Recent Achievements */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Recent Achievements</Text>
                        <TouchableOpacity>
                            <Text style={styles.seeAll}>View All</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                        {ACHIEVEMENTS.map((item) => (
                            <Card key={item.id} style={styles.achievementCard} variant="elevated">
                                <View style={[styles.achievementIcon, { backgroundColor: item.bg }]}>
                                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                                </View>
                                <Text style={styles.achievementTitle}>{item.title}</Text>
                                <Text style={styles.achievementDesc}>{item.description}</Text>
                            </Card>
                        ))}
                    </ScrollView>
                </View>

                {/* Subject Progress */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Subject Progress</Text>
                    <View style={styles.progressList}>
                        {SUBJECT_PROGRESS.map((item) => (
                            <Card key={item.id} style={styles.progressCard} variant="elevated">
                                <View style={styles.progressHeader}>
                                    <View style={styles.subjectInfo}>
                                        <View style={[styles.subjectIcon, { backgroundColor: item.iconBg }]}>
                                            <Ionicons name={item.icon as any} size={20} color={item.color} />
                                        </View>
                                        <Text style={styles.subjectName}>{item.subject}</Text>
                                    </View>
                                    <TouchableOpacity>
                                        <Text style={styles.detailsLink}>Details</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.progressBarBg}>
                                    <View style={[styles.progressBarFill, { width: `${item.progress * 100}%`, backgroundColor: item.color }]} />
                                </View>
                            </Card>
                        ))}
                    </View>
                </View>

                {/* Monthly Summary */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Monthly Summary</Text>
                    <Card style={styles.summaryCard} variant="elevated">
                        <View style={styles.summaryGrid}>
                            <View style={styles.summaryItem}>
                                <View style={[styles.summaryIcon, { backgroundColor: '#DBEAFE' }]}>
                                    <Ionicons name="time" size={16} color="#2563EB" />
                                </View>
                                <View>
                                    <Text style={styles.summaryLabel}>Study Hours</Text>
                                    <Text style={styles.summaryValue}>48.5</Text>
                                </View>
                            </View>
                            <View style={styles.summaryItem}>
                                <View style={[styles.summaryIcon, { backgroundColor: '#DBEAFE' }]}>
                                    <Ionicons name="book" size={16} color="#2563EB" />
                                </View>
                                <View>
                                    <Text style={styles.summaryLabel}>Assignments</Text>
                                    <Text style={styles.summaryValue}>24</Text>
                                </View>
                            </View>
                            <View style={styles.summaryItem}>
                                <View style={[styles.summaryIcon, { backgroundColor: '#DBEAFE' }]}>
                                    <Ionicons name="rocket" size={16} color="#2563EB" />
                                </View>
                                <View>
                                    <Text style={styles.summaryLabel}>Best Subject</Text>
                                    <Text style={styles.summaryValue}>Math</Text>
                                </View>
                            </View>
                            <View style={styles.summaryItem}>
                                <View style={[styles.summaryIcon, { backgroundColor: '#DBEAFE' }]}>
                                    <Ionicons name="star" size={16} color="#2563EB" />
                                </View>
                                <View>
                                    <Text style={styles.summaryLabel}>Achievements</Text>
                                    <Text style={styles.summaryValue}>12</Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.summaryFooter}>
                            <View style={styles.activeRow}>
                                <Ionicons name="calendar" size={16} color="#666" />
                                <Text style={styles.activeText}>Most Active: Monday</Text>
                            </View>
                            <TouchableOpacity style={styles.shareButton}>
                                <Ionicons name="share-social-outline" size={16} color="#2563EB" />
                                <Text style={styles.shareText}>Share</Text>
                            </TouchableOpacity>
                        </View>
                    </Card>
                </View>

                {/* Personal Information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Personal Information</Text>
                    <Card style={styles.infoCard} variant="elevated">
                        {PERSONAL_INFO.map((item, index) => (
                            <TouchableOpacity
                                key={item.label}
                                style={[
                                    styles.infoItem,
                                    index !== PERSONAL_INFO.length - 1 && styles.infoItemBorder
                                ]}
                            >
                                <View>
                                    <Text style={styles.infoLabel}>{item.label}</Text>
                                    <Text style={styles.infoValue}>{item.value}</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                            </TouchableOpacity>
                        ))}
                    </Card>
                </View>
            </ScrollView>

            {/* Edit Profile Modal */}
            <Modal
                visible={showEditModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowEditModal(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowEditModal(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setShowEditModal(false)}>
                                <Ionicons name="close" size={24} color="#111" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Full Name</Text>
                            <TextInput
                                style={styles.input}
                                value={editName}
                                onChangeText={setEditName}
                                placeholder="Enter your full name"
                            />
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Grade Level</Text>
                            <TextInput
                                style={styles.input}
                                value={editGrade}
                                onChangeText={setEditGrade}
                                placeholder="Enter your grade"
                            />
                        </View>

                        <TouchableOpacity style={styles.saveButton} onPress={handleUpdateProfile}>
                            <Text style={styles.saveButtonText}>Save Changes</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        paddingBottom: Spacing.xl,
    },
    header: {
        alignItems: 'center',
        padding: Spacing.l,
        paddingTop: Spacing.xl,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: Spacing.m,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
    },
    cameraButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#2563EB',
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: Spacing.m,
    },

    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    editButtonText: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '600',
    },
    tabsContainer: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        marginBottom: Spacing.l,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: Spacing.m,
        gap: 4,
    },
    tabItemActive: {
        // Active styles handled by conditional rendering of indicator
    },
    tabText: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    tabTextActive: {
        color: '#2563EB',
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: 2,
        backgroundColor: '#2563EB',
    },
    section: {
        paddingHorizontal: Spacing.m,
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
    seeAll: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '600',
    },
    horizontalScroll: {
        marginHorizontal: -Spacing.m,
        paddingHorizontal: Spacing.m,
    },
    achievementCard: {
        width: 140,
        padding: Spacing.m,
        marginRight: Spacing.m,
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    achievementIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    achievementTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111',
        textAlign: 'center',
        marginBottom: 4,
    },
    achievementDesc: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
    },
    progressList: {
        gap: Spacing.m,
    },
    progressCard: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    subjectInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
    },
    subjectIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    subjectName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111',
    },
    detailsLink: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '600',
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 3,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    summaryCard: {
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    summaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.l,
        marginBottom: Spacing.m,
    },
    summaryItem: {
        width: '45%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
    },
    summaryIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#666',
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
    },
    summaryFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: Spacing.m,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    activeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    activeText: {
        fontSize: 12,
        color: '#666',
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    shareText: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '600',
    },
    infoCard: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        padding: 0,
    },
    infoItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.m,
    },
    infoItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    infoLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.m,
        paddingVertical: Spacing.s,
    },
    backButton: {
        padding: 4,
    },
    screenTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: Spacing.l,
        paddingBottom: Spacing.xl + 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.l,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111',
    },
    formGroup: {
        marginBottom: Spacing.m,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#374151',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
        color: '#111',
    },
    saveButton: {
        backgroundColor: '#2563EB',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: Spacing.m,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
