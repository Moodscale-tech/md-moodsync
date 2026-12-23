import { cn } from "@/lib/utils";

interface MsCardProps {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}

export function MsCard({ children, className, as: Tag = "section" }: MsCardProps) {
  return (
    <Tag className={cn("rounded-2xl border border-ms-line bg-ms-card", className)}>
      {children}
    </Tag>
  );
}

interface MsCardHeaderProps {
  title: string;
  meta?: string;
  action?: React.ReactNode;
}

export function MsCardHeader({ title, meta, action }: MsCardHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pb-1 pt-5">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-ms-ink">{title}</h2>
        {meta ? <p className="mt-0.5 text-sm text-ms-ink2">{meta}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
