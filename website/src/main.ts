import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/cairo";
import "@fontsource/cairo/700.css";
import "./styles/tokens.css";
import "./styles/app.css";
import { type CatalogueData, type CatalogueIcon, PAGE_SIZE, state } from "./app-state.js";
import { ar } from "./i18n/ar.js";
import { type TranslationKeys, en } from "./i18n/en.js";
import { closeModal, renderModal } from "./icon-dialog.js";
import { escapeHtml, syncUrl } from "./utils.js";

function t(): TranslationKeys {
  return state.lang === "ar" ? ar : en;
}

function getFilteredIcons(): CatalogueIcon[] {
  if (!state.catalogue) return [];
  const q = state.query.trim().toLowerCase();
  return state.catalogue.icons.filter((ic) => {
    if (state.category !== "all" && ic.category !== state.category) {
      return false;
    }
    if (!q) return true;
    return (
      ic.id.includes(q) ||
      ic.name.toLowerCase().includes(q) ||
      ic.category.includes(q) ||
      ic.tags.some((tag) => tag.includes(q))
    );
  });
}

function renderGrid(root: HTMLElement): void {
  const dict = t();
  const filtered = getFilteredIcons();
  const visible = filtered.slice(0, state.limit);

  const countEl = root.querySelector<HTMLElement>("#results-count");
  if (countEl) {
    countEl.textContent = dict.showingCount
      .replace("{shown}", String(visible.length))
      .replace("{total}", String(filtered.length));
  }

  const gridEl = root.querySelector<HTMLElement>("#icon-grid");
  const emptyEl = root.querySelector<HTMLElement>("#empty-state");
  const loadMoreEl = root.querySelector<HTMLButtonElement>("#load-more-btn");

  if (!gridEl || !emptyEl || !loadMoreEl) return;

  if (filtered.length === 0) {
    gridEl.innerHTML = "";
    emptyEl.hidden = false;
    loadMoreEl.hidden = true;
    return;
  }

  emptyEl.hidden = true;
  gridEl.innerHTML = visible
    .map(
      (ic) => `
      <button
        type="button"
        class="icon-card"
        data-icon-id="${escapeHtml(ic.id)}"
        aria-label="${escapeHtml(ic.name)}"
        aria-haspopup="dialog"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <use href="#saqr-${escapeHtml(ic.id)}" />
        </svg>
        <span class="icon-label">${escapeHtml(ic.id)}</span>
      </button>
    `,
    )
    .join("");

  loadMoreEl.hidden = visible.length >= filtered.length;

  for (const btn of gridEl.querySelectorAll<HTMLButtonElement>(".icon-card")) {
    btn.addEventListener("click", () => {
      const id = btn.dataset.iconId;
      const found = state.catalogue?.icons.find((ic) => ic.id === id) ?? null;
      if (found) {
        state.lastFocused = btn;
        state.selectedIcon = found;
        syncUrl();
        renderModal(root, t);
      }
    });
  }
}

function updateCategoryDropdown(root: HTMLElement): void {
  const dict = t();
  const categories = state.catalogue?.categories ?? [];
  const selected = categories.find((category) => category.id === state.category);
  const name = selected?.name ?? dict.allCategories;
  const count = selected?.count ?? state.catalogue?.total ?? 0;
  const label = `${name} (${count})`;
  const trigger = root.querySelector<HTMLButtonElement>("#category-trigger");

  if (trigger) {
    const labelElement = trigger.querySelector<HTMLElement>(".category-trigger-label");
    if (labelElement) labelElement.textContent = label;
  }

  for (const option of root.querySelectorAll<HTMLButtonElement>(".category-option")) {
    const selectedOption = option.dataset.category === state.category;
    option.setAttribute("aria-selected", String(selectedOption));
    option.classList.toggle("is-selected", selectedOption);
  }
}

function setCategoryDropdownOpen(root: HTMLElement, open: boolean, focusSelected = false): void {
  const trigger = root.querySelector<HTMLButtonElement>("#category-trigger");
  const menu = root.querySelector<HTMLElement>("#category-menu");
  if (!trigger || !menu) return;

  trigger.setAttribute("aria-expanded", String(open));
  menu.hidden = !open;
  if (focusSelected && open) {
    const selected = menu.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]');
    (selected ?? menu.querySelector<HTMLButtonElement>('[role="option"]'))?.focus();
  }
}

function updateDocumentMetadata(dict: TranslationKeys): void {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.title = dict.pageTitle;
  document.querySelector('meta[name="description"]')?.setAttribute("content", dict.metaDescription);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", dict.pageTitle);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", dict.pageTitle);
  document
    .querySelector('meta[property="og:description"]')
    ?.setAttribute("content", dict.metaDescription);
  document
    .querySelector('meta[name="twitter:description"]')
    ?.setAttribute("content", dict.metaDescription);
  document
    .querySelector('meta[property="og:locale"]')
    ?.setAttribute("content", state.lang === "ar" ? "ar_EG" : "en_US");
}

