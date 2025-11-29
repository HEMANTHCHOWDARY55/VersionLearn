/**
 * VersionLearn Design System - Colors
 * A premium, dark-mode first palette with vibrant accents.
 */

const tintColorLight = '#2f95dc';
const tintColorDark = '#fff';

export const Colors = {
    light: {
        text: '#000',
        background: '#fff',
        tint: tintColorLight,
        tabIconDefault: '#ccc',
        tabIconSelected: tintColorLight,
    },
    dark: {
        text: '#fff',
        background: '#000',
        tint: tintColorDark,
        tabIconDefault: '#ccc',
        tabIconSelected: tintColorDark,
    },
    // Custom Premium Palette
    primary: '#2563EB', // Bright Blue
    secondary: '#10B981', // Emerald Green
    accent: '#F59E0B', // Amber

    background: {
        default: '#FFFFFF', // White
        paper: '#F9FAFB', // Very Light Grey
        subtle: '#E5E7EB', // Light Grey Border
    },

    text: {
        primary: '#111827', // Gray 900
        secondary: '#4B5563', // Gray 600
        muted: '#9CA3AF', // Gray 400
    },

    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
};

export const Spacing = {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
    xxl: 48,
};

export const BorderRadius = {
    s: 8,
    m: 12,
    l: 16,
    xl: 24,
    round: 9999,
};
