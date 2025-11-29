# Signup Screen Mentor Registration - Code to Add

## Step 1: Add MENTOR_TYPES constant (after GRADES array, around line 28)

```tsx
const MENTOR_TYPES = [
    { value: 'teacher', label: 'Teacher/Educator' },
    { value: 'phd_student', label: 'Ph.D Student' },
    { value: 'employee', label: 'Employee/Professional' },
];
```

## Step 2: Add mentor state variables (after line 40)

```tsx
// Mentor registration states
const [isMentor, setIsMentor] = useState(false);
const [mentorType, setMentorType] = useState('');
const [showMentorTypePicker, setShowMentorTypePicker] = useState(false);
```

## Step 3: Add validation in handleSignup (after line 107)

```tsx
if (isMentor && !mentorType) {
    Alert.alert('Error', 'Please select your mentor type');
    return;
}
```

## Step 4: Update signup options (replace lines 114-119)

```tsx
options: {
    data: {
        full_name: name,
        grade: grade,
        is_mentor: isMentor,
        mentor_type: isMentor ? mentorType : null,
    },
},
```

## Step 5: Add Mentor UI (after Grade Level input, before Terms checkbox, around line 230)

```tsx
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
```

## Step 6: Add Mentor Type Picker Modal (after Grade Selection Modal, before closing SafeAreaView)

```tsx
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
```

## Step 7: Add styles (at the end of StyleSheet.create, before closing parenthesis)

```tsx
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
```

---

## Summary

This adds:
1. ✅ Mentor type constants
2. ✅ State management for mentor registration
3. ✅ Validation for mentor type selection
4. ✅ UI toggle for "Register as Mentor"
5. ✅ Conditional mentor type dropdown
6. ✅ Mentor type picker modal
7. ✅ Proper styling

The mentor data (`is_mentor` and `mentor_type`) will be saved to the user's metadata during signup and synced to the profiles table automatically.
