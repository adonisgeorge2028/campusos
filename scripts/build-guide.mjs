// Generates docs/code-guide.html from the annotated template.
//
// The template contains placeholders like:
//   <!--CODE src/types/index.ts 1 44 "Task and Subtask"-->
// and this script replaces each one with a captioned, HTML-escaped code block.
// Keeping the code out of the template means the guide always shows the real
// source instead of a hand-copied (and eventually stale) version.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const templatePath = path.join(root, "docs", "code-guide.template.html");
const outputPath = path.join(root, "docs", "code-guide.html");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const template = readFileSync(templatePath, "utf8");
const failures = [];
let blocks = 0;

const html = template.replace(
  /<!--CODE\s+(\S+)\s+(\d+)\s+(\d+)\s+"([^"]*)"-->/g,
  (_match, file, startRaw, endRaw, caption) => {
    const start = Number(startRaw);
    const end = Number(endRaw);
    const absolute = path.join(root, file);

    if (!existsSync(absolute)) {
      failures.push(`${file}: file does not exist`);
      return `<p><strong>Missing code file: ${escapeHtml(file)}</strong></p>`;
    }

    const lines = readFileSync(absolute, "utf8").split("\n");
    if (start < 1 || end > lines.length || start > end) {
      failures.push(
        `${file}: invalid range ${start}-${end} (file has ${lines.length} lines)`,
      );
      return `<p><strong>Invalid range for ${escapeHtml(file)}</strong></p>`;
    }

    const code = lines.slice(start - 1, end).join("\n").replace(/\s+$/, "");
    blocks += 1;
    return [
      '<figure class="code">',
      `<figcaption>${escapeHtml(caption)} <span>${escapeHtml(file)}:${start}–${end}</span></figcaption>`,
      `<pre>${escapeHtml(code)}</pre>`,
      "</figure>",
    ].join("\n");
  },
);

if (failures.length > 0) {
  console.error("Guide generation failed:");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

writeFileSync(outputPath, html, "utf8");
console.log(`Wrote ${outputPath}`);
console.log(`Embedded ${blocks} code blocks.`);
