import type { ProfileData } from "../data.ts";
import { formatNumber, renderCardShell, type Theme } from "../theme.ts";

const GRID_ICON =
  '<path d="M1.75 1h3.5c.414 0 .75.336.75.75v3.5a.75.75 0 0 1-.75.75h-3.5A.75.75 0 0 1 1 5.25v-3.5c0-.414.336-.75.75-.75Zm9 0h3.5c.414 0 .75.336.75.75v3.5a.75.75 0 0 1-.75.75h-3.5a.75.75 0 0 1-.75-.75v-3.5c0-.414.336-.75.75-.75Zm-9 9h3.5c.414 0 .75.336.75.75v3.5a.75.75 0 0 1-.75.75h-3.5a.75.75 0 0 1-.75-.75v-3.5c0-.414.336-.75.75-.75Zm9 0h3.5c.414 0 .75.336.75.75v3.5a.75.75 0 0 1-.75.75h-3.5a.75.75 0 0 1-.75-.75v-3.5c0-.414.336-.75.75-.75Z"/>';

function getIsoLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  const ratio = count / Math.max(1, maxCount);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function drawIsoCube(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  cubeH: number,
  colors: readonly [string, string, string],
): string {
  const [top, left, right] = colors;
  const topPts = `${cx},${cy - cubeH - dy} ${cx + dx},${cy - cubeH} ${cx},${cy - cubeH + dy} ${cx - dx},${cy - cubeH}`;
  const leftPts = `${cx - dx},${cy - cubeH} ${cx},${cy - cubeH + dy} ${cx},${cy + dy} ${cx - dx},${cy}`;
  const rightPts = `${cx + dx},${cy - cubeH} ${cx},${cy - cubeH + dy} ${cx},${cy + dy} ${cx + dx},${cy}`;

  return `<polygon points="${leftPts}" fill="${left}"/><polygon points="${rightPts}" fill="${right}"/><polygon points="${topPts}" fill="${top}"/>`;
}

export function renderIsoCalendarCard(data: ProfileData, theme: Theme): string {
  const width = 440;
  const height = 264;

  const weeks = data.recentWeeks;
  const allCounts = weeks.flat().map((d) => d.count);
  const maxDayCount = Math.max(1, ...allCounts);
  const recentTotal = allCounts.reduce((a, b) => a + b, 0);

  const dx = 7.1;
  const dy = 4.0;
  const originX = 104;
  const originY = 96;

  const cubes: string[] = [];
  for (let w = 0; w < weeks.length; w += 1) {
    const days = weeks[w];
    for (let d = 0; d < days.length; d += 1) {
      const day = days[d];
      const level = getIsoLevel(day.count, maxDayCount);
      const cubeH = level === 0 ? 3.5 : 6 + level * 5.5;
      const cx = originX + (w - d) * (dx + 0.6);
      const cy = originY + (w + d) * (dy + 0.45);
      cubes.push(drawIsoCube(cx, cy, dx, dy, cubeH, theme.iso[level]));
    }
  }

  const maxYearTotal = Math.max(1, ...data.yearlyTotals.map((y) => y.total));
  const bestYear = [...data.yearlyTotals].sort((a, b) => b.total - a.total)[0];

  const yearRows = [...data.yearlyTotals]
    .reverse()
    .map((item, idx) => {
      const y = 78 + idx * 27;
      const barW = item.total === 0 ? 0 : Math.max(8, Math.round((item.total / maxYearTotal) * 62));
      const fill = item.total === maxYearTotal && item.total > 0 ? theme.green : theme.accent;
      return `
    <text x="292" y="${y + 10}" class="mono" font-size="10.5" font-weight="600" fill="${theme.muted}">${item.year}</text>
    <rect x="330" y="${y + 2}" width="62" height="8" rx="4" fill="${theme.barTrack}"/>
    ${barW > 0 ? `<rect x="330" y="${y + 2}" width="${barW}" height="8" rx="4" fill="${fill}"/>` : ""}
    <text x="418" y="${y + 10}" text-anchor="end" class="mono" font-size="10" font-weight="600" fill="${theme.text}">${item.total}</text>`;
    })
    .join("");

  const pills = [
    { label: "All-time GitHub", value: formatNumber(data.allTimeContributions), color: theme.green },
    { label: "Peak Year", value: bestYear ? `${bestYear.total} (${bestYear.year})` : "-", color: theme.accent },
    { label: "Total Repos", value: `${data.totalRepoCount}`, color: theme.purple },
  ];

  const statPills = pills
    .map((pill, idx) => {
      const x = 18 + idx * 138;
      return `
  <g transform="translate(${x}, 208)">
    <rect x="0" y="0" width="128" height="40" rx="8" fill="${theme.innerBg}" stroke="${theme.divider}" stroke-width="1"/>
    <text x="10" y="16" class="sans" font-size="9.5" fill="${theme.muted}">${pill.label}</text>
    <text x="10" y="32" class="mono" font-size="12" font-weight="700" fill="${pill.color}">${pill.value}</text>
  </g>`;
    })
    .join("");

  const body = `
  <text x="18" y="64" class="sans" font-size="10.5" font-weight="600" fill="${theme.muted}">Recent 18 Weeks (${recentTotal} events)</text>
  <g>${cubes.join("")}</g>
  <line x1="278" y1="58" x2="278" y2="194" stroke="${theme.divider}" stroke-width="1"/>
  <text x="292" y="64" class="sans" font-size="10.5" font-weight="600" fill="${theme.muted}">Yearly Skyline</text>
  <g>${yearRows}</g>
  ${statPills}`;

  return renderCardShell(
    width,
    height,
    theme,
    "3D Isometric Pulse",
    `2023 – ${data.yearlyTotals.at(-1)?.year ?? 2026}`,
    theme.accent,
    theme.accentBg,
    GRID_ICON,
    body,
  );
}
