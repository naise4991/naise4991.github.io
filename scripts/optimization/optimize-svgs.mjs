import fs from "node:fs";
import path from "node:path";
import { optimize } from "svgo";

const ICONS_DIR = path.resolve("icons/outline");
const OUT_DIR = path.resolve("dist/optimized/outline");

export const svgoConfig = {
  multipass: true,
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          removeViewBox: false,
          removeUnknownsAndDefaults: {
            keepDataAttrs: false,
          },
        },
      },
    },
    "removeDimensions",
  ],
};

export function optimizeSvgString(svg) {
  const result = optimize(svg, svgoConfig);
  return result.data;
}

if (
  import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` ||
  process.argv[1]?.endsWith("optimize-svgs.mjs")
) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs
    .readdirSync(ICONS_DIR)
    .filter((f) => f.endsWith(".svg"))
    .sort();
  let totalBefore = 0;
  let totalAfter = 0;
  for (const file of files) {
    const raw = fs.readFileSync(path.join(ICONS_DIR, file), "utf8");
    totalBefore += raw.length;
    const optimized = optimizeSvgString(raw);
    totalAfter += optimized.length;
    fs.writeFileSync(path.join(OUT_DIR, file), `${optimized}\n`, "utf8");
  }
  console.log(
    `Optimized ${files.length} SVGs to ${OUT_DIR} (${totalBefore} -> ${totalAfter} bytes, -${Math.round(((totalBefore - totalAfter) / totalBefore) * 100)}%).`,
  );
}
