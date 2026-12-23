"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { updatePrivacy } from "@/lib/api/privacy";
import {
  acceptFriendRequest,
  getFriendMoodTrend,
  ignoreFriendRequest,
  searchUsers,
  sendFriendRequest,
  type FriendUser,
  type MoodTrendPoint,
} from "@/lib/api/friends";
import type { User } from "@/lib/api/user";
import { queryKeys, useFriendsData, useMe } from "@/lib/hooks/queries";
import { MsButton } from "@/components/ui/ms/MsButton";
import { MsCard, MsCardHeader } from "@/components/ui/ms/MsCard";
import { PageHeader } from "@/components/ui/ms/PageHeader";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Bone, ListSkeleton } from "@/components/Skeletons";
import { useNotice } from "@/components/notice-provider";
import { moodColor } from "@/lib/moodColors";
import { formatMoodLabel, formatUsername } from "@/lib/utils";

// The chart library is large, so it only loads when a trend is opened.
const FriendMoodChart = dynamic(() => import("@/components/FriendMoodChart"), {
  ssr: false,
  loading: () => <Bone className="h-40 w-full" />,
});

type PrivacyKey = "share_mood" | "share_trends";

// Only what friends can actually be shown. Music, personality and fitness are
// never sent to friends, so they have no switch here.
const PRIVACY: { key: PrivacyKey; label: string; hint: string }[] = [
  { key: "share_mood", label: "Latest mood", hint: "Only check-ins you choose to share. Notes stay private." },
  { key: "share_trends", label: "Mood trend", hint: "Your daily mood score for the last 7 days" },
];

function Avatar({ username }: { username: string }) {
  return (
    <span
      aria-hidden
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ms-soft text-sm font-semibold text-ms-navy"
    >
      {username.slice(0, 2).toUpperCase()}
    </span>
  );
}

function Mood({ label }: { label?: string | null }) {
  if (!label) return <span className="text-sm text-ms-ink2">No shared mood</span>;
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm text-ms-ink">
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: moodColor(label.split(",")[0]) }}
      />
      <span className="truncate">{formatMoodLabel(label)}</span>
    </span>
  );
}

function PersonRow({ user, detail, children }: { user: FriendUser; detail?: string; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <Avatar username={user.username} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ms-ink">{formatUsername(user.username)}</p>
        <p className="truncate text-sm text-ms-ink2">{detail ?? `@${user.username}`}</p>
      </div>
      {children}
    </li>
  );
}

function FindFriends({ onSent }: { onSent: () => Promise<unknown> }) {
  const notice = useNotice();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FriendUser[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | number | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults(null);
      setSearching(false);
      return;
    }
    // Wait for a pause in typing, and ignore answers to an older search.
    let current = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchUsers(term)
        .then((users) => current && setResults(users))
        .catch(() => current && notice.error("Search didn't work", "Please try again."))
        .finally(() => current && setSearching(false));
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [query, notice]);

  const add = async (user: FriendUser) => {
    setAdding(user.id);
    try {
      await sendFriendRequest(user.username);
      notice.success("Request sent", `${formatUsername(user.username)} will see it in their Friends page.`);
      setQuery("");
      await onSent();
    } catch {
      notice.error("Couldn't send the request", "Please try again.");
    } finally {
      setAdding(null);
    }
  };

  return (
    <MsCard>
      <MsCardHeader title="Add a friend" />
      <div className="px-5 pb-5 pt-2">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ms-ink2"
          />
          <Input
            aria-label="Search by username"
            className="pl-9 pr-9"
            placeholder="Search by username"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {searching && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ms-ink2" />
          )}
        </div>
      </div>
      {results && (
        <ul className="divide-y divide-ms-line border-t border-ms-line">
          {results.length === 0 ? (
            <li className="px-5 py-4 text-sm text-ms-ink2">No one found with that username.</li>
          ) : (
            results.map((user) => (
              <PersonRow key={user.id} user={user}>
                <MsButton size="sm" variant="secondary" disabled={adding !== null} onClick={() => void add(user)}>
                  {adding === user.id ? "Sending…" : "Add"}
                </MsButton>
              </PersonRow>
            ))
          )}
        </ul>
      )}
    </MsCard>
  );
}

function Privacy() {
  const notice = useNotice();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [saving, setSaving] = useState(false);

  const change = async (key: PrivacyKey, value: boolean) => {
    if (!me) return;
    const next: User = { ...me, [key]: value };
    queryClient.setQueryData(queryKeys.me, next);
    setSaving(true);
    try {
      await updatePrivacy({
        share_mood: Boolean(next.share_mood),
        share_trends: Boolean(next.share_trends),
        share_ocean: Boolean(next.share_ocean),
        share_music: Boolean(next.share_music),
        share_fitness: Boolean(next.share_fitness),
      });
    } catch {
      queryClient.setQueryData(queryKeys.me, me);
      notice.error("Couldn't save that", "Your sharing settings haven't changed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <MsCard>
      <MsCardHeader title="What friends can see" />
      <div className="divide-y divide-ms-line px-5 pb-2 pt-1">
        {PRIVACY.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-4 py-3.5">
            <Label htmlFor={p.key} className="text-sm font-normal leading-normal text-ms-ink">
              {p.label}
              <span className="mt-0.5 block text-ms-ink2">{p.hint}</span>
            </Label>
            <Switch
              id={p.key}
              checked={Boolean(me?.[p.key])}
              disabled={!me || saving}
              onCheckedChange={(v) => void change(p.key, v)}
            />
          </div>
        ))}
      </div>
    </MsCard>
  );
}

