"use client";

import { useState } from "react";
import { Check, Copy, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

interface UsernameBadgeProps {
  username: string;
  className?: string;
}

export default function UsernameBadge({ username, className }: UsernameBadgeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(username);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement("input");
      input.value = username;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={copied ? "Copied!" : "Copy username"}
      aria-label={copied ? "Username copied" : `Copy username ${username}`}
      className={cn(
        "group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ms-ink transition-colors hover:bg-ms-tint",
        className,
      )}
    >
      <UserRound className="h-[18px] w-[18px] shrink-0 text-ms-ink2" />
      <span className="min-w-0 flex-1 truncate text-left">@{username}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-ms-emerald" aria-hidden />
      ) : (
        <Copy
          className="h-3.5 w-3.5 shrink-0 text-ms-ink3 opacity-70 transition-opacity group-hover:opacity-100"
          aria-hidden
        />
      )}
    </button>
  );
}
