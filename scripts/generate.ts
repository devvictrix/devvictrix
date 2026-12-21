import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collectProfileData } from "./data.ts";
import { THEMES, type ThemeMode } from "./theme.ts";
import { renderOssTelemetryCard } from "./cards/oss-telemetry.ts";
import { renderHabitsCard } from "./cards/habits.ts";
import { renderIsoCalendarCard } from "./cards/isocalendar.ts";
import { renderAchievementsCard } from "./cards/achievements.ts";

const ASSETS_DIR = join(import.meta.dirname, "..", "assets");

async function main(): Promise<void> {
  const data = await collectProfileData();
  mkdirSync(ASSETS_DIR, { recursive: true });

  const renderers = [
    { name: "oss-telemetry", render: renderOssTelemetryCard },
    { name: "habits", render: renderHabitsCard },
    { name: "isocalendar", render: renderIsoCalendarCard },
    { name: "achievements", render: renderAchievementsCard },
  ] as const;

  const modes: ThemeMode[] = ["dark", "light"];

  for (const { name, render } of renderers) {
    for (const mode of modes) {
      const svg = render(data, THEMES[mode]);
      const outPath = join(ASSETS_DIR, `${name}-${mode}.svg`);
      writeFileSync(outPath, `${svg}\n`, "utf8");
    }
  }

  console.log(
    `Generated ${renderers.length * modes.length} SVGs in assets/ (npm dl=${data.npmPackages.reduce((a, b) => a + b.downloadsLastYear, 0)}, commits=${data.sampledCommitCount})`,
  );
}

main().catch((err) => {
  console.error("Failed to generate profile SVGs:", err);
  process.exit(1);
});
