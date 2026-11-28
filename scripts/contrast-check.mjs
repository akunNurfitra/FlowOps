import fs from "node:fs";
import path from "node:path";

function luminance(hex) {
  const value = hex.replace("#", "");
  const rgb = [0, 2, 4].map((index) =>
    parseInt(value.slice(index, index + 2), 16) / 255,
  );
  const linear = rgb.map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a, b) {
  const lighter = Math.max(luminance(a), luminance(b));
  const darker = Math.min(luminance(a), luminance(b));
  return (lighter + 0.05) / (darker + 0.05);
}

const pairs = [
  ["Ink / Paper", "#171717", "#F5F3ED", "text"],
  ["Ink / Surface", "#171717", "#FFFFFF", "text"],
  ["White / Blue button", "#FFFFFF", "#2563EB", "text"],
  ["Ink / Lime", "#171717", "#E8FF45", "text"],
  ["Lime active-nav border / Sidebar", "#E8FF45", "#171717", "component"],
  ["Blue control / Surface", "#2563EB", "#FFFFFF", "component"],
  ["Focus ring / Surface", "#1D4ED8", "#FFFFFF", "component"],
  ["White / Red-text button", "#FFFFFF", "#A92F24", "text"],
  ["Red candidate text / Paper", "#D94B3D", "#F5F3ED", "candidate-text"],
  ["Red candidate text / Surface", "#D94B3D", "#FFFFFF", "candidate-text"],
  ["Red text / Paper", "#A92F24", "#F5F3ED", "text"],
  ["Red text / Alert danger", "#A92F24", "#FFE5E1", "text"],
  ["Pending text / Pending background", "#4B3100", "#F7C948", "text"],
  ["Amber badge border / Pending background", "#A15C00", "#F7C948", "component"],
  ["Revision text / Revision background", "#5A2202", "#FFB15A", "text"],
  ["Revision badge border / Revision background", "#5A2202", "#FFB15A", "component"],
  ["Rejected text / Rejected background", "#7D1F18", "#F6A79F", "text"],
  ["Completed text / Completed background", "#0B5534", "#86D6AD", "text"],
  ["Gray-dark / Draft background", "#3F3F3F", "#E4E4E4", "text"],
  ["Gray-dark / Cancelled background", "#3F3F3F", "#D1D1D1", "text"],
  ["Gray dark / Paper", "#3F3F3F", "#F5F3ED", "text"],
  ["White / Sidebar", "#FFFFFF", "#171717", "text"],
];
let hasContrastFailure = false;

const report = [
  "# Laporan Kontras WCAG 2.1",
  "",
  "| Pasangan | Teks/Foreground | Latar/Background | Rasio | AA normal | AA besar/UI |",
  "|---|---|---|---:|---|---|",
];

for (const [name, foreground, background, kind] of pairs) {
  const ratio = contrast(foreground, background);
  const aaNormal =
    kind === "component"
      ? "N/A"
      : ratio >= 4.5
        ? "Ya"
        : "Tidak";
  const aaLargeOrUi = ratio >= 3 ? "Ya" : "Tidak";
  if ((kind === "text" && ratio < 4.5) || (kind === "component" && ratio < 3)) {
    hasContrastFailure = true;
  }
  report.push(
    `| ${name} | ${foreground} | ${background} | ${ratio.toFixed(2)}:1 | ${aaNormal} | ${aaLargeOrUi} |`,
  );
}

report.push(
  "",
  "Rasio dihitung lokal dengan rumus relative luminance WCAG 2.1.",
  "",
  "## Keputusan",
  "",
  "- `#D94B3D` tidak digunakan sebagai teks kecil; varian `red-text` adalah `#A92F24`.",
  "- Lime hanya digunakan pada ink/lime atau permukaan gelap.",
  "- Status memakai teks dan ikon, bukan hanya warna.",
);

const output = path.resolve("docs/contrast-report.md");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, report.join("\n"));
console.log(report.join("\n"));
if (hasContrastFailure) process.exitCode = 1;
