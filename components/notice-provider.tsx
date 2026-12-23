"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "error" | "info";
type Notice = { id: number; tone: Tone; title: string; message?: string };
type NoticeApi = Record<Tone, (title: string, message?: string) => void>;

const NoticeContext = createContext<NoticeApi | null>(null);

export function useNotice() {
  const ctx = useContext(NoticeContext);
  if (!ctx) throw new Error("useNotice must be used within NoticeProvider");
  return ctx;
}

const toneUi: Record<Tone, { icon: typeof Info; className: string }> = {
  success: { icon: CheckCircle2, className: "text-ms-emerald" },
  error: { icon: CircleAlert, className: "text-red-600 dark:text-red-400" },
  info: { icon: Info, className: "text-ms-navy" },
};

let nextId = 1;

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  const show = useCallback((tone: Tone, title: string, message?: string) => {
    setNotice({ id: nextId++, tone, title, message });
  }, []);

  useEffect(() => {
    if (!notice) return;
    // Errors stay longer so there is time to read what to do next.
    const timer = window.setTimeout(() => setNotice(null), notice.tone === "error" ? 12_000 : 5_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const api = useMemo<NoticeApi>(
    () => ({
      success: (title, message) => show("success", title, message),
      error: (title, message) => show("error", title, message),
      info: (title, message) => show("info", title, message),
    }),
    [show],
  );

  const ui = notice ? toneUi[notice.tone] : toneUi.info;
  const Icon = ui.icon;

  return (
    <NoticeContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex justify-center md:inset-x-auto md:bottom-6 md:right-6"
      >
        {notice && (
          <div
            key={notice.id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-ms-line bg-ms-card p-4 shadow-lift animate-in fade-in-0 slide-in-from-bottom-2"
          >
            <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", ui.className)} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ms-ink">{notice.title}</p>
              {notice.message ? (
                <p className="mt-0.5 text-sm leading-relaxed text-ms-ink2">{notice.message}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setNotice(null)}
              className="-m-1 rounded-full p-1 text-ms-ink2 hover:bg-ms-tint hover:text-ms-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </NoticeContext.Provider>
  );
}
