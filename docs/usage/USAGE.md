# Usage Guide

## Core (`@saqr-tech/icons`)

```ts
import { getIcon, renderIconSvg } from "@saqr-tech/icons";

const def = getIcon("ampersand");
const svg = renderIconSvg("ampersand", {
  size: 32,
  color: "#14171D",
  strokeWidth: 1.75,
  ariaLabel: "Ampersand",
});
```

## React (`@saqr-tech/icons-react`)

```tsx
import { Ampersand } from "@saqr-tech/icons-react";

export function App() {
  return <Ampersand size={24} strokeWidth={1.75} aria-label="Ampersand" />;
}
```

## Svelte (`@saqr-tech/icons-svelte`)

```svelte
<script>
  import { Ampersand } from "@saqr-tech/icons-svelte";
</script>

<Ampersand size={24} strokeWidth={1.75} aria-label="Ampersand" />
```

## CSS Icon Font (WOFF2)

Private Use Area glyphs are not meaningful text to screen readers. Always pair decorative icon elements with `aria-hidden="true"` and provide visible or `sr-only` text for interactive controls:

```html
<button type="button">
  <i class="saqr-icon saqr-icon-ampersand" aria-hidden="true"></i>
  <span>Insert ampersand</span>
</button>
```

## Versioned CDN (after npm publish)

Once `@saqr-tech/icons` is published to npm, reference immutable versioned URLs:

```html
<img
  src="https://cdn.jsdelivr.net/npm/@saqr-tech/icons@1.0.0/svg/outline/ampersand.svg"
  alt="Ampersand"
  width="24"
  height="24"
/>
```
