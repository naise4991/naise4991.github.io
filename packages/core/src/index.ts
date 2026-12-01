import { iconRegistry } from "./generated/registry.js";
import type { IconDefinition, IconRenderOptions } from "./types.js";

export type {
  CategoryRecord,
  IconDefinition,
  IconMetadataRecord,
  IconRenderOptions,
} from "./types.js";
export { iconRegistry } from "./generated/registry.js";

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Look up an icon definition by its canonical ID. */
export function getIcon(id: string): IconDefinition | undefined {
  return iconRegistry[id];
}

/** Render a canonical icon as a standalone SVG string with optional overrides. */
export function renderIconSvg(id: string, options: IconRenderOptions = {}): string {
  const def = iconRegistry[id];
  if (!def) {
    throw new Error(`Unknown Saqr icon: "${id}"`);
  }

  const size = options.size ?? 24;
  const color = options.color ?? "currentColor";
  const strokeWidth = options.strokeWidth ?? 1.75;
  const attrs = [
    `xmlns="http://www.w3.org/2000/svg"`,
    `width="${escapeAttr(String(size))}"`,
    `height="${escapeAttr(String(size))}"`,
    `viewBox="${def.viewBox}"`,
    `fill="none"`,
    `stroke="${escapeAttr(color)}"`,
    `stroke-width="${escapeAttr(String(strokeWidth))}"`,
    `stroke-linecap="square"`,
    `stroke-linejoin="miter"`,
  ];

  if (options.className) {
    attrs.push(`class="${escapeAttr(options.className)}"`);
  }
  if (options.ariaLabel) {
    attrs.push(`role="img"`);
    attrs.push(`aria-label="${escapeAttr(options.ariaLabel)}"`);
  } else if (!options.title) {
    attrs.push(`aria-hidden="true"`);
  }

  const titleEl = options.title ? `<title>${escapeAttr(options.title)}</title>` : "";
  return `<svg ${attrs.join(" ")}>${titleEl}${def.body}</svg>`;
}
