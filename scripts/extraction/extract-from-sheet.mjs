import fs from "node:fs";
import path from "node:path";

const SHEET_FILE = path.resolve("Full UI icon library — 2,055 icons.svg");
const TEMPLATES_FILE = path.resolve("scripts/extraction/glyph-templates.json");

if (!fs.existsSync(SHEET_FILE)) {
  console.error(`Source sheet not found: ${SHEET_FILE}`);
  process.exit(1);
}

const templates = JSON.parse(fs.readFileSync(TEMPLATES_FILE, "utf8"));
const rawSvg = fs.readFileSync(SHEET_FILE, "utf8");
const lines = rawSvg.split("\n");

// 1. Locate the 39 category cards
const cards = [];
for (const line of lines) {
  const m = line.match(
    /<rect width="1440" height="(\d+)" transform="translate\((\d+) (\d+)\)" fill="#F9F9F6"\/>/,
  );
  if (m) {
    cards.push({ idx: cards.length, x: Number(m[2]), y: Number(m[3]), w: 1440, h: Number(m[1]) });
  }
}

function parseSubpaths(d) {
  const tokens = d.match(/[a-zA-Z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g) || [];
  const subpaths = [];
  let cur = null;
  let cmd = "";
  let i = 0;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const addPt = (x, y) => {
    if (x < cur.minX) cur.minX = x;
    if (x > cur.maxX) cur.maxX = x;
    if (y < cur.minY) cur.minY = y;
    if (y > cur.maxY) cur.maxY = y;
    cur.pts.push([x, y]);
  };
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      if (cmd === "Z" || cmd === "z") {
        if (cur) {
          cx = sx;
          cy = sy;
        }
        continue;
      }
    }
    if (cmd === "M" || cmd === "m") {
      const nx = cmd === "M" ? Number(tokens[i++]) : cx + Number(tokens[i++]);
      const ny = cmd === "M" ? Number(tokens[i++]) : cy + Number(tokens[i++]);
      cx = nx;
      cy = ny;
      sx = nx;
      sy = ny;
      cur = {
        minX: Number.POSITIVE_INFINITY,
        minY: Number.POSITIVE_INFINITY,
        maxX: Number.NEGATIVE_INFINITY,
        maxY: Number.NEGATIVE_INFINITY,
        pts: [],
      };
      subpaths.push(cur);
      addPt(cx, cy);
      cmd = cmd === "M" ? "L" : "l";
    } else if (cmd === "L") {
      cx = Number(tokens[i++]);
      cy = Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "l") {
      cx += Number(tokens[i++]);
      cy += Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "H") {
      cx = Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "h") {
      cx += Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "V") {
      cy = Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "v") {
      cy += Number(tokens[i++]);
      addPt(cx, cy);
    } else if (cmd === "C" || cmd === "c") {
      const rel = cmd === "c";
      const x0 = cx;
      const y0 = cy;
      const x1 = (rel ? x0 : 0) + Number(tokens[i++]);
      const y1 = (rel ? y0 : 0) + Number(tokens[i++]);
      const x2 = (rel ? x0 : 0) + Number(tokens[i++]);
      const y2 = (rel ? y0 : 0) + Number(tokens[i++]);
      const x3 = (rel ? x0 : 0) + Number(tokens[i++]);
      const y3 = (rel ? y0 : 0) + Number(tokens[i++]);
      for (let t = 0.25; t <= 1.001; t += 0.25) {
        const u = 1 - t;
        addPt(
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        );
      }
      cx = x3;
      cy = y3;
    } else if (cmd === "A" || cmd === "a") {
      const rel = cmd === "a";
      i += 5;
      cx = (rel ? cx : 0) + Number(tokens[i++]);
      cy = (rel ? cy : 0) + Number(tokens[i++]);
      addPt(cx, cy);
    } else {
      i++;
    }
  }
  return subpaths;
}

function getBBox(subpaths) {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const sp of subpaths) {
    if (sp.minX < minX) minX = sp.minX;
    if (sp.maxX > maxX) maxX = sp.maxX;
    if (sp.minY < minY) minY = sp.minY;
    if (sp.maxY > maxY) maxY = sp.maxY;
  }
  return { minX, minY, maxX, maxY };
}

function splitTextLines(subpaths) {
  const sorted = [...subpaths].sort((a, b) => (a.minY + a.maxY) / 2 - (b.minY + b.maxY) / 2);
  const textLines = [];
  for (const sp of sorted) {
    const cy = (sp.minY + sp.maxY) / 2;
    const last = textLines[textLines.length - 1];
    if (last && Math.abs(cy - last.cy) < 7.0) {
      last.subpaths.push(sp);
      last.cy =
        last.subpaths.reduce((acc, p) => acc + (p.minY + p.maxY) / 2, 0) / last.subpaths.length;
    } else {
      textLines.push({ cy, subpaths: [sp] });
    }
  }
  return textLines.map((tl) => tl.subpaths);
}

