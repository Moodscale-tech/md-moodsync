import localFont from "next/font/local";

// Brand typeface shared with the client site (moodscale.in). Served from the
// repo so a build never depends on reaching Google Fonts. Variable font, so one
// file covers every weight.
export const dmSans = localFont({
  src: "../app/fonts/dm-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-dm-sans",
  display: "swap",
});
