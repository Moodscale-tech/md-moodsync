"use client";

import { Brain, CalendarDays, CloudSun, Music, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScreenId = "today" | "forecast" | "friends" | "insights" | "recs";

const navItems: { id: ScreenId; label: string; icon: LucideIcon }[] = [
  { id: "today", label: "Today", icon: CalendarDays },
  { id: "forecast", label: "Forecast", icon: CloudSun },
  { id: "insights", label: "Insights", icon: Brain },
  { id: "recs", label: "Music", icon: Music },
  { id: "friends", label: "Friends", icon: Users },
];

interface NavBarProps {
  active: ScreenId;
  onChange: (id: ScreenId) => void;
  variant?: "desktop" | "mobile";
}

export default function NavBar({ active, onChange, variant = "desktop" }: NavBarProps) {
  const mobile = variant === "mobile";
  return (
    <nav
      aria-label="MoodSync"
      className={
        mobile
          ? "fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ms-line bg-ms-card px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
          : "flex flex-col gap-0.5"
      }
    >
      {navItems.map(({ id, label, icon: Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onChange(id)}
            className={cn(
              "transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ms-navy",
              mobile
                ? "flex flex-col items-center gap-1 py-2.5 text-xs"
                : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
              isActive
                ? cn("font-semibold text-ms-navy", !mobile && "bg-ms-soft")
                : cn("font-medium text-ms-ink2 hover:text-ms-ink", !mobile && "hover:bg-ms-tint"),
            )}
          >
            <Icon className={mobile ? "h-5 w-5" : "h-[18px] w-[18px]"} aria-hidden />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
