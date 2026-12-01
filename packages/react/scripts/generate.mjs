import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve("../..");
const ICONS_DIR = path.join(ROOT_DIR, "icons/outline");
const META_DIR = path.join(ROOT_DIR, "metadata");
const PKG_DIR = path.resolve(".");
const OUT_GEN_DIR = path.join(PKG_DIR, "src/generated");
const OUT_ICONS_DIR = path.join(OUT_GEN_DIR, "icons");

fs.mkdirSync(OUT_ICONS_DIR, { recursive: true });
for (const file of ["LICENSE-MIT", "NOTICE"]) {
  fs.copyFileSync(path.join(ROOT_DIR, file), path.join(PKG_DIR, file));
}

const iconsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"));

function toPascalCase(id) {
  const raw = id
    .split("-")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ""))
    .join("");
  return /^[0-9]/.test(raw) ? `Icon${raw}` : raw;
}

function extractInnerSvg(svgContent) {
  const match = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1].trim() : "";
}

const exportsList = [];
for (const rec of iconsMeta) {
  const componentName = toPascalCase(rec.id);
  const svgContent = fs.readFileSync(path.join(ICONS_DIR, `${rec.id}.svg`), "utf8");
  const body = extractInnerSvg(svgContent);

  const modContent = [
    `import { createSaqrIcon } from "../../createIcon.js";`,
    "",
    `export const ${componentName} = createSaqrIcon(${JSON.stringify(componentName)}, ${JSON.stringify(body)});`,
    `export default ${componentName};`,
    "",
  ].join("\n");

  fs.writeFileSync(path.join(OUT_ICONS_DIR, `${rec.id}.ts`), modContent, "utf8");
  exportsList.push(`export { ${componentName} } from "./icons/${rec.id}.js";`);
}

fs.writeFileSync(path.join(OUT_GEN_DIR, "index.ts"), `${exportsList.join("\n")}\n`, "utf8");
console.log(`Generated @saqr-tech/icons-react (${iconsMeta.length} components).`);
