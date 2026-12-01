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

const baseComponent = `<script>
  export let size = 24;
  export let color = "currentColor";
  export let strokeWidth = 1.75;
  export let title = undefined;
  export let body = "";
  let className = "";
  export { className as class };
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke={color}
  stroke-width={strokeWidth}
  stroke-linecap="square"
  stroke-linejoin="miter"
  class={className}
  aria-hidden={title || $$restProps["aria-label"] ? undefined : "true"}
  role={title || $$restProps["aria-label"] ? "img" : undefined}
  {...$$restProps}
>
  {#if title}
    <title>{title}</title>
  {/if}
  {@html body}
</svg>
`;

fs.writeFileSync(path.join(OUT_GEN_DIR, "SaqrIcon.svelte"), baseComponent, "utf8");

const jsExports = [];
const dtsExports = [
  `import type { ComponentType, SvelteComponent } from "svelte";`,
  "export interface SaqrSvelteIconProps {",
  "  size?: number | string;",
  "  color?: string;",
  "  strokeWidth?: number | string;",
  "  title?: string;",
  "  class?: string;",
  "  [key: string]: unknown;",
  "}",
  "export type SaqrSvelteIcon = ComponentType<SvelteComponent<SaqrSvelteIconProps>>;",
];

for (const rec of iconsMeta) {
  const componentName = toPascalCase(rec.id);
  const svgContent = fs.readFileSync(path.join(ICONS_DIR, `${rec.id}.svg`), "utf8");
  const body = extractInnerSvg(svgContent);

  const svelteFile = `<script>
  import SaqrIcon from "../SaqrIcon.svelte";
  const body = ${JSON.stringify(body)};
</script>

<SaqrIcon {body} {...$$props} />
`;

  fs.writeFileSync(path.join(OUT_ICONS_DIR, `${rec.id}.svelte`), svelteFile, "utf8");
  jsExports.push(`export { default as ${componentName} } from "./icons/${rec.id}.svelte";`);
  dtsExports.push(`export declare const ${componentName}: SaqrSvelteIcon;`);
}

fs.writeFileSync(path.join(OUT_GEN_DIR, "index.js"), `${jsExports.join("\n")}\n`, "utf8");
fs.writeFileSync(path.join(OUT_GEN_DIR, "index.d.ts"), `${dtsExports.join("\n")}\n`, "utf8");
console.log(`Generated @saqr-tech/icons-svelte (${iconsMeta.length} components).`);
