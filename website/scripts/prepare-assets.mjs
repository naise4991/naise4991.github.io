import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve("..");
const ICONS_DIR = path.join(ROOT_DIR, "icons/outline");
const META_DIR = path.join(ROOT_DIR, "metadata");
const FONTS_DIR = path.join(ROOT_DIR, "fonts");
const ARCHIVES_DIR = path.join(ROOT_DIR, "dist/archives");
const OUT_DIR = path.resolve("public/generated");

fs.mkdirSync(OUT_DIR, { recursive: true });

const iconsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"));
const categoriesMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "categories.json"), "utf8"));
const codepointsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "codepoints.json"), "utf8"));

function extractInnerSvg(svgContent) {
  const match = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1].trim() : "";
}

const spriteSymbols = [];
const catalogueIcons = [];

for (const rec of iconsMeta) {
  const svgContent = fs.readFileSync(path.join(ICONS_DIR, `${rec.id}.svg`), "utf8");
  const body = extractInnerSvg(svgContent);
  spriteSymbols.push(
    `<symbol id="saqr-${rec.id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter">${body}</symbol>`,
  );
  catalogueIcons.push({
    id: rec.id,
    name: rec.name,
    category: rec.category,
    tags: rec.tags,
    style: rec.style,
    codepoint: codepointsMeta[rec.id] ?? 0,
    body,
  });
}

const spriteSvg = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${spriteSymbols.join("")}</svg>\n`;
fs.writeFileSync(path.join(OUT_DIR, "saqr-sprite.svg"), spriteSvg, "utf8");

const cataloguePayload = {
  version: "1.0.0",
  total: catalogueIcons.length,
  categories: categoriesMeta,
  icons: catalogueIcons,
};
fs.writeFileSync(path.join(OUT_DIR, "catalogue.json"), JSON.stringify(cataloguePayload), "utf8");

// Copy font assets if generated
const outFontsDir = path.join(OUT_DIR, "fonts");
fs.mkdirSync(outFontsDir, { recursive: true });
for (const ext of ["woff2", "woff", "ttf"]) {
  const src = path.join(FONTS_DIR, "generated", `saqr-icons.${ext}`);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outFontsDir, `saqr-icons.${ext}`));
  }
}

// Copy archives if built
const srcAllZip = path.join(ARCHIVES_DIR, "saqr-icons-all.zip");
if (fs.existsSync(srcAllZip)) {
  fs.copyFileSync(srcAllZip, path.join(OUT_DIR, "saqr-icons-all.zip"));
}

console.log(`Prepared website assets in ${OUT_DIR} (${catalogueIcons.length} icons).`);
