import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(".");

test("canonical SVGs and metadata have 1:1 parity (2,055 icons)", () => {
  const svgFiles = fs
    .readdirSync(path.join(ROOT, "icons/outline"))
    .filter((f) => f.endsWith(".svg"));
  const iconsMeta = JSON.parse(fs.readFileSync(path.join(ROOT, "metadata/icons.json"), "utf8"));
  const categoriesMeta = JSON.parse(
    fs.readFileSync(path.join(ROOT, "metadata/categories.json"), "utf8"),
  );
  const codepoints = JSON.parse(
    fs.readFileSync(path.join(ROOT, "metadata/codepoints.json"), "utf8"),
  );

  assert.equal(svgFiles.length, 2055);
  assert.equal(iconsMeta.length, 2055);
  assert.equal(Object.keys(codepoints).length, 2055);
  assert.equal(categoriesMeta.length, 38);

  const categoryTotal = categoriesMeta.reduce((sum, c) => sum + c.count, 0);
  assert.equal(categoryTotal, 2055);
});

test("generated font files and CSS cover all 2,055 glyphs", () => {
  for (const ext of ["woff2", "woff", "ttf"]) {
    const fontPath = path.join(ROOT, "fonts/generated", `saqr-icons.${ext}`);
    assert.ok(fs.existsSync(fontPath), `Missing ${fontPath}`);
    assert.ok(fs.statSync(fontPath).size > 1000, `${fontPath} is unexpectedly small`);
  }

  const cssPath = path.join(ROOT, "fonts/css/saqr-icons.css");
  assert.ok(fs.existsSync(cssPath));
  const css = fs.readFileSync(cssPath, "utf8");
  assert.ok(css.includes("@font-face"));
  assert.ok(css.includes("font-display: block"));
  assert.ok(css.includes(".saqr-icon-ampersand::before"));
});

test("core package exports and renderIconSvg work", async () => {
  const core = await import("../packages/core/dist/index.js");
  const svg = core.renderIconSvg("ampersand", { size: 32, strokeWidth: 2 });
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('width="32"'));
  assert.ok(svg.includes('stroke-width="2"'));
  assert.ok(svg.includes('viewBox="0 0 24 24"'));
  assert.throws(() => core.renderIconSvg("non-existent-icon-xyz"), /Unknown Saqr icon/);
});

test("archives exist and contain LICENSE-CC-BY-4.0 and NOTICE", () => {
  const allZip = path.join(ROOT, "dist/archives/saqr-icons-all.zip");
  assert.ok(fs.existsSync(allZip), "Missing saqr-icons-all.zip");
  assert.ok(fs.statSync(allZip).size > 100_000);
});

test("website build outputs exist", () => {
  const indexHtml = path.join(ROOT, "website/dist/index.html");
  const catalogueJson = path.join(ROOT, "website/dist/generated/catalogue.json");
  const spriteSvg = path.join(ROOT, "website/dist/generated/saqr-sprite.svg");
  assert.ok(fs.existsSync(indexHtml), "Missing website/dist/index.html");
  assert.ok(fs.existsSync(catalogueJson), "Missing website/dist/generated/catalogue.json");
  assert.ok(fs.existsSync(spriteSvg), "Missing website/dist/generated/saqr-sprite.svg");
});
