import { type CatalogueIcon, type PreviewBg, type SnippetKind, state } from "./app-state.js";
import type { TranslationKeys } from "./i18n/en.js";
import { buildSvgMarkup, escapeHtml, syncUrl } from "./utils.js";

type TranslationGetter = () => TranslationKeys;

function toPascalCase(id: string): string {
  const raw = id
    .split("-")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join("");
  return /^[0-9]/.test(raw) ? `Icon${raw}` : raw;
}

async function copyText(
  text: string,
  button: HTMLButtonElement,
  dict: TranslationKeys,
): Promise<void> {
  const original = button.textContent ?? "";
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = dict.copied;
  } catch {
    button.textContent = dict.copyFailed;
  }
  window.setTimeout(() => {
    button.textContent = original;
  }, 1500);
}

function downloadIconSvg(icon: CatalogueIcon): void {
  const svg = buildSvgMarkup(icon, state.previewSize, state.previewStroke, state.previewColor);
  const blob = new Blob([`${svg}\n`], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${icon.id}.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function getUsageSnippets(icon: CatalogueIcon): Record<SnippetKind, string> {
  const componentName = toPascalCase(icon.id);
  return {
    react: `import { ${componentName} } from "@saqr-tech/icons-react";\n\n<${componentName} size={${state.previewSize}} strokeWidth={${state.previewStroke}} />`,
    svelte: `<script>\n  import { ${componentName} } from "@saqr-tech/icons-svelte";\n</script>\n\n<${componentName} size={${state.previewSize}} strokeWidth={${state.previewStroke}} />`,
    css: `<i class="saqr-icon saqr-icon-${icon.id}" aria-hidden="true"></i>`,
    cdn: `<img src="https://cdn.jsdelivr.net/npm/@saqr-tech/icons@${state.catalogue?.version ?? "1.0.0"}/svg/outline/${icon.id}.svg" alt="${icon.name}" width="${state.previewSize}" height="${state.previewSize}" />`,
  };
}

function isPreviewBg(value: string | undefined): value is PreviewBg {
  return value === "light" || value === "dark" || value === "gold";
}

function updateModalOutput(root: HTMLElement, icon: CatalogueIcon): void {
  const svgCode = buildSvgMarkup(icon, state.previewSize, state.previewStroke, state.previewColor);
  const preview = root.querySelector<HTMLElement>("#preview-box");
  if (preview) preview.innerHTML = svgCode;

  const svgSource = root.querySelector<HTMLElement>("#svg-source-code");
  if (svgSource) svgSource.textContent = svgCode;

  const sizeValue = root.querySelector<HTMLElement>("#size-val");
  if (sizeValue) sizeValue.textContent = `${state.previewSize}px`;

  const strokeValue = root.querySelector<HTMLElement>("#stroke-val");
  if (strokeValue) strokeValue.textContent = String(state.previewStroke);

  const usageSource = root.querySelector<HTMLElement>("#usage-source");
  const snippets = getUsageSnippets(icon);
  if (usageSource) usageSource.textContent = snippets[state.activeSnippet];
}

export function renderModal(root: HTMLElement, getTranslation: TranslationGetter): void {
  const backdrop = root.querySelector<HTMLElement>("#icon-modal-backdrop");
  if (!backdrop) return;

  const icon = state.selectedIcon;
  if (!icon) {
    backdrop.hidden = true;
    backdrop.classList.remove("modal-entering", "modal-leaving");
    document.body.classList.remove("modal-open");
    return;
  }

  const dict = getTranslation();
  const wasHidden = backdrop.hidden;
  const snippets = getUsageSnippets(icon);
  const snippetTitles: Record<SnippetKind, string> = {
    react: dict.npmReactUsage,
    svelte: dict.npmSvelteUsage,
    css: dict.cssFontUsage,
    cdn: dict.cdnUsage,
  };
  const activeSnippet = snippets[state.activeSnippet] ? state.activeSnippet : "react";
  state.activeSnippet = activeSnippet;
  const svgCode = buildSvgMarkup(icon, state.previewSize, state.previewStroke, state.previewColor);
  const cpHex = icon.codepoint ? `\\${icon.codepoint.toString(16)}` : "";

  backdrop.hidden = false;
  document.body.classList.add("modal-open");
  backdrop.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-icon-title">
      <div class="modal-header">
        <div>
          <h2 id="modal-icon-title" class="modal-title">${escapeHtml(icon.name)}</h2>
          <div class="modal-meta">
            <code>${escapeHtml(icon.id)}</code> · ${escapeHtml(icon.category)} · ${escapeHtml(icon.style)}${cpHex ? ` · <code>${escapeHtml(cpHex)}</code>` : ""}
          </div>
        </div>
        <button type="button" class="modal-close" id="modal-close-btn" aria-label="${escapeHtml(dict.closeModal)}">✕</button>
      </div>

      <div class="tag-list">
        ${icon.tags.map((tag) => `<span class="tag-item">${escapeHtml(tag)}</span>`).join("")}
      </div>

      <div class="preview-layout">
        <div class="preview-box" data-bg="${state.previewBg}" id="preview-box">
          ${buildSvgMarkup(icon, state.previewSize, state.previewStroke, state.previewColor)}
        </div>
        <div class="controls-grid">
          <label class="control-row">
            <span>${escapeHtml(dict.sizeLabel)}: <strong id="size-val">${state.previewSize}px</strong></span>
            <input type="range" id="ctrl-size" min="16" max="96" step="4" value="${state.previewSize}" />
          </label>
          <label class="control-row">
            <span>${escapeHtml(dict.strokeLabel)}: <strong id="stroke-val">${state.previewStroke}</strong></span>
            <input type="range" id="ctrl-stroke" min="1" max="3" step="0.25" value="${state.previewStroke}" />
          </label>
          <label class="control-row">
            <span>${escapeHtml(dict.colorLabel)}</span>
            <input class="color-input" type="color" id="ctrl-color" value="${state.previewColor || "#14171d"}" />
          </label>
          <div class="control-row">
            <span>${escapeHtml(dict.bgLabel)}</span>
            <div class="bg-options">
              <button type="button" class="btn bg-opt" data-bg="light" aria-pressed="${state.previewBg === "light"}">${escapeHtml(dict.bgLight)}</button>
              <button type="button" class="btn bg-opt" data-bg="dark" aria-pressed="${state.previewBg === "dark"}">${escapeHtml(dict.bgDark)}</button>
              <button type="button" class="btn bg-opt" data-bg="gold" aria-pressed="${state.previewBg === "gold"}">${escapeHtml(dict.bgGold)}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="action-row">
        <button type="button" class="btn btn-primary" id="btn-copy-svg" aria-live="polite">${escapeHtml(dict.copySvg)}</button>
        <button type="button" class="btn" id="btn-download-svg">${escapeHtml(dict.downloadSvg)}</button>
      </div>

      <div class="snippet-block">
        <div class="snippet-header">
          <h3 id="snippet-title">${escapeHtml(snippetTitles[activeSnippet])}</h3>
          <button type="button" class="btn snippet-copy" id="btn-copy-snippet" aria-live="polite">${escapeHtml(dict.copyBtn)}</button>
        </div>
        <div class="snippet-tabs" role="tablist" aria-labelledby="snippet-title">
          <button type="button" id="tab-react" class="snippet-tab" role="tab" aria-selected="${activeSnippet === "react"}" aria-controls="usage-panel" tabindex="${activeSnippet === "react" ? "0" : "-1"}" data-snippet="react">React</button>
          <button type="button" id="tab-svelte" class="snippet-tab" role="tab" aria-selected="${activeSnippet === "svelte"}" aria-controls="usage-panel" tabindex="${activeSnippet === "svelte" ? "0" : "-1"}" data-snippet="svelte">Svelte</button>
          <button type="button" id="tab-css" class="snippet-tab" role="tab" aria-selected="${activeSnippet === "css"}" aria-controls="usage-panel" tabindex="${activeSnippet === "css" ? "0" : "-1"}" data-snippet="css">CSS</button>
          <button type="button" id="tab-cdn" class="snippet-tab" role="tab" aria-selected="${activeSnippet === "cdn"}" aria-controls="usage-panel" tabindex="${activeSnippet === "cdn" ? "0" : "-1"}" data-snippet="cdn">CDN</button>
        </div>
        <div class="snippet-panel" id="usage-panel" role="tabpanel" aria-labelledby="tab-${activeSnippet}" tabindex="0">
          <pre class="code-box"><code id="usage-source">${escapeHtml(snippets[activeSnippet])}</code></pre>
        </div>
      </div>

      <details class="source-details">
        <summary class="source-summary">${escapeHtml(dict.svgSource)}</summary>
        <div class="source-content">
          <div class="snippet-header">
            <span class="source-meta">${escapeHtml(icon.id)}.svg</span>
            <button type="button" class="btn snippet-copy" id="btn-copy-svg-source" aria-live="polite">${escapeHtml(dict.copyBtn)}</button>
          </div>
          <pre class="code-box"><code id="svg-source-code">${escapeHtml(svgCode)}</code></pre>
        </div>
      </details>

      <p class="modal-meta">${escapeHtml(dict.licenseNotice)}</p>
    </div>
  `;

  if (wasHidden) {
    backdrop.classList.add("modal-entering");
    backdrop
      .querySelector(".modal-dialog")
      ?.addEventListener("animationend", () => backdrop.classList.remove("modal-entering"), {
        once: true,
      });
  }

  const closeBtn = backdrop.querySelector<HTMLButtonElement>("#modal-close-btn");
  closeBtn?.focus();
  closeBtn?.addEventListener("click", () => closeModal(root, getTranslation));

  backdrop.querySelector<HTMLInputElement>("#ctrl-size")?.addEventListener("input", (event) => {
    state.previewSize = Number((event.target as HTMLInputElement).value);
    updateModalOutput(root, icon);
  });
  backdrop.querySelector<HTMLInputElement>("#ctrl-stroke")?.addEventListener("input", (event) => {
    state.previewStroke = Number((event.target as HTMLInputElement).value);
    updateModalOutput(root, icon);
  });
  backdrop.querySelector<HTMLInputElement>("#ctrl-color")?.addEventListener("input", (event) => {
    state.previewColor = (event.target as HTMLInputElement).value;
    updateModalOutput(root, icon);
  });
  const previewBox = backdrop.querySelector<HTMLElement>("#preview-box");
  for (const bgButton of backdrop.querySelectorAll<HTMLButtonElement>(".bg-opt")) {
    bgButton.addEventListener("click", () => {
      if (!isPreviewBg(bgButton.dataset.bg)) return;
      state.previewBg = bgButton.dataset.bg;
      if (previewBox) previewBox.dataset.bg = state.previewBg;
      for (const option of backdrop.querySelectorAll<HTMLButtonElement>(".bg-opt")) {
        option.setAttribute("aria-pressed", String(option === bgButton));
      }
    });
  }

  const copyCurrentSvg = (button: HTMLButtonElement) => {
    const currentSvg = buildSvgMarkup(
      icon,
      state.previewSize,
      state.previewStroke,
      state.previewColor,
    );
    void copyText(currentSvg, button, dict);
  };
  backdrop.querySelector<HTMLButtonElement>("#btn-copy-svg")?.addEventListener("click", (event) => {
    copyCurrentSvg(event.currentTarget as HTMLButtonElement);
  });
  backdrop
    .querySelector<HTMLButtonElement>("#btn-copy-svg-source")
    ?.addEventListener("click", (event) => {
      copyCurrentSvg(event.currentTarget as HTMLButtonElement);
    });
  backdrop.querySelector<HTMLButtonElement>("#btn-download-svg")?.addEventListener("click", () => {
    downloadIconSvg(icon);
  });

  const snippetTabs = Array.from(backdrop.querySelectorAll<HTMLButtonElement>(".snippet-tab"));
  for (const tab of snippetTabs) {
    tab.addEventListener("click", () => {
      const kind = tab.dataset.snippet;
      if (kind !== "react" && kind !== "svelte" && kind !== "css" && kind !== "cdn") return;
      state.activeSnippet = kind;
      for (const item of snippetTabs) {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
      }
      const panel = backdrop.querySelector<HTMLElement>("#usage-panel");
      panel?.setAttribute("aria-labelledby", tab.id);
      const title = backdrop.querySelector<HTMLElement>("#snippet-title");
      if (title) title.textContent = snippetTitles[kind];
      const source = backdrop.querySelector<HTMLElement>("#usage-source");
      if (source) source.textContent = snippets[kind];
      const copyButton = backdrop.querySelector<HTMLButtonElement>("#btn-copy-snippet");
      if (copyButton) copyButton.textContent = dict.copyBtn;
    });
    tab.addEventListener("keydown", (event) => {
      const currentIndex = snippetTabs.indexOf(tab);
      let nextIndex = currentIndex;
      if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % snippetTabs.length;
      else if (event.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + snippetTabs.length) % snippetTabs.length;
      } else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = snippetTabs.length - 1;
      else return;
      event.preventDefault();
      snippetTabs[nextIndex]?.focus();
      snippetTabs[nextIndex]?.click();
    });
  }

  backdrop
    .querySelector<HTMLButtonElement>("#btn-copy-snippet")
    ?.addEventListener("click", (event) => {
      void copyText(snippets[state.activeSnippet], event.currentTarget as HTMLButtonElement, dict);
    });

  backdrop.querySelector<HTMLElement>(".modal-dialog")?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      backdrop.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), summary, [tabindex="0"]',
      ),
    ).filter((element) => !element.closest("details:not([open])"));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

export function closeModal(root: HTMLElement, getTranslation: TranslationGetter): void {
  const backdrop = root.querySelector<HTMLElement>("#icon-modal-backdrop");
  if (!backdrop || backdrop.hidden || backdrop.classList.contains("modal-leaving")) return;

  const finishClosing = () => {
    state.selectedIcon = null;
    syncUrl();
    renderModal(root, getTranslation);
    if (state.lastFocused?.isConnected) state.lastFocused.focus();
    state.lastFocused = null;
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishClosing();
    return;
  }

  const dialog = backdrop.querySelector<HTMLElement>(".modal-dialog");
  if (!dialog) {
    finishClosing();
    return;
  }

  backdrop.classList.remove("modal-entering");
  backdrop.classList.add("modal-leaving");
  dialog.addEventListener(
    "animationend",
    () => {
      if (backdrop.classList.contains("modal-leaving")) finishClosing();
    },
    { once: true },
  );
}
