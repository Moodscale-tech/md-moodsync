"use client";

import Image from "next/image";
import { MsButton } from "@/components/ui/ms/MsButton";
import { MsCard } from "@/components/ui/ms/MsCard";
import { useMoodScaleUrl } from "@/lib/useMoodScaleUrl";

interface LoginProps {
  onLogin?: () => void;
}

/** MoodSync is entered via MoodScale SSO — no local password login. */
export default function Login(_props: LoginProps) {
  const moodscaleUrl = useMoodScaleUrl();

  return (
    <div className="ms-canvas relative flex min-h-dvh items-center justify-center p-4">
      <MsCard className="relative z-10 w-full max-w-md">
        <div className="space-y-3 p-6 text-center">
          <Image
            src="/images/moodscale_logo1.png"
            alt="MoodScale"
            width={160}
            height={40}
            className="mx-auto h-9 w-auto dark:rounded-md dark:bg-white dark:px-2 dark:py-1"
            priority
          />
          <h1 className="pt-4 text-2xl font-semibold text-ms-ink">Welcome to MoodSync</h1>
          <p className="text-sm text-ms-ink2">
            Use your MoodScale account to continue.
          </p>
        </div>
        <div className="flex justify-center px-6 pb-8">
          <MsButton onClick={() => {
            window.location.href = `${moodscaleUrl}/api/moodsync/launch`;
          }}>
            Continue with MoodScale
          </MsButton>
        </div>
      </MsCard>
    </div>
  );
}
