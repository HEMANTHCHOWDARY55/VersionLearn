# Hub Detail Member Count Fix

## Issue
The hub detail page (`app/hubs/[id].tsx`) shows static member count from the database, which doesn't update in real-time when users join/leave.

## Solution
Add real-time member count fetching similar to the join hubs screen.

### Step 1: Add memberCount state (after line 39)
```tsx
const [memberCount, setMemberCount] = useState<number>(0);
```

### Step 2: Add fetchMemberCount function (after checkMembership function, around line 106)
```tsx
const fetchMemberCount = async () => {
    try {
        const { count, error } = await supabase
            .from('hub_members')
            .select('*', { count: 'exact', head: true })
            .eq('hub_id', id);

        if (error) throw error;
        setMemberCount(count || 0);
    } catch (error) {
        console.error('Error fetching member count:', error);
    }
};
```

### Step 3: Call fetchMemberCount in fetchHubDetails (after line 80)
```tsx
setHub(data);

// Fetch real-time member count
fetchMemberCount();
```

### Step 4: Update member count display (line 462)
Change from:
```tsx
<Text style={styles.statText}>{hub.member_count} members</Text>
```

To:
```tsx
<Text style={styles.statText}>{memberCount} members</Text>
```

### Step 5: Update member count after join/leave
In `handleJoinHub` function (after line 147), add:
```tsx
await fetchMemberCount();
```

In `handleLeaveHub` function (after leaving successfully), add:
```tsx
await fetchMemberCount();
```

## Result
The member count will now update in real-time when users join or leave the hub!
