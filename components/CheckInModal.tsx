"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { MsButton } from "@/components/ui/ms/MsButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/lib/hooks/queries";
import { cn } from "@/lib/utils";

const MOODS = [
  { emoji: "😊", name: "Happy" },
  { emoji: "🧠", name: "Focused" },
  { emoji: "😌", name: "Calm" },
  { emoji: "😔", name: "Low" },
  { emoji: "😰", name: "Anxious" },
  { emoji: "😤", name: "Stressed" },
  { emoji: "🤩", name: "Excited" },
  { emoji: "😴", name: "Tired" },
];

interface CheckInModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    moods: string[],
    note: string,
    shareWithFriends: boolean,
  ) => Promise<void>;
}

export default function CheckInModal({
  open,
  onOpenChange,
  onSave,
}: CheckInModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [share, setShare] = useState(false);
  const [saving, setSaving] = useState(false);
  const { data: me } = useMe();
  const moodSharingOff = me != null && me.share_mood !== true;

  useEffect(() => {
    if (!open) {
      setSelected([]);
      setNote("");
      setShare(false);
      setSaving(false);
    }
  }, [open]);

  const toggleMood = (name: string) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name],
    );
  };

  const handleSave = async () => {
    if (selected.length === 0 || saving) return;
    setSaving(true);
    try {
      await onSave(selected, note, share && !moodSharingOff);
    } catch (err) {
      console.error("Check-in save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] gap-6 overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-semibold text-ms-ink">How are you feeling?</DialogTitle>
          <DialogDescription className="text-ms-ink2">Pick as many as fit.</DialogDescription>
        </DialogHeader>

        <div role="group" aria-label="Moods" className="grid grid-cols-4 gap-2">
          {MOODS.map((m) => {
            const isSelected = selected.includes(m.name);
            return (
              <button
                key={m.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleMood(m.name)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border py-3.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ms-navy",
                  isSelected
                    ? "border-ms-navy bg-ms-soft text-ms-navy"
                    : "border-ms-line text-ms-ink2 hover:border-ms-line-strong hover:text-ms-ink",
                )}
              >
                <span aria-hidden className="text-2xl leading-none">
                  {m.emoji}
                </span>
                <span className="text-xs font-medium">{m.name}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <Label htmlFor="note" className="text-sm font-medium text-ms-ink">
            Add a note <span className="font-normal text-ms-ink2">(optional)</span>
          </Label>
          <Textarea
            id="note"
            placeholder="What shaped your mood today?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="share" className="text-sm font-medium text-ms-ink">
            Share with friends
            <span className="mt-0.5 block font-normal text-ms-ink2">{moodSharingOff
                ? "Mood sharing is off. You can turn it on in Friends."
                : "Friends you've accepted can see the mood, not your note"}</span>
          </Label>
          <Switch id="share" checked={share && !moodSharingOff} disabled={moodSharingOff} onCheckedChange={setShare} />
        </div>

        <DialogFooter className="gap-2 sm:space-x-0">
          <MsButton variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </MsButton>
          <MsButton onClick={handleSave} disabled={selected.length === 0 || saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Save check-in"
            )}
          </MsButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
