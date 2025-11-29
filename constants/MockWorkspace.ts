export interface FileNode {
    id: string;
    name: string;
    type: 'file' | 'folder';
    content?: string; // Only for files
    language?: string; // 'javascript', 'html', 'css', etc.
    children?: FileNode[]; // Only for folders
    isOpen?: boolean; // For UI state
}

export const MOCK_FILES: FileNode[] = [
    {
        id: 'root',
        name: 'root',
        type: 'folder',
        children: [
            {
                id: 'src',
                name: 'src',
                type: 'folder',
                children: [
                    {
                        id: 'app.js',
                        name: 'App.js',
                        type: 'file',
                        language: 'javascript',
                        content: `import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Hello, VersionLearn!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});`
                    },
                    {
                        id: 'utils.js',
                        name: 'utils.js',
                        type: 'file',
                        language: 'javascript',
                        content: `export const formatDate = (date) => {
  return new Date(date).toLocaleDateString();
};`
                    }
                ]
            },
            {
                id: 'package.json',
                name: 'package.json',
                type: 'file',
                language: 'json',
                content: `{
  "name": "my-project",
  "version": "1.0.0",
  "main": "src/App.js"
}`
            },
            {
                id: 'readme.md',
                name: 'README.md',
                type: 'file',
                language: 'markdown',
                content: `# My Awesome Project

This is a sample project created in VersionLearn.`
            }
        ]
    }
];
