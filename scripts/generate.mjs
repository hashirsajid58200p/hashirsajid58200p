#!/usr/bin/env node
/**
 * Clean Editorial GitHub Profile Generator for Hashir Sajid (@hashirsajid58200p) — v5
 * - Zero external dependencies (Node.js >= 18)
 * - Pure Portfolio Palette: Dark (#0a0a0b / #101012) & Light (#fafaf9 / #ffffff) + Signature Orange (#e86a33)
 * - Keeps v3's ultra-clean zero-slop restraint while making every structural & visual element unmistakably Hashir's:
 *   1. Hero with <HS/> header + 5px Bayer-dithered Orange Orbital Eclipse banner + roaming Orbit Buddy + 3-row architectural ledger
 *   2. Stacked full-width `projects` (2x2) and `experience & open source` (2x2) clean card blocks (all 8 real logos)
 *   3. Asymmetric footer: wide orange portfolio anchor + 5 sleek mono links
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "profile.config.json");
const DATA_DIR = path.join(ROOT, "data");
const STATS_PATH = path.join(DATA_DIR, "stats.json");
const ASSETS_DIR = path.join(ROOT, "assets");
const OUT_DIR = path.join(ASSETS_DIR, "generated");
const README_PATH = path.join(ROOT, "README.md");

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

const THEMES = {
  dark: {
    name: "dark",
    bg: "#0a0a0b",
    card: "#101012",
    bannerBg: "#070708",
    iconBg: "#17171a",
    border: "#232327",
    hairline: "#1d1d21",
    fg: "#f4f4f5",
    fgSoft: "#d4d4d8",
    muted: "#94949c",
    dim: "#686870",
    accent: "#e86a33",
    accentFg: "#ffffff",
    // Bayer eclipse shades (shadow -> blazing rim)
    eclipse: ["#1b0c06", "#3d1709", "#72290e", "#b54216", "#e86a33", "#ff9d70", "#ffd6c2"],
    coreColor: "#070708",
  },
  light: {
    name: "light",
    bg: "#fafaf9",
    card: "#ffffff",
    bannerBg: "#f6f3ef",
    iconBg: "#f2f1ed",
    border: "#e2e1dc",
    hairline: "#e8e7e2",
    fg: "#111113",
    fgSoft: "#27272a",
    muted: "#52525b",
    dim: "#6e6e77",
    accent: "#e86a33",
    accentFg: "#ffffff",
    // Warm risograph terracotta/apricot Bayer shades
    eclipse: ["#f6eae2", "#f4d2bf", "#f1af8d", "#ed8b5c", "#e86a33", "#c94c1a", "#8f2f0a"],
    coreColor: "#faf7f4",
  },
};

const FONT_SANS =
  "'Bricolage Grotesque', 'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Monaco, Consolas, monospace";

let uidCounter = 0;
function nextUid() {
  return `u${++uidCounter}`;
}

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmtCompact(n) {
  const num = Number(n || 0);
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(num);
}

function fmtNum(n) {
  return new Intl.NumberFormat("en-US").format(Number(n || 0));
}

function shortHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 10);
}

function pngDataUri(relPath) {
  const full = path.join(ASSETS_DIR, relPath);
  return `data:image/png;base64,${fs.readFileSync(full).toString("base64")}`;
}

function inlineSvg(relPath, x, y, w, h, { color = null } = {}) {
  const full = path.join(ASSETS_DIR, relPath);
  const raw = fs.readFileSync(full, "utf8");
  const vbMatch = raw.match(/viewBox="([^"]+)"/i);
  const viewBox = vbMatch ? vbMatch[1] : "0 0 24 24";

  let inner = raw
    .replace(/^[\s\S]*?<svg[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "")
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<metadata>[\s\S]*?<\/metadata>/gi, "")
    .trim();

  const uid = nextUid();
  const ids = [...inner.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  for (const oldId of new Set(ids)) {
    const newId = `${uid}_${oldId}`;
    inner = inner
      .replaceAll(`id="${oldId}"`, `id="${newId}"`)
      .replaceAll(`url(#${oldId})`, `url(#${newId})`)
      .replaceAll(`href="#${oldId}"`, `href="#${newId}"`);
  }
  if (color) inner = inner.replaceAll("currentColor", color);
  const rootTagMatch = raw.match(/<svg[^>]*>/i);
  const rootHasFillNone = rootTagMatch ? /fill="none"/i.test(rootTagMatch[0]) : false;
  const rootHasCurrentColor = rootTagMatch ? /fill="currentColor"/i.test(rootTagMatch[0]) : false;
  const fillAttr = rootHasFillNone ? "none" : rootHasCurrentColor && color ? color : "#000000";
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}" fill="${fillAttr}">${inner}</svg>`;
}

function loadCachedStats() {
  if (fs.existsSync(STATS_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(STATS_PATH, "utf8"));
    } catch {
      // ignore corrupted cache
    }
  }
  return {
    contributions: 3557,
    totalStars: 130,
    npmDownloads: 5071,
    grubDownloads: 5515,
    updatedAt: new Date().toISOString(),
  };
}

async function fetchLiveStats() {
  const cached = loadCachedStats();
  if (process.argv.includes("--offline")) return cached;
  const next = { ...cached };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

  if (token) {
    try {
      const query = `
        query($login: String!) {
          user(login: $login) {
            repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
              nodes { stargazerCount }
            }
            contributionsCollection {
              contributionCalendar { totalContributions }
            }
          }
        }
      `;
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "hashirsajid58200p-profile-generator",
        },
        body: JSON.stringify({ query, variables: { login: config.username } }),
      });
      if (res.ok) {
        const json = await res.json();
        const user = json?.data?.user;
        if (user) {
          const repos = user.repositories?.nodes || [];
          const totalStars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
          const contributions = user.contributionsCollection?.contributionCalendar?.totalContributions;
          if (typeof contributions === "number" && contributions > 0) next.contributions = contributions;
          if (totalStars > 0) next.totalStars = totalStars;
        }
      }
    } catch (err) {
      console.warn(`[github] GraphQL failed (${err.message}), using cached`);
    }
  }

  if (config.npmPackage) {
    try {
      const res = await fetch(
        `https://api.npmjs.org/downloads/point/last-year/${encodeURIComponent(config.npmPackage)}`,
        { headers: { "User-Agent": "hashirsajid58200p-profile-generator" } }
      );
      if (res.ok) {
        const j = await res.json();
        if (typeof j.downloads === "number" && j.downloads >= 0) next.npmDownloads = j.downloads;
      }
    } catch (err) {
      console.warn(`[npm] fetch failed (${err.message}), using cached`);
    }
  }

  if (config.grubDownloadsUrl) {
    try {
      const res = await fetch(config.grubDownloadsUrl, {
        headers: { "User-Agent": "hashirsajid58200p-profile-generator" },
      });
      if (res.ok) {
        const j = await res.json();
        const parsed = parseInt(String(j.message || "").replace(/[^\d]/g, ""), 10);
        if (!Number.isNaN(parsed) && parsed > 0) next.grubDownloads = parsed;
      }
    } catch (err) {
      console.warn(`[grub] fetch failed (${err.message}), using cached`);
    }
  }

  next.updatedAt = new Date().toISOString();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATS_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return next;
}

/**
 * Full-width edge-to-edge 5px Bayer 4x4 Pixel-Dithered Orange Solar Eclipse + Orbital Horizon
 * Unmistakably Hashir's Orbit & Eclipse visual language — zero resemblance to a diagonal ribbon
 */
