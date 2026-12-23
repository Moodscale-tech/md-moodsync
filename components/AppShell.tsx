"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowLeft, Menu, Moon, Plus, Sun } from "lucide-react";
import Connections from "@/components/Connections";
import NavBar, { type ScreenId } from "@/components/NavBar";
import UsernameBadge from "@/components/UsernameBadge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MsButton } from "@/components/ui/ms/MsButton";
import { useMe } from "@/lib/hooks/queries";
import { useMoodScaleUrl } from "@/lib/useMoodScaleUrl";
import { getCopyableUsername } from "@/lib/utils";

function Brand() {
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap">
      <Image
        src="/images/moodscale_logo1.png"
        alt="MoodScale"
        width={120}
        height={30}
        className="h-[22px] w-auto dark:rounded-md dark:bg-white dark:px-1.5 dark:py-0.5"
        priority
      />
      <span className="border-l border-ms-line-strong pl-2.5 text-sm font-semibold text-ms-ink">MoodSync</span>
    </div>
  );
}

function AccountPanel({ isDark, onToggleTheme }: { isDark: boolean; onToggleTheme: () => void }) {
  const { data: user } = useMe();
  const moodscaleUrl = useMoodScaleUrl();
  const username = getCopyableUsername(user?.username, user?.email);
  const linkClass =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ms-ink2 transition-colors hover:bg-ms-tint hover:text-ms-ink";

  return (
    <div className="space-y-4">
      <div className="px-3">
        <Connections />
      </div>
      <div className="border-t border-ms-line pt-3">
        {username ? <UsernameBadge username={username} /> : null}
        <button type="button" onClick={onToggleTheme} className={linkClass}>
          {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          {isDark ? "Light mode" : "Dark mode"}
        </button>
        <a href={`${moodscaleUrl}/dashboard`} className={linkClass}>
          <ArrowLeft className="h-[18px] w-[18px]" />
          Back to MoodScale
        </a>
      </div>
    </div>
  );
}

interface AppShellProps {
  active: ScreenId;
  onNavigate: (id: ScreenId) => void;
  onCheckIn: () => void;
  children: ReactNode;
}

export default function AppShell({ active, onNavigate, onCheckIn, children }: AppShellProps) {
  const [isDark, setIsDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const dark = localStorage.getItem("theme") === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem("theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  return (
    <div className="flex h-dvh flex-col bg-ms-bg">
      <div aria-hidden className="h-1 shrink-0 bg-spectrum" />

      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-ms-line bg-ms-card px-4 py-3 md:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          <MsButton size="sm" onClick={onCheckIn}>
            Check in
          </MsButton>
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="rounded-full p-2 text-ms-ink2 hover:bg-ms-tint hover:text-ms-ink"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-ms-line bg-ms-card px-4 pb-4 pt-6 md:flex">
          <div className="px-3">
            <Brand />
          </div>
          <MsButton block onClick={onCheckIn} icon={<Plus className="h-4 w-4" />}>
            Check in
          </MsButton>
          <NavBar active={active} onChange={onNavigate} />
          <div className="mt-auto">
            <AccountPanel isDark={isDark} onToggleTheme={toggleTheme} />
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto max-w-[1080px] px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-8">{children}</div>
        </main>
      </div>

      <NavBar variant="mobile" active={active} onChange={onNavigate} />

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <DialogTitle className="text-ms-ink">Account</DialogTitle>
          <DialogDescription className="sr-only">Connected apps, appearance and account links</DialogDescription>
          <AccountPanel isDark={isDark} onToggleTheme={toggleTheme} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
