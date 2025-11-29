# Hub Members Tab - Implementation Guide

## Quick Implementation (15 minutes)

### Step 1: Update fetchMembers Query (Line 401-415)

Replace the existing `fetchMembers` function with:

```tsx
const fetchMembers = async () => {
    try {
        const { data, error } = await supabase
            .from('hub_members')
            .select(`
                id,
                joined_at,
                profiles:user_id (
                    id,
                    full_name,
                    avatar_url,
                    is_mentor,
                    grade
                )
            `)
            .eq('hub_id', id)
            .order('joined_at', { ascending: false });

        if (error) throw error;
        setMembers(data || []);
    } catch (error) {
        console.error('Error fetching members:', error);
    }
};
```

### Step 2: Add Member Styles (After line 808, in the StyleSheet.create section)

Add these new styles:

```tsx
memberCard: {
    marginBottom: Spacing.s,
},
memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.m,
},
memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
},
memberAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
},
memberDetails: {
    flex: 1,
},
memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
},
memberGrade: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
},
memberJoinDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
},
```

### Step 3: Update Members Tab UI (Around line 662-684)

Replace the members tab section with:

```tsx
{activeTab === 'members' && (
    <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
        {members.length === 0 ? (
            <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                <Text style={styles.emptyText}>No members yet</Text>
                <Text style={styles.emptySubtext}>Be the first to join!</Text>
            </View>
        ) : (
            members.map((member) => (
                <Card key={member.id} style={styles.memberCard}>
                    <View style={styles.memberInfo}>
                        <View style={styles.memberAvatar}>
                            {member.profiles?.avatar_url ? (
                                <Image 
                                    source={{ uri: member.profiles.avatar_url }} 
                                    style={styles.memberAvatarImage} 
                                />
                            ) : (
                                <Ionicons name="person" size={24} color="#666" />
                            )}
                        </View>
                        <View style={styles.memberDetails}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.memberName}>
                                    {member.profiles?.full_name || 'Anonymous User'}
                                </Text>
                                {member.profiles?.is_mentor && <MentorBadge size="small" />}
                            </View>
                            {member.profiles?.grade && (
                                <Text style={styles.memberGrade}>{member.profiles.grade}</Text>
                            )}
                            <Text style={styles.memberJoinDate}>
                                Joined {new Date(member.joined_at).toLocaleDateString()}
                            </Text>
                        </View>
                    </View>
                </Card>
            ))
        )}
    </ScrollView>
)}
```

## Testing Checklist

- [ ] Members list displays when you click Members tab
- [ ] Member avatars show correctly
- [ ] Mentor badges appear for mentors
- [ ] Grade displays when available
- [ ] Join date shows correctly
- [ ] Empty state shows when no members
- [ ] Pull to refresh works

## Done!

The hub members tab is now fully functional with mentor badges!