function groupGlyphs(subpaths) {
  const sorted = [...subpaths].sort((a, b) => a.minX - b.minX);
  const groups = [];
  for (const sp of sorted) {
    const last = groups[groups.length - 1];
    const overlap = last ? Math.min(last.maxX, sp.maxX) - Math.max(last.minX, sp.minX) : -1;
    const minW = last ? Math.min(last.maxX - last.minX, sp.maxX - sp.minX) : 1;
    if (last && overlap > minW * 0.35) {
      last.subpaths.push(sp);
      last.minX = Math.min(last.minX, sp.minX);
      last.maxX = Math.max(last.maxX, sp.maxX);
      last.minY = Math.min(last.minY, sp.minY);
      last.maxY = Math.max(last.maxY, sp.maxY);
    } else {
      groups.push({ subpaths: [sp], minX: sp.minX, maxX: sp.maxX, minY: sp.minY, maxY: sp.maxY });
    }
  }
  return groups;
}

function rasterize(g) {
  const W = 16;
  const H = 16;
  const gw = Math.max(g.maxX - g.minX, 0.01);
  const gh = Math.max(g.maxY - g.minY, 0.01);
  let bmp = "";
  for (let py = 0; py < H; py++) {
    const y = g.minY + ((py + 0.5) / H) * gh;
    const xs = [];
    for (const sp of g.subpaths) {
      const pts = sp.pts;
      for (let k = 0; k < pts.length; k++) {
        const [x1, y1] = pts[k];
        const [x2, y2] = pts[(k + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
    }
    xs.sort((a, b) => a - b);
    const row = new Uint8Array(W);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xStart = Math.max(0, Math.floor(((xs[k] - g.minX) / gw) * W));
      const xEnd = Math.min(W - 1, Math.floor(((xs[k + 1] - g.minX) / gw) * W));
      for (let px = xStart; px <= xEnd; px++) row[px] = 1;
    }
    for (let px = 0; px < W; px++) bmp += row[px] ? "#" : ".";
  }
  return { bmp, aspect: gw / gh, w: gw, h: gh };
}

function decodeLine(groups) {
  let out = "";
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (i > 0 && g.minX - groups[i - 1].maxX > 2.2) out += " ";
    const r = rasterize(g);
    let best = null;
    let bestDiff = 999;
    for (const t of templates) {
      if (Math.abs(t.aspect - r.aspect) > 0.3) continue;
      let diff = 0;
      for (let j = 0; j < 256; j++) if (t.bmp[j] !== r.bmp[j]) diff++;
      if (diff < bestDiff) {
        bestDiff = diff;
        best = t;
      }
    }
    let ch = best && bestDiff <= 38 ? best.char : "?";
    if (ch === "o" && r.h > 7.2) ch = "0";
    out += ch;
  }
  return out.replace(/lk/g, "k").trim();
}

function normalizeName(raw) {
  return raw
    .replace(/\s*\++$/, "")
    .replace(/\s+-\s*/g, "-")
    .replace(/\s+/g, "")
    .replace(/^-+|-+$/g, "");
}

// Collect labels, headers, and icon paths
const cardHeaders = new Map();
const labels = [];
const iconElements = [];

for (const line of lines) {
  if (!line.startsWith("<path ")) continue;
  const dm = line.match(/\bd="([^"]+)"/);
  if (!dm) continue;
  const subpaths = parseSubpaths(dm[1]);
  if (subpaths.length === 0) continue;
  const bb = getBBox(subpaths);
  const cx = (bb.minX + bb.maxX) / 2;
  const cy = (bb.minY + bb.maxY) / 2;
  const card = cards.find((c) => cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h);
  if (!card) continue;

  if (line.includes('fill="#12161E"') && bb.minY < card.y + 120) {
    cardHeaders.set(card.idx, decodeLine(groupGlyphs(subpaths)));
  } else if (line.includes('fill="#5B616B"') && bb.minY >= card.y + 120) {
    const relX = cx - card.x - 92 - 12;
    const col = Math.round(relX / 112);
    const relY = bb.minY - card.y - 144 - 47;
    const row = Math.round(relY / 96);
    if (
      col >= 0 &&
      col < 12 &&
      row >= 0 &&
      Math.abs(relX - col * 112) < 40 &&
      Math.abs(relY - row * 96) < 20
    ) {
      const textLines = splitTextLines(subpaths);
      const rawText = textLines.map((sps) => decodeLine(groupGlyphs(sps))).join("");
      labels.push({ cardIdx: card.idx, row, col, rawText, id: normalizeName(rawText) });
    }
  } else if (
    line.includes('stroke="#12161E"') ||
    (line.includes('fill="#12161E"') && bb.minY >= card.y + 120)
  ) {
    const col = Math.round((cx - card.x - 92 - 12) / 112);
    const row = Math.round((cy - card.y - 140 - 12) / 96);
    const isFill = line.includes('fill="#12161E"');
    iconElements.push({ cardIdx: card.idx, row, col, d: dm[1], isFill });
  }
}

