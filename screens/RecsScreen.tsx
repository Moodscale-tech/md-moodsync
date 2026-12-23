"use client";

import { useState } from "react";
import { ExternalLink, Music2, RefreshCw } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ListSkeleton } from "@/components/Skeletons";
import { MsButton } from "@/components/ui/ms/MsButton";
import { MsCard } from "@/components/ui/ms/MsCard";
import { FilterChips } from "@/components/ui/ms/FilterChips";
import { PageHeader } from "@/components/ui/ms/PageHeader";
import { useRecs } from "@/lib/hooks/queries";
import { useConnect } from "@/lib/hooks/useConnect";
import type { RecTrack } from "@/lib/api/recs";
import { energyBand, energyLabel, type EnergyBand } from "@/lib/moodEnergy";
import { cn, formatMoodLabel } from "@/lib/utils";

type FilterId = "all" | EnergyBand;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "high", label: "High energy" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low energy" },
];

const bandOf = (track: RecTrack) => track.energy_band ?? energyBand(track.energy);
const artistsOf = (track: RecTrack) => track.artists?.map((a) => a.name).join(", ") ?? "";

function Cover({ track, className }: { track: RecTrack; className: string }) {
  const url = track.album?.images?.[0]?.url;
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className={cn("shrink-0 object-cover", className)} />
  ) : (
    <span className={cn("flex shrink-0 items-center justify-center bg-ms-soft text-ms-navy", className)}>
      <Music2 className="h-5 w-5" aria-hidden />
    </span>
  );
}

export default function RecsScreen() {
  const connect = useConnect();
  const { data, isPending, isError, isFetching, refetch } = useRecs();
  const [filter, setFilter] = useState<FilterId>("all");

  const tracks = data?.recommendations ?? [];
  const [featured, ...rest] = tracks;
  const visible = filter === "all" ? rest : rest.filter((t) => bandOf(t) === filter);
  const moods = data?.mood?.labels ?? [];
  const retry = { label: "Try again", onClick: () => void refetch() };
  const status = data?.status ?? (isError ? "error" : "ok");

  const empty = {
    spotify_not_connected: {
      title: "Connect Spotify for music picks",
      description: "We'll suggest songs from what you already play, matched to how you're feeling.",
      action: { label: "Connect Spotify", onClick: connect.spotify },
    },
    token_expired: {
      title: "Spotify needs reconnecting",
      description: "Your Spotify sign-in has expired. Reconnect to see your music picks again.",
      action: { label: "Reconnect Spotify", onClick: connect.spotify },
    },
    unavailable: {
      title: "Spotify isn't available right now",
      description:
        data?.message ?? "Spotify isn't sharing listening data with MoodSync at the moment. Reconnecting won't help.",
      action: undefined,
    },
    no_history: {
      title: "No listening history yet",
      description: "Play a few songs on Spotify, then check back here.",
      action: { label: "Check again", onClick: () => void refetch() },
    },
    error: {
      title: "Couldn't load your music",
      description: "We couldn't reach Spotify. Please try again in a moment.",
      action: retry,
    },
    ok: {
      title: "No songs to show yet",
      description: "Play a few songs on Spotify, then check back here.",
      action: { label: "Check again", onClick: () => void refetch() },
    },
  }[status];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Music"
        subtitle={
          moods.length
            ? `Picked for your ${formatMoodLabel(moods.join(", ")).toLowerCase()} check-in`
            : "Picked from your Spotify listening"
        }
        actions={
          tracks.length > 0 ? (
            <MsButton
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
              icon={<RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />}
            >
              Refresh
            </MsButton>
          ) : undefined
        }
      />

      {isPending && !data ? (
        <ListSkeleton />
      ) : !featured ? (
        <EmptyState
          icon={<Music2 className="h-5 w-5" />}
          title={empty.title}
          description={empty.description}
          action={empty.action}
        />
      ) : (
        <>
          <MsCard className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
            <Cover track={featured} className="h-40 w-40 rounded-xl" />
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold text-ms-ink">{featured.name}</h2>
              <p className="mt-1 text-sm text-ms-ink2">{artistsOf(featured)}</p>
              {featured.reason ? <p className="mt-4 text-sm text-ms-ink">{featured.reason}</p> : null}
              {featured.external_urls?.spotify ? (
                <a
                  href={featured.external_urls.spotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-9 items-center gap-2 rounded-full bg-ms-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-ms-navy-dark dark:text-slate-900"
                >
                  Open in Spotify
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              ) : null}
            </div>
          </MsCard>

          {rest.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-ms-ink">More for you</h2>
                <FilterChips value={filter} onChange={setFilter} options={FILTERS} />
              </div>
              <MsCard>
                {visible.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-ms-ink2">No songs with this energy level.</p>
                ) : (
                  <ul className="divide-y divide-ms-line">
                    {visible.map((track) => (
                      <li key={track.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                        <Cover track={track} className="h-12 w-12 rounded-lg" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ms-ink">{track.name}</p>
                          <p className="truncate text-sm text-ms-ink2">{artistsOf(track)}</p>
                        </div>
                        <span className="hidden text-sm text-ms-ink2 sm:block">{energyLabel(bandOf(track))}</span>
                        {track.external_urls?.spotify ? (
                          <a
                            href={track.external_urls.spotify}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${track.name} in Spotify`}
                            className="rounded-full p-2 text-ms-ink2 transition-colors hover:bg-ms-soft hover:text-ms-navy"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </MsCard>
            </section>
          )}
        </>
      )}
    </div>
  );
}
