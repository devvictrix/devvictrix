import type { ProfileData } from "../data.ts";
import { escapeXml, renderCardShell, type Theme } from "../theme.ts";

const PULSE_ICON =
  '<path d="M6 2a.75.75 0 0 1 .696.471L10 10.731l1.304-3.26A.75.75 0 0 1 12 7h3.25a.75.75 0 0 1 0 1.5h-2.742l-1.812 4.528a.75.75 0 0 1-1.392 0L6 4.77 4.696 8.03A.75.75 0 0 1 4 8.5H.75a.75.75 0 0 1 0-1.5h2.742l1.812-4.529A.75.75 0 0 1 6 2Z"/>';

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getRhythmArchetype(byHour: number[]): { label: string; colorKey: "purple" | "accent" | "orange" } {
  const sumRange = (start: number, end: number) =>
    byHour.slice(start, end).reduce((a, b) => a + b, 0);

  const buckets: Array<{ count: number; label: string; colorKey: "purple" | "accent" | "orange" }> = [
    { count: sumRange(0, 6), label: "Night Owl", colorKey: "purple" },
    { count: sumRange(6, 12), label: "Early Bird", colorKey: "orange" },
    { count: sumRange(12, 18), label: "Afternoon Flow", colorKey: "accent" },
    { count: sumRange(18, 24), label: "Evening Builder", colorKey: "purple" },
  ];

  buckets.sort((a, b) => b.count - a.count);
  return { label: buckets[0].label, colorKey: buckets[0].colorKey };
}

export function renderHabitsCard(data: ProfileData, theme: Theme): string {
  const width = 440;
  const height = 252;

  const maxHourVal = Math.max(1, ...data.commitsByHourUtc7);
  const peakHour = data.commitsByHourUtc7.indexOf(maxHourVal);
  const maxDayVal = Math.max(1, ...data.commitsByWeekdayUtc7);
  const peakDay = WEEKDAYS[data.commitsByWeekdayUtc7.indexOf(maxDayVal)] ?? "Mon";
  const archetype = getRhythmArchetype(data.commitsByHourUtc7);

  const badgeColor =
    archetype.colorKey === "purple"
      ? theme.purple
      : archetype.colorKey === "orange"
        ? theme.orange
        : theme.accent;
  const badgeBg =
    archetype.colorKey === "purple"
      ? theme.purpleBg
      : archetype.colorKey === "orange"
        ? theme.goldBg
        : theme.accentBg;

  const chartBaseY = 142;
  const maxBarH = 62;
  const bars = data.commitsByHourUtc7
    .map((count, hour) => {
      const x = 22 + hour * 16.7;
      const barH = count === 0 ? 3 : Math.max(6, Math.round((count / maxHourVal) * maxBarH));
      const y = chartBaseY - barH;
      const ratio = count / maxHourVal;
      const fill =
        count === 0
          ? theme.barTrack
          : ratio >= 0.75
            ? theme.purple
            : ratio >= 0.4
              ? theme.accent
              : theme.green;
      return `<rect x="${x.toFixed(1)}" y="${y}" width="11.5" height="${barH}" rx="2.5" fill="${fill}"/>`;
    })
    .join("\n    ");

  const hourTicks = [0, 6, 12, 18, 23]
    .map((h) => {
      const x = 22 + h * 16.7 + 5.75;
      return `<text x="${x.toFixed(1)}" y="156" text-anchor="middle" class="mono" font-size="9" fill="${theme.subtle}">${String(h).padStart(2, "0")}h</text>`;
    })
    .join("");

  const stackW = 404;
  let offset = 0;
  const segments = data.languages
    .map((lang, idx) => {
      const segW =
        idx === data.languages.length - 1
          ? Math.max(2, stackW - offset)
          : Math.max(4, Math.round((lang.percent / 100) * stackW));
      const rect = `<rect x="${18 + offset}" y="185" width="${segW}" height="9" fill="${lang.color}"/>`;
      offset += segW;
      return rect;
    })
    .join("");

  const legend = data.languages
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 18 + col * 206;
      const y = 213 + row * 20;
      return `
    <circle cx="${x + 5}" cy="${y - 3.5}" r="4" fill="${lang.color}"/>
    <text x="${x + 15}" y="${y}" class="sans" font-size="11" font-weight="600" fill="${theme.text}">${escapeXml(lang.name)}</text>
    <text x="${x + 190}" y="${y}" text-anchor="end" class="mono" font-size="10.5" fill="${theme.muted}">${lang.percent.toFixed(1)}%</text>`;
    })
    .join("");

  const peakHourStr = `${String(peakHour).padStart(2, "0")}:00`;
  const body = `
  <text x="18" y="65" class="sans" font-size="11" font-weight="600" fill="${theme.muted}">Commit Rhythm (UTC+7)</text>
  <text x="${width - 18}" y="65" text-anchor="end" class="mono" font-size="10" fill="${theme.subtle}">Peak ${peakHourStr} · ${peakDay} (${data.sampledCommitCount} commits)</text>
  <g>
    ${bars}
    ${hourTicks}
  </g>
  <text x="18" y="177" class="sans" font-size="11" font-weight="600" fill="${theme.muted}">Language Footprint</text>
  <text x="${width - 18}" y="177" text-anchor="end" class="mono" font-size="10" fill="${theme.subtle}">${(data.totalCodeBytes / 1_048_576).toFixed(1)} MB indexed</text>
  <clipPath id="lang-bar-clip">
    <rect x="18" y="185" width="${stackW}" height="9" rx="4.5"/>
  </clipPath>
  <g clip-path="url(#lang-bar-clip)">
    ${segments}
  </g>
  <g>${legend}</g>`;

  return renderCardShell(
    width,
    height,
    theme,
    "Coding Rhythm & Stack",
    archetype.label,
    badgeColor,
    badgeBg,
    PULSE_ICON,
    body,
  );
}
