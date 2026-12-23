import { MsCard } from "@/components/ui/ms/MsCard";
import { cn } from "@/lib/utils";

export function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-ms-line/70", className)} />;
}

export function ForecastSkeleton() {
  return (
    <MsCard className="grid divide-y divide-ms-line md:grid-cols-3 md:divide-x md:divide-y-0">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-4 p-6">
          <Bone className="h-4 w-24" />
          <Bone className="h-7 w-32" />
          <Bone className="h-1.5 w-full" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-4/5" />
          <Bone className="h-4 w-3/5" />
        </div>
      ))}
    </MsCard>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <MsCard className="divide-y divide-ms-line">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Bone className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-1/3" />
            <Bone className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </MsCard>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {[0, 1].map((c) => (
        <MsCard key={c} className="space-y-5 p-5">
          <Bone className="h-5 w-40" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-4 w-32" />
              <Bone className="h-1.5 w-full" />
            </div>
          ))}
        </MsCard>
      ))}
    </div>
  );
}
