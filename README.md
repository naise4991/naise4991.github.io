# Saqr Icons

[![GitHub Pages deployment](https://github.com/SaqrCorp/icons.saqrtech.github.io/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/SaqrCorp/icons.saqrtech.github.io/actions/workflows/deploy-pages.yml)

Saqr Icons is the canonical icon collection by [Saqr Tech](https://saqrtech.sqr.workers.dev/). It contains 2,055 outline SVG icons on a 24×24 grid, indexed by machine-readable metadata and used to generate the project's packages, fonts, and archives.

- **Catalogue and downloads:** [icons.saqrtech.github.io](https://icons.saqrtech.github.io/)
- **Source repository:** [SaqrCorp/icons.saqrtech.github.io](https://github.com/SaqrCorp/icons.saqrtech.github.io)
- **Saqr Tech:** [saqrtech.sqr.workers.dev](https://saqrtech.sqr.workers.dev/)

## What is available

- Searchable English and Arabic catalogue with category filtering and icon previews.
- Individual SVG downloads and a complete SVG archive from the catalogue.
- Generated core, React, and Svelte package source, plus CSS icon-font assets.

> **Package status:** The npm packages are not published. Do not install `@saqr-tech/*` from npm until a release is announced. The catalogue's direct SVG downloads are available now.

## Local development

Requirements: Node.js `>=22` and pnpm `11.25.0` (the version is recorded in `package.json`).

```bash
pnpm install
pnpm --filter saqr-icons-website dev
```

## Build and verification

```bash
pnpm validate        # Validate canonical SVGs, metadata, and codepoints
pnpm build:fonts     # Generate icon-font assets and CSS
pnpm build:packages  # Generate and build core, React, and Svelte packages
pnpm build:archives  # Generate downloadable SVG archives
pnpm build:website   # Prepare catalogue assets and build website/dist
pnpm build           # Run the complete validation and build pipeline
pnpm test            # Run unit and integration tests
pnpm lint            # Run Biome checks
pnpm typecheck       # Type-check packages and website
```

Edit canonical artwork only in `icons/outline/` and its records in `metadata/`. Generated files under `packages/*/src/generated/`, `fonts/generated/`, `fonts/css/`, and `website/public/generated/` are build outputs and are intentionally excluded from version control.

## Deployment

### Cloudflare Pages

The root [wrangler.jsonc](wrangler.jsonc) configures the Pages output directory as `website/dist`.

For a Git-integrated Pages project, use the repository root as the project root, `pnpm build:website` as the build command, and `website/dist` as the build output directory. Set Node.js to 22 and pnpm to 11.25.0 in the build environment.

To preview or deploy with Wrangler:

```bash
pnpm build:website
pnpm dlx wrangler@4.169.1 pages dev website/dist
pnpm dlx wrangler@4.169.1 pages deploy website/dist --project-name=saqr-icons
```

Wrangler 4 requires Node.js `>=22.12`. Authenticate with the intended Cloudflare account before deploying. The Cloudflare project must use the same name as the deploy command or the command must be adjusted.

### GitHub Pages

Pushing to `main` runs [the Pages workflow](.github/workflows/deploy-pages.yml), which builds the site and deploys `website/dist`.

## Repository layout

| Path | Purpose |
| --- | --- |
| `icons/outline/` | Canonical SVG artwork |
| `metadata/` | Icon, category, tag, and codepoint records |
| `scripts/` | Validation, font, package, and archive generation |
| `packages/` | Core, React, and Svelte package sources |
| `fonts/` | Generated font and CSS output |
| `website/` | Catalogue website |
| `tests/` | Automated validation and integration tests |
| `docs/` | Usage, platform, dependency, release, and licensing guides |

## Licensing and attribution

- Icon artwork in `icons/` is licensed under [CC BY 4.0](LICENSE-CC-BY-4.0).
- Software and tooling are licensed under the [MIT License](LICENSE-MIT).
- Saqr Tech names and marks are subject to [TRADEMARKS.md](TRADEMARKS.md).

When redistributing artwork, provide attribution to Saqr Icons and link to the [catalogue](https://icons.saqrtech.github.io/). See [docs/licensing/LICENSING.md](docs/licensing/LICENSING.md) for details.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the canonical asset rules and verification commands.
