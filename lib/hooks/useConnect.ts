"use client";

import { useNotice } from "@/components/notice-provider";
import { connectGoogleFit } from "@/lib/api/googlefit";
import { connectSpotify } from "@/lib/api/spotify";

/** Start a connect flow from a button, and say so if it can't start. */
export function useConnect() {
  const notice = useNotice();
  const start = (name: string, connect: () => Promise<void>) => () => {
    connect().catch((err: unknown) =>
      notice.error(
        `Couldn't connect ${name}`,
        err instanceof Error ? err.message : "Please try again in a moment.",
      ),
    );
  };
  return {
    spotify: start("Spotify", () => connectSpotify()),
    health: start("Google Health", () => connectGoogleFit()),
  };
}
