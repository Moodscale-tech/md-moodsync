"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const PHASES = [
  { id: "rest-early", label: "Rest", from: 0, to: 5 },
  { id: "morning", label: "Morning", from: 5, to: 9 },
  { id: "focus", label: "Focus", from: 9, to: 18 },
  { id: "wind-down", label: "Wind down", from: 18, to: 22 },
  { id: "rest-late", label: "Rest", from: 22, to: 24 },
];

const hour = (h: number) => (h % 12 === 0 ? 12 : h % 12) + (h % 24 < 12 ? " am" : " pm");

/** The day as a 24-hour strip, with a marker for the current time. */
export default function DayPhases() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const position = now.getHours() + now.getMinutes() / 60;
  const current = PHASES.find((p) => position >= p.from && position < p.to) ?? PHASES[0];

  return (
    <div>
      <p className="text-sm text-ms-ink2">
        It&apos;s {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}, your{" "}
        <span className="font-semibold text-ms-ink">{current.label.toLowerCase()}</span> phase.
      </p>
      <div className="relative mt-4" aria-hidden>
        <div className="flex gap-1">
          {PHASES.map((p) => (
            <div key={p.id} style={{ flexGrow: p.to - p.from, flexBasis: 0 }} className="min-w-0">
              <div className={cn("h-2 rounded-full", p === current ? "bg-ms-navy" : "bg-ms-line")} />
              <p className={cn("mt-2 truncate text-xs", p === current ? "font-semibold text-ms-ink" : "text-ms-ink2")}>
                {p.label}
              </p>
              <p className="hidden truncate text-xs text-ms-ink2 sm:block">{hour(p.from)}</p>
            </div>
          ))}
        </div>
        <span
          className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-ms-ink ring-2 ring-ms-card"
          style={{ left: `${(position / 24) * 100}%` }}
        />
      </div>
    </div>
  );
}
