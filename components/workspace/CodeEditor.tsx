import { BorderRadius, Spacing } from '@/constants/Colors';
import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

interface CodeEditorProps {
    content: string;
    onChange: (text: string) => void;
    language?: string;
    readOnly?: boolean;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
    content,
    onChange,
    language = 'javascript',
    readOnly = false,
}) => {
    // A very basic syntax highlighter could be implemented here,
    // but for MVP we will stick to a clean monospaced input.

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.languageBadge}>{language.toUpperCase()}</Text>
            </View>
            <ScrollView style={styles.scrollContainer}>
                <TextInput
                    style={styles.input}
                    multiline
                    value={content}
                    onChangeText={onChange}
                    editable={!readOnly}
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    textAlignVertical="top"
                />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1E1E1E', // VS Code dark theme background
        borderRadius: BorderRadius.m,
        overflow: 'hidden',
    },
    header: {
        backgroundColor: '#252526',
        paddingHorizontal: Spacing.s,
        paddingVertical: Spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    languageBadge: {
        color: '#CCCCCC',
        fontSize: 10,
        fontWeight: 'bold',
    },
    scrollContainer: {
        flex: 1,
    },
    input: {
        flex: 1,
        color: '#D4D4D4', // VS Code default text color
        fontFamily: 'SpaceMono', // Ensure this font is loaded
        fontSize: 14,
        padding: Spacing.m,
        minHeight: 200,
        lineHeight: 20,
    },
});
