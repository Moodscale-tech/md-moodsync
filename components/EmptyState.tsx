"use client";

import type { ReactNode } from "react";
import { MsCard } from "@/components/ui/ms/MsCard";
import { MsButton } from "@/components/ui/ms/MsButton";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}

export function EmptyState({ icon, title, description, action, secondaryAction }: EmptyStateProps) {
  return (
    <MsCard className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ms-soft text-ms-navy">{icon}</span>
      <h2 className="mt-4 text-lg font-semibold text-ms-ink">{title}</h2>
      <p className="mt-1.5 max-w-[46ch] text-sm leading-relaxed text-ms-ink2">{description}</p>
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {action && (
            <MsButton size="sm" onClick={action.onClick}>
              {action.label}
            </MsButton>
          )}
          {secondaryAction && (
            <MsButton variant="secondary" size="sm" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </MsButton>
          )}
        </div>
      )}
    </MsCard>
  );
}
