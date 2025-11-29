import { BorderRadius, Spacing } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PasswordSecurityScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    // Password fields
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Show/hide password states
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const validatePassword = (password: string): string | null => {
        if (password.length < 8) {
            return 'Password must be at least 8 characters long';
        }
        if (!/[A-Z]/.test(password)) {
            return 'Password must contain at least one uppercase letter';
        }
        if (!/[a-z]/.test(password)) {
            return 'Password must contain at least one lowercase letter';
        }
        if (!/[0-9]/.test(password)) {
            return 'Password must contain at least one number';
        }
        return null;
    };

    const handleChangePassword = async () => {
        // Validation
        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'New passwords do not match');
            return;
        }

        if (currentPassword === newPassword) {
            Alert.alert('Error', 'New password must be different from current password');
            return;
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            Alert.alert('Invalid Password', passwordError);
            return;
        }

        try {
            setLoading(true);

            // First, verify current password by attempting to sign in
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: user?.email || '',
                password: currentPassword,
            });

            if (signInError) {
                Alert.alert('Error', 'Current password is incorrect');
                return;
            }

            // Update password
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword,
            });

            if (updateError) throw updateError;

            Alert.alert(
                'Success',
                'Your password has been changed successfully',
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            setCurrentPassword('');
                            setNewPassword('');
                            setConfirmPassword('');
                            router.back();
                        },
                    },
                ]
            );
        } catch (error: any) {
            console.error('Error changing password:', error);
            Alert.alert('Error', error.message || 'Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    const getPasswordStrength = (password: string): { strength: string; color: string; width: string } => {
        if (!password) return { strength: '', color: '#E5E7EB', width: '0%' };

        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[a-z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        if (score <= 2) return { strength: 'Weak', color: '#EF4444', width: '33%' };
        if (score <= 4) return { strength: 'Medium', color: '#F59E0B', width: '66%' };
        return { strength: 'Strong', color: '#10B981', width: '100%' };
    };

    const passwordStrength = getPasswordStrength(newPassword);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Password & Security</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Info Card */}
                <View style={styles.infoCard}>
                    <Ionicons name="information-circle" size={24} color="#2563EB" />
                    <Text style={styles.infoText}>
                        Choose a strong password to keep your account secure
                    </Text>
                </View>

                {/* Change Password Form */}
                <View style={styles.form}>
                    <Text style={styles.sectionTitle}>Change Password</Text>

                    {/* Current Password */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Current Password</Text>
                        <View style={styles.passwordInput}>
                            <TextInput
                                style={styles.input}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                placeholder="Enter current password"
                                placeholderTextColor="#9CA3AF"
                                secureTextEntry={!showCurrent}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                onPress={() => setShowCurrent(!showCurrent)}
                                style={styles.eyeButton}
                            >
                                <Ionicons
                                    name={showCurrent ? 'eye-off' : 'eye'}
                                    size={20}
                                    color="#666"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* New Password */}
                    <View style={styles.field}>
                        <Text style={styles.label}>New Password</Text>
                        <View style={styles.passwordInput}>
                            <TextInput
                                style={styles.input}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                placeholder="Enter new password"
                                placeholderTextColor="#9CA3AF"
                                secureTextEntry={!showNew}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                onPress={() => setShowNew(!showNew)}
                                style={styles.eyeButton}
                            >
                                <Ionicons
                                    name={showNew ? 'eye-off' : 'eye'}
                                    size={20}
                                    color="#666"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Password Strength Indicator */}
                        {newPassword.length > 0 && (
                            <View style={styles.strengthContainer}>
                                <View style={styles.strengthBar}>
                                    <View
                                        style={[
                                            styles.strengthFill,
                                            { width: passwordStrength.width, backgroundColor: passwordStrength.color },
                                        ]}
                                    />
                                </View>
                                <Text style={[styles.strengthText, { color: passwordStrength.color }]}>
                                    {passwordStrength.strength}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Confirm Password */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Confirm New Password</Text>
                        <View style={styles.passwordInput}>
                            <TextInput
                                style={styles.input}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                placeholder="Confirm new password"
                                placeholderTextColor="#9CA3AF"
                                secureTextEntry={!showConfirm}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                onPress={() => setShowConfirm(!showConfirm)}
                                style={styles.eyeButton}
                            >
                                <Ionicons
                                    name={showConfirm ? 'eye-off' : 'eye'}
                                    size={20}
                                    color="#666"
                                />
                            </TouchableOpacity>
                        </View>
                        {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                            <Text style={styles.errorText}>Passwords do not match</Text>
                        )}
                    </View>
                </View>

                {/* Password Requirements */}
                <View style={styles.requirementsCard}>
                    <Text style={styles.requirementsTitle}>Password Requirements:</Text>
                    <View style={styles.requirement}>
                        <Ionicons
                            name={newPassword.length >= 8 ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={newPassword.length >= 8 ? '#10B981' : '#9CA3AF'}
                        />
                        <Text style={styles.requirementText}>At least 8 characters</Text>
                    </View>
                    <View style={styles.requirement}>
                        <Ionicons
                            name={/[A-Z]/.test(newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={/[A-Z]/.test(newPassword) ? '#10B981' : '#9CA3AF'}
                        />
                        <Text style={styles.requirementText}>One uppercase letter</Text>
                    </View>
                    <View style={styles.requirement}>
                        <Ionicons
                            name={/[a-z]/.test(newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={/[a-z]/.test(newPassword) ? '#10B981' : '#9CA3AF'}
                        />
                        <Text style={styles.requirementText}>One lowercase letter</Text>
                    </View>
                    <View style={styles.requirement}>
                        <Ionicons
                            name={/[0-9]/.test(newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={/[0-9]/.test(newPassword) ? '#10B981' : '#9CA3AF'}
                        />
                        <Text style={styles.requirementText}>One number</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Save Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                    onPress={handleChangePassword}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={styles.saveButtonText}>Change Password</Text>
                    )}
                </TouchableOpacity>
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
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    content: {
        padding: Spacing.m,
        paddingBottom: 100,
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.m,
        padding: Spacing.m,
        backgroundColor: '#EFF6FF',
        borderRadius: BorderRadius.m,
        marginBottom: Spacing.l,
    },
    infoText: {
        flex: 1,
        fontSize: 14,
        color: '#1E40AF',
        lineHeight: 20,
    },
    form: {
        gap: Spacing.l,
        marginBottom: Spacing.l,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    field: {
        gap: Spacing.s,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    passwordInput: {
        position: 'relative',
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
        padding: Spacing.m,
        paddingRight: 48,
        fontSize: 16,
        color: '#111',
        backgroundColor: '#FFFFFF',
    },
    eyeButton: {
        position: 'absolute',
        right: Spacing.m,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },
    strengthContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
        marginTop: 8,
    },
    strengthBar: {
        flex: 1,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        overflow: 'hidden',
    },
    strengthFill: {
        height: '100%',
        borderRadius: 2,
    },
    strengthText: {
        fontSize: 12,
        fontWeight: '600',
        minWidth: 60,
    },
    errorText: {
        fontSize: 12,
        color: '#EF4444',
        marginTop: 4,
    },
    requirementsCard: {
        padding: Spacing.m,
        backgroundColor: '#F9FAFB',
        borderRadius: BorderRadius.m,
        gap: Spacing.s,
    },
    requirementsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
        marginBottom: 4,
    },
    requirement: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
    },
    requirementText: {
        fontSize: 14,
        color: '#666',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: Spacing.m,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    saveButton: {
        backgroundColor: '#2563EB',
        paddingVertical: Spacing.m,
        borderRadius: BorderRadius.m,
        alignItems: 'center',
    },
    saveButtonDisabled: {
        opacity: 0.6,
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});
