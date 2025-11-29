import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing } from '@/constants/Colors';
import { COURSES } from '@/constants/MockData';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProgress } from '@/contexts/UserProgressContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { enrolledCourseIds, getCourseProgress } = useUserProgress();
  const [profile, setProfile] = useState<any>(null);
  const [courseEnrollments, setCourseEnrollments] = useState<Record<string, number>>({});
  const [courseRatings, setCourseRatings] = useState<Record<string, { avg: number | null; count: number }>>({});

  const [challenges, setChallenges] = useState<any[]>([]);
  const [topContributors, setTopContributors] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        getProfile();
        fetchEnrollmentCounts();
        fetchCourseRatings();
        fetchGamificationData();
      }
    }, [user])
  );

  async function fetchGamificationData() {
    try {
      // Fetch active challenges
      const { data: challengesData } = await supabase
        .from('challenges')
        .select('*, user_challenges(progress, completed)')
        .gte('end_date', new Date().toISOString())
        .order('end_date', { ascending: true })
        .limit(3);

      if (challengesData) {
        // Process challenges to include user progress
        const processedChallenges = challengesData.map(c => ({
          ...c,
          user_progress: c.user_challenges?.[0]?.progress || 0,
          completed: c.user_challenges?.[0]?.completed || false
        }));
        setChallenges(processedChallenges);
      }

      // Fetch top contributors
      const { data: contributorsData } = await supabase
        .rpc('get_top_contributors', { limit_count: 5 });

      if (contributorsData) {
        setTopContributors(contributorsData);
      }

    } catch (error) {
      console.error('Error fetching gamification data:', error);
    }
  }

  async function getProfile() {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (data) {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }

  async function fetchEnrollmentCounts() {
    try {
      // Fetch enrollment counts
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('path_id');

      const counts: Record<string, number> = {};
      enrollments?.forEach(e => {
        counts[e.path_id] = (counts[e.path_id] || 0) + 1;
      });
      setCourseEnrollments(counts);
    } catch (error) {
      console.error('Error fetching enrollment counts:', error);
    }
  }

  async function fetchCourseRatings() {
    try {
      const { data: reviews } = await supabase
        .from('course_reviews')
        .select('course_id, rating');

      const ratingData: Record<string, { total: number; count: number }> = {};
      reviews?.forEach(r => {
        if (!ratingData[r.course_id]) {
          ratingData[r.course_id] = { total: 0, count: 0 };
        }
        ratingData[r.course_id].total += r.rating;
        ratingData[r.course_id].count += 1;
      });

      const ratings: Record<string, { avg: number | null; count: number }> = {};
      COURSES.forEach(course => {
        const data = ratingData[course.id];
        ratings[course.id] = {
          avg: data ? data.total / data.count : null,
          count: data?.count || 0,
        };
      });
      setCourseRatings(ratings);
    } catch (error) {
      console.error('Error fetching course ratings:', error);
    }
  }

  // Filter courses based on enrollment
  const enrolledCoursesList = COURSES.filter(c => enrolledCourseIds.includes(c.id)).map(course => ({
    ...course,
    progress: getCourseProgress(course.id),
  }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => router.push('/profile')}>
              <View style={styles.avatarContainer}>
                <Image
                  source={{ uri: profile?.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                  style={styles.avatar}
                />
              </View>
            </TouchableOpacity>
            <Text style={styles.brandName}>VersionLearn</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/notifications')}>
            <View style={styles.iconButton}>
              <Ionicons name="notifications-outline" size={24} color="#111" />
              <View style={styles.notificationBadge} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.greetingContainer}>
          <Text style={styles.greeting}>Good Morning, {profile?.full_name?.split(' ')[0] || 'Student'}</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        </View>

        {/* Continue Learning */}
        {enrolledCoursesList.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Continue Learning</Text>
              <TouchableOpacity onPress={() => router.push('/my-courses')}>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
              {enrolledCoursesList.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/path/${course.id}`)}
                >
                  <Card style={styles.progressCard} variant="elevated">
                    <View style={styles.progressHeader}>
                      <View>
                        <Text style={styles.progressSubject}>{course.title}</Text>
                        <Text style={styles.progressUnit}>{course.difficulty}</Text>
                      </View>
                      <View style={styles.progressCircle}>
                        <Text style={styles.progressPercent}>{Math.round(course.progress)}%</Text>
                      </View>
                    </View>
                    <View style={styles.continueButton}>
                      <Text style={styles.continueButtonText}>Continue</Text>
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : (
          /* Welcome / Start Learning Banner for new users */
          <View style={styles.section}>
            <Card style={[styles.progressCard, { width: '100%', backgroundColor: '#2563EB' }]} variant="elevated">
              <View style={styles.progressHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.progressSubject, { color: '#fff', fontSize: 20 }]}>Start Your Journey</Text>
                  <Text style={[styles.progressUnit, { color: '#E0E7FF', marginTop: 4 }]}>
                    Explore our courses and start learning today.
                  </Text>
                </View>
                <View style={[styles.progressCircle, { borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Ionicons name="rocket" size={20} color="#fff" />
                </View>
              </View>
              <TouchableOpacity
                style={[styles.continueButton, { backgroundColor: '#fff' }]}
                onPress={() => router.push('/(tabs)/search')}
              >
                <Text style={[styles.continueButtonText, { color: '#2563EB' }]}>Browse Courses</Text>
              </TouchableOpacity>
            </Card>
          </View>
        )}

        {/* Popular Courses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Courses</Text>
            <TouchableOpacity onPress={() => router.push('/all-courses')}>
              <Text style={styles.seeAll}>Explore All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {COURSES.map((course) => (
              <TouchableOpacity
                key={course.id}
                activeOpacity={0.8}
                onPress={() => router.push(`/path/${course.id}`)}
              >
                <Card style={styles.popularCard} variant="elevated">
                  <Image
                    source={{ uri: course.image }}
                    style={styles.popularImage}
                  />
                  <View style={styles.popularContent}>
                    <View style={[styles.popularBadge, { backgroundColor: course.bgColor }]}>
                      <Text style={[styles.popularBadgeText, { color: course.color }]}>
                        {course.category}
                      </Text>
                    </View>
                    <Text style={styles.popularTitle} numberOfLines={2}>{course.title}</Text>
                    <View style={styles.popularMeta}>
                      {courseRatings[course.id]?.avg !== null && courseRatings[course.id]?.avg !== undefined ? (
                        <View style={styles.metaItem}>
                          <Ionicons name="star" size={14} color="#F59E0B" />
                          <Text style={styles.metaText}>{courseRatings[course.id].avg!.toFixed(1)} ({courseRatings[course.id].count})</Text>
                        </View>
                      ) : (
                        <Text style={styles.noReviewText}>Be the first to review</Text>
                      )}
                      <View style={styles.metaItem}>
                        <Ionicons name="people" size={14} color="#666" />
                        <Text style={styles.metaText}>{courseEnrollments[course.id] || 0}</Text>
                      </View>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
            onPress={() => router.push('/questions')}
          >
            <Ionicons name="help" size={24} color="#fff" />
            <Text style={styles.actionText}>Ask Question</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#10B981' }]}
            onPress={() => router.push('/hubs')}
          >
            <Ionicons name="people" size={24} color="#fff" />
            <Text style={styles.actionText}>Join Hub</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}
            onPress={() => router.push('/notes')}
          >
            <Ionicons name="folder-open" size={24} color="#fff" />
            <Text style={styles.actionText}>Resources</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#F97316' }]}
            onPress={() => router.push('/assignments')}
          >
            <Ionicons name="rocket" size={24} color="#fff" />
            <Text style={styles.actionText}>Assignments</Text>
          </TouchableOpacity>
        </View>

        {/* Weekly Challenges */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly Challenges</Text>
          {challenges.length === 0 ? (
            <Card style={styles.emptyStateCard}>
              <Ionicons name="trophy-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyStateText}>No active challenges at the moment.</Text>
            </Card>
          ) : (
            challenges.map((challenge) => (
              <TouchableOpacity
                key={challenge.id}
                activeOpacity={0.8}
                onPress={() => Alert.alert('Coming Soon', 'This feature is under development.')}
              >
                <Card style={styles.challengeCard}>
                  <View style={styles.challengeHeader}>
                    <Text style={styles.challengeTitle}>{challenge.title}</Text>
                    <View style={styles.challengeTime}>
                      <Ionicons name="time-outline" size={14} color="#666" />
                      <Text style={styles.challengeTimeText}>
                        {Math.ceil((new Date(challenge.end_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days left
                      </Text>
                    </View>
                  </View>
                  <View style={styles.challengeProgressBg}>
                    <View style={[styles.challengeProgressFill, { width: `${Math.min((challenge.user_progress / challenge.target_count) * 100, 100)}%` }]} />
                  </View>
                  <View style={styles.challengeFooter}>
                    <Text style={styles.challengeTimeText}>{challenge.user_progress} / {challenge.target_count} completed</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="star" size={14} color="#F59E0B" />
                      <Text style={[styles.challengeTimeText, { color: '#F59E0B', fontWeight: '600' }]}>{challenge.points_reward} pts</Text>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Top Contributors */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Contributors</Text>
          <View style={styles.contributorsList}>
            {topContributors.map((contributor, index) => (
              <TouchableOpacity
                key={contributor.id}
                style={styles.contributorRow}
                onPress={() => router.push(`/profile/${contributor.id}`)}
              >
                <View style={styles.contributorInfo}>
                  <Image
                    source={{ uri: contributor.avatar_url || 'https://i.pravatar.cc/150?u=default' }}
                    style={styles.contributorAvatar}
                  />
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={styles.contributorName}>{contributor.full_name}</Text>
                      {index === 0 && <Ionicons name="ribbon" size={14} color="#F59E0B" />}
                    </View>
                    <Text style={styles.contributorPoints}>{contributor.points} points</Text>
                  </View>
                </View>
                <Ionicons
                  name="medal"
                  size={24}
                  color={index === 0 ? '#F59E0B' : index === 1 ? '#9CA3AF' : index === 2 ? '#F97316' : '#E5E7EB'}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    padding: Spacing.m,
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.l,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.s,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  brandName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
  },
  greetingContainer: {
    marginBottom: Spacing.m,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    marginBottom: Spacing.m,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
  },
  horizontalScroll: {
    marginHorizontal: -Spacing.m,
    paddingHorizontal: Spacing.m,
  },
  progressCard: {
    width: 280,
    marginRight: Spacing.m,
    padding: Spacing.m,
    backgroundColor: '#F9FAFB',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.m,
  },
  progressSubject: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
  },
  progressUnit: {
    fontSize: 12,
    color: '#666',
  },
  progressCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#111',
  },
  continueButton: {
    backgroundColor: '#2563EB',
    paddingVertical: Spacing.s,
    borderRadius: BorderRadius.m,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.m,
  },
  actionButton: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.m,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  challengeCard: {
    marginBottom: Spacing.m,
    padding: Spacing.m,
    backgroundColor: '#F9FAFB',
  },
  challengeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.m,
  },
  challengeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111',
  },
  challengeTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  challengeTimeText: {
    fontSize: 12,
    color: '#666',
  },
  challengeProgressBg: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginBottom: Spacing.m,
  },
  challengeProgressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 3,
  },
  challengeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  participants: {
    flexDirection: 'row',
  },
  participantAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
  },
  contributorsList: {
    backgroundColor: '#fff',
    borderRadius: BorderRadius.m,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: Spacing.m,
  },
  contributorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.m,
  },
  contributorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.m,
  },
  contributorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  contributorName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  contributorPoints: {
    fontSize: 12,
    color: '#666',
  },
  resourceCard: {
    width: 240,
    marginRight: Spacing.m,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  resourceImage: {
    width: '100%',
    height: 120,
  },
  resourceContent: {
    padding: Spacing.m,
  },
  resourceTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
  },
  resourceMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resourceCategory: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '500',
  },
  resourceViews: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resourceViewsText: {
    fontSize: 12,
    color: '#666',
  },
  emptyStateCard: {
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: Spacing.m,
  },
  iconButton: {
    position: 'relative',
    padding: 4,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.s,
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  continueCard: {
    width: 280,
    marginRight: Spacing.m,
    padding: Spacing.m,
    backgroundColor: '#FFFFFF',
  },
  continueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.m,
  },
  pathIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#D1FAE5',
    borderRadius: 12,
  },
  continueBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#059669',
  },
  continueTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
  },
  continueSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: Spacing.m,
  },
  popularCard: {
    width: 280,
    marginRight: Spacing.m,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  popularImage: {
    width: '100%',
    height: 140,
    resizeMode: 'cover',
  },
  popularContent: {
    padding: Spacing.m,
  },
  popularBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  popularBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  popularTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
    height: 44, // Limit height for 2 lines
  },
  popularMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.m,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.s,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    width: 32,
    textAlign: 'right',
  },
  noReviewText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
});
