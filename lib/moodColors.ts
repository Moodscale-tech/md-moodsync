/** Mood colours, taken from the MoodScale logo spectrum. Always shown next to a text label. */
const MOOD_COLORS: Record<string, string> = {
  happy: "#ffde59",
  excited: "#ffbd59",
  grateful: "#00bf63",
  calm: "#08acb5",
  focused: "#36b3fd",
  tired: "#8d65ea",
  low: "#7b8b99",
  sad: "#7b8b99",
  anxious: "#f08a5d",
  stressed: "#ff3131",
};

export function moodColor(label?: string | null): string {
  return MOOD_COLORS[String(label ?? "").trim().toLowerCase()] ?? "#19878b";
}
