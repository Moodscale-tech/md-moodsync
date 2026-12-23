import { cn } from "@/lib/utils";

interface MsProgressProps {
  value: number;
  className?: string;
  color?: string;
}

/** Decorative bar: always pair it with the value in text. */
export function MsProgress({ value, className, color }: MsProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div aria-hidden className={cn("h-1.5 overflow-hidden rounded-full bg-ms-line", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", !color && "bg-ms-navy")}
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}
