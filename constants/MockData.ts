export interface Lesson {
    id: string;
    title: string;
    type: 'video' | 'article' | 'quiz' | 'project';
    duration: string;
    isCompleted: boolean;
    isLocked: boolean;
    videoUrl?: string; // For video lessons
    content?: string; // For article/project lessons
}

export interface Module {
    id: string;
    title: string;
    lessons: Lesson[];
}

export interface Course {
    id: string;
    title: string;
    description: string;
    instructor: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    estimatedHours: number;
    rating: number;
    students: number;
    image: string;
    category: string;
    color: string;
    bgColor: string;
    icon: string;
    modules: Module[];
}

export const COURSES: Course[] = [
    {
        id: 'd1a62601-9274-4575-968c-1022017411d1',
        title: 'React Native Fundamentals',
        description: 'Master the basics of React Native. Learn to build cross-platform mobile apps using JavaScript and React. This course covers components, navigation, styling, and state management.',
        instructor: 'Hemanth Kumar',
        difficulty: 'Beginner',
        estimatedHours: 12,
        rating: 4.8,
        students: 1250,
        image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500&auto=format&fit=crop&q=60',
        category: 'Development',
        color: '#2563EB',
        bgColor: '#DBEAFE',
        icon: 'code-slash',
        modules: [
            {
                id: 'm1',
                title: 'Getting Started',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741101', title: 'Introduction to React Native', type: 'video', duration: '10:00', isCompleted: true, isLocked: false, videoUrl: 'https://youtu.be/hn80mWvP-9g?si=b2x_yyqQmFCq5HrG' },
                    { id: 'd1a62601-9274-4575-968c-102201741102', title: 'Setting up the Environment', type: 'video', duration: '15 min', isCompleted: true, isLocked: false, videoUrl: 'https://youtu.be/y6DwGxe2E_k?si=DaudKGE3g8qoMF0T' },
                    { id: 'd1a62601-9274-4575-968c-102201741103', title: 'Your First App', type: 'video', duration: '30 min', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/YysKbNk1tj0?si=YTtOY6s_OLV1chlN' },
                ]
            },
            {
                id: 'm2',
                title: 'Core Components',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741104', title: 'View, Text, and Image', type: 'video', duration: '12:00', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/UCbRTaX6i7g?si=5Q27qD-WLdwE6yJx' },
                    { id: 'd1a62601-9274-4575-968c-102201741105', title: 'Styling with Flexbox', type: 'video', duration: '20:00', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/R2eqAgR_KlU?si=y9SOcx0nDy9pdB7-' },
                    { id: 'd1a62601-9274-4575-968c-102201741106', title: 'Building a Layout', type: 'video', duration: '45 min', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/Fo95XFCHEcg?si=mEmLCn5o34ekX6Kj' },
                ]
            },
            {
                id: 'm3',
                title: 'Navigation',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741107', title: 'React Navigation Basics', type: 'video', duration: '15:00', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/OmQCU-3KPms?si=QRuOHq0KRnaqpTfL' },
                    { id: 'd1a62601-9274-4575-968c-102201741108', title: 'Stack vs Tab Navigation', type: 'video', duration: '10 min', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/D4XAhkjJXD4?si=GxmkEXfAGvzY2ffD' },
                ]
            }
        ]
    },
    {
        id: 'd1a62601-9274-4575-968c-1022017411d2',
        title: 'Python for Data Science',
        description: 'Learn Python programming specifically for Data Science. Cover libraries like NumPy, Pandas, and Matplotlib to analyze and visualize data.',
        instructor: 'Sarah Lee',
        difficulty: 'Beginner',
        estimatedHours: 15,
        rating: 4.9,
        students: 2100,
        image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&auto=format&fit=crop&q=60',
        category: 'Data Science',
        color: '#4F46E5',
        bgColor: '#E0E7FF',
        icon: 'logo-python',
        modules: [
            {
                id: 'm1',
                title: 'Python Basics',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741201', title: 'Variables and Types', type: 'video', duration: '08:00', isCompleted: true, isLocked: false, videoUrl: 'https://youtu.be/LKFrQXaoSMQ?si=fyw-FjtlYykpAiZU' },
                    { id: 'd1a62601-9274-4575-968c-102201741202', title: 'Control Flow', type: 'video', duration: '12:00', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/Zp5MuPOtsSY?si=xPUkGVYbV2De_Kaf' },
                ]
            },
            {
                id: 'm2',
                title: 'Data Analysis with Pandas',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741203', title: 'DataFrames', type: 'video', duration: '20 min', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/OUnnuKHbmbU?si=0mJChmgACHQeId3P' },
                    { id: 'd1a62601-9274-4575-968c-102201741204', title: 'Data Cleaning', type: 'video', duration: '1h', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/Ck0QgwiCEIs?si=M2axk12y3I348kMb' },
                ]
            }
        ]
    },
    {
        id: 'd1a62601-9274-4575-968c-1022017411d3',
        title: 'UI/UX Design Principles',
        description: 'Understand the fundamentals of User Interface and User Experience design. Learn to create beautiful and functional digital products.',
        instructor: 'Alex Chen',
        difficulty: 'Intermediate',
        estimatedHours: 10,
        rating: 4.7,
        students: 950,
        image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=500&auto=format&fit=crop&q=60',
        category: 'Design',
        color: '#EC4899',
        bgColor: '#FCE7F3',
        icon: 'color-palette',
        modules: [
            {
                id: 'm1',
                title: 'Design Thinking',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741301', title: 'Empathize and Define', type: 'video', duration: '10:00', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/gHGN6hs2gZY?si=HwpiStwWw1wU1gl6' },
                    { id: 'd1a62601-9274-4575-968c-102201741302', title: 'Ideation Techniques', type: 'video', duration: '15 min', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/0iUH1uLJBQo?si=EChM9QVjuYYLlecg' },
                ]
            },
            {
                id: 'm2',
                title: 'Visual Design',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741303', title: 'Color Theory', type: 'video', duration: '14:00', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/-4lMJ4is2pE?si=MKQrABOtJNp046gP' },
                    { id: 'd1a62601-9274-4575-968c-102201741304', title: 'Typography', type: 'video', duration: '12:00', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/GCluIaNmOG0?si=mWRjW4aQr1J-2ROr' },
                ]
            }
        ]
    },
    {
        id: 'd1a62601-9274-4575-968c-1022017411d4',
        title: 'Digital Marketing Masterclass',
        description: 'A comprehensive guide to modern digital marketing. SEO, Social Media, Email Marketing, and Analytics.',
        instructor: 'Emily Davis',
        difficulty: 'Beginner',
        estimatedHours: 20,
        rating: 4.6,
        students: 1800,
        image: 'https://images.unsplash.com/photo-1533750349088-cd8773a6575c?w=500&auto=format&fit=crop&q=60',
        category: 'Marketing',
        color: '#10B981',
        bgColor: '#D1FAE5',
        icon: 'megaphone',
        modules: [
            {
                id: 'm1',
                title: 'SEO Fundamentals',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741401', title: 'Keyword Research', type: 'video', duration: '15:00', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/NadiT0HYt4Y?si=e_18Z3mzFxNfcg9Z' },
                    { id: 'd1a62601-9274-4575-968c-102201741402', title: 'On-Page Optimization', type: 'video', duration: '20 min', isCompleted: false, isLocked: false, videoUrl: 'https://youtu.be/zem1UgrI2HM?si=shBMRpE3c90Gmqqc' },
                ]
            },
            {
                id: 'm2',
                title: 'Social Media Strategy',
                lessons: [
                    { id: 'd1a62601-9274-4575-968c-102201741403', title: 'Content Calendar', type: 'video', duration: '45 min', isCompleted: false, isLocked: true, videoUrl: 'https://youtu.be/aksqq35XCYg?si=L0fnUNnt9ORmqHSl' },
                ]
            }
        ]
    }
];