function buildPixelEclipseBanner(t, ox, oy, w, h) {
  const cell = 5;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const bucketsBase = t.eclipse.map(() => []);
  const bucketsPulse = t.eclipse.map(() => []);

  // Eclipse center in pixel space (centered-right rising over the horizon)
  const cx = w * 0.50;
  const cy = h * 0.56;
  const ringR = 54;

  // Deterministic quiet starfield seeds
  const isStar = (c, r) => {
    const hash = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
    return hash - Math.floor(hash) > 0.986;
  };

  for (let r = 0; r < rows; r++) {
    const py = (r + 0.5) * cell;
    for (let c = 0; c < cols; c++) {
      const px = (c + 0.5) * cell;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);

      // 1. Blazing circular eclipse corona ring (razor-crisp inner shadow edge, soft outer bloom)
      let corona = 0;
      if (dist >= ringR - 2) {
        const outerDist = dist - ringR;
        corona = Math.exp(-outerDist / 19) * 0.92 + Math.exp(-(outerDist * outerDist) / 28) * 0.62;
      } else {
        // Inner dark planetary disc with tiny edge bleed only right on the rim
        const innerDist = ringR - dist;
        corona = Math.exp(-(innerDist * innerDist) / 6.5) * 0.36;
      }

      // 2. Sweeping horizontal equatorial orbital flare cutting edge-to-edge across the eclipse
      const eqY = cy + Math.sin((px / w - 0.5) * Math.PI * 1.1) * 6;
      const eqDist = Math.abs(py - eqY);
      const horizReach = Math.exp(-Math.abs(dx) / 275);
      const flareWidth = 4.2 + horizReach * 11;
      let flare = Math.exp(-(eqDist * eqDist) / (flareWidth * flareWidth)) * (0.28 + horizReach * 0.88);

      // Let the dark eclipse disc slightly occlude the center of the flare while keeping the blazing rim intact
      if (dist < ringR - 3) {
        flare *= 0.14;
      }

      // 3. Subtle secondary tilted orbital arc (thin delicate ring sweep)
      const tiltX = dx * 0.98 + dy * 0.19;
      const tiltY = -dx * 0.19 + dy * 0.98;
      const ellipDist = Math.abs(Math.hypot(tiltX / 2.9, tiltY / 0.42) - 96);
      let orbitArc = Math.exp(-(ellipDist * ellipDist) / 42) * 0.52;
      if (dist < ringR - 3 && py < cy) orbitArc *= 0.08; // passes behind top of planet, in front of bottom!

      // 4. Subtle quiet background stars in outer dark space
      const starBoost = dist > ringR + 28 && eqDist > 26 && isStar(c, r) ? 0.34 : 0;

      const intensity = Math.min(1, Math.max(0, corona + flare + orbitArc + starBoost));
      if (intensity < 0.055) continue;

      const levels = t.eclipse.length;
      const scaled = intensity * (levels - 1);
      const lo = Math.floor(scaled);
      const frac = scaled - lo;
      const threshold = (bayer[r & 3][c & 3] + 0.5) / 16;
      const idx = Math.min(levels - 1, lo + (frac > threshold ? 1 : 0));

      const x = ox + c * cell;
      const y = oy + r * cell;
      const cmd = `M${x} ${y}h${cell}v${cell}h-${cell}z`;

      if (idx >= levels - 2) {
        bucketsPulse[idx].push(cmd);
      } else {
        bucketsBase[idx].push(cmd);
      }
    }
  }

  const basePaths = bucketsBase
    .map((cmds, i) => (cmds.length ? `<path d="${cmds.join("")}" fill="${t.eclipse[i]}"/>` : ""))
    .filter(Boolean)
    .join("\n    ");

  const pulsePaths = bucketsPulse
    .map((cmds, i) => (cmds.length ? `<path d="${cmds.join("")}" fill="${t.eclipse[i]}"/>` : ""))
    .filter(Boolean)
    .join("\n    ");

  return `
  <g shape-rendering="crispEdges">
    ${basePaths}
  </g>
  <g class="eclipse-pulse" shape-rendering="crispEdges">
    ${pulsePaths}
  </g>`;
}

