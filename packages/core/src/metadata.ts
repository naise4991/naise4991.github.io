import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CategoryRecord, IconMetadataRecord } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const META_DIR = path.resolve(__dirname, "../metadata");

/** Load the full machine-readable icon metadata list. */
export function getIconsMetadata(): IconMetadataRecord[] {
  return JSON.parse(
    fs.readFileSync(path.join(META_DIR, "icons.json"), "utf8"),
  ) as IconMetadataRecord[];
}

/** Load the category index with icon counts. */
export function getCategoriesMetadata(): CategoryRecord[] {
  return JSON.parse(
    fs.readFileSync(path.join(META_DIR, "categories.json"), "utf8"),
  ) as CategoryRecord[];
}

/** Load the immutable PUA codepoint mapping. */
export function getCodepoints(): Record<string, number> {
  return JSON.parse(fs.readFileSync(path.join(META_DIR, "codepoints.json"), "utf8")) as Record<
    string,
    number
  >;
}