function renderShell(root: HTMLElement): void {
  const dict = t();
  const categories = state.catalogue?.categories ?? [];
  const categoryOptions = [
    { id: "all", name: dict.allCategories, count: state.catalogue?.total ?? 0 },
    ...categories,
  ];
  const selectedCategory = categoryOptions.find((category) => category.id === state.category);

  updateDocumentMetadata(dict);

  root.innerHTML = `
    <header class="site-header">
      <div class="site-header-inner">
        <a href="./" class="site-logo" aria-label="Saqr Tech">
          <img
            src="./brand/lockup.svg"
            alt=""
            width="100"
            height="39"
            class="site-logo-img site-logo-img-light"
          />
          <img
            src="./brand/lockup-reversed.svg"
            alt=""
            width="100"
            height="39"
            class="site-logo-img site-logo-img-dark"
          />
        </a>
        <div class="site-header-actions">
          <button type="button" class="header-control header-lang" id="btn-lang">
            ${escapeHtml(dict.toggleLang)}
          </button>
          <span class="header-divider" aria-hidden="true"></span>
          <button
            type="button"
            class="header-control theme-control"
            id="btn-theme"
            aria-label="${escapeHtml(dict.toggleTheme)}"
            title="${escapeHtml(dict.toggleTheme)}"
          >
              <svg class="theme-icon sun-icon" viewBox="0 0 24 24" aria-hidden="true">
                <use href="#saqr-sun" />
              </svg>
              <svg class="theme-icon moon-icon" viewBox="0 0 24 24" aria-hidden="true">
                <use href="#saqr-moon" />
              </svg>
          </button>
        </div>
      </div>
    </header>

    <main>
      <section class="hero" id="top">
        <div class="container">
          <span class="hero-rule" aria-hidden="true"></span>
          <h1>${escapeHtml(dict.heroTitle)}</h1>
          <p>${escapeHtml(dict.heroDesc)}</p>
          <a class="btn btn-primary hero-download" href="./generated/saqr-icons-all.zip" download>
            ${escapeHtml(dict.downloadAll)}
          </a>
        </div>
      </section>

      <section class="container catalogue" id="catalogue">
        <div class="toolbar">
          <div>
            <label for="search-input" class="sr-only">${escapeHtml(dict.searchLabel)}</label>
            <input
              id="search-input"
              class="input"
              type="search"
              placeholder="${escapeHtml(dict.searchPlaceholder)}"
              value="${escapeHtml(state.query)}"
            />
          </div>
          <div>
            <label id="category-select-label" class="sr-only">${escapeHtml(dict.categoryLabel)}</label>
            <div class="category-dropdown">
              <button
                type="button"
                id="category-trigger"
                class="category-trigger"
                role="combobox"
                aria-labelledby="category-select-label category-trigger-value"
                aria-haspopup="listbox"
                aria-controls="category-menu"
                aria-expanded="false"
              >
                <span id="category-trigger-value" class="category-trigger-label">${escapeHtml(
                  `${selectedCategory?.name ?? dict.allCategories} (${selectedCategory?.count ?? state.catalogue?.total ?? 0})`,
                )}</span>
                <svg class="category-chevron" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m3.5 6 4.5 4 4.5-4" fill="none" stroke="currentColor" stroke-width="1.5" />
                </svg>
              </button>
              <div
                class="category-menu"
                id="category-menu"
                role="listbox"
                aria-labelledby="category-select-label"
                hidden
              >
                ${categoryOptions
                  .map(
                    (category) => `
                    <button
                      type="button"
                      class="category-option${state.category === category.id ? " is-selected" : ""}"
                      role="option"
                      data-category="${escapeHtml(category.id)}"
                      aria-selected="${state.category === category.id}"
                      tabindex="-1"
                    >
                      <span>${escapeHtml(category.name)}</span>
                      <span class="category-count">${category.count}</span>
                    </button>
                  `,
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>

        <div class="results-bar">
          <span id="results-count" aria-live="polite"></span>
        </div>

        <div class="icon-grid" id="icon-grid"></div>

        <div class="empty-state" id="empty-state" hidden>
          <h2>${escapeHtml(dict.emptyTitle)}</h2>
          <p>${escapeHtml(dict.emptyDesc)}</p>
          <button type="button" class="btn" id="clear-filters-btn">${escapeHtml(dict.clearFilters)}</button>
        </div>

        <div class="load-more-wrap">
          <button type="button" class="btn" id="load-more-btn" hidden>${escapeHtml(dict.loadMore)}</button>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container">
        <p class="footer-copy">${escapeHtml(dict.footerText)}</p>
        <nav class="footer-links" aria-label="${escapeHtml(dict.footerLinksLabel)}">
          <a href="https://saqrtech.sqr.workers.dev/">${escapeHtml(dict.saqrTechLink)}</a>
          <a href="https://github.com/SaqrCorp/icons.saqrtech.github.io">${escapeHtml(dict.githubLink)}</a>
        </nav>
      </div>
    </footer>

    <div class="modal-backdrop" id="icon-modal-backdrop" hidden></div>
  `;
  root
    .querySelector<HTMLElement>(".site-header")
    ?.classList.toggle("scrolled", window.scrollY > 24);

  root.querySelector<HTMLButtonElement>("#btn-lang")?.addEventListener("click", () => {
    const renderInNewLanguage = () => {
      state.lang = state.lang === "en" ? "ar" : "en";
      renderShell(root);
      renderGrid(root);
      renderModal(root, t);
      if (!state.selectedIcon) {
        root.querySelector<HTMLButtonElement>("#btn-lang")?.focus({ preventScroll: true });
      }
    };
    const startViewTransition = Reflect.get(document, "startViewTransition");
    if (typeof startViewTransition === "function") {
      startViewTransition.call(document, renderInNewLanguage);
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      renderInNewLanguage();
      return;
    }

    root.classList.add("language-switch-out");
    window.setTimeout(() => {
      renderInNewLanguage();
      root.classList.remove("language-switch-out");
      root.classList.add("language-switch-in");
      root.addEventListener("animationend", () => root.classList.remove("language-switch-in"), {
        once: true,
      });
    }, 100);
  });

  root.querySelector<HTMLButtonElement>("#btn-theme")?.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", isDark ? "#14171d" : "#ffffff");
  });

  root.querySelector<HTMLInputElement>("#search-input")?.addEventListener("input", (e) => {
    state.query = (e.target as HTMLInputElement).value;
    state.limit = PAGE_SIZE;
    syncUrl();
    renderGrid(root);
  });

  const categoryTrigger = root.querySelector<HTMLButtonElement>("#category-trigger");
  const categoryMenu = root.querySelector<HTMLElement>("#category-menu");
  categoryTrigger?.addEventListener("click", () => {
    const isOpen = categoryTrigger.getAttribute("aria-expanded") === "true";
    setCategoryDropdownOpen(root, !isOpen, !isOpen);
  });
  categoryTrigger?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setCategoryDropdownOpen(root, true, true);
    } else if (event.key === "Escape") {
      setCategoryDropdownOpen(root, false);
    }
  });
  categoryMenu?.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      window.setTimeout(() => setCategoryDropdownOpen(root, false), 0);
      return;
    }

    const options = Array.from(categoryMenu.querySelectorAll<HTMLButtonElement>('[role="option"]'));
    const currentIndex = options.findIndex((option) => option === document.activeElement);
    let nextIndex = currentIndex;

    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % options.length;
    else if (event.key === "ArrowUp")
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = options.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      setCategoryDropdownOpen(root, false);
      categoryTrigger?.focus();
      return;
    } else {
      return;
    }

    event.preventDefault();
    options[nextIndex]?.focus();
  });
  categoryMenu?.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const option = event.target.closest<HTMLButtonElement>('[role="option"]');
    if (!option) return;
    state.category = option.dataset.category ?? "all";
    state.limit = PAGE_SIZE;
    syncUrl();
    updateCategoryDropdown(root);
    setCategoryDropdownOpen(root, false);
    categoryTrigger?.focus();
    renderGrid(root);
  });

  root.querySelector<HTMLButtonElement>("#clear-filters-btn")?.addEventListener("click", () => {
    state.query = "";
    state.category = "all";
    state.limit = PAGE_SIZE;
    syncUrl();
    renderShell(root);
    renderGrid(root);
  });

  root.querySelector<HTMLButtonElement>("#load-more-btn")?.addEventListener("click", () => {
    state.limit += PAGE_SIZE;
    renderGrid(root);
  });

  root.querySelector<HTMLElement>("#icon-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeModal(root, t);
    }
  });
}

