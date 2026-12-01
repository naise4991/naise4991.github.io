import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import svg2ttf from "svg2ttf";
import { SVGIcons2SVGFontStream } from "svgicons2svgfont";
import ttf2woff from "ttf2woff";
import ttf2woff2 from "ttf2woff2";

const ICONS_DIR = path.resolve("icons/outline");
const META_DIR = path.resolve("metadata");
const FONTS_GEN_DIR = path.resolve("fonts/generated");
const FONTS_CSS_DIR = path.resolve("fonts/css");

fs.mkdirSync(FONTS_GEN_DIR, { recursive: true });
fs.mkdirSync(FONTS_CSS_DIR, { recursive: true });

const codepoints = JSON.parse(fs.readFileSync(path.join(META_DIR, "codepoints.json"), "utf8"));
const iconIds = Object.keys(codepoints).sort();

// 1. Build SVG font stream deterministically
const svgFontChunks = [];
await new Promise((resolve, reject) => {
  const fontStream = new SVGIcons2SVGFontStream({
    fontName: "Saqr Icons",
    normalize: true,
    fontHeight: 1000,
    descent: 150,
    log: () => {},
  });

  fontStream.on("data", (chunk) => svgFontChunks.push(chunk));
  fontStream.on("end", resolve);
  fontStream.on("error", reject);

  for (const id of iconIds) {
    const svgPath = path.join(ICONS_DIR, `${id}.svg`);
    const content = fs.readFileSync(svgPath, "utf8");
    const stream = Readable.from([content]);
    stream.metadata = {
      name: id,
      unicode: [String.fromCodePoint(codepoints[id])],
    };
    fontStream.write(stream);
  }
  fontStream.end();
});

const svgFontStr = svgFontChunks.join("");

// 2. Convert SVG font -> TTF -> WOFF + WOFF2
const ttfBuffer = Buffer.from(svg2ttf(svgFontStr, {}).buffer);
const woffBuffer = Buffer.from(ttf2woff(ttfBuffer).buffer);
const woff2Buffer = Buffer.from(ttf2woff2(ttfBuffer));

fs.writeFileSync(path.join(FONTS_GEN_DIR, "saqr-icons.ttf"), ttfBuffer);
fs.writeFileSync(path.join(FONTS_GEN_DIR, "saqr-icons.woff"), woffBuffer);
fs.writeFileSync(path.join(FONTS_GEN_DIR, "saqr-icons.woff2"), woff2Buffer);

// 3. Emit CSS stylesheet + JSON mapping
const cssLines = [
  "@font-face {",
  `  font-family: "Saqr Icons";`,
  `  src: url("../generated/saqr-icons.woff2") format("woff2"),`,
  `       url("../generated/saqr-icons.woff") format("woff"),`,
  `       url("../generated/saqr-icons.ttf") format("truetype");`,
  "  font-weight: normal;",
  "  font-style: normal;",
  "  font-display: block;",
  "}",
  "",
  ".saqr-icon {",
  `  font-family: "Saqr Icons";`,
  "  font-style: normal;",
  "  font-weight: normal;",
  "  font-variant: normal;",
  "  text-transform: none;",
  "  line-height: 1;",
  "  display: inline-block;",
  "  -webkit-font-smoothing: antialiased;",
  "  -moz-osx-font-smoothing: grayscale;",
  "}",
  "",
];

for (const id of iconIds) {
  const hex = codepoints[id].toString(16);
  cssLines.push(`.saqr-icon-${id}::before { content: "\\${hex}"; }`);
}

fs.writeFileSync(path.join(FONTS_CSS_DIR, "saqr-icons.css"), `${cssLines.join("\n")}\n`, "utf8");
fs.writeFileSync(
  path.join(FONTS_GEN_DIR, "saqr-icons.json"),
  `${JSON.stringify(codepoints, null, 2)}\n`,
  "utf8",
);

console.log(
  `Generated saqr-icons.{ttf,woff,woff2} (${Math.round(woff2Buffer.length / 1024)} KiB WOFF2) and CSS (${iconIds.length} glyphs).`,
);
