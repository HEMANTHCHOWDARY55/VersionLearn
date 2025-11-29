import { BorderRadius, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
    const router = useRouter();

    // Notification State
    const [newAnswers, setNewAnswers] = useState(false);
    const [mentorUpdates, setMentorUpdates] = useState(false);
    const [challengeUpdates, setChallengeUpdates] = useState(false);
    const [communityPosts, setCommunityPosts] = useState(false);

    // Privacy State
    const [visibility, setVisibility] = useState('friends'); // public, friends, private

    // Preferences State
    const [darkMode, setDarkMode] = useState(false);
    const [soundEffects, setSoundEffects] = useState(false);

    const renderSectionHeader = (title: string) => (
        <Text style={styles.sectionHeader}>{title}</Text>
    );

    const renderMenuItem = (icon: string, label: string, onPress?: () => void, showChevron = true) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            <View style={styles.menuItemLeft}>
                <Ionicons name={icon as any} size={22} color="#666" />
                <Text style={styles.menuItemLabel}>{label}</Text>
            </View>
            {showChevron && <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />}
        </TouchableOpacity>
    );

    const renderToggleItem = (icon: string, label: string, subtitle: string | null, value: boolean, onValueChange: (val: boolean) => void) => (
        <View style={styles.menuItem}>
            <View style={styles.menuItemLeft}>
                <Ionicons name={icon as any} size={22} color="#666" />
                <View>
                    <Text style={styles.menuItemLabel}>{label}</Text>
                    {subtitle && <Text style={styles.menuItemSubtitle}>{subtitle}</Text>}
                </View>
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
                thumbColor={'#fff'}
            />
        </View>
    );

    const renderRadioItem = (label: string, value: string) => (
        <TouchableOpacity style={styles.radioItem} onPress={() => setVisibility(value)}>
            <View style={[styles.radioCircle, visibility === value && styles.radioCircleSelected]}>
                {visibility === value && <View style={styles.radioInnerCircle} />}
            </View>
            <Text style={styles.radioLabel}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>


                {/* Account */}
                {renderSectionHeader('Account')}
                {renderMenuItem('person-outline', 'Personal Information', () => router.push('/personal-info'))}
                {renderMenuItem('shield-checkmark-outline', 'Password & Security', () => router.push('/password-security'))}
                {renderMenuItem('key-outline', 'Two-Factor Authentication', undefined, false)}
                <View style={styles.comingSoonBadge}>
                    <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>
                {renderMenuItem('link-outline', 'Connected Accounts', undefined, false)}
                <View style={styles.comingSoonBadge}>
                    <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>

                {/* Notifications */}
                {renderSectionHeader('Notifications')}
                {renderToggleItem('notifications-outline', 'New Answers', 'Get notified when you receive new answers', newAnswers, setNewAnswers)}
                {renderToggleItem('mail-outline', 'Mentor Updates', 'Receive updates from your mentors', mentorUpdates, setMentorUpdates)}
                {renderToggleItem('trophy-outline', 'Challenge Updates', 'Stay updated on your challenge progress', challengeUpdates, setChallengeUpdates)}
                {renderToggleItem('people-outline', 'Community Posts', 'Get notified about new community posts', communityPosts, setCommunityPosts)}

                {/* Privacy */}
                {renderSectionHeader('Privacy')}
                <Text style={styles.subSectionHeader}>Profile Visibility</Text>
                <View style={styles.radioGroup}>
                    {renderRadioItem('Public', 'public')}
                    {renderRadioItem('Friends Only', 'friends')}
                    {renderRadioItem('Private', 'private')}
                </View>
                <TouchableOpacity style={styles.downloadButton}>
                    <Text style={styles.downloadButtonText}>Download My Data</Text>
                </TouchableOpacity>

                {/* Preferences */}
                {renderSectionHeader('Preferences')}
                <TouchableOpacity style={styles.menuItem}>
                    <View style={styles.menuItemLeft}>
                        <Ionicons name="globe-outline" size={22} color="#666" />
                        <Text style={styles.menuItemLabel}>Language</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={styles.valueText}>English (US)</Text>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </View>
                </TouchableOpacity>
                {renderToggleItem('moon-outline', 'Dark Mode', null, darkMode, setDarkMode)}
                {renderToggleItem('volume-medium-outline', 'Sound Effects', null, soundEffects, setSoundEffects)}

                {/* Support */}
                {renderSectionHeader('Support')}
                {renderMenuItem('help-circle-outline', 'Help Center')}
                {renderMenuItem('mail-outline', 'Contact Support')}
                {renderMenuItem('document-text-outline', 'Terms of Service')}
                {renderMenuItem('lock-closed-outline', 'Privacy Policy')}

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.versionText}>Version 2.0.1 (201)</Text>
                    <Text style={styles.copyrightText}>© 2024 Learning App. All rights reserved.</Text>
                    <TouchableOpacity style={styles.signOutButton} onPress={() => router.replace('/(auth)/login')}>
                        <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                        <Text style={styles.signOutText}>Sign Out</Text>
                    </TouchableOpacity>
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
    content: {
        paddingBottom: Spacing.xl,
    },

    sectionHeader: {
        fontSize: 14,
        color: '#666',
        marginTop: Spacing.l,
        marginBottom: Spacing.s,
        marginLeft: Spacing.m,
    },
    subSectionHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111',
        marginLeft: Spacing.m,
        marginBottom: Spacing.s,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.m,
        paddingHorizontal: Spacing.m,
        backgroundColor: '#fff',
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
        flex: 1,
    },
    menuItemLabel: {
        fontSize: 16,
        color: '#111',
    },
    menuItemSubtitle: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    valueText: {
        fontSize: 14,
        color: '#666',
    },
    radioGroup: {
        paddingHorizontal: Spacing.m,
        marginBottom: Spacing.m,
    },
    radioItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        gap: Spacing.m,
    },
    radioCircle: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioCircleSelected: {
        borderColor: '#2563EB',
    },
    radioInnerCircle: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#2563EB',
    },
    radioLabel: {
        fontSize: 16,
        color: '#111',
    },
    downloadButton: {
        marginHorizontal: Spacing.m,
        paddingVertical: Spacing.m,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    downloadButtonText: {
        fontSize: 16,
        color: '#111',
        fontWeight: '500',
    },
    footer: {
        alignItems: 'center',
        marginTop: Spacing.xl,
        paddingBottom: Spacing.xl,
        gap: 8,
    },
    versionText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    copyrightText: {
        fontSize: 12,
        color: '#9CA3AF',
        marginBottom: Spacing.m,
    },
    signOutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    signOutText: {
        fontSize: 16,
        color: '#EF4444',
        fontWeight: '600',
    },
    comingSoonBadge: {
        marginLeft: Spacing.m,
        marginTop: -8,
        marginBottom: 8,
    },
    comingSoonText: {
        fontSize: 11,
        color: '#F59E0B',
        fontWeight: '600',
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
        marginLeft: 38,
    },
});
