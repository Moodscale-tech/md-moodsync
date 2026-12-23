import { DM_Sans } from "next/font/google";

// Brand typeface shared with the client site (moodscale.in)
export const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});
