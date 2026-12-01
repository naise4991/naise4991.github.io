import fs from "node:fs";
import path from "node:path";

const ICONS_DIR = path.resolve("icons/outline");
const META_DIR = path.resolve("metadata");

const errors = [];

function fail(msg) {
  errors.push(msg);
}

if (!fs.existsSync(ICONS_DIR)) {
  console.error(`Missing icons directory: ${ICONS_DIR}`);
  process.exit(1);
}

const iconsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"));
const categoriesMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "categories.json"), "utf8"));
const codepointsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "codepoints.json"), "utf8"));

const validCategories = new Set(categoriesMeta.map((c) => c.id));
const svgFiles = fs
  .readdirSync(ICONS_DIR)
  .filter((f) => f.endsWith(".svg"))
  .sort();

const metaIds = new Set();
for (const rec of iconsMeta) {
  if (!rec.id || !/^[a-z0-9-]+$/.test(rec.id)) {
    fail(`Invalid icon id in metadata: "${rec.id}"`);
  }
  if (metaIds.has(rec.id)) {
    fail(`Duplicate icon id in metadata: "${rec.id}"`);
  }
  metaIds.add(rec.id);

  if (!validCategories.has(rec.category)) {
    fail(`Icon "${rec.id}" references unknown category "${rec.category}"`);
  }

  const expectedFile = path.join("icons", rec.file);
  if (!fs.existsSync(expectedFile)) {
    fail(`Metadata references missing SVG file: ${expectedFile}`);
  }
}

for (const file of svgFiles) {
  const id = file.replace(/\.svg$/, "");
  if (!metaIds.has(id)) {
    fail(`Orphan SVG file not in metadata/icons.json: icons/outline/${file}`);
  }

  const fullPath = path.join(ICONS_DIR, file);
  const content = fs.readFileSync(fullPath, "utf8");

  if (!content.includes("<svg") || !content.includes("</svg>")) {
    fail(`Malformed SVG (missing <svg> or </svg>): ${file}`);
  }
  if (!/viewBox="0 0 24 24"/.test(content)) {
    fail(`Missing or invalid viewBox="0 0 24 24" in ${file}`);
  }
  if (/<script\b/i.test(content)) {
    fail(`Forbidden <script> tag in ${file}`);
  }
  if (/\son[a-z]+\s*=/i.test(content)) {
    fail(`Forbidden inline event handler in ${file}`);
  }
  if (
    /(https?:\/\/|javascript:|data:)/i.test(
      content.replace('xmlns="http://www.w3.org/2000/svg"', ""),
    )
  ) {
    fail(`Forbidden external/data/javascript URI in ${file}`);
  }
  if (/<(image|foreignObject)\b/i.test(content)) {
    fail(`Forbidden raster/foreignObject element in ${file}`);
  }
  if (!/<(path|circle|rect|line|polyline|polygon|ellipse)\b/i.test(content)) {
    fail(`Empty SVG (no vector primitives) in ${file}`);
  }
}

// Validate codepoints uniqueness & PUA range
const seenCodepoints = new Map();
for (const [id, cp] of Object.entries(codepointsMeta)) {
  if (!metaIds.has(id)) {
    fail(`Codepoint entry for unknown icon "${id}"`);
  }
  if (typeof cp !== "number" || cp < 0xe000 || cp > 0xf8ff) {
    fail(`Codepoint for "${id}" (${cp}) is outside Unicode PUA (0xE000..0xF8FF)`);
  }
  if (seenCodepoints.has(cp)) {
    fail(
      `Duplicate codepoint 0x${cp.toString(16)} shared by "${seenCodepoints.get(cp)}" and "${id}"`,
    );
  }
  seenCodepoints.set(cp, id);
}

for (const id of metaIds) {
  if (codepointsMeta[id] === undefined) {
    fail(`Missing codepoint assignment for icon "${id}"`);
  }
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors.slice(0, 30)) {
    console.error(`  - ${err}`);
  }
  if (errors.length > 30) {
    console.error(`  ... and ${errors.length - 30} more.`);
  }
  process.exit(1);
}

console.log(
  `Validation passed: ${svgFiles.length} SVGs, ${iconsMeta.length} metadata records, ${categoriesMeta.length} categories, ${Object.keys(codepointsMeta).length} unique PUA codepoints.`,
);
