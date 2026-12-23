"use client";

import { Brain } from "lucide-react";
import { InsightsSkeleton } from "@/components/Skeletons";
import { EmptyState } from "@/components/EmptyState";
import { MsCard, MsCardHeader } from "@/components/ui/ms/MsCard";
import { MsProgress } from "@/components/ui/ms/MsProgress";
import { PageHeader } from "@/components/ui/ms/PageHeader";
import { usePersonality } from "@/lib/hooks/queries";
import { moodColor } from "@/lib/moodColors";
import { formatMoodLabel } from "@/lib/utils";

const TRAITS = [
  { key: "O", name: "Openness", hint: "Curiosity and new ideas" },
  { key: "C", name: "Conscientiousness", hint: "Planning and follow-through" },
  { key: "E", name: "Extraversion", hint: "Energy from other people" },
  { key: "A", name: "Agreeableness", hint: "Warmth and cooperation" },
  { key: "N", name: "Sensitivity", hint: "How strongly stress is felt" },
] as const;

const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)));

export default function InsightsScreen({ onCheckIn }: { onCheckIn: () => void }) {
  const { data, isPending, isError, refetch } = usePersonality();

  if (!data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Insights" subtitle="Patterns in how you've been feeling" />
        {isPending && !isError ? (
          <InsightsSkeleton />
        ) : (
          <EmptyState
            icon={<Brain className="h-5 w-5" />}
            title="Couldn't load your insights"
            description="Please try again in a moment."
            action={{ label: "Try again", onClick: () => void refetch() }}
          />
        )}
      </div>
    );
  }

  const count = data.checkinCount ?? 0;
  const isAi = data.source === "ai";

  if (count === 0 && !isAi) {
    return (
      <div className="space-y-6">
        <PageHeader title="Insights" subtitle="Patterns in how you've been feeling" />
        <EmptyState
          icon={<Brain className="h-5 w-5" />}
          title="Insights start with your check-ins"
          description="Log how you feel for a few days and you'll see your mood mix and personality traits here."
          action={{ label: "Check in now", onClick: onCheckIn }}
        />
      </div>
    );
  }

  const moods = data.moodPattern ?? [];
  const totalMoods = moods.reduce((n, m) => n + m.count, 0);
  const { ocean, mbti } = data;
  const axes = mbti?.axes;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights"
        subtitle={`Based on ${count} check-in${count === 1 ? "" : "s"}. An estimate, not a clinical assessment.`}
      />

      {!isAi && (
        <p className="rounded-xl bg-ms-soft px-4 py-3 text-sm leading-relaxed text-ms-ink">
          {data.source === "insufficient"
            ? "This is an early sketch. You'll get a fuller read after five check-ins."
            : "The full read isn't available right now, so this is a sketch from your moods alone."}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {ocean && (
          <MsCard>
            <MsCardHeader title="Personality traits" meta="The Big Five, each out of 100" />
            <dl className="space-y-5 p-5">
              {TRAITS.map((trait) => {
                const value = clamp(ocean[trait.key] ?? 0);
                return (
                  <div key={trait.key}>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-sm font-medium text-ms-ink">
                        {trait.name}
                        <span className="ml-2 hidden font-normal text-ms-ink2 sm:inline">{trait.hint}</span>
                      </dt>
                      <dd className="text-sm font-semibold tabular-nums text-ms-ink">{value}</dd>
                    </div>
                    <MsProgress value={value} className="mt-2" />
                  </div>
                );
              })}
            </dl>
          </MsCard>
        )}

        <div className="space-y-6">
          {moods.length > 0 && (
            <MsCard>
              <MsCardHeader title="Mood mix" meta={`${totalMoods} mood${totalMoods === 1 ? "" : "s"} logged`} />
              <div className="p-5">
                <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                  {moods.map((m) => (
                    <span key={m.label} style={{ flexGrow: m.count, backgroundColor: moodColor(m.label) }} />
                  ))}
                </div>
                <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3">
                  {moods.map((m) => (
                    <li key={m.label} className="flex items-center gap-2.5 text-sm">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: moodColor(m.label) }}
                      />
                      <span className="min-w-0 flex-1 truncate text-ms-ink">{formatMoodLabel(m.label)}</span>
                      <span className="tabular-nums text-ms-ink2">{Math.round((m.count / totalMoods) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </MsCard>
          )}

          {isAi && mbti?.type && (
            <MsCard>
              <MsCardHeader title="Personality type" meta={`${Math.round(mbti.confidence)}% confidence`} />
              <div className="p-5">
                <p className="text-3xl font-semibold tracking-tight text-ms-ink">{mbti.type}</p>
                {axes && (
                  <div className="mt-5 space-y-4">
                    {[
                      ["Introvert", "Extravert", axes.IE],
                      ["Intuitive", "Sensing", axes.NS],
                      ["Thinking", "Feeling", axes.TF],
                      ["Judging", "Perceiving", axes.JP],
                    ].map(([left, right, value]) => (
                      <div key={String(left)}>
                        <div className="flex justify-between text-xs text-ms-ink2">
                          <span>{left}</span>
                          <span>{right}</span>
                        </div>
                        <div
                          role="img"
                          aria-label={`${clamp(Number(value))}% towards ${right}`}
                          className="relative mt-2 h-1.5 rounded-full bg-ms-line"
                        >
                          <span
                            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ms-card bg-ms-navy"
                            style={{ left: `${Math.min(97, Math.max(3, Number(value)))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </MsCard>
          )}
        </div>
      </div>

      {(data.insights?.length ?? 0) > 0 && (
        <MsCard>
          <MsCardHeader title="What we noticed" />
          <ul className="divide-y divide-ms-line px-5 pb-2">
            {data.insights?.map((item, i) => (
              <li key={`${item.head}-${i}`} className="grid gap-1 py-4 md:grid-cols-[220px_1fr] md:gap-6">
                <h3 className="text-sm font-semibold tracking-normal text-ms-ink">{item.head}</h3>
                <p className="max-w-[70ch] text-sm leading-relaxed text-ms-ink2">{item.body}</p>
              </li>
            ))}
          </ul>
        </MsCard>
      )}
    </div>
  );
}
