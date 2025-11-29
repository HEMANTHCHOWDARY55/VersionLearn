import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Colors, Spacing } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const GRADES = [
    '6th Grade',
    '7th Grade',
    '8th Grade',
    '9th Grade',
    '10th Grade',
    '11th Grade',
    '12th Grade',
    'Undergraduate (Bachelor\'s)',
    'Postgraduate (Master\'s)',
    'Ph.D.',
    'Post-Doc',
    'Educator / Teacher',
    'Professional',
    'Lifelong Learner'
];

const MENTOR_TYPES = [
    { value: 'teacher', label: 'Teacher/Educator' },
    { value: 'phd_student', label: 'Ph.D Student' },
    { value: 'employee', label: 'Employee/Professional' },
];

export default function SignupScreen() {
    const router = useRouter();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [grade, setGrade] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [showGradePicker, setShowGradePicker] = useState(false);
    const [profileImage, setProfileImage] = useState<string | null>(null);

    // Mentor registration states
    const [isMentor, setIsMentor] = useState(false);
    const [mentorType, setMentorType] = useState('');
    const [showMentorTypePicker, setShowMentorTypePicker] = useState(false);

    const handleImageSelection = () => {
        Alert.alert(
            "Select Profile Photo",
            "Choose an image from your device",
            [
                {
                    text: "Cancel",
                    style: "cancel"
                },
                {
                    text: "Choose from Library",
                    onPress: pickImage
                },
                {
                    text: "Choose from Drive",
                    onPress: pickDocument
                }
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
                setProfileImage(result.assets[0].uri);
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
                setProfileImage(result.assets[0].uri);
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to pick document');
        }
    };

    const uploadProfileImage = async (userId: string, imageUri: string): Promise<string | null> => {
        try {
            // Convert URI to blob
            const response = await fetch(imageUri);
            const blob = await response.blob();

            const fileExt = imageUri.split('.').pop();
            const fileName = `${userId}-${Date.now()}.${fileExt}`;
            const filePath = `avatars/${fileName}`;

            // Upload to Supabase Storage
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, blob, {
                    contentType: 'image/jpeg',
                    upsert: true,
                });

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error) {
            console.error('Error uploading profile image:', error);
            return null;
        }
    };

    const handleSignup = async () => {
        if (!email || !password || !name) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }
        if (!grade) {
            Alert.alert('Error', 'Please select your grade level');
            return;
        }
        if (!agreed) {
            Alert.alert('Error', 'Please agree to the Terms & Conditions');
            return;
        }
        if (isMentor && !mentorType) {
            Alert.alert('Error', 'Please select your mentor type');
            return;
        }

        setLoading(true);
        try {
            // Step 1: Sign up the user
            const { error, data } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        grade: grade,
                        is_mentor: isMentor,
                        mentor_type: isMentor ? mentorType : null,
                    },
                },
            });

            if (error) {
                Alert.alert('Error', error.message);
                setLoading(false);
                return;
            }

            // Step 2: Upload profile image if selected
            if (profileImage && data.user) {
                const avatarUrl = await uploadProfileImage(data.user.id, profileImage);

                // Step 3: Update profile with avatar URL
                if (avatarUrl) {
                    await supabase
                        .from('profiles')
                        .update({ avatar_url: avatarUrl })
                        .eq('id', data.user.id);
                }
            }

            // Step 4: Navigate to next screen
            if (data.session) {
                router.replace('/(auth)/onboarding');
            } else {
                Alert.alert('Success', 'Please check your email for verification!');
                router.replace('/(auth)/login');
            }
        } catch (error: any) {
            console.error('Signup error:', error);
            Alert.alert('Error', 'An error occurred during signup');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Join VersionLearn</Text>
                        <Text style={styles.subtitle}>Learn, grow, collaborate</Text>
                    </View>

                    {/* Profile Image Upload */}
                    <View style={styles.profileImageContainer}>
                        <TouchableOpacity style={styles.profileImagePlaceholder} onPress={handleImageSelection}>
                            {profileImage ? (
                                <Image source={{ uri: profileImage }} style={styles.profileImage} />
                            ) : (
                                <>
                                    <Ionicons name="camera" size={32} color="#2563EB" />
                                    <View style={styles.addIconBadge}>
                                        <Ionicons name="add" size={16} color="#fff" />
                                    </View>
                                </>
                            )}
                        </TouchableOpacity>
                        <Text style={styles.profileImageText}>
                            {profileImage ? 'Change Profile Photo' : 'Add Profile Photo'}
                        </Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Full Name</Text>
                            <Input
                                placeholder="Enter your full name"
                                value={name}
                                onChangeText={setName}
                                containerStyle={styles.inputContainer}
                                inputContainerStyle={styles.inputWrapper}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Email</Text>
                            <Input
                                placeholder="Enter your email"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                containerStyle={styles.inputContainer}
                                inputContainerStyle={styles.inputWrapper}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Password</Text>
                            <Input
                                placeholder="Create a password"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                rightIcon={
                                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                        <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={Colors.text.secondary} />
                                    </TouchableOpacity>
                                }
                                containerStyle={styles.inputContainer}
                                inputContainerStyle={styles.inputWrapper}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Grade Level</Text>
                            <TouchableOpacity
                                style={[styles.inputWrapper, styles.selectButton]}
                                onPress={() => setShowGradePicker(true)}
                            >
                                <Text style={[styles.selectText, !grade && styles.placeholderText]}>
                                    {grade || "Select your grade"}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color={Colors.text.secondary} />
                            </TouchableOpacity>
                        </View>

                        {/* Mentor Registration */}
                        <View style={styles.mentorSection}>
                            <TouchableOpacity
                                style={styles.mentorToggle}
                                onPress={() => {
                                    setIsMentor(!isMentor);
                                    if (isMentor) setMentorType('');
                                }}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.checkbox, isMentor && styles.checkboxChecked]}>
                                    {isMentor && <Ionicons name="checkmark" size={14} color="#fff" />}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.mentorToggleText}>Register as Mentor</Text>
                                    <Text style={styles.mentorToggleSubtext}>
                                        For Teachers, Ph.D Students, and Professionals
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            {isMentor && (
                                <View style={styles.mentorTypeContainer}>
                                    <Text style={styles.label}>Mentor Type</Text>
                                    <TouchableOpacity
                                        style={[styles.inputWrapper, styles.selectButton]}
                                        onPress={() => setShowMentorTypePicker(true)}
                                    >
                                        <Text style={[styles.selectText, !mentorType && styles.placeholderText]}>
                                            {MENTOR_TYPES.find(t => t.value === mentorType)?.label || "Select mentor type"}
                                        </Text>
                                        <Ionicons name="chevron-down" size={20} color={Colors.text.secondary} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>

                        <TouchableOpacity
                            style={styles.checkboxContainer}
                            onPress={() => setAgreed(!agreed)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                                {agreed && <Ionicons name="checkmark" size={14} color="#fff" />}
                            </View>
                            <Text style={styles.checkboxText}>
                                I agree to the Terms & Conditions and <Text style={styles.linkText}>Privacy Policy</Text>
                            </Text>
                        </TouchableOpacity>

                        <Button
                            title="Create Account"
                            onPress={handleSignup}
                            loading={loading}
                            size="large"
                            style={styles.signupButton}
                            textStyle={styles.signupButtonText}
                        />
                    </View>

                    <View style={styles.dividerContainer}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>Or continue with</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    <Button
                        title="Continue with Google"
                        variant="secondary"
                        onPress={() => { }}
                        size="large"
                        icon={<Image source={require('@/assets/images/google-logo.png')} style={{ width: 20, height: 20 }} />}
                        style={styles.googleButton}
                        textStyle={styles.googleButtonText}
                    />

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                            <Text style={styles.loginText}>Sign in</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Grade Selection Modal */}
            <Modal
                visible={showGradePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowGradePicker(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowGradePicker(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Grade</Text>
                            <TouchableOpacity onPress={() => setShowGradePicker(false)}>
                                <Ionicons name="close" size={24} color="#111" />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={GRADES}
                            keyExtractor={(item) => item}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.gradeItem}
                                    onPress={() => {
                                        setGrade(item);
                                        setShowGradePicker(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.gradeItemText,
                                        grade === item && styles.gradeItemTextSelected
                                    ]}>
                                        {item}
                                    </Text>
                                    {grade === item && (
                                        <Ionicons name="checkmark" size={20} color="#2563EB" />
                                    )}
                                </TouchableOpacity>
                            )}
                            showsVerticalScrollIndicator={false}
                        />
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Mentor Type Selection Modal */}
            <Modal
                visible={showMentorTypePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowMentorTypePicker(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowMentorTypePicker(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Mentor Type</Text>
                            <TouchableOpacity onPress={() => setShowMentorTypePicker(false)}>
                                <Ionicons name="close" size={24} color="#111" />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={MENTOR_TYPES}
                            keyExtractor={(item) => item.value}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.gradeItem}
                                    onPress={() => {
                                        setMentorType(item.value);
                                        setShowMentorTypePicker(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.gradeItemText,
                                        mentorType === item.value && styles.gradeItemTextSelected
                                    ]}>
                                        {item.label}
                                    </Text>
                                    {mentorType === item.value && (
                                        <Ionicons name="checkmark" size={20} color="#2563EB" />
                                    )}
                                </TouchableOpacity>
                            )}
                            showsVerticalScrollIndicator={false}
                        />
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
    keyboardView: {
        flex: 1,
    },
    content: {
        padding: Spacing.l,
        paddingBottom: Spacing.xl,
    },
    header: {
        marginBottom: Spacing.l,
        alignItems: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: Spacing.xs,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
    },
    profileImageContainer: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    profileImagePlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#EFF6FF', // Light blue bg
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.s,
        borderWidth: 1,
        borderColor: '#DBEAFE',
        overflow: 'hidden',
    },
    profileImage: {
        width: '100%',
        height: '100%',
    },
    addIconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#2563EB',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    profileImageText: {
        color: '#2563EB',
        fontSize: 14,
        fontWeight: '600',
    },
    form: {
        gap: Spacing.m,
    },
    inputGroup: {
        gap: Spacing.xs,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#374151',
    },
    inputContainer: {
        marginBottom: 0,
    },
    inputWrapper: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.m,
    },
    selectButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.m,
        height: 50, // Match typical input height
    },
    selectText: {
        fontSize: 16,
        color: '#111',
    },
    placeholderText: {
        color: '#9CA3AF', // Matches placeholder color
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.s,
        marginTop: Spacing.xs,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 2,
    },
    checkboxChecked: {
        backgroundColor: '#2563EB',
        borderColor: '#2563EB',
    },
    checkboxText: {
        flex: 1,
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    linkText: {
        color: '#2563EB',
        fontWeight: '500',
    },
    signupButton: {
        backgroundColor: '#2563EB',
        marginTop: Spacing.s,
        borderRadius: BorderRadius.l,
    },
    signupButtonText: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: Spacing.xl,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E5E7EB',
    },
    dividerText: {
        marginHorizontal: Spacing.m,
        color: '#9CA3AF',
        fontSize: 14,
    },
    googleButton: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: BorderRadius.l,
    },
    googleButtonText: {
        color: '#374151',
        fontWeight: '600',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: Spacing.xl,
    },
    footerText: {
        color: '#6B7280',
        fontSize: 14,
    },
    loginText: {
        color: '#2563EB',
        fontWeight: '600',
        fontSize: 14,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        padding: Spacing.l,
        maxHeight: '70%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.m,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
    },
    gradeItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    gradeItemText: {
        fontSize: 16,
        color: '#374151',
    },
    gradeItemTextSelected: {
        color: '#2563EB',
        fontWeight: '600',
    },
    // Mentor Styles
    mentorSection: {
        marginBottom: Spacing.m,
    },
    mentorToggle: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.s,
        padding: Spacing.m,
        backgroundColor: '#F9FAFB',
        borderRadius: BorderRadius.m,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    mentorToggleText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#111',
        marginBottom: 2,
    },
    mentorToggleSubtext: {
        fontSize: 12,
        color: '#666',
    },
    mentorTypeContainer: {
        marginTop: Spacing.m,
        gap: Spacing.xs,
    },
});