const cellMap = new Map();
for (const l of labels) {
  cellMap.set(`${l.cardIdx}:${l.row}:${l.col}`, { ...l, elements: [] });
}
for (const el of iconElements) {
  const cell = cellMap.get(`${el.cardIdx}:${el.row}:${el.col}`);
  if (cell) cell.elements.push(el);
}

const CATEGORIES = [
  { id: "coding", name: "Coding" },
  { id: "arrows", name: "Arrows" },
  { id: "social-communication", name: "Social & Communication" },
  { id: "navigation", name: "Navigation" },
  { id: "files", name: "Files" },
  { id: "media", name: "Media" },
  { id: "security", name: "Security" },
  { id: "actions-settings", name: "Actions & Settings" },
  { id: "people-accounts", name: "People & Accounts" },
  { id: "alerts-status", name: "Alerts & Status" },
  { id: "time-calendar", name: "Time & Calendar" },
  { id: "charts-analytics", name: "Charts & Analytics" },
  { id: "finance", name: "Finance" },
  { id: "shopping-commerce", name: "Shopping & Commerce" },
  { id: "connectivity", name: "Connectivity" },
  { id: "devices", name: "Devices" },
  { id: "layout", name: "Layout" },
  { id: "design", name: "Design" },
  { id: "cursors", name: "Cursors" },
  { id: "typography", name: "Typography" },
  { id: "math", name: "Math" },
  { id: "shapes", name: "Shapes" },
  { id: "accessibility", name: "Accessibility" },
  { id: "education-learning", name: "Education & Learning" },
  { id: "science", name: "Science" },
  { id: "health-medical", name: "Health & Medical" },
  { id: "buildings", name: "Buildings" },
  { id: "home", name: "Home" },
  { id: "tools", name: "Tools" },
  { id: "transportation", name: "Transportation" },
  { id: "travel", name: "Travel" },
  { id: "food-drink", name: "Food & Drink" },
  { id: "animals", name: "Animals" },
  { id: "nature-sustainability", name: "Nature & Sustainability" },
  { id: "weather-seasons", name: "Weather & Seasons" },
  { id: "sports", name: "Sports" },
  { id: "gaming", name: "Gaming" },
  { id: "emoji", name: "Emoji" },
];

function fmtNum(n) {
  const r = Math.round(n * 1000) / 1000;
  return Number.isInteger(r) ? String(r) : String(r);
}

function translatePathD(d, dx, dy) {
  const tokens = d.match(/[a-zA-Z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g) || [];
  const out = [];
  let cmd = "";
  let i = 0;
  let firstMove = true;
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      out.push(cmd);
      if (cmd === "Z" || cmd === "z") continue;
    }
    if (cmd === "M" || cmd === "L" || cmd === "T") {
      out.push(fmtNum(Number(tokens[i++]) + dx), fmtNum(Number(tokens[i++]) + dy));
      firstMove = false;
      if (cmd === "M") cmd = "L";
    } else if (cmd === "m" || cmd === "l" || cmd === "t") {
      if (cmd === "m" && firstMove) {
        out.push(fmtNum(Number(tokens[i++]) + dx), fmtNum(Number(tokens[i++]) + dy));
        firstMove = false;
        cmd = "l";
      } else {
        out.push(tokens[i++], tokens[i++]);
      }
    } else if (cmd === "H") {
      out.push(fmtNum(Number(tokens[i++]) + dx));
    } else if (cmd === "h") {
      out.push(tokens[i++]);
    } else if (cmd === "V") {
      out.push(fmtNum(Number(tokens[i++]) + dy));
    } else if (cmd === "v") {
      out.push(tokens[i++]);
    } else if (cmd === "C") {
      for (let p = 0; p < 3; p++) {
        out.push(fmtNum(Number(tokens[i++]) + dx), fmtNum(Number(tokens[i++]) + dy));
      }
    } else if (cmd === "c") {
      for (let p = 0; p < 6; p++) out.push(tokens[i++]);
    } else if (cmd === "S" || cmd === "Q") {
      for (let p = 0; p < 2; p++) {
        out.push(fmtNum(Number(tokens[i++]) + dx), fmtNum(Number(tokens[i++]) + dy));
      }
    } else if (cmd === "s" || cmd === "q") {
      for (let p = 0; p < 4; p++) out.push(tokens[i++]);
    } else if (cmd === "A") {
      for (let p = 0; p < 5; p++) out.push(tokens[i++]);
      out.push(fmtNum(Number(tokens[i++]) + dx), fmtNum(Number(tokens[i++]) + dy));
    } else if (cmd === "a") {
      for (let p = 0; p < 7; p++) out.push(tokens[i++]);
    } else {
      out.push(tokens[i++]);
    }
  }
  return out
    .join(" ")
    .replace(/ ([a-zA-Z])/g, "$1")
    .replace(/([a-zA-Z]) /g, "$1");
}

