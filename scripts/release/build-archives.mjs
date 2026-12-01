import fs from "node:fs";
import path from "node:path";
import archiver from "archiver";

const ICONS_DIR = path.resolve("icons/outline");
const META_DIR = path.resolve("metadata");
const OUT_DIR = path.resolve("dist/archives");
const CAT_OUT_DIR = path.join(OUT_DIR, "categories");

fs.mkdirSync(CAT_OUT_DIR, { recursive: true });

const iconsMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"));
const categoriesMeta = JSON.parse(fs.readFileSync(path.join(META_DIR, "categories.json"), "utf8"));

function createZip(outPath, entries) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outPath);
    const archive = archiver("zip", { zlib: { level: 9 } });
    output.on("close", () => resolve(archive.pointer()));
    archive.on("error", reject);
    archive.pipe(output);
    for (const entry of entries) {
      archive.file(entry.src, { name: entry.dest });
    }
    archive.finalize();
  });
}

const commonEntries = [
  { src: path.resolve("LICENSE-CC-BY-4.0"), dest: "LICENSE-CC-BY-4.0" },
  { src: path.resolve("NOTICE"), dest: "NOTICE" },
];

// Full collection ZIP
const allEntries = [
  ...commonEntries,
  { src: path.join(META_DIR, "icons.json"), dest: "metadata/icons.json" },
  { src: path.join(META_DIR, "categories.json"), dest: "metadata/categories.json" },
  { src: path.join(META_DIR, "tags.json"), dest: "metadata/tags.json" },
  { src: path.join(META_DIR, "codepoints.json"), dest: "metadata/codepoints.json" },
  ...iconsMeta.map((ic) => ({
    src: path.join(ICONS_DIR, `${ic.id}.svg`),
    dest: `svg/outline/${ic.id}.svg`,
  })),
];

const allBytes = await createZip(path.join(OUT_DIR, "saqr-icons-all.zip"), allEntries);

// Per-category ZIPs
for (const cat of categoriesMeta) {
  const catIcons = iconsMeta.filter((ic) => ic.category === cat.id);
  const entries = [
    ...commonEntries,
    ...catIcons.map((ic) => ({
      src: path.join(ICONS_DIR, `${ic.id}.svg`),
      dest: `svg/${cat.id}/${ic.id}.svg`,
    })),
  ];
  await createZip(path.join(CAT_OUT_DIR, `${cat.id}.zip`), entries);
}

console.log(
  `Built archives in ${OUT_DIR}: saqr-icons-all.zip (${Math.round(allBytes / 1024)} KiB) + ${categoriesMeta.length} category ZIPs.`,
);
