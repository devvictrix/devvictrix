import type { ProfileData } from "../data.ts";
import {
  escapeXml,
  formatCompact,
  renderCardShell,
  type Theme,
} from "../theme.ts";

const TROPHY_ICON =
  '<path d="M4.217 2.817A.75.75 0 0 1 4.956 2h6.088a.75.75 0 0 1 .739.817l-.14 1.683h2.107c.69 0 1.25.56 1.25 1.25v.5a3.75 3.75 0 0 1-3.133 3.7A4.006 4.006 0 0 1 8.75 11.93v1.57h2.5a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1 0-1.5h2.5v-1.57a4.006 4.006 0 0 1-3.117-1.98A3.75 3.75 0 0 1 1 6.25v-.5c0-.69.56-1.25 1.25-1.25h2.107l-.14-1.683ZM2.5 6.25a2.25 2.25 0 0 0 1.565 2.142L4.39 6H2.5v.25Zm9.11-.25.325 2.392A2.25 2.25 0 0 0 13.5 6.25V6h-1.89Z"/>';

const FORTUNES: readonly string[] = [
  "Minimal Viable Structure beats premature microservices every day of the week.",
  "Make invalid states unrepresentable at compile time; sleep better at 3 AM.",
  "Good abstractions hide complexity; great ones delete it altogether.",
  "A thundering herd never announces itself until your cache TTL hits zero.",
  "Zero-dependency tools age like cast iron; frameworks age like milk.",
  "Measure before optimizing, but design so you actually can measure.",
  "If a retry loop has no jitter, you didn't build resilience—you built a DDoS.",
  "Ship the smallest useful library; let real callers earn every extra option.",
  "Schema validation at the boundary turns runtime mysteries into clear errors.",
  "Code is read ten times more than it is written; keep the critical path boring.",
  "Idempotency is the quiet superpower behind every calm distributed system.",
  "Edge compute shines brightest when the payload is tiny and stateless.",
];

function pickDailyFortune(isoDate: string): string {
  const dayStamp = isoDate.slice(0, 10);
  let hash = 0;
  for (let i = 0; i < dayStamp.length; i += 1) {
    hash = (hash * 31 + dayStamp.charCodeAt(i)) >>> 0;
  }
  return FORTUNES[hash % FORTUNES.length];
}

function wrapText(text: string, maxChars: number): [string, string] {
  if (text.length <= maxChars) return [text, ""];
  const cut = text.lastIndexOf(" ", maxChars);
  const idx = cut > 15 ? cut : maxChars;
  return [text.slice(0, idx).trim(), text.slice(idx).trim()];
}

interface BadgeDef {
  rank: "S" | "A" | "B";
  title: string;
  subtitle: string;
  progress: number;
  accent: string;
  accentBg: string;
}

export function renderAchievementsCard(data: ProfileData, theme: Theme): string {
  const width = 440;
  const height = 264;

  const totalDownloads = data.npmPackages.reduce(
    (sum, p) => sum + p.downloadsLastYear,
    0,
  );
  const codeMb = (data.totalCodeBytes / 1_048_576).toFixed(1);
  const activeLangs = data.languages.filter((l) => l.name !== "Other").length;

  const badges: BadgeDef[] = [
    {
      rank: totalDownloads >= 1000 ? "S" : "A",
      title: "Package Shipper",
      subtitle: `${formatCompact(totalDownloads)} npm dl · ${data.npmPackages.length} pkgs`,
      progress: Math.min(1, totalDownloads / 2500),
      accent: theme.gold,
      accentBg: theme.goldBg,
    },
    {
      rank: "S",
      title: "Polyglot Craft",
      subtitle: `${activeLangs}+ langs · ${codeMb} MB code`,
      progress: Math.min(1, data.totalCodeBytes / 12_000_000),
      accent: theme.accent,
      accentBg: theme.accentBg,
    },
    {
      rank: "A",
      title: "Systems Lab",
      subtitle: "Concurrency & MVS",
      progress: 0.82,
      accent: theme.green,
      accentBg: theme.greenBg,
    },
    {
      rank: "A",
      title: "Agent Builder",
      subtitle: "AI Rules & CLI Tools",
      progress: 0.78,
      accent: theme.purple,
      accentBg: theme.purpleBg,
    },
  ];

  const tiles = badges
    .map((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 18 + col * 208;
      const y = 57 + row * 66;
      const fillW = Math.max(12, Math.round(b.progress * 140));

      return `
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="196" height="58" rx="8" fill="${theme.innerBg}" stroke="${theme.divider}" stroke-width="1"/>
    <rect x="10" y="13" width="28" height="28" rx="7" fill="${b.accentBg}" stroke="${b.accent}" stroke-width="1"/>
    <text x="24" y="32" text-anchor="middle" class="mono" font-size="13.5" font-weight="800" fill="${b.accent}">${b.rank}</text>
    <text x="46" y="22" class="sans" font-size="11.5" font-weight="700" fill="${theme.text}">${escapeXml(b.title)}</text>
    <text x="46" y="36" class="mono" font-size="9.5" fill="${theme.muted}">${escapeXml(b.subtitle)}</text>
    <rect x="46" y="44" width="140" height="4.5" rx="2.25" fill="${theme.barTrack}"/>
    <rect x="46" y="44" width="${fillW}" height="4.5" rx="2.25" fill="${b.accent}"/>
  </g>`;
    })
    .join("");

  const fortune = pickDailyFortune(data.generatedAtIso);
  const [line1, line2] = wrapText(fortune, 56);

  const fortuneBox = `
  <g transform="translate(18, 193)">
    <rect x="0" y="0" width="404" height="55" rx="8" fill="${theme.innerBg}" stroke="${theme.border}" stroke-dasharray="3 3" stroke-width="1"/>
    <text x="12" y="16" class="mono" font-size="9.5" font-weight="700" fill="${theme.gold}">DAILY DEV FORTUNE</text>
    <text x="392" y="16" text-anchor="end" class="mono" font-size="9" fill="${theme.subtle}">${data.generatedAtIso.slice(0, 10)}</text>
    <text x="12" y="32" class="mono" font-size="10.2" fill="${theme.text}">${escapeXml(line1)}</text>
    ${line2 ? `<text x="12" y="46" class="mono" font-size="10.2" fill="${theme.text}">${escapeXml(line2)}</text>` : ""}
  </g>`;

  return renderCardShell(
    width,
    height,
    theme,
    "Engineering Achievements",
    "RANK S · BUILDER",
    theme.gold,
    theme.goldBg,
    TROPHY_ICON,
    `${tiles}${fortuneBox}`,
  );
}
