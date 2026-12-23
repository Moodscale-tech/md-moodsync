import { enrichCheckin } from "@/lib/checkinMoods";
import {
  energyBand,
  energyFromMoods,
  estimateTrackEnergy,
  reasonForTrack,
} from "@/lib/moodEnergy";
import { getSupabaseAdmin } from "@/lib/supabase";
import { requireAuth, type RouteHandler } from "@/lib/server/http";
import {
  ensureSpotifyAccessToken,
  logSpotifyForbidden,
  refreshSpotifyToken,
  spotifyFetch,
} from "@/lib/server/spotify";

const TOP_TRACKS_URL =
  "https://api.spotify.com/v1/me/top/tracks?limit=20&time_range=short_term";
const RECENT_TRACKS_URL =
  "https://api.spotify.com/v1/me/player/recently-played?limit=20";

export const getRecs: RouteHandler = async (request) => {
  const auth = await requireAuth(request);
  if (auth.response) return auth.response;

  const userId = auth.user.userId;

  try {
    const db = getSupabaseAdmin();
    const { data: user, error: profileErr } = await db
      .from("moodsync_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileErr) throw profileErr;

    if (!user?.spotify_access_token && !user?.spotify_refresh_token) {
      return Response.json({
        recommendations: [],
        status: "spotify_not_connected",
        message: "Connect Spotify to see music picked for your mood.",
      });
    }

    const tokenExpired = () =>
      Response.json({
        recommendations: [],
        status: "token_expired",
        message: "Your Spotify session expired. Reconnect to refresh recommendations.",
      });

    const ensured = await ensureSpotifyAccessToken(userId, user);
    let accessToken = ensured.token;
    if (!accessToken) return tokenExpired();

    const fetchTracks = (token: string) =>
      Promise.all([
        spotifyFetch(TOP_TRACKS_URL, token),
        spotifyFetch(RECENT_TRACKS_URL, token),
      ]);

    const checkinQuery = db
      .from("mood_checkins")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const [firstTry, { data: latestCheckin }] = await Promise.all([
      fetchTracks(accessToken),
      checkinQuery,
    ]);
    let [topRes, recentRes] = firstTry;

    if (topRes.status === 401) {
      accessToken = await refreshSpotifyToken(userId);
      if (!accessToken) return tokenExpired();
      [topRes, recentRes] = await fetchTracks(accessToken);
      if (topRes.status === 401) return tokenExpired();
    }

    if (topRes.status === 403) {
      await logSpotifyForbidden("top tracks", topRes);
      return Response.json({
        recommendations: [],
        status: "unavailable",
        message:
          "Spotify isn't sharing listening data with MoodSync at the moment. Reconnecting won't help. Your music will come back once Spotify allows it again.",
      });
    }

    const topTracks: { items?: unknown[] } = topRes.ok ? await topRes.json() : {};
    const recentTracks: { items?: { track?: unknown }[] } = recentRes.ok
      ? await recentRes.json()
      : {};

    const combined = [
      ...(topTracks.items || []),
      ...(recentTracks.items?.map((i) => i.track) || []),
    ] as {
      id?: string;
      name?: string;
      artists?: unknown[];
      album?: unknown;
      external_urls?: unknown;
      popularity?: number;
    }[];

    const seen = new Set<string>();
    const deduped = combined.filter((t) => {
      if (!t?.id || seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

    if (deduped.length === 0) {
      return Response.json({
        recommendations: [],
        status: "no_history",
        message:
          "Play a few songs on Spotify, then check back here.",
      });
    }

    const shuffled = deduped.sort(() => Math.random() - 0.5).slice(0, 12);

    const latest = latestCheckin ? enrichCheckin(latestCheckin) : null;
    const moods = latest?.mood_labels?.length
      ? latest.mood_labels
      : latest?.mood_label
        ? [latest.mood_label]
        : [];
    const prefer = energyFromMoods(moods);
    const rank = (band: string) => (band === prefer ? 0 : band === "medium" ? 1 : 2);

    const recommendations = shuffled
      .map((track) => {
        const energy = estimateTrackEnergy(track, prefer);
        const band = energyBand(energy);
        return {
          id: track.id,
          name: track.name,
          artists: track.artists,
          album: track.album,
          external_urls: track.external_urls,
          popularity: track.popularity,
          energy,
          energy_band: band,
          reason: "",
        };
      })
      .sort((a, b) => rank(a.energy_band) - rank(b.energy_band))
      .map((track, index) => ({
        ...track,
        reason: reasonForTrack(moods, track.energy_band, index === 0),
      }));

    return Response.json({
      recommendations,
      status: "ok",
      mood: {
        labels: moods,
        energy_band: prefer,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log("Recs route error:", message);
    return Response.json({
      recommendations: [],
      status: "error",
      message: "We couldn't reach Spotify right now. Please try again.",
    });
  }
};
