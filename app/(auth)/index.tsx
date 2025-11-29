import { Button } from '@/components/ui/Button';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function WelcomeScreen() {
    const router = useRouter();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {/* Top Title */}
                <Text style={styles.topTitle}>VersionLearn</Text>

                {/* Central Illustration */}
                <View style={styles.illustrationContainer}>
                    <View style={styles.mainCircle}>
                        {/* Graduation Cap */}
                        <View style={styles.capContainer}>
                            <Ionicons name="school" size={40} color="#111" />
                        </View>

                        {/* Eyes */}
                        <View style={styles.eyesContainer}>
                            <View style={styles.eye} />
                            <View style={styles.eye} />
                        </View>
                    </View>

                    {/* Floating Elements */}
                    <View style={[styles.floatingIcon, styles.iconBook]}>
                        <Ionicons name="book" size={24} color="#BFDBFE" />
                    </View>
                    <View style={[styles.floatingIcon, styles.iconCap]}>
                        <Ionicons name="school-outline" size={30} color="#BFDBFE" />
                    </View>
                    <View style={[styles.floatingDot, styles.dot1]} />
                    <View style={[styles.floatingDot, styles.dot2]} />
                </View>

                {/* Bottom Content */}
                <View style={styles.bottomContent}>
                    <Text style={styles.title}>Welcome to VersionLearn!</Text>
                    <Text style={styles.subtitle}>
                        A smarter way to learn, collaborate, and grow!
                    </Text>

                    <View style={styles.actions}>
                        <Button
                            title="Get Started"
                            onPress={() => router.push('/(auth)/signup')}
                            size="large"
                            style={styles.getStartedButton}
                            textStyle={styles.getStartedButtonText}
                        />
                        <Button
                            title="I already have an account"
                            variant="ghost"
                            onPress={() => router.push('/(auth)/login')}
                            style={styles.loginButton}
                            textStyle={styles.loginButtonText}
                        />
                    </View>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF', // White background as per mockup
    },
    content: {
        flex: 1,
        alignItems: 'center',
        paddingTop: Spacing.xl,
    },
    topTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#2563EB', // Blue color
        marginTop: Spacing.l,
    },
    illustrationContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        position: 'relative',
    },
    mainCircle: {
        width: width * 0.6,
        height: width * 0.6,
        borderRadius: (width * 0.6) / 2,
        borderWidth: 20,
        borderColor: '#2563EB', // Blue border
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    capContainer: {
        position: 'absolute',
        top: -25,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 10,
    },
    eyesContainer: {
        flexDirection: 'row',
        gap: 20,
    },
    eye: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#111',
    },
    floatingIcon: {
        position: 'absolute',
    },
    iconBook: {
        bottom: 40,
        left: 40,
        backgroundColor: '#EFF6FF',
        padding: 8,
        borderRadius: 8,
    },
    iconCap: {
        top: 40,
        right: 40,
        opacity: 0.5,
    },
    floatingDot: {
        position: 'absolute',
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#BFDBFE',
    },
    dot1: {
        top: 60,
        left: 20,
    },
    dot2: {
        top: 20,
        right: 20,
    },
    bottomContent: {
        width: '100%',
        padding: Spacing.l,
        alignItems: 'center',
        paddingBottom: Spacing.xl * 2,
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
        marginBottom: Spacing.xl,
        lineHeight: 24,
    },
    actions: {
        width: '100%',
        gap: Spacing.s,
    },
    getStartedButton: {
        backgroundColor: '#2563EB',
        borderRadius: BorderRadius.l,
        width: '100%',
    },
    getStartedButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    loginButton: {
        width: '100%',
    },
    loginButtonText: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 16,
    },
});
