import { cn } from "@/lib/utils";

interface FilterChipsProps<T extends string> {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}

export function FilterChips<T extends string>({ options, value, onChange, className }: FilterChipsProps<T>) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          aria-pressed={value === opt.id}
          onClick={() => onChange(opt.id)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            value === opt.id
              ? "border-ms-navy bg-ms-soft text-ms-navy"
              : "border-ms-line text-ms-ink2 hover:border-ms-line-strong hover:text-ms-ink",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
