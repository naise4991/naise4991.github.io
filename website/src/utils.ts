import { type CatalogueIcon, state } from "./app-state.js";

export function buildSvgMarkup(
  icon: CatalogueIcon,
  size: number,
  stroke: number,
  color: string,
): string {
  const strokeColor = color || "currentColor";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="${stroke}" stroke-linecap="square" stroke-linejoin="miter">${icon.body}</svg>`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function syncUrl(): void {
  const params = new URLSearchParams();
  if (state.query) params.set("q", state.query);
  if (state.category !== "all") params.set("cat", state.category);
  if (state.selectedIcon) params.set("icon", state.selectedIcon.id);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}
