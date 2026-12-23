import { getCheckinMoods } from "@/lib/checkinMoods";
import { getSupabaseAdmin } from "@/lib/supabase";

async function fetchIncomingFriendRequests(db: ReturnType<typeof getSupabaseAdmin>, userId: string) {
  const { data: follows, error } = await db
    .from("mood_follows")
    .select("follower_id")
    .eq("following_id", userId)
    .eq("status", "pending");

  if (error) throw error;

  const followerIds = (follows || []).map((f) => f.follower_id);
  if (followerIds.length === 0) return [];

  const { data: profiles, error: pErr } = await db
    .from("moodsync_profiles")
    .select("user_id, username")
    .in("user_id", followerIds);

  if (pErr) throw pErr;

  return (profiles || []).map((u) => ({
    id: u.user_id,
    username: u.username,
  }));
}

async function fetchOutgoingPendingRequests(db: ReturnType<typeof getSupabaseAdmin>, userId: string) {
  const { data: follows, error } = await db
    .from("mood_follows")
    .select("following_id")
    .eq("follower_id", userId)
    .eq("status", "pending");

  if (error) throw error;

  const ids = (follows || []).map((f) => f.following_id);
  if (ids.length === 0) return [];

  const { data: profiles, error: pErr } = await db
    .from("moodsync_profiles")
    .select("user_id, username")
    .in("user_id", ids);

  if (pErr) throw pErr;

  return (profiles || []).map((u) => ({
    id: u.user_id,
    username: u.username,
  }));
}

async function fetchMutualFriends(db: ReturnType<typeof getSupabaseAdmin>, userId: string) {
  const [
    { data: outgoing, error: outErr },
    { data: incoming, error: inErr },
  ] = await Promise.all([
    db
      .from("mood_follows")
      .select("following_id")
      .eq("follower_id", userId)
      .eq("status", "accepted"),
    db
      .from("mood_follows")
      .select("follower_id")
      .eq("following_id", userId)
      .eq("status", "accepted"),
  ]);

  if (outErr) throw outErr;
  if (inErr) throw inErr;

  const incomingSet = new Set((incoming || []).map((r) => r.follower_id));
  const mutualIds = (outgoing || [])
    .map((r) => r.following_id)
    .filter((id) => incomingSet.has(id));

  if (mutualIds.length === 0) return [];

  // A friend's mood is only returned when they share moods in general AND chose
  // to share that check-in. Anything not explicitly on stays private.
  const [{ data: profiles, error: profileErr }, { data: recentCheckins }] =
    await Promise.all([
      db
        .from("moodsync_profiles")
        .select("user_id, username, share_mood")
        .in("user_id", mutualIds),
      db
        .from("mood_checkins")
        .select("user_id, mood_label, note, mood_labels, created_at")
        .in("user_id", mutualIds)
        .eq("share_with_friends", true)
        .order("created_at", { ascending: false }),
    ]);

  if (profileErr) throw profileErr;

  const latestMoodByUser = new Map<string, string>();
  for (const checkin of recentCheckins || []) {
    if (!latestMoodByUser.has(checkin.user_id)) {
      latestMoodByUser.set(checkin.user_id, getCheckinMoods(checkin));
    }
  }

  return (profiles || []).map((u) => ({
    id: u.user_id,
    username: u.username,
    last_mood: u.share_mood === true ? latestMoodByUser.get(u.user_id) || null : null,
  }));
}

export async function getFriendsSummaryForUser(userId: string) {
  const db = getSupabaseAdmin();
  const [friends, requests, pending] = await Promise.all([
    fetchMutualFriends(db, userId),
    fetchIncomingFriendRequests(db, userId),
    fetchOutgoingPendingRequests(db, userId),
  ]);
  return { friends, requests, pending };
}

export async function getMutualFriendsForUser(userId: string) {
  const db = getSupabaseAdmin();
  return fetchMutualFriends(db, userId);
}

export async function getIncomingFriendRequests(userId: string) {
  const db = getSupabaseAdmin();
  return fetchIncomingFriendRequests(db, userId);
}

export async function getOutgoingPendingRequests(userId: string) {
  const db = getSupabaseAdmin();
  return fetchOutgoingPendingRequests(db, userId);
}
