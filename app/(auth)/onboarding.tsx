import { Button } from '@/components/ui/Button';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const SLIDES = [
    {
        id: '1',
        title: 'Learn by Doing',
        description: 'Master new skills by building real-world projects. No more passive watching.',
        icon: 'hammer-outline' as const,
    },
    {
        id: '2',
        title: 'Collaborate with Peers',
        description: 'Join a community of learners. Review code, share insights, and grow together.',
        icon: 'people-outline' as const,
    },
    {
        id: '3',
        title: 'Track Your Progress',
        description: 'Visualize your journey with a detailed dashboard and build a portfolio that stands out.',
        icon: 'stats-chart-outline' as const,
    },
];

export default function OnboardingScreen() {
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);

    const handleNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
        } else {
            router.replace('/(auth)/interests');
        }
    };

    const handleSkip = () => {
        router.replace('/(auth)/interests');
    };

    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index);
        }
    }).current;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleSkip}>
                    <Text style={styles.skipText}>Skip</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                ref={flatListRef}
                data={SLIDES}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View style={styles.slide}>
                        <View style={styles.imageContainer}>
                            <View style={styles.iconCircle}>
                                <Ionicons name={item.icon} size={64} color="#fff" />
                            </View>
                        </View>
                        <Text style={styles.title}>{item.title}</Text>
                        <Text style={styles.description}>{item.description}</Text>
                    </View>
                )}
            />

            <View style={styles.footer}>
                <View style={styles.pagination}>
                    {SLIDES.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                currentIndex === index && styles.dotActive
                            ]}
                        />
                    ))}
                </View>

                <Button
                    title={currentIndex === SLIDES.length - 1 ? "Get Started" : "Next"}
                    onPress={handleNext}
                    size="large"
                    style={styles.button}
                />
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
        padding: Spacing.m,
        alignItems: 'flex-end',
    },
    skipText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '500',
    },
    slide: {
        width: width,
        padding: Spacing.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    imageContainer: {
        marginBottom: Spacing.xxl,
    },
    iconCircle: {
        width: 120,
        height: 120,
        backgroundColor: '#2563EB',
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#2563EB',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.m,
        textAlign: 'center',
    },
    description: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: Spacing.m,
    },
    footer: {
        padding: Spacing.xl,
        gap: Spacing.xl,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.s,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E5E7EB',
    },
    dotActive: {
        backgroundColor: '#2563EB',
        width: 24,
    },
    button: {
        backgroundColor: '#2563EB',
        borderRadius: BorderRadius.l,
    },
});
