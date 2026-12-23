import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Monday-first row of the current week's check-ins. */
export function WeekStreak({ checkins, className }: { checkins: boolean[]; className?: string }) {
  const today = (new Date().getDay() + 6) % 7;
  return (
    <ol className={cn("grid grid-cols-7 gap-1.5", className)}>
      {DAYS.map((day, i) => {
        const done = checkins[i];
        const isToday = i === today;
        return (
          <li key={day} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border",
                done
                  ? "border-ms-navy bg-ms-navy text-white dark:text-slate-900"
                  : isToday
                    ? "border-ms-navy text-ms-navy"
                    : "border-ms-line text-ms-ink3",
              )}
            >
              {done ? (
                <Check size={16} strokeWidth={2.5} aria-hidden />
              ) : (
                <span aria-hidden className={cn("h-1 w-1 rounded-full bg-current", i > today && "opacity-40")} />
              )}
              <span className="sr-only">{done ? "checked in" : "no check-in"}</span>
            </span>
            <span className={cn("text-xs", isToday ? "font-semibold text-ms-ink" : "text-ms-ink2")}>{day}</span>
          </li>
        );
      })}
    </ol>
  );
}
