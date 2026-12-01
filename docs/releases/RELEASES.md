# Releases & Publishing

## Versioning
- All packages (`@saqr-tech/icons`, `@saqr-tech/icons-react`, `@saqr-tech/icons-svelte`) follow Semantic Versioning (`MAJOR.MINOR.PATCH`).
- Existing PUA codepoints in `metadata/codepoints.json` are immutable across all releases.

## Pre-Release Verification
```bash
pnpm validate
pnpm lint
pnpm build
pnpm test
```

## GitHub Pages Deployment

Pushing to `main` triggers `.github/workflows/deploy-pages.yml`, which builds `website/dist` and deploys to GitHub Pages (`https://icons.saqrtech.github.io`).

## Cloudflare Pages Deployment

The site is a static Vite build and can also be deployed to Cloudflare Pages. The root `wrangler.jsonc` sets `website/dist` as the Pages build output.

For Git integration, configure the repository root as the project root, `pnpm build:website` as the build command, and `website/dist` as the output directory. Use Node.js 22 and pnpm 11.25.0.

To preview or deploy with Wrangler:

```bash
pnpm build:website
pnpm dlx wrangler@4.169.1 pages dev website/dist
pnpm dlx wrangler@4.169.1 pages deploy website/dist --project-name=saqr-icons
```

Wrangler 4 requires Node.js `>=22.12`. Authenticate Wrangler with the intended Cloudflare account. The Pages project name must match the deploy command or be provided as an adjusted `--project-name`.

## npm Publishing (Requires Explicit Owner Authorization)
Do not publish packages to npm without explicit owner approval, configured `@saqr-tech` npm organization ownership, and `NPM_TOKEN` configured in repository secrets.