async function init(): Promise<void> {
  const root = document.querySelector<HTMLElement>("#app");
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  state.query = params.get("q") ?? "";
  state.category = params.get("cat") ?? "all";

  const [catalogueRes, spriteRes] = await Promise.all([
    fetch("./generated/catalogue.json"),
    fetch("./generated/saqr-sprite.svg"),
  ]);

  if (!catalogueRes.ok || !spriteRes.ok) {
    throw new Error("Failed to load Saqr Icons catalogue assets.");
  }

  state.catalogue = (await catalogueRes.json()) as CatalogueData;
  const spriteText = await spriteRes.text();
  const spriteContainer = document.createElement("div");
  spriteContainer.innerHTML = spriteText;
  const svgEl = spriteContainer.querySelector("svg");
  if (svgEl) {
    document.body.prepend(svgEl);
  }

  const initialIconId = params.get("icon");
  if (initialIconId) {
    state.selectedIcon = state.catalogue.icons.find((ic) => ic.id === initialIconId) ?? null;
  }

  renderShell(root);
  renderGrid(root);
  renderModal(root, t);

  root.addEventListener("focusin", (event) => {
    if (event.target instanceof Element && !event.target.closest(".category-dropdown")) {
      setCategoryDropdownOpen(root, false);
    }
  });

  document.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (target instanceof Element && !target.closest(".category-dropdown")) {
      setCategoryDropdownOpen(root, false);
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      root
        .querySelector<HTMLElement>(".site-header")
        ?.classList.toggle("scrolled", window.scrollY > 24);
    },
    { passive: true },
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.selectedIcon) {
      closeModal(root, t);
    }
  });
}

void init();
