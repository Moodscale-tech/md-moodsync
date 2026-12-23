"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import TodayScreen from "@/screens/TodayScreen";
import ForecastScreen from "@/screens/ForecastScreen";
import FriendsScreen from "@/screens/FriendsScreen";
import InsightsScreen from "@/screens/InsightsScreen";
import RecsScreen from "@/screens/RecsScreen";
import CheckInModal from "@/components/CheckInModal";
import AppShell from "@/components/AppShell";
import type { ScreenId } from "@/components/NavBar";
import Login from "@/components/Login";
import { NoticeProvider, useNotice } from "@/components/notice-provider";
import { QueryProvider } from "@/components/query-provider";
import { createCheckin } from "@/lib/api/checkins";
import type { Checkin } from "@/lib/api/checkins";
import { BrandLoader } from "@/components/Loaders";
import { getIntegrationStatus } from "@/lib/api/integrations";
import { markPostOAuthReturn } from "@/lib/api/sessionFlags";
import {
  useCheckins,
  useInvalidateCheckins,
  usePrefetchAppData,
  prefetchScreenData,
  queryKeys,
} from "@/lib/hooks/queries";
import { useQueryClient } from "@tanstack/react-query";

const SCREEN_IDS: ScreenId[] = [
  "today",
  "forecast",
  "friends",
  "insights",
  "recs",
];

const NO_CHECKINS: Checkin[] = [];

const SPOTIFY_ERRORS: Record<string, [title: string, message: string]> = {
  cancelled: ["Spotify not connected", "You closed the Spotify permission page. You can connect anytime."],
  expired: ["That took a little too long", "Please try connecting Spotify again."],
  not_allowed: [
    "This Spotify account isn't enabled yet",
    "MoodSync has to add it on Spotify first. Please contact MoodScale support.",
  ],
  unavailable: [
    "Spotify isn't available right now",
    "Your account is fine. Spotify isn't accepting requests from MoodSync at the moment, so please try again later.",
  ],
};

function getStartOfWeek(date = new Date()): Date {
  const start = new Date(date);
  const day = start.getDay();
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
  start.setHours(0, 0, 0, 0);
  return start;
}

function mapCheckinsToWeek(checkins: Checkin[]): boolean[] {
  const week = [false, false, false, false, false, false, false];
  const startOfWeek = getStartOfWeek();

  checkins.forEach((c) => {
    const checkinDate = new Date(c.created_at);
    if (checkinDate >= startOfWeek) {
      const day = checkinDate.getDay();
      const idx = day === 0 ? 6 : day - 1;
      week[idx] = true;
    }
  });
  return week;
}

function shouldPromptCheckIn(latestCheckin: Checkin | null): boolean {
  if (!latestCheckin) return true;
  const lastDate = new Date(latestCheckin.created_at);
  const today = new Date();
  return lastDate.toDateString() !== today.toDateString();
}

function checkinPromptStorageKey(): string {
  return `moodsync_checkin_prompt_${new Date().toDateString()}`;
}

function wasCheckinPromptHandledToday(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(checkinPromptStorageKey()) === "1";
}

function markCheckinPromptHandledToday(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(checkinPromptStorageKey(), "1");
}

