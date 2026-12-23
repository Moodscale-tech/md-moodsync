"use client";

import { Check, Minus, RefreshCw } from "lucide-react";
import { ForecastSkeleton } from "@/components/Skeletons";
import { useForecast } from "@/lib/hooks/queries";
import { MsButton } from "@/components/ui/ms/MsButton";
import { MsCard } from "@/components/ui/ms/MsCard";
import { MsProgress } from "@/components/ui/ms/MsProgress";
import { PageHeader } from "@/components/ui/ms/PageHeader";
import { cn } from "@/lib/utils";

function Tips({ title, tips, icon: Icon, tone }: { title: string; tips?: string[]; icon: typeof Check; tone: string }) {
  if (!tips?.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold tracking-normal text-ms-ink">{title}</h3>
      <ul className="mt-2 space-y-2">
        {tips.map((tip) => (
          <li key={tip} className="flex items-start gap-2.5 text-sm leading-relaxed text-ms-ink2">
            <Icon className={cn("mt-1 h-3.5 w-3.5 shrink-0", tone)} aria-hidden />
            {tip}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ForecastScreen() {
  const { data, isPending, isFetching, refetch } = useForecast();
  const forecast = data?.forecast ?? [];
  const isStarter = data?.source === "mock" || data?.source === "fallback";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Forecast"
        subtitle={
          isStarter
            ? "General suggestions for now"
            : "How the next day may feel, based on your last 7 days"
        }
        actions={
          <MsButton
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            icon={<RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />}
          >
            Refresh
          </MsButton>
        }
      />

      {isStarter && (
        <p className="rounded-xl bg-ms-soft px-4 py-3 text-sm leading-relaxed text-ms-ink">
          These aren&apos;t personal yet. Check in for a few days and your own patterns will replace them.
        </p>
      )}

      {isPending && forecast.length === 0 ? (
        <ForecastSkeleton />
      ) : (
        <MsCard className="grid divide-y divide-ms-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {forecast.map((item, i) => (
            <article key={`${item.timeLabel}-${i}`} className="space-y-6 p-6">
              <div>
                <p className="text-sm text-ms-ink2">{item.timeLabel}</p>
                <h2 className="mt-1 text-2xl font-semibold text-ms-ink">{item.predictedMood}</h2>
                {!isStarter && (
                  <>
                    <MsProgress value={item.confidence} className="mt-4" />
                    <p className="mt-2 text-xs text-ms-ink2">{Math.round(item.confidence)}% confidence</p>
                  </>
                )}
              </div>
              <Tips title="Good for" tips={item.doNow} icon={Check} tone="text-ms-navy" />
              <Tips title="Go easy on" tips={item.avoid} icon={Minus} tone="text-ms-amber" />
            </article>
          ))}
        </MsCard>
      )}
    </div>
  );
}