function toDisplayName(id) {
  return id
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

const validIcons = [...cellMap.values()]
  .filter((c) => c.elements.length > 0)
  .sort((a, b) => a.id.localeCompare(b.id));

const bad = validIcons.filter((c) => /[^a-z0-9-]/.test(c.id));
if (bad.length > 0) {
  console.error("Invalid icon IDs found:", bad);
  process.exit(1);
}

const outIconsDir = path.resolve("icons/outline");
const outMetaDir = path.resolve("metadata");
fs.mkdirSync(outIconsDir, { recursive: true });
fs.mkdirSync(outMetaDir, { recursive: true });

const iconRecords = [];
const tagSet = new Map();
const categoryCounts = new Map();

for (const icon of validIcons) {
  const card = cards[icon.cardIdx];
  const cat = CATEGORIES[icon.cardIdx];
  if (!cat) {
    console.error(`Missing category mapping for card ${icon.cardIdx}`);
    process.exit(1);
  }
  const boxX = card.x + 92 + icon.col * 112;
  const boxY = card.y + 140 + icon.row * 96;

  const pathEls = icon.elements.map((el) => {
    const localD = translatePathD(el.d, -boxX, -boxY);
    if (el.isFill) {
      return `  <path d="${localD}" fill="currentColor" stroke="none"/>`;
    }
    return `  <path d="${localD}"/>`;
  });

  const svgContent = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter">`,
    ...pathEls,
    "</svg>",
    "",
  ].join("\n");

  fs.writeFileSync(path.join(outIconsDir, `${icon.id}.svg`), svgContent, "utf8");

  const words = icon.id.split("-").filter((w) => w.length > 1);
  const tags = [...new Set([cat.id, ...words])];
  for (const t of tags) {
    tagSet.set(t, (tagSet.get(t) || 0) + 1);
  }
  categoryCounts.set(cat.id, (categoryCounts.get(cat.id) || 0) + 1);

  iconRecords.push({
    id: icon.id,
    name: toDisplayName(icon.id),
    category: cat.id,
    tags,
    style: "outline",
    file: `outline/${icon.id}.svg`,
    viewBox: "0 0 24 24",
    aliases: [],
  });
}

const categoriesMeta = CATEGORIES.map((c) => ({
  id: c.id,
  name: c.name,
  count: categoryCounts.get(c.id) || 0,
}));

const tagsMeta = [...tagSet.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([tag, count]) => ({ tag, count }));

// Stable PUA codepoints starting at 0xE001
const codepointsPath = path.join(outMetaDir, "codepoints.json");
const existingCodepoints = fs.existsSync(codepointsPath)
  ? JSON.parse(fs.readFileSync(codepointsPath, "utf8"))
  : {};
const usedCps = new Set(Object.values(existingCodepoints));
let nextCp = 0xe001;
const codepoints = { ...existingCodepoints };
for (const rec of iconRecords) {
  if (!codepoints[rec.id]) {
    while (usedCps.has(nextCp)) nextCp++;
    codepoints[rec.id] = nextCp;
    usedCps.add(nextCp);
    nextCp++;
  }
}

fs.writeFileSync(
  path.join(outMetaDir, "icons.json"),
  `${JSON.stringify(iconRecords, null, 2)}\n`,
  "utf8",
);
fs.writeFileSync(
  path.join(outMetaDir, "categories.json"),
  `${JSON.stringify(categoriesMeta, null, 2)}\n`,
  "utf8",
);
fs.writeFileSync(
  path.join(outMetaDir, "tags.json"),
  `${JSON.stringify(tagsMeta, null, 2)}\n`,
  "utf8",
);
fs.writeFileSync(codepointsPath, `${JSON.stringify(codepoints, null, 2)}\n`, "utf8");

console.log(`Wrote ${iconRecords.length} SVGs to icons/outline/`);
console.log(
  `Wrote metadata/icons.json, categories.json (${categoriesMeta.length}), tags.json (${tagsMeta.length}), codepoints.json (${Object.keys(codepoints).length})`,
);
