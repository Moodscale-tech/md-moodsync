import { after } from "next/server";
import { getCheckinMoods } from "@/lib/checkinMoods";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  ensureGoogleAccessToken,
  fetchGoogleFitData,
  type GoogleFitData,
} from "@/lib/server/googleFit";
import { requireAuth, type RouteHandler } from "@/lib/server/http";
import { computeMoodScore } from "@/lib/server/moodScore";
import { getSpotifyPlaybackForUser } from "@/lib/server/spotify";

export const postMoodSync: RouteHandler = async (request) => {
  const auth = await requireAuth(request);
  if (auth.response) return auth.response;

  const userId = auth.user.userId;
  const db = getSupabaseAdmin();

  const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();

  // These reads don't depend on each other, so they share one round trip.
  const [{ data: user }, { data: recentCheckins }, { data: lastSnapshots }] =
    await Promise.all([
      db.from("moodsync_profiles").select("*").eq("user_id", userId).maybeSingle(),
      db
        .from("mood_checkins")
        .select("*")
        .eq("user_id", userId)
        .gte("created_at", threeHoursAgo)
        .order("created_at", { ascending: false })
        .limit(1),
      db
        .from("mood_snapshots")
        .select("id, track_id, track_name, artist_name, album_art, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

  if (!user) {
    return Response.json({ error: "Profile not found" }, { status: 404 });
  }

  let googleNeedsReconnect = false;
  let fitData: GoogleFitData = { steps: 0, heartRate: null, sleepHours: null };

  const loadSpotify = async () => {
    if (!user.spotify_access_token && !user.spotify_refresh_token) return null;
    try {
      return await getSpotifyPlaybackForUser(userId, user);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log("Spotify playback fetch failed:", message);
      return null;
    }
  };

  const loadGoogle = async () => {
    if (!user.google_access_token && !user.google_refresh_token) return;
    try {
      const google = await ensureGoogleAccessToken(userId, user);
      googleNeedsReconnect = google.needsReconnect;
      if (google.token) {
        const startOfDay = new Date().setHours(0, 0, 0, 0);
        fitData = await fetchGoogleFitData(google.token, startOfDay, Date.now());
        if (fitData.authFailed) googleNeedsReconnect = true;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log("Google Health fetch failed:", message);
    }
  };

  const [playback] = await Promise.all([loadSpotify(), loadGoogle()]);
  const spotifyTrack = playback?.track ?? null;
  const spotifyNeedsReconnect = Boolean(playback?.needsReconnect);
  const spotifyUnavailable = Boolean(playback?.unavailable);

  const recentCheckin = recentCheckins?.[0];

  const moodScore = computeMoodScore({
    moodLabel: recentCheckin ? getCheckinMoods(recentCheckin) || null : null,
    trackPopularity: spotifyTrack?.popularity ?? null,
    steps: fitData.steps,
    sleepHours: fitData.sleepHours,
  });

  // Without any of these the score is only the neutral default, not a reading.
  const hasSignals = Boolean(
    recentCheckin ||
      typeof spotifyTrack?.popularity === "number" ||
      fitData.steps > 0 ||
      fitData.sleepHours,
  );

  const lastSnapshot = lastSnapshots?.[0];
  let trackId = spotifyTrack?.id || null;
  let trackName = spotifyTrack?.name || null;
  let artistName = spotifyTrack?.artist || null;
  let albumArt = spotifyTrack?.albumArt || null;
  let isRecent = Boolean(spotifyTrack?.isRecent);

  if (!trackName && lastSnapshot?.track_name) {
    trackId = lastSnapshot.track_id || null;
    trackName = lastSnapshot.track_name;
    artistName = lastSnapshot.artist_name || null;
    albumArt = lastSnapshot.album_art || null;
    isRecent = true;
  }

  const sameTrack = lastSnapshot?.track_id === trackId;
  const secondsSinceLast = lastSnapshot
    ? (Date.now() - new Date(lastSnapshot.created_at).getTime()) / 1000
    : Infinity;

  const shouldSkipInsert = sameTrack && secondsSinceLast < 300;

  const snapshotFields = {
    score: moodScore,
    valence: null,
    energy: null,
    steps: fitData.steps,
    heart_rate: fitData.heartRate,
    sleep_hours: fitData.sleepHours,
    track_id: trackId,
    track_name: trackName,
    artist_name: artistName,
    album_art: albumArt,
  };

  const capturedAt = new Date().toISOString();
  // The screen doesn't need to wait for history to be written.
  after(async () => {
    const { error } =
      shouldSkipInsert && lastSnapshot?.id
        ? await db.from("mood_snapshots").update(snapshotFields).eq("id", lastSnapshot.id)
        : await db.from("mood_snapshots").insert({
            user_id: userId,
            created_at: capturedAt,
            ...snapshotFields,
          });
    if (error) console.error("mood snapshot save failed:", error.message);
  });

  return Response.json({
    moodScore,
    hasSignals,
    integrations: {
      spotify: Boolean(user.spotify_access_token || user.spotify_refresh_token),
      googleFit: Boolean(user.google_access_token || user.google_refresh_token),
      spotifyNeedsReconnect,
      spotifyUnavailable,
      googleNeedsReconnect,
    },
    track: {
      name: trackName,
      artist: artistName,
      albumArt,
      isRecent,
    },
    fitData: {
      steps: fitData.steps,
      heartRate: fitData.heartRate,
      sleepHours: fitData.sleepHours,
    },
  });
};

export const getMoodSnapshots: RouteHandler = async (request) => {
  const auth = await requireAuth(request);
  if (auth.response) return auth.response;

  const userId = auth.user.userId;
  const db = getSupabaseAdmin();

  const { data: snapshots } = await db
    .from("mood_snapshots")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  return Response.json({ snapshots: snapshots || [] });
};
