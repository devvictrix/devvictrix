import type { ProfileData } from "../data.ts";
import {
  escapeXml,
  formatNumber,
  renderCardShell,
  type Theme,
} from "../theme.ts";

const PACKAGE_ICON =
  '<path d="m8.878.392 5.25 3.045c.54.314.872.89.872 1.514v6.098a1.75 1.75 0 0 1-.872 1.514l-5.25 3.045a1.75 1.75 0 0 1-1.756 0l-5.25-3.045A1.75 1.75 0 0 1 1 11.049V4.951c0-.624.332-1.201.872-1.514L7.122.392a1.75 1.75 0 0 1 1.756 0ZM7.875 1.69l-4.63 2.685L8 7.133l4.755-2.758-4.63-2.685a.248.248 0 0 0-.25 0ZM2.5 5.677v5.372c0 .09.047.171.125.216l4.625 2.683V8.432Zm6.25 8.271 4.625-2.683a.25.25 0 0 0 .125-.216V5.677L8.75 8.432Z"/>';

export function renderOssTelemetryCard(data: ProfileData, theme: Theme): string {
  const width = 440;
  const height = 252;
  const totalDownloads = data.npmPackages.reduce(
    (sum, p) => sum + p.downloadsLastYear,
    0,
  );
  const maxDownloads = Math.max(
    1,
    ...data.npmPackages.map((p) => p.downloadsLastYear),
  );

  const barColors = [theme.accent, theme.purple, theme.green];

  const rows = data.npmPackages
    .map((pkg, idx) => {
      const y = 57 + idx * 54;
      const barMaxW = 380;
      const fillW = Math.max(
        10,
        Math.round((pkg.downloadsLastYear / maxDownloads) * barMaxW),
      );
      const versionBadge = `v${pkg.version}`;
      const nameEnd = 30 + pkg.name.length * 7.6;
      const verW = versionBadge.length * 6.2 + 12;
      const starText = pkg.stars > 0 ? `★ ${pkg.stars}` : "";
      const barColor = barColors[idx % barColors.length];

      return `
  <g transform="translate(18, ${y})">
    <rect x="0" y="0" width="404" height="46" rx="8" fill="${theme.innerBg}" stroke="${theme.divider}" stroke-width="1"/>
    <text x="12" y="19" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">${escapeXml(pkg.name)}</text>
    <rect x="${nameEnd}" y="7" width="${verW}" height="16" rx="8" fill="${theme.accentBg}"/>
    <text x="${nameEnd + verW / 2}" y="18.2" text-anchor="middle" class="mono" font-size="9.5" font-weight="600" fill="${theme.accent}">${escapeXml(versionBadge)}</text>
    ${starText ? `<text x="${nameEnd + verW + 8}" y="18.5" class="mono" font-size="10" fill="${theme.gold}">${escapeXml(starText)}</text>` : ""}
    <text x="392" y="19" text-anchor="end" class="mono" font-size="11.5" font-weight="700" fill="${theme.text}">${formatNumber(pkg.downloadsLastYear)}<tspan font-weight="400" font-size="9.5" fill="${theme.muted}"> dl/yr</tspan></text>
    <rect x="12" y="30" width="${barMaxW}" height="6" rx="3" fill="${theme.barTrack}"/>
    <rect x="12" y="30" width="${fillW}" height="6" rx="3" fill="${barColor}"/>
  </g>`;
    })
    .join("");

  const footer = `
  <line x1="18" y1="223" x2="${width - 18}" y2="223" stroke="${theme.divider}" stroke-width="1"/>
  <text x="18" y="240" class="mono" font-size="10" fill="${theme.muted}">${data.npmPackages.length} unscoped npm pkgs · ${data.publicRepoCount} public repos · ★ ${data.totalStars}</text>
  <text x="${width - 18}" y="240" text-anchor="end" class="mono" font-size="10" fill="${theme.subtle}">npmjs.org</text>`;

  return renderCardShell(
    width,
    height,
    theme,
    "OSS & npm Telemetry",
    `${formatNumber(totalDownloads)} dl / 12m`,
    theme.green,
    theme.greenBg,
    PACKAGE_ICON,
    `${rows}${footer}`,
  );
}
