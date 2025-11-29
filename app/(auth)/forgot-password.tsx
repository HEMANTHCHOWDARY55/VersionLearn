import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [isSent, setIsSent] = useState(false);

    const handleSendLink = async () => {
        setLoading(true);
        // TODO: Implement actual password reset logic
        setTimeout(() => {
            setLoading(false);
            setIsSent(true);
        }, 1500);
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.content}
            >
                <View style={styles.header}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="lock-closed" size={32} color="#fff" />
                    </View>
                    <Text style={styles.title}>Forgot Your Password?</Text>
                    <Text style={styles.subtitle}>
                        Don't worry! Enter your registered email to reset your password.
                    </Text>
                </View>

                {!isSent ? (
                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Email address</Text>
                            <Input
                                placeholder="example@email.com"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                leftIcon={<Ionicons name="mail-outline" size={20} color={Colors.text.secondary} />}
                                containerStyle={styles.inputContainer}
                                inputContainerStyle={styles.inputWrapper}
                            />
                        </View>

                        <Button
                            title="Send Reset Link"
                            onPress={handleSendLink}
                            loading={loading}
                            size="large"
                            style={styles.sendButton}
                            textStyle={styles.sendButtonText}
                        />
                    </View>
                ) : (
                    <View style={styles.successContainer}>
                        <View style={styles.successHeader}>
                            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                            <Text style={styles.successTitle}>Reset link sent successfully!</Text>
                        </View>
                        <Text style={styles.successMessage}>
                            Check your email for a reset link. Follow the instructions to create a new password.
                        </Text>
                        <TouchableOpacity onPress={handleSendLink} disabled={loading}>
                            <Text style={styles.resendLink}>Resend Link</Text>
                        </TouchableOpacity>
                    </View>
                )}

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Remembered your password? </Text>
                    <TouchableOpacity onPress={() => router.back()}>
                        <Text style={styles.loginText}>Login here</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        flex: 1,
        padding: Spacing.l,
        justifyContent: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    iconContainer: {
        width: 64,
        height: 64,
        backgroundColor: '#2563EB',
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.l,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.s,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: Spacing.m,
    },
    form: {
        gap: Spacing.xl,
    },
    inputGroup: {
        gap: Spacing.xs,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    inputContainer: {
        marginBottom: 0,
    },
    inputWrapper: {
        backgroundColor: '#F9FAFB', // Very light grey for input background
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
    },
    sendButton: {
        backgroundColor: '#2563EB',
        borderRadius: BorderRadius.l,
    },
    sendButtonText: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    successContainer: {
        alignItems: 'center',
        gap: Spacing.m,
        paddingHorizontal: Spacing.m,
    },
    successHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.s,
    },
    successTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#10B981',
    },
    successMessage: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        lineHeight: 20,
    },
    resendLink: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 14,
        marginTop: Spacing.s,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: Spacing.xxl,
    },
    footerText: {
        color: '#666',
        fontSize: 14,
    },
    loginText: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 14,
    },
});