/**
 * Builds Orbit Buddy with 2D multi-waypoint roaming (up/down/left/right across the Hero card),
 * direction-aware sprite animation (run-left / run-right / wave), and timed speech bubbles on stops.
 * Uses pure SVG SMIL (<animateTransform> + <animate>) for 100% GitHub <img> compatibility.
 */
function buildOrbitRoamer(t, totalDownloads, orbitStripUri) {
  const spr = 54;
  const half = spr / 2;
  const sheetW = spr * 12;
  const DUR = 36; // seconds for full 6-stop exploration loop

  // 6 organic 2D waypoints (center x, y inside 860x404 hero) with safe speech-bubble offsets
  const stops = [
    { x: 754, y: 162, say: "hey, i'm orbit", bxOffset: -18 },
    { x: 616, y: 108, say: "shipping daily", bxOffset: 0 },
    { x: 214, y: 112, say: "check projects ↓", bxOffset: 0 },
    { x: 102, y: 164, say: "open to build", bxOffset: 24 },
    { x: 424, y: 344, say: "say hi on discord", bxOffset: -6 },
    { x: 678, y: 298, say: `${fmtCompact(totalDownloads)}+ downloads`, bxOffset: 0 },
  ];

  // Build synchronized timeline: each segment = [pause at stop i] + [travel i -> i+1]
  // Pause = 3.2s, Travel = 2.8s => 6.0s per leg * 6 legs = 36.0s total
  const pauseDur = 3.2;
  const legDur = DUR / stops.length; // 6.0s

  const posValues = [];
  const posKeyTimes = [];
  const spriteXValues = [];
  const spriteKeyTimes = [];
  const bubbles = [];

  const pushSprite = (timeSec, frameIdx) => {
    const kt = Math.min(1, Math.max(0, timeSec / DUR));
    spriteKeyTimes.push(kt.toFixed(5));
    spriteXValues.push(String(-frameIdx * spr));
  };

  for (let i = 0; i < stops.length; i++) {
    const cur = stops[i];
    const next = stops[(i + 1) % stops.length];
    const tStart = i * legDur;
    const tPauseEnd = tStart + pauseDur;
    const tLegEnd = tStart + legDur;

    // Position holds steady during stop, then glides linearly to next waypoint
    posValues.push(`${cur.x - half} ${cur.y - half}`);
    posKeyTimes.push((tStart / DUR).toFixed(5));
    posValues.push(`${cur.x - half} ${cur.y - half}`);
    posKeyTimes.push((tPauseEnd / DUR).toFixed(5));

    // Wave frames (0 -> 1 -> 2 -> 3 -> 2 -> 1 -> 0) while stopped
    const waveFrames = [0, 1, 2, 3, 2, 1, 2, 3, 1, 0];
    const waveStep = pauseDur / waveFrames.length;
    waveFrames.forEach((f, idx) => pushSprite(tStart + idx * waveStep, f));

    // Run frames (4..7 = left, 8..11 = right) while gliding to next waypoint
    const movingRight = next.x >= cur.x;
    const runSeq = movingRight ? [8, 9, 10, 11, 8, 9, 10, 11] : [4, 5, 6, 7, 4, 5, 6, 7];
    const travelDur = tLegEnd - tPauseEnd;
    const runStep = travelDur / runSeq.length;
    runSeq.forEach((f, idx) => pushSprite(tPauseEnd + idx * runStep, f));

    // Speech bubble visible ONLY while stopped at this waypoint
    const bStart = ((tStart + 0.25) / DUR).toFixed(5);
    const bEnd = ((tPauseEnd - 0.15) / DUR).toFixed(5);
    const bw = Math.max(92, Math.round(cur.say.length * 6.8 + 22));
    const bh = 23;
    const bx = Math.round(half - bw / 2 + cur.bxOffset);
    const by = -bh - 7;
    const tailX = half;

    // Static snapshot (t=0) keeps first bubble cleanly visible when rendered without SMIL
    const initialVis = i === 0 ? "visible" : "hidden";
    const visValues = i === 0 ? "visible;hidden;hidden" : "hidden;visible;hidden;hidden";
    const visKeys = i === 0 ? `0;${bEnd};1` : `0;${bStart};${bEnd};1`;

    bubbles.push(`
      <g visibility="${initialVis}">
        <animate attributeName="visibility" values="${visValues}" keyTimes="${visKeys}" calcMode="discrete" dur="${DUR}s" repeatCount="indefinite"/>
        <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${t.card}" stroke="${t.accent}" stroke-width="1"/>
        <path d="M${tailX - 4} ${by + bh} L${tailX} ${by + bh + 4.5} L${tailX + 4} ${by + bh}" fill="${t.card}" stroke="${t.accent}" stroke-width="1" stroke-linejoin="round"/>
        <line x1="${tailX - 3.5}" y1="${by + bh}" x2="${tailX + 3.5}" y2="${by + bh}" stroke="${t.card}" stroke-width="1.4"/>
        <text x="${bx + bw / 2}" y="${by + 15}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="500" fill="${t.fg}">${esc(cur.say)}</text>
      </g>`);
  }

  // Close seamless loop at t = 1
  const first = stops[0];
  posValues.push(`${first.x - half} ${first.y - half}`);
  posKeyTimes.push("1");
  pushSprite(DUR, 0);

  return `
    <g class="orbit-roamer" transform="translate(${first.x - half} ${first.y - half})">
      <animateTransform attributeName="transform" type="translate" values="${posValues.join(";")}" keyTimes="${posKeyTimes.join(";")}" dur="${DUR}s" repeatCount="indefinite" calcMode="linear"/>
      <ellipse cx="${half}" cy="${spr - 2}" rx="13" ry="3" fill="#000000" opacity="${t.name === "dark" ? "0.45" : "0.16"}"/>
      <g class="orbit-bob">
        <svg x="0" y="0" width="${spr}" height="${spr}" viewBox="0 0 ${spr} ${spr}" overflow="hidden">
          <image href="${orbitStripUri}" x="0" y="0" width="${sheetW}" height="${spr}" preserveAspectRatio="none">
            <animate attributeName="x" values="${spriteXValues.join(";")}" keyTimes="${spriteKeyTimes.join(";")}" dur="${DUR}s" calcMode="discrete" repeatCount="indefinite"/>
          </image>
        </svg>
      </g>
      ${bubbles.join("")}
    </g>`;
}

