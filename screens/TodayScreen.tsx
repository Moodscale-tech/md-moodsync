"use client";

import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Footprints, Heart, Moon, Music2, RefreshCw, type LucideIcon } from "lucide-react";
import DayPhases from "@/components/DayPhases";
import { Bone } from "@/components/Skeletons";
import { useNotice } from "@/components/notice-provider";
import type { Checkin } from "@/lib/api/checkins";
import { MsButton } from "@/components/ui/ms/MsButton";
import { MsCard, MsCardHeader } from "@/components/ui/ms/MsCard";
import { PageHeader } from "@/components/ui/ms/PageHeader";
import { ScoreRing } from "@/components/ui/ms/ScoreRing";
import { WeekStreak } from "@/components/ui/ms/WeekStreak";
import { moodColor } from "@/lib/moodColors";
import { cn, formatMoodLabel } from "@/lib/utils";
import { queryKeys, useMoodSync } from "@/lib/hooks/queries";
import { useConnect } from "@/lib/hooks/useConnect";

interface TodayScreenProps {
  week: boolean[];
  checkins: Checkin[];
  checkinsLoading: boolean;
  onCheckIn: () => void;
}

function Signal({
  icon: Icon,
  label,
  value,
  detail,
  loading,
  action,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null;
  detail: string;
  loading: boolean;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="min-w-0 bg-ms-card p-5">
      <p className="flex items-center gap-2 text-sm text-ms-ink2">
        <Icon className="h-4 w-4 shrink-0" aria-hidden />
        {label}
      </p>
      {loading ? (
        <div className="mt-3 space-y-2">
          <Bone className="h-6 w-20" />
          <Bone className="h-3 w-28" />
        </div>
      ) : (
        <>
          {value ? (
            <p className="mt-2 truncate text-xl font-semibold tabular-nums text-ms-ink" title={value}>
              {value}
            </p>
          ) : null}
          <p className={cn("text-sm leading-relaxed text-ms-ink2", value ? "mt-0.5 truncate" : "mt-2")}>{detail}</p>
          {action ? (
            <button
              type="button"
              onClick={action.onClick}
              className="mt-2 text-sm font-semibold text-ms-navy underline-offset-4 hover:underline"
            >
              {action.label}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

function checkinTime(value: string): string {
  const date = new Date(value);
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

const csvCell = (value: string) => {
  // A leading =, +, - or @ would run as a formula when opened in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function TodayScreen({ week, checkins, checkinsLoading, onCheckIn }: TodayScreenProps) {
  const notice = useNotice();
  const connect = useConnect();
  const queryClient = useQueryClient();
  const { data: sync, isPending, isFetching, isError } = useMoodSync();

  const links = sync?.integrations;
  const loading = isPending && !sync;
  const score = sync && sync.hasSignals !== false ? (sync.moodScore ?? null) : null;
  const weekCount = week.filter(Boolean).length;
  const latest = checkins[0];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.moodSync });
    if (queryClient.getQueryState(queryKeys.moodSync)?.status === "error") {
      notice.error("Couldn't refresh", "Your mood data didn't update. Please try again.");
    }
  };

  const exportCsv = () => {
    const rows = checkins.map((c) =>
      [
        new Date(c.created_at).toLocaleString(),
        formatMoodLabel(c.mood_label),
        c.display_note ?? c.note ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob(["\ufeff" + ["Date,Mood,Note", ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `moodsync_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  let headline: string;
  let detail: ReactNode;
  if (loading) {
    headline = "Reading your signals";
    detail = "This takes a moment.";
  } else if (isError && !sync) {
    headline = "Couldn't load your score";
    detail = "Your check-ins are safe. Try refreshing.";
  } else if (score == null) {
    headline = "No reading yet";
    detail = "Check in, or connect Spotify or Google Health, to see your mood score.";
  } else {
    headline = score >= 60 ? "You're in a good place" : score >= 40 ? "You're fairly balanced" : "It looks like a harder day";
    detail = latest
      ? `Your last check-in was ${formatMoodLabel(latest.mood_label).toLowerCase().replace(/, ([^,]*)$/, " and $1")}. The score blends it with your other signals.`
      : "The score blends your connected signals.";
  }

  const healthDetail = (what: string) =>
    links?.googleNeedsReconnect
      ? "Google Health needs reconnecting"
      : links?.googleFit
        ? `No ${what} from Google Health yet`
        : "Google Health isn't connected";
  const healthAction =
    !links?.googleFit || links.googleNeedsReconnect
      ? { label: links?.googleNeedsReconnect ? "Reconnect" : "Connect", onClick: connect.health }
      : undefined;

  const track = sync?.track;
  const spotifyDetail = track?.name
    ? [track.artist, track.isRecent && "last played"].filter(Boolean).join(" · ")
    : links?.spotifyUnavailable
      ? "Spotify isn't sharing data right now"
      : links?.spotifyNeedsReconnect
        ? "Spotify needs reconnecting"
        : links?.spotify
          ? "Nothing played recently"
          : "Spotify isn't connected";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today"
        subtitle={new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
        actions={
          <>
            <MsButton
              variant="ghost"
              size="sm"
              icon={<Download className="h-4 w-4" />}
              disabled={checkins.length === 0}
              onClick={exportCsv}
            >
              Export
            </MsButton>
            <MsButton
              variant="secondary"
              size="sm"
              icon={<RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />}
              disabled={isFetching}
              onClick={() => void refresh()}
            >
              Refresh
            </MsButton>
          </>
        }
      />

      <MsCard className="grid divide-y divide-ms-line lg:grid-cols-[1.35fr_1fr] lg:divide-x lg:divide-y-0">
        <div className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:text-left lg:p-8">
          <ScoreRing score={score} loading={loading} />
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-ms-ink">{headline}</h2>
            <p className="mt-1.5 max-w-[42ch] text-sm leading-relaxed text-ms-ink2">{detail}</p>
            {!loading && !isError && score == null ? (
              <MsButton size="sm" className="mt-4" onClick={onCheckIn}>
                Check in now
              </MsButton>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col justify-center p-6 lg:p-8">
          <h2 className="text-base font-semibold text-ms-ink">This week</h2>
          <p className="mb-5 mt-0.5 text-sm text-ms-ink2">
            {checkinsLoading ? "Loading your check-ins" : weekCount === 0 ? "No check-ins yet" : `Checked in on ${weekCount} of 7 days`}
          </p>
          <WeekStreak checkins={week} />
        </div>
      </MsCard>

      <section aria-label="Signals">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-ms-line bg-ms-line sm:grid-cols-2 lg:grid-cols-4">
          <Signal
            icon={Music2}
            label="Listening"
            loading={loading}
            value={track?.name ?? null}
            detail={spotifyDetail}
            action={
              sync && (!links?.spotify || links.spotifyNeedsReconnect)
                ? { label: links?.spotifyNeedsReconnect ? "Reconnect" : "Connect", onClick: connect.spotify }
                : undefined
            }
          />
          <Signal
            icon={Heart}
            label="Heart rate"
            loading={loading}
            value={sync?.fitData?.heartRate ? `${Math.round(sync.fitData.heartRate)} bpm` : null}
            detail={sync?.fitData?.heartRate ? "Latest daily average" : healthDetail("heart rate")}
            action={sync ? healthAction : undefined}
          />
          <Signal
            icon={Footprints}
            label="Steps"
            loading={loading}
            value={sync?.fitData?.steps ? sync.fitData.steps.toLocaleString() : null}
            detail={sync?.fitData?.steps ? "So far today" : healthDetail("steps today")}
          />
          <Signal
            icon={Moon}
            label="Sleep"
            loading={loading}
            value={sync?.fitData?.sleepHours ? `${Number(sync.fitData.sleepHours).toFixed(1)} h` : null}
            detail={sync?.fitData?.sleepHours ? "Last night" : healthDetail("sleep")}
          />
        </div>
      </section>

      <MsCard>
        <MsCardHeader title="Your day" />
        <div className="px-5 pb-6 pt-2">
          <DayPhases />
        </div>
      </MsCard>

      <MsCard>
        <MsCardHeader title="Recent check-ins" />
        {checkinsLoading ? (
          <div className="space-y-4 p-5">
            <Bone className="h-4 w-2/3" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-3/5" />
          </div>
        ) : checkins.length === 0 ? (
          <p className="px-5 pb-6 pt-2 text-sm text-ms-ink2">Your check-ins will be listed here.</p>
        ) : (
          <ul className="divide-y divide-ms-line px-5 pb-2">
            {checkins.slice(0, 4).map((c, i) => (
              <li key={`${c.created_at}-${i}`} className="flex items-start gap-3 py-3.5">
                <span
                  aria-hidden
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: moodColor(c.mood_labels?.[0] ?? c.mood_label) }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ms-ink">{formatMoodLabel(c.mood_label)}</p>
                  {c.display_note ? <p className="mt-0.5 truncate text-sm text-ms-ink2">{c.display_note}</p> : null}
                </div>
                <time dateTime={c.created_at} className="shrink-0 text-xs leading-5 text-ms-ink2">
                  {checkinTime(c.created_at)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </MsCard>
    </div>
  );
}
