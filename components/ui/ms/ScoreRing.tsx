import { cn } from "@/lib/utils";

const CIRC = 2 * Math.PI * 44;

interface ScoreRingProps {
  score: number | null;
  loading?: boolean;
  className?: string;
}

export function ScoreRing({ score, loading = false, className }: ScoreRingProps) {
  const value = Math.min(100, Math.max(0, score ?? 0));
  return (
    <div
      role="img"
      aria-label={score == null ? "Mood score not available yet" : `Mood score ${Math.round(value)} out of 100`}
      className={cn("relative h-36 w-36 shrink-0", loading && "animate-pulse", className)}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" className="stroke-ms-line" strokeWidth="7" />
        {score != null && (
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            className="stroke-ms-navy transition-[stroke-dashoffset] duration-700 ease-out"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - value / 100)}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums leading-none tracking-tight text-ms-ink">
          {score != null ? Math.round(value) : "–"}
        </span>
        <span className="mt-1.5 text-xs text-ms-ink2">out of 100</span>
      </div>
    </div>
  );
}
