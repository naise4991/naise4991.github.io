import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve("../..");
const ICONS_DIR = path.join(ROOT_DIR, "icons/outline");
const META_DIR = path.join(ROOT_DIR, "metadata");
const PKG_DIR = path.resolve(".");
const OUT_SVG_DIR = path.join(PKG_DIR, "svg/outline");
const OUT_META_DIR = path.join(PKG_DIR, "metadata");
const OUT_GEN_DIR = path.join(PKG_DIR, "src/generated");
const OUT_GEN_ICONS_DIR = path.join(OUT_GEN_DIR, "icons");

fs.mkdirSync(OUT_SVG_DIR, { recursive: true });
fs.mkdirSync(OUT_META_DIR, { recursive: true });
fs.mkdirSync(OUT_GEN_ICONS_DIR, { recursive: true });

for (const file of ["LICENSE-MIT", "LICENSE-CC-BY-4.0", "NOTICE"]) {
  fs.copyFileSync(path.join(ROOT_DIR, file), path.join(PKG_DIR, file));
}

for (const file of ["icons.json", "categories.json", "tags.json", "codepoints.json"]) {
  fs.copyFileSync(path.join(META_DIR, file), path.join(OUT_META_DIR, file));
}

const iconsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"));

function extractInnerSvg(svgContent) {
  const match = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1].trim() : "";
}

const indexExports = [];
const registryEntries = [];

for (const rec of iconsMeta) {
  const srcSvg = path.join(ICONS_DIR, `${rec.id}.svg`);
  const svgContent = fs.readFileSync(srcSvg, "utf8");
  fs.copyFileSync(srcSvg, path.join(OUT_SVG_DIR, `${rec.id}.svg`));

  const inner = extractInnerSvg(svgContent);
  const modContent = [
    `import type { IconDefinition } from "../../types.js";`,
    "",
    "export const icon: IconDefinition = {",
    `  id: ${JSON.stringify(rec.id)},`,
    `  name: ${JSON.stringify(rec.name)},`,
    `  category: ${JSON.stringify(rec.category)},`,
    `  style: "outline",`,
    `  viewBox: "0 0 24 24",`,
    `  body: ${JSON.stringify(inner)},`,
    "};",
    "",
    "export default icon;",
    "",
  ].join("\n");

  fs.writeFileSync(path.join(OUT_GEN_ICONS_DIR, `${rec.id}.ts`), modContent, "utf8");
  const varName = `icon_${rec.id.replace(/[^a-zA-Z0-9]/g, "_")}`;
  indexExports.push(`import ${varName} from "./icons/${rec.id}.js";`);
  registryEntries.push(`  ${JSON.stringify(rec.id)}: ${varName},`);
}

const registryContent = [
  `import type { IconDefinition } from "../types.js";`,
  ...indexExports,
  "",
  "export const iconRegistry: Record<string, IconDefinition> = {",
  ...registryEntries,
  "};",
  "",
].join("\n");

fs.writeFileSync(path.join(OUT_GEN_DIR, "registry.ts"), registryContent, "utf8");
console.log(`Generated @saqr-tech/icons (${iconsMeta.length} icons).`);