function FriendDialog({ friend, onClose }: { friend: FriendUser | null; onClose: () => void }) {
  const [trend, setTrend] = useState<MoodTrendPoint[] | null>(null);
  const [failed, setFailed] = useState(false);
  const id = friend?.id;

  useEffect(() => {
    if (id === undefined) return;
    let current = true;
    setTrend(null);
    setFailed(false);
    getFriendMoodTrend(id)
      .then((data) => current && setTrend(data))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [id]);

  return (
    <Dialog open={!!friend} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
        {friend && (
          <>
            <div className="flex items-center gap-3 pr-8">
              <Avatar username={friend.username} />
              <div className="min-w-0">
                <DialogTitle className="truncate font-semibold text-ms-ink">
                  {formatUsername(friend.username)}
                </DialogTitle>
                <DialogDescription className="text-ms-ink2">@{friend.username}</DialogDescription>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 border-y border-ms-line py-3">
              <span className="text-sm text-ms-ink2">Latest mood</span>
              <Mood label={friend.last_mood} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold tracking-normal text-ms-ink">Mood score, last 7 days</h3>
              {failed ? (
                <p className="text-sm text-ms-ink2">Couldn&apos;t load this trend. Close and try again.</p>
              ) : trend === null ? (
                <Bone className="h-40 w-full" />
              ) : trend.length === 0 ? (
                <p className="text-sm text-ms-ink2">No shared scores in the last week.</p>
              ) : (
                <FriendMoodChart data={trend} />
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function FriendsScreen() {
  const notice = useNotice();
  const { friends, requests, pending, isPending, isError, refetch } = useFriendsData();
  const [selected, setSelected] = useState<FriendUser | null>(null);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const respond = async (user: FriendUser, accept: boolean) => {
    setBusy(`${accept ? "accept" : "ignore"}-${user.id}`);
    try {
      await (accept ? acceptFriendRequest(user.id) : ignoreFriendRequest(user.id));
      await refetch();
      if (accept) notice.success("Friend added", `You and ${formatUsername(user.username)} are now connected.`);
    } catch {
      notice.error(accept ? "Couldn't accept the request" : "Couldn't ignore the request", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const shown = friends.filter((f) => formatUsername(f.username).toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader title="Friends" subtitle="See how the people you trust are doing" />

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {requests.length > 0 && (
            <MsCard>
              <MsCardHeader title="Friend requests" />
              <ul className="divide-y divide-ms-line pb-1">
                {requests.map((user) => (
                  <PersonRow key={user.id} user={user}>
                    <div className="flex gap-2">
                      <MsButton size="sm" disabled={busy !== null} onClick={() => void respond(user, true)}>
                        {busy === `accept-${user.id}` ? "Accepting…" : "Accept"}
                      </MsButton>
                      <MsButton
                        size="sm"
                        variant="secondary"
                        disabled={busy !== null}
                        onClick={() => void respond(user, false)}
                      >
                        Ignore
                      </MsButton>
                    </div>
                  </PersonRow>
                ))}
              </ul>
            </MsCard>
          )}

          {isPending ? (
            <ListSkeleton rows={3} />
          ) : isError ? (
            <MsCard className="px-6 py-10 text-center">
              <p className="text-sm text-ms-ink2">Couldn&apos;t load your friends.</p>
              <MsButton className="mt-4" size="sm" onClick={() => void refetch()}>
                Try again
              </MsButton>
            </MsCard>
          ) : (
            <MsCard>
              <MsCardHeader title="Your friends" meta={friends.length > 0 ? `${friends.length} connected` : undefined} />
              {friends.length > 5 && (
                <div className="px-5 pt-3">
                  <Input
                    aria-label="Filter your friends"
                    placeholder="Filter by name"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </div>
              )}
              {shown.length === 0 ? (
                <p className="px-5 pb-8 pt-3 text-sm text-ms-ink2">
                  {friends.length === 0
                    ? "No friends yet. Search for someone by username to send a request."
                    : "No friends match that name."}
                </p>
              ) : (
                <ul className="divide-y divide-ms-line pb-1 pt-1">
                  {shown.map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(f)}
                        className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-ms-tint focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ms-navy"
                      >
                        <Avatar username={f.username} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ms-ink">
                          {formatUsername(f.username)}
                        </span>
                        <Mood label={f.last_mood} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </MsCard>
          )}

          {pending.length > 0 && (
            <MsCard>
              <MsCardHeader title="Requests you've sent" />
              <ul className="divide-y divide-ms-line pb-1">
                {pending.map((user) => (
                  <PersonRow key={user.id} user={user} detail="Waiting for a reply" />
                ))}
              </ul>
            </MsCard>
          )}
        </div>

        <div className="space-y-6">
          <FindFriends onSent={refetch} />
          <Privacy />
        </div>
      </div>

      <FriendDialog friend={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