/**
 * 1. Architectural Hero Card (860 x 404)
 * - Clean 42px top bar: <HS/> mark on left, quiet cycling status on right
 * - Edge-to-edge 5px Bayer-dithered Orange Solar Eclipse & Orbital Horizon
 * - 2D wandering Orbit Buddy with SMIL speech bubbles across the Hero card
 * - Bottom split: Hashir Sajid + calm bio on left | Clean 3-row architectural hairline ledger on right
 */
function renderHeroSvg(t, stats) {
  const W = 860;
  const H = 404;
  const topBarH = 42;
  const bannerY = topBarH;
  const bannerH = 158;
  const bodyY = bannerY + bannerH; // 200
  const bodyH = H - bodyY;         // 204
  const splitX = 486;

  const orbitStripUri = pngDataUri("orbit/orbit-strip.png");
  const totalDownloads = (stats.npmDownloads || 0) + (stats.grubDownloads || 0);
  const eclipseMarkup = buildPixelEclipseBanner(t, 0, bannerY, W, bannerH);
  const orbitMarkup = buildOrbitRoamer(t, totalDownloads, orbitStripUri);

  // 3 clean horizontal ledger rows on the right
  const rowH = bodyH / 3; // 68px each
  const ledgerRows = [
    { label: "contributions", sub: "last 12 months", value: fmtNum(stats.contributions), accent: true },
    { label: "oss & npm", sub: "total downloads", value: fmtCompact(totalDownloads), accent: false },
    { label: "github stars", sub: "3+ yrs shipping", value: `${stats.totalStars}+`, accent: false },
  ];

  const ledgerMarkup = ledgerRows
    .map((row, i) => {
      const ry = Math.round(bodyY + i * rowH);
      const line =
        i > 0
          ? `<line x1="${splitX}" y1="${ry}" x2="${W}" y2="${ry}" stroke="${t.hairline}" stroke-width="1"/>`
          : "";
      return `
    ${line}
    <text x="${splitX + 26}" y="${ry + 31}" font-family="${FONT_MONO}" font-size="10.5" font-weight="500" letter-spacing="0.8" fill="${t.fgSoft}">${esc(row.label.toUpperCase())}</text>
    <text x="${splitX + 26}" y="${ry + 49}" font-family="${FONT_SANS}" font-size="11.5" font-weight="400" fill="${t.dim}">${esc(row.sub)}</text>
    <text x="${W - 26}" y="${ry + 42}" text-anchor="end" font-family="${FONT_SANS}" font-size="25" font-weight="700" letter-spacing="-0.6" fill="${row.accent ? t.accent : t.fg}">${esc(row.value)}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <defs>
    <clipPath id="hero-clip">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14"/>
    </clipPath>
    <clipPath id="banner-clip">
      <rect x="0" y="${bannerY}" width="${W}" height="${bannerH}"/>
    </clipPath>
    <style>
      .eclipse-pulse {
        animation: coronaBreath 5.2s ease-in-out infinite;
      }
      @keyframes coronaBreath {
        0%, 100% { opacity: 0.80; }
        50%      { opacity: 1; }
      }

      .status-1 { animation: st1 9s steps(1, end) infinite; }
      .status-2 { animation: st2 9s steps(1, end) infinite; }
      .status-3 { animation: st3 9s steps(1, end) infinite; }
      @keyframes st1 { 0%, 33.2% { opacity: 1; } 33.3%, 100% { opacity: 0; } }
      @keyframes st2 { 0%, 33.2% { opacity: 0; } 33.3%, 66.5% { opacity: 1; } 66.6%, 100% { opacity: 0; } }
      @keyframes st3 { 0%, 66.5% { opacity: 0; } 66.6%, 99.9% { opacity: 1; } 100% { opacity: 0; } }

      .orbit-bob {
        animation: orbitFloat 2.6s ease-in-out infinite;
      }
      @keyframes orbitFloat {
        0%, 100% { transform: translateY(0px); }
        50%      { transform: translateY(-4px); }
      }
    </style>
  </defs>

  <g clip-path="url(#hero-clip)">
    <!-- Base Surface -->
    <rect x="0" y="0" width="${W}" height="${H}" fill="${t.card}"/>

    <!-- Top Header Strip -->
    <text x="24" y="26" font-family="${FONT_MONO}" font-size="14" font-weight="700" letter-spacing="-0.3" fill="${t.fg}">&lt;HS<tspan fill="${t.accent}">/&gt;</tspan></text>

    <!-- Quiet Right Status (crisp >_ prompt icon matching portfolio hero + cycling verb) -->
    <g transform="translate(740, 16)">
      <path d="M0.5 1 L4.8 5.2 L0.5 9.4 M6.2 9.4 H11.2" fill="none" stroke="${t.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g font-family="${FONT_MONO}" font-size="11.5" font-weight="500" letter-spacing="1.4" fill="${t.fgSoft}">
      <text class="status-1" x="760" y="25.5">BUILDING</text>
      <text class="status-2" x="760" y="25.5">SHIPPING</text>
      <text class="status-3" x="760" y="25.5">CRAFTING</text>
    </g>

    <!-- Hairline Above Eclipse Banner -->
    <line x1="0" y1="${bannerY}" x2="${W}" y2="${bannerY}" stroke="${t.hairline}" stroke-width="1"/>

    <!-- Edge-to-Edge Bayer Pixel-Dithered Solar Eclipse & Orbital Horizon -->
    <rect x="0" y="${bannerY}" width="${W}" height="${bannerH}" fill="${t.bannerBg}"/>
    <g clip-path="url(#banner-clip)">
      ${eclipseMarkup}
    </g>

    <!-- Hairline Below Banner -->
    <line x1="0" y1="${bodyY}" x2="${W}" y2="${bodyY}" stroke="${t.hairline}" stroke-width="1"/>

    <!-- Left Identity Column -->
    <text x="28" y="${bodyY + 62}" font-family="${FONT_SANS}" font-size="44" font-weight="700" letter-spacing="-1.6" fill="${t.fg}">Hashir <tspan fill="${t.accent}">Sajid</tspan></text>
    <text x="28" y="${bodyY + 96}" font-family="${FONT_SANS}" font-size="14.5" font-weight="400" fill="${t.muted}">I build full-stack web apps, voice AI pipelines,</text>
    <text x="28" y="${bodyY + 118}" font-family="${FONT_SANS}" font-size="14.5" font-weight="400" fill="${t.muted}">mobile tools, and open-source software.</text>

    <text x="28" y="${bodyY + 168}" font-family="${FONT_MONO}" font-size="11.5" font-weight="400" fill="${t.dim}">full-stack &amp; ai engineer</text>

    <!-- Vertical Hairline Divider -->
    <line x1="${splitX}" y1="${bodyY}" x2="${splitX}" y2="${H}" stroke="${t.hairline}" stroke-width="1"/>

    <!-- Right 3-Row Architectural Metric Ledger -->
    ${ledgerMarkup}

    <!-- 2D Roaming Orbit Buddy + Timed Speech Bubbles (glides freely across the entire hero) -->
    ${orbitMarkup}
  </g>

  <!-- Crisp Outer Border -->
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" stroke="${t.border}" stroke-width="1" fill="none"/>
</svg>
`;
}

/**
 * 2. Full-Width Clean Section Header Bar (860 x 42) — Zero dots, zero filler buzzwords
 */
function renderSectionBarSvg(t, title, rightHint = "") {
  const W = 860;
  const H = 42;
  const hintMarkup = rightHint
    ? `<text x="${W - 36}" y="25" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-weight="400" fill="${t.dim}">${esc(rightHint)}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
  <text x="18" y="25.5" font-family="${FONT_SANS}" font-size="13.5" font-weight="600" letter-spacing="-0.1" fill="${t.fg}">${esc(title)}</text>
  ${hintMarkup}
  <path d="M${W - 26} 25 L${W - 18} 17 M${W - 23.6} 17 H${W - 18} V22.6" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
}

/**
 * 3. Ultra-Clean Card (430 x 84) — Real Icon + Title + 1 crisp sentence + Orange arrow (Zero pill clutter)
 */
function renderCardSvg(t, item) {
  const W = 430;
  const H = 84;
  const logoPath = t.name === "light" && item.logoLight ? item.logoLight : item.logo;
  const inner = logoPath.endsWith(".svg")
    ? inlineSvg(logoPath, 24, 29, 26, 26, { color: t.fg })
    : `<image href="${pngDataUri(logoPath)}" x="${item.logoWide ? 21 : 24}" y="29" width="${item.logoWide ? 32 : 26}" height="26" preserveAspectRatio="xMidYMid meet"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
  <rect x="16" y="21" width="42" height="42" rx="10" fill="${t.iconBg}" stroke="${t.border}" stroke-width="1"/>
  ${inner}
  <text x="72" y="38" font-family="${FONT_SANS}" font-size="15.5" font-weight="600" letter-spacing="-0.2" fill="${t.fg}">${esc(item.name)}</text>
  <text x="72" y="58" font-family="${FONT_SANS}" font-size="12.5" font-weight="400" fill="${t.muted}">${esc(item.desc)}</text>
  <path d="M402 35 L410 27 M404.4 27 H410 V32.6" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
}

/**
 * 4. Clean Single-Row Mono Link Tile (6 balanced tiles summing to 860px)
 */
function renderFooterTileSvg(t, link, width) {
  const W = width;
  const H = 46;
  const isPrimary = Boolean(link.primary);
  const bg = isPrimary ? t.accent : t.card;
  const border = isPrimary ? t.accent : t.border;
  const fg = isPrimary ? t.accentFg : t.fg;
  const arrow = isPrimary ? t.accentFg : t.accent;
  const label = link.label.toUpperCase();
  const textX = Math.round(W / 2 - 7);
  const arrowX = Math.round(textX + label.length * 4.2 + 12);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="${bg}" stroke="${border}" stroke-width="1"/>
  <text x="${textX}" y="27.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="${isPrimary ? "700" : "500"}" letter-spacing="1.1" fill="${fg}">${esc(label)}</text>
  <path d="M${arrowX} 26.5 L${arrowX + 6.5} 20 M${arrowX + 1.8} 20 H${arrowX + 6.5} V24.7" fill="none" stroke="${arrow}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
}

/**
 * 5. Full-Width Solid Accent Patreon Button (860 x 48) — Centered Iconify Patreon Mark + "Tip My Work"
 */
function renderPatreonBarSvg(t) {
  const W = 860;
  const H = 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="${t.accent}" stroke="${t.accent}" stroke-width="1"/>
  <!-- Centered Modern Iconify simple-icons:patreon + Tip My Work -->
  <g transform="translate(373, 16) scale(0.66)">
    <path d="M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482c-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46c3.765.047 4.326-4.804 6.068-7.141c1.24-1.662 2.836-2.132 4.801-2.618c3.376-.836 5.678-3.501 5.673-7.031" fill="${t.accentFg}"/>
  </g>
  <text x="398" y="29" font-family="${FONT_SANS}" font-size="14" font-weight="600" letter-spacing="0.2" fill="${t.accentFg}">Tip My Work</text>
</svg>
`;
}

function writeSvg(filename, content) {
  const fullPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(fullPath, content, "utf8");
  return shortHash(content);
}

function mediaTag(baseName, widthAttr, alt, hashes, enabledThemes) {
  const darkSrc = `./assets/generated/${baseName}-dark.svg?v=${hashes[`${baseName}-dark`]}`;
  if (enabledThemes.length === 1) {
    const only = enabledThemes[0];
    const src = `./assets/generated/${baseName}-${only}.svg?v=${hashes[`${baseName}-${only}`]}`;
    return `<img src="${src}" width="${widthAttr}" alt="${esc(alt)}">`;
  }
  const lightSrc = `./assets/generated/${baseName}-light.svg?v=${hashes[`${baseName}-light`]}`;
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${darkSrc}"><source media="(prefers-color-scheme: light)" srcset="${lightSrc}"><img src="${darkSrc}" width="${widthAttr}" alt="${esc(alt)}"></picture>`;
}

function buildContent(stats) {
  const npmLabel = fmtCompact(stats.npmDownloads);
  const grubLabel = fmtCompact(stats.grubDownloads);

  const projects = [
    {
      name: "Infinity LLM",
      desc: "Offline LLMs and local RAG running on device.",
      logo: "logos/infinity-llm.png",
      url: "https://github.com/hashirsajid58200p/infinity-llm",
    },
    {
      name: "ArcDraw",
      desc: "Real-time infinite canvas on Cloudflare Workers.",
      logo: "logos/arcdraw.png",
      url: "https://app.arcdraw.workers.dev",
    },
    {
      name: "Aptus AI",
      desc: `Multi-tenant AI chatbot & ${npmLabel}+ npm widget.`,
      logo: "logos/aptus-favicon.png",
      url: "https://aptus-ai.vercel.app",
    },
    {
      name: "Stride",
      desc: "Footwear e-commerce with RAG search & Stripe.",
      logo: "logos/stride-dark.png",
      logoLight: "logos/stride-light.png",
      logoWide: true,
      url: "https://stride-next.vercel.app",
    },
  ];

  const experienceAndOss = [
    {
      name: "QuickStart AI",
      desc: "Full-Stack AI Engineer · Chat & voice agents.",
      logo: "logos/quickstart-ai.svg",
      url: "https://quickstartai.site/",
    },
    {
      name: "Edorax",
      desc: "Voice AI pipelines and real-time audio streaming.",
      logo: "logos/edorax.svg",
      url: "https://www.edorax.com/",
    },
    {
      name: "GRUB Themes",
      desc: `11 Linux GRUB2 boot themes · ${grubLabel}+ downloads.`,
      logo: "icons/grub-linux.svg",
      url: "https://github.com/hashirsajid58200p/grub-themes",
    },
    {
      name: "WebBroom",
      desc: "Privacy-first extension blocking Shorts & clutter.",
      logo: "logos/webbroom.png",
      url: "https://github.com/hashirsajid58200p/WebBroom",
    },
  ];

  const footer = [
    { label: "Website", url: "https://hashirsajid.vercel.app", width: 143 },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/hashir-sajid-443a68274/", width: 143 },
    { label: "X", url: "https://x.com/Hashir_Sajid_", width: 143 },
    { label: "Discord", url: "https://discord.com/users/1348037205976940547", width: 143 },
    { label: "Email", url: "mailto:hashirsajid58200@gmail.com", width: 143 },
    { label: "Resume", url: "https://hashirsajid.vercel.app/resume", width: 143 },
  ];

  const patreonUrl =
    "https://patreon.com/HashirSajid?utm_medium=unknown&utm_source=join_link&utm_campaign=creatorshare_creator&utm_content=copyLink";

  return { projects, experienceAndOss, footer, patreonUrl };
}

function buildReadme(hashes, content, enabledThemes) {
  const heroImg = `<a href="https://hashirsajid.vercel.app">${mediaTag("hero", "100%", "Hashir Sajid — Full-Stack & AI Engineer", hashes, enabledThemes)}</a>`;

  const secProj = `<a href="https://hashirsajid.vercel.app/projects">${mediaTag("bar-projects", "100%", "Projects", hashes, enabledThemes)}</a>`;
  const projRow1 = [0, 1]
    .map((i) => `<a href="${content.projects[i].url}">${mediaTag(`proj-${i + 1}`, "50%", content.projects[i].name, hashes, enabledThemes)}</a>`)
    .join("");
  const projRow2 = [2, 3]
    .map((i) => `<a href="${content.projects[i].url}">${mediaTag(`proj-${i + 1}`, "50%", content.projects[i].name, hashes, enabledThemes)}</a>`)
    .join("");

  const secExp = `<a href="https://hashirsajid.vercel.app/#experience">${mediaTag("bar-exp", "100%", "Experience & Open Source", hashes, enabledThemes)}</a>`;
  const expRow1 = [0, 1]
    .map((i) => `<a href="${content.experienceAndOss[i].url}">${mediaTag(`exp-${i + 1}`, "50%", content.experienceAndOss[i].name, hashes, enabledThemes)}</a>`)
    .join("");
  const expRow2 = [2, 3]
    .map((i) => `<a href="${content.experienceAndOss[i].url}">${mediaTag(`exp-${i + 1}`, "50%", content.experienceAndOss[i].name, hashes, enabledThemes)}</a>`)
    .join("");

  const footRow = content.footer
    .map((f, i) => `<a href="${f.url}">${mediaTag(`foot-${i + 1}`, "16%", f.label, hashes, enabledThemes)}</a>`)
    .join("");

  const patreonRow = `<a href="${content.patreonUrl}">${mediaTag("patreon", "100%", "Tip My Work on Patreon", hashes, enabledThemes)}</a>`;

  return `<p align="center">${heroImg}</p>

<p align="center">${secProj}<br>${projRow1}<br>${projRow2}</p>

<p align="center">${secExp}<br>${expRow1}<br>${expRow2}</p>

<p align="center">${footRow}<br>${patreonRow}</p>
`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const existing of fs.readdirSync(OUT_DIR)) {
    if (existing.endsWith(".svg")) fs.unlinkSync(path.join(OUT_DIR, existing));
  }

  const stats = await fetchLiveStats();
  const content = buildContent(stats);
  const enabledThemes = Object.keys(THEMES);
  const hashes = {};

  for (const themeKey of enabledThemes) {
    const t = THEMES[themeKey];

    hashes[`hero-${themeKey}`] = writeSvg(`hero-${themeKey}.svg`, renderHeroSvg(t, stats));
    hashes[`bar-projects-${themeKey}`] = writeSvg(
      `bar-projects-${themeKey}.svg`,
      renderSectionBarSvg(t, "Projects", "View more")
    );
    hashes[`bar-exp-${themeKey}`] = writeSvg(
      `bar-exp-${themeKey}.svg`,
      renderSectionBarSvg(t, "Experience & Open Source", "View more")
    );

    content.projects.forEach((item, idx) => {
      hashes[`proj-${idx + 1}-${themeKey}`] = writeSvg(`proj-${idx + 1}-${themeKey}.svg`, renderCardSvg(t, item));
    });

    content.experienceAndOss.forEach((item, idx) => {
      hashes[`exp-${idx + 1}-${themeKey}`] = writeSvg(`exp-${idx + 1}-${themeKey}.svg`, renderCardSvg(t, item));
    });

    content.footer.forEach((link, idx) => {
      hashes[`foot-${idx + 1}-${themeKey}`] = writeSvg(
        `foot-${idx + 1}-${themeKey}.svg`,
        renderFooterTileSvg(t, link, link.width)
      );
    });

    hashes[`patreon-${themeKey}`] = writeSvg(`patreon-${themeKey}.svg`, renderPatreonBarSvg(t));
  }

  const readme = buildReadme(hashes, content, enabledThemes);
  fs.writeFileSync(README_PATH, readme, "utf8");
  console.log(`[done] Generated ${Object.keys(hashes).length} SVGs (${enabledThemes.join(", ")}) and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
