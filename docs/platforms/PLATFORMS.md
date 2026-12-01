# Platform Support & Future Integrations

## Currently Implemented
- **Web (HTML / CSS / JS / TS):** `@saqr-tech/icons`, CSS icon font (`saqr-icons.{woff2,woff,ttf}` + `saqr-icons.css`), and direct SVG downloads.
- **React:** `@saqr-tech/icons-react` (tree-shakeable ES modules + TypeScript declarations).
- **Svelte:** `@saqr-tech/icons-svelte` (tree-shakeable Svelte components + TypeScript declarations).
- **Design Tools (Figma):** Organized `icons/outline/` SVGs (`24×24`, `1.75px` stroke) ready for direct drag-and-drop import into Figma.
- **Static Hosting:** The catalogue builds to `website/dist` for GitHub Pages or Cloudflare Pages. It does not require Cloudflare Worker functions.

## Planned Future Platforms (Not Yet Implemented)
- Flutter (`pub.dev`)
- Android (`Maven Central`)
- Apple platforms (`Swift Package Manager`)
- .NET (`NuGet`)

Per Saqr Tech engineering policy, no placeholder packages are created until a full, tested implementation and release plan are approved.
