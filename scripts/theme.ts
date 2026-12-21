export type ThemeMode = "dark" | "light";

export interface Theme {
  mode: ThemeMode;
  cardBg: string;
  innerBg: string;
  border: string;
  divider: string;
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  accentBg: string;
  green: string;
  greenBg: string;
  purple: string;
  purpleBg: string;
  gold: string;
  goldBg: string;
  orange: string;
  barTrack: string;
  iso: readonly [
    readonly [string, string, string],
    readonly [string, string, string],
    readonly [string, string, string],
    readonly [string, string, string],
    readonly [string, string, string],
  ];
}

export const THEMES: Record<ThemeMode, Theme> = {
  dark: {
    mode: "dark",
    cardBg: "#0d1117",
    innerBg: "#161b22",
    border: "#30363d",
    divider: "#21262d",
    text: "#e6edf3",
    muted: "#8b949e",
    subtle: "#6e7681",
    accent: "#58a6ff",
    accentBg: "#1f6feb26",
    green: "#3fb950",
    greenBg: "#2386362e",
    purple: "#bc8cff",
    purpleBg: "#8957e529",
    gold: "#e3b341",
    goldBg: "#9e6a032e",
    orange: "#f0883e",
    barTrack: "#21262d",
    iso: [
      ["#1f2630", "#161b22", "#10151b"],
      ["#0e4429", "#0a3420", "#072617"],
      ["#006d32", "#005627", "#00401d"],
      ["#26a641", "#1e8834", "#176b29"],
      ["#39d353", "#2bb443", "#209134"],
    ],
  },
  light: {
    mode: "light",
    cardBg: "#ffffff",
    innerBg: "#f6f8fa",
    border: "#d0d7de",
    divider: "#e6ebf1",
    text: "#1f2328",
    muted: "#656d76",
    subtle: "#8c959f",
    accent: "#0969da",
    accentBg: "#ddf4ff",
    green: "#1a7f37",
    greenBg: "#dafbe1",
    purple: "#8250df",
    purpleBg: "#fbefff",
    gold: "#9a6700",
    goldBg: "#fff8c5",
    orange: "#bc4c00",
    barTrack: "#eaeef2",
    iso: [
      ["#ebedf0", "#dde1e6", "#cfd5dc"],
      ["#9be9a8", "#7fd990", "#65c777"],
      ["#40c463", "#32a952", "#268d43"],
      ["#30a14e", "#25853f", "#1d6b32"],
      ["#216e39", "#18572c", "#114120"],
    ],
  },
};

export const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const FONT_MONO =
  "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function renderCardShell(
  width: number,
  height: number,
  theme: Theme,
  title: string,
  badgeText: string,
  badgeColor: string,
  badgeBg: string,
  iconPath: string,
  body: string,
): string {
  const pillWidth = Math.max(76, badgeText.length * 6.5 + 18);
  const pillX = width - 18 - pillWidth;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="1"/>
  <g transform="translate(18, 17)">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="${theme.muted}">${iconPath}</svg>
    <text x="23" y="12.5" class="sans" font-size="13.5" font-weight="600" fill="${theme.text}">${escapeXml(title)}</text>
  </g>
  <g>
    <rect x="${pillX}" y="15" width="${pillWidth}" height="20" rx="10" fill="${badgeBg}"/>
    <text x="${pillX + pillWidth / 2}" y="28.5" text-anchor="middle" class="mono" font-size="10.5" font-weight="600" fill="${badgeColor}">${escapeXml(badgeText)}</text>
  </g>
  <line x1="18" y1="45" x2="${width - 18}" y2="45" stroke="${theme.divider}" stroke-width="1"/>
  ${body}
</svg>`;
}