function MoodSyncShell() {
  const notice = useNotice();
  const queryClient = useQueryClient();
  const invalidateCheckins = useInvalidateCheckins();
  const [activeScreen, setActiveScreen] = useState<ScreenId>("today");
  const [mountedScreens, setMountedScreens] = useState<Set<ScreenId>>(
    () => new Set(["today"]),
  );
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInPrompted, setCheckInPrompted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const shownConnectNotice = useRef(false);

  const {
    data: checkinsList = NO_CHECKINS,
    isPending: checkinsLoading,
    isSuccess: checkinsReady,
  } = useCheckins(isLoggedIn);
  const latestCheckin = checkinsList[0] ?? null;

  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected")) {
      markPostOAuthReturn();
    }
  }, []);

  usePrefetchAppData(isLoggedIn);

  useEffect(() => {
    if (!isLoggedIn) return;
    if (activeScreen === "today") return;
    prefetchScreenData(queryClient, activeScreen);
  }, [activeScreen, isLoggedIn, queryClient]);

  useEffect(() => {
    setMountedScreens((prev) => {
      if (prev.has(activeScreen)) return prev;
      const next = new Set(prev);
      next.add(activeScreen);
      return next;
    });
  }, [activeScreen]);

  const checkins = useMemo(
    () => mapCheckinsToWeek(checkinsList),
    [checkinsList],
  );

  const screens: Record<ScreenId, React.ReactNode> = {
    today: (
      <TodayScreen
        week={checkins}
        checkins={checkinsList}
        checkinsLoading={checkinsLoading}
        onCheckIn={() => setCheckInOpen(true)}
      />
    ),
    forecast: <ForecastScreen />,
    friends: <FriendsScreen />,
    insights: <InsightsScreen onCheckIn={() => setCheckInOpen(true)} />,
    recs: <RecsScreen />,
  };

  const handleCheckinSave = async (
    moods: string[],
    note: string,
    shareWithFriends: boolean,
  ) => {
    try {
      await createCheckin({ moods, note, shareWithFriends });
      setCheckInOpen(false);
      markCheckinPromptHandledToday();
      invalidateCheckins();
      notice.success(
        "Check-in saved",
        moods.length > 1
          ? `Logged ${moods.join(", ")} for today.`
          : `Logged ${moods[0]} for today.`,
      );
    } catch (err) {
      console.error(err);
      notice.error(
        "Couldn't save your check-in",
        "Your answers are still here. Please try again.",
      );
      throw err;
    }
  };

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("token"));
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (shownConnectNotice.current) return;
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    if (params.get("error") === "spotify") {
      shownConnectNotice.current = true;
      const [title, message] = SPOTIFY_ERRORS[params.get("reason") ?? ""] ?? [
        "Couldn't connect Spotify",
        "Something went wrong while signing in to Spotify. Please try again.",
      ];
      notice.error(title, message);
      window.history.replaceState({}, "", "/");
      return;
    }
    if (connected === "spotify") {
      shownConnectNotice.current = true;
      markPostOAuthReturn();
      window.history.replaceState({}, "", "/");
      void (async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.integrations });
        await queryClient.invalidateQueries({ queryKey: queryKeys.moodSync });
        try {
          const status = await getIntegrationStatus();
          if (status.spotify.connected) {
            notice.success(
              "Spotify connected",
              "Your listening will now feed into your mood score.",
            );
          } else {
            notice.error(
              "Spotify connect incomplete",
              "Please try again and sign in with your own Spotify account.",
            );
          }
        } catch {
          notice.error(
            "Spotify connect incomplete",
            "We couldn't confirm Spotify. Please try connecting again.",
          );
        }
      })();
    }
    if (connected === "googlefit") {
      shownConnectNotice.current = true;
      markPostOAuthReturn();
      window.history.replaceState({}, "", "/");
      void (async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.integrations });
        await queryClient.invalidateQueries({ queryKey: queryKeys.moodSync });
        try {
          const status = await getIntegrationStatus();
          if (status.googleFit.connected) {
            notice.success(
              "Google Health connected",
              "Sleep and steps will now sync into your snapshot.",
            );
          } else {
            notice.error(
              "Google Health connect incomplete",
              "Please try connecting again.",
            );
          }
        } catch {
          notice.error(
            "Google Health connect incomplete",
            "We couldn't confirm Google Health. Please try again.",
          );
        }
      })();
    }
  }, [notice, queryClient]);

  useEffect(() => {
    if (!isLoggedIn || !checkinsReady || checkInPrompted) return;
    if (wasCheckinPromptHandledToday()) {
      setCheckInPrompted(true);
      return;
    }
    if (shouldPromptCheckIn(latestCheckin)) {
      setCheckInOpen(true);
      markCheckinPromptHandledToday();
    }
    setCheckInPrompted(true);
  }, [isLoggedIn, latestCheckin, checkinsReady, checkInPrompted]);

  const handleCheckInOpenChange = (open: boolean) => {
    setCheckInOpen(open);
    if (!open) {
      markCheckinPromptHandledToday();
    }
  };

  if (!authReady) {
    return <BrandLoader message="Loading MoodSync…" />;
  }

  if (!isLoggedIn) {
    return <Login onLogin={() => setIsLoggedIn(true)} />;
  }

  return (
    <>
      <AppShell active={activeScreen} onNavigate={setActiveScreen} onCheckIn={() => setCheckInOpen(true)}>
        {SCREEN_IDS.map((id) =>
          mountedScreens.has(id) ? (
            <div key={id} hidden={activeScreen !== id}>
              {screens[id]}
            </div>
          ) : null,
        )}
      </AppShell>

      <CheckInModal
        open={checkInOpen}
        onOpenChange={handleCheckInOpenChange}
        onSave={handleCheckinSave}
      />
    </>
  );
}

export default function MoodSyncApp() {
  return (
    <QueryProvider>
      <NoticeProvider>
        <MoodSyncShell />
      </NoticeProvider>
    </QueryProvider>
  );
}
