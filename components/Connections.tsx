"use client";

import { useState } from "react";
import { Activity, MoreHorizontal, Music2, type LucideIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { connectGoogleFit, disconnectGoogleFit, switchGoogleFitAccount } from "@/lib/api/googlefit";
import { connectSpotify, disconnectSpotify, switchSpotifyAccount } from "@/lib/api/spotify";
import { useNotice } from "@/components/notice-provider";
import { queryKeys, useIntegrationStatus, useMoodSync } from "@/lib/hooks/queries";
import { cn } from "@/lib/utils";

type State = "loading" | "off" | "on" | "reconnect" | "unavailable";

const stateUi: Record<State, { text: string; dot: string }> = {
  loading: { text: "Checking…", dot: "bg-ms-line-strong" },
  off: { text: "Not connected", dot: "bg-ms-line-strong" },
  on: { text: "Connected", dot: "bg-ms-emerald" },
  reconnect: { text: "Reconnect needed", dot: "bg-ms-amber" },
  unavailable: { text: "Unavailable", dot: "bg-ms-amber" },
};

interface RowProps {
  icon: LucideIcon;
  name: string;
  state: State;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  switchAccount: () => Promise<void>;
  onChanged: () => void;
}

function ConnectionRow({ icon: Icon, name, state, connect, disconnect, switchAccount, onChanged }: RowProps) {
  const notice = useNotice();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const linked = state === "on" || state === "reconnect" || state === "unavailable";

  const run = async (action: () => Promise<void>, failTitle: string, done?: () => void) => {
    setOpen(false);
    setBusy(true);
    try {
      await action();
      done?.();
    } catch (err) {
      notice.error(failTitle, err instanceof Error ? err.message : "Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const startConnect = () => void run(connect, `Couldn't connect ${name}`);
  const itemClass = "block w-full px-3.5 py-2 text-left text-sm hover:bg-ms-tint";

  return (
    <div className="relative flex items-center gap-3 py-2">
      <Icon className="h-[18px] w-[18px] shrink-0 text-ms-ink2" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="whitespace-nowrap text-sm font-medium text-ms-ink">{name}</p>
        <p className="flex items-center gap-1.5 text-xs text-ms-ink2">
          <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", stateUi[state].dot)} />
          <span className="truncate">{stateUi[state].text}</span>
        </p>
      </div>
      {linked ? (
        <button
          type="button"
          aria-label={`${name} options`}
          aria-expanded={open}
          disabled={busy}
          onClick={() => setOpen((v) => !v)}
          className="rounded-full p-1.5 text-ms-ink2 hover:bg-ms-tint hover:text-ms-ink disabled:opacity-50"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      ) : state === "off" ? (
        <button
          type="button"
          aria-label={`Connect ${name}`}
          disabled={busy}
          onClick={startConnect}
          className="shrink-0 text-sm font-semibold text-ms-navy underline-offset-4 hover:underline disabled:opacity-50"
        >
          {busy ? "Opening…" : "Connect"}
        </button>
      ) : null}
      {open && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Close ${name} options`}
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-50 w-44 overflow-hidden rounded-xl border border-ms-line bg-ms-card py-1 text-ms-ink shadow-lift">
            {state === "reconnect" && (
              <button type="button" className={itemClass} onClick={startConnect}>
                Reconnect
              </button>
            )}
            <button
              type="button"
              className={itemClass}
              onClick={() => void run(switchAccount, `Couldn't switch ${name} account`)}
            >
              Switch account
            </button>
            <button
              type="button"
              className={cn(itemClass, "text-red-600 dark:text-red-400")}
              onClick={() =>
                void run(disconnect, `Couldn't disconnect ${name}`, () => {
                  onChanged();
                  notice.success(`${name} disconnected`, "You can connect it again anytime.");
                })
              }
            >
              Disconnect
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Connections() {
  const queryClient = useQueryClient();
  const { data: status, isPending } = useIntegrationStatus();
  const { data: sync } = useMoodSync();
  const live = sync?.integrations;

  const stateOf = (connected?: boolean, reconnect?: boolean, unavailable?: boolean): State => {
    if (connected === undefined) return isPending ? "loading" : "off";
    if (!connected) return "off";
    if (reconnect) return "reconnect";
    return unavailable ? "unavailable" : "on";
  };

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.integrations });
    void queryClient.invalidateQueries({ queryKey: queryKeys.moodSync });
    void queryClient.invalidateQueries({ queryKey: queryKeys.recs });
  };

  return (
    <section aria-label="Connected apps">
      <h2 className="text-xs font-semibold tracking-normal text-ms-ink2">Connected apps</h2>
      <div className="mt-1">
        <ConnectionRow
          icon={Music2}
          name="Spotify"
          state={stateOf(status?.spotify.connected ?? live?.spotify, live?.spotifyNeedsReconnect, live?.spotifyUnavailable)}
          connect={() => connectSpotify()}
          disconnect={disconnectSpotify}
          switchAccount={switchSpotifyAccount}
          onChanged={refresh}
        />
        <ConnectionRow
          icon={Activity}
          name="Google Health"
          state={stateOf(status?.googleFit.connected ?? live?.googleFit, live?.googleNeedsReconnect)}
          connect={() => connectGoogleFit()}
          disconnect={disconnectGoogleFit}
          switchAccount={switchGoogleFitAccount}
          onChanged={refresh}
        />
      </div>
    </section>
  );
}
