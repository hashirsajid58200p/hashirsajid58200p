#!/usr/bin/env node
/**
 * Clean Editorial GitHub Profile Generator for Hashir Sajid (@hashirsajid58200p) — v6
 * - Zero external dependencies (Node.js >= 18)
 * - Pure Portfolio Palette: Dark (#0a0a0b / #101012) & Light (#fafaf9 / #ffffff) + Signature Orange (#e86a33)
 * - Layout:
 *   1. Unified Master Profile SVG (860 x 858): Hero (Bayer Black Hole Eclipse + Hashir Sajid + 3-row ledger)
 *      + Projects (2x2) + Experience & Open Source (2x2) with 2D Orbit Buddy roaming across the ENTIRE README
 *      and popping up context-aware speech bubbles whenever he stops (pure SVG SMIL).
 *   2. 6 Responsive Clickable Mono Links (Website, LinkedIn, X, Discord, Email, Resume).
 *   3. Bayer Pixel-Art Cosmic Patreon Footer Banner (860 x 108) with pixel-blocked Patreon mark & pixel-font "TIP MY WORK".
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
    accentLight: "#fff4e6",
    accentFg: "#ffffff",
    eclipse: ["#1a0b05", "#3d1608", "#72290e", "#b54216", "#e86a33", "#ff9d70", "#ffd6c2", "#fff4e6"],
    pixelShadow: "#050506",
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
    accentLight: "#5c1b04",
    accentFg: "#ffffff",
    eclipse: ["#f6eae2", "#f4d2bf", "#f1af8d", "#ed8b5c", "#e86a33", "#c94c1a", "#8f2f0a", "#5c1b04"],
    pixelShadow: "#e7d5cb",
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
    contributions: 4070,
    totalStars: 130,
    npmDownloads: 5088,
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
 * Helper: horizontal run-length merging of 5px pixel cells into compact SVG <path> per palette color
 */
function buildRleBuckets(t, grid, ox, oy, cell, filterFn) {
  const buckets = t.eclipse.map(() => []);
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      const idx = grid[r][c];
      if (idx < 0 || (filterFn && !filterFn(r, c, idx))) {
        c++;
        continue;
      }
      let run = 1;
      while (c + run < cols && grid[r][c + run] === idx && (!filterFn || filterFn(r, c + run, idx))) {
        run++;
      }
      const x = ox + c * cell;
      const y = oy + r * cell;
      const rw = run * cell;
      buckets[idx].push(`M${x} ${y}h${rw}v${cell}h-${rw}z`);
      c += run;
    }
  }
  return buckets
    .map((cmds, i) => (cmds.length ? `<path d="${cmds.join("")}" fill="${t.eclipse[i]}"/>` : ""))
    .filter(Boolean)
    .join("\n    ");
}

/**
 * Authentic Interstellar Gargantua / NASA Gravitational-Lensing Black Hole on a 4px Bayer Pixel Grid!
 * Modeled directly from NASA ray-traced physics & portfolio blackhole.mp4:
 *   1. Pitch-black shadow void (R = 37px) framed with generous dark space above & below (zero cropping)
 *   2. Blazing horizontal front accretion disk SLICING ACROSS THE FRONT of the black hole (splits shadow into
 *      larger upper dark dome + smaller lower dark crescent) & tapering organically into deep space
 *   3. Flared upper gravitational-lensing arch + mirrored lower arch + razor-sharp white-hot photon ring
 *   4. Relativistic Doppler beaming (left approaching side hotter, right receding side deeper burnt orange)
 *   5. 8 seamless delta-compressed RLE frames (2.4s hypnotic loop, L -> R relativistic flow)
 */
function buildPixelEclipseBanner(t, ox, oy, w, h) {
  const cell = 4;
  const cols = Math.ceil(w / cell); // 860 / 4 = 215 exact!
  const rows = Math.ceil(h / cell); // 176 / 4 = 44 exact!
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const cx = w * 0.5;   // 430
  const cy = h * 0.50;  // 88 (gives ~34px clean dark void above upper arch & ~34px below lower arch)
  const R = 37;         // Black hole shadow radius
  const diskY = cy + 6; // Front accretion disk sits just below equator -> upper dome + lower crescent!
  const levels = t.eclipse.length;
  const FRAMES = 8;
  const DUR = 2.4;      // Base harmonic beat (bars & footer run at exact 4x = 9.6s!)

  const hash01 = (c, r, seed) => {
    const v = Math.sin(c * 127.1 + r * 311.7 + seed * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const grids = [];
  for (let k = 0; k < FRAMES; k++) {
    const phi = (2 * Math.PI * k) / FRAMES;
    const grid = Array.from({ length: rows }, () => new Int8Array(cols).fill(-1));

    for (let r = 0; r < rows; r++) {
      const pyPx = (r + 0.5) * cell;
      for (let c = 0; c < cols; c++) {
        const px = (c + 0.5) * cell;
        const dx = px - cx;
        const dy = pyPx - cy;
        const absX = Math.abs(dx);
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);

        // Relativistic Doppler beaming: left approaching side burns hotter, right receding side deeper orange
        const doppler = 1.0 - 0.13 * Math.tanh(dx / 155);

        // 1. GRAVITATIONAL LENSING ARCHES (far side of disk bent UP over top & DOWN under bottom)
        let lensed = 0;
        if (dist >= R - 1.5) {
          const dr = dist - R;
          // Razor-sharp inner photon ring right at the shadow edge
          const photonRing = Math.exp(-Math.pow((dr - 1.5) / 2.8, 2)) * 0.88;

          if (dy <= 6) {
            // UPPER LENSED ARCH (broad, blazing golden-orange dome curving over the black shadow)
            const upperFade = Math.max(0, Math.min(1, (8 - dy) / 14));
            const archBand = Math.exp(-Math.pow((dr - 5.5) / 7.2, 2)) * 0.92;
            const outerBloom = Math.exp(-Math.max(0, dr) / 15) * 0.44;
            const archFlow = 0.88 + 0.14 * Math.sin(ang * 3 + phi) + 0.08 * Math.cos(ang * 5 - phi * 2);
            lensed = (photonRing + (archBand + outerBloom) * upperFade) * archFlow * doppler;
          } else {
            // LOWER LENSED ARCH (tighter, bright mirrored crescent hugging the underside of the shadow)
            const lowerFade = Math.max(0, Math.min(1, (dy - 8) / 14));
            const lowerBand = Math.exp(-Math.pow((dr - 3.8) / 5.2, 2)) * 0.86;
            const lowerBloom = Math.exp(-Math.max(0, dr) / 11) * 0.34;
            const lowerFlow = 0.88 + 0.12 * Math.sin(ang * 3 - phi) + 0.07 * Math.cos(ang * 4 + phi);
            lensed = (photonRing * 0.95 + (lowerBand + lowerBloom) * lowerFade) * lowerFlow * doppler;
          }
        }

        // Flared gravitational shoulders smoothly blending horizontal disk into upper arch (exact portfolio ref!)
        let shoulder = 0;
        if (absX > R - 2 && absX < R + 92 && pyPx <= diskY + 2 && pyPx >= cy - 26) {
          const tS = (absX - (R - 2)) / 78;
          const shoulderY = diskY - 2 - Math.exp(-tS * 2.6) * 20;
          const dS = Math.abs(pyPx - shoulderY);
          const sReach = Math.exp(-tS * 1.9);
          shoulder = Math.exp(-(dS * dS) / 36) * 0.72 * sReach * doppler;
        }

        // 2. BLAZING HORIZONTAL FRONT ACCRETION DISK (SLICES RIGHT ACROSS THE FRONT OF THE BLACK SHADOW!)
        // Tapered organically toward left & right edges with turbulent streaming plasma filaments
        const radialEnv = Math.exp(-Math.pow(absX / 295, 1.65));
        const diskHalfH = 2.6 + 6.4 * Math.exp(-Math.pow(absX / 175, 1.3));
        // Subtle organic vertical filament wispiness on outer wings (kept crisp & straight across the black hole)
        const wingWisp =
          absX > R + 12
            ? Math.sin(dx * 0.036 - phi) * 1.6 * Math.min(1, (absX - R) / 110)
            : 0;
        const dDisk = Math.abs(pyPx - (diskY + wingWisp));
        const coreDisk = Math.exp(-Math.pow(dDisk / diskHalfH, 2));
        const innerHotLine = Math.exp(-Math.pow((pyPx - (diskY - 1)) / (diskHalfH * 0.45), 2)) * 0.42;

        // Relativistic L -> R streaming plasma striations across the front accretion disk
        const stream1 = Math.sin(dx * 0.052 - phi * 2 + (pyPx - diskY) * 0.28);
        const stream2 = Math.cos(dx * 0.095 - phi * 3 - (pyPx - diskY) * 0.42);
        const plasmaFlow = 0.78 + 0.16 * stream1 + 0.10 * stream2;

        // Strong front disk cuts visibly in front of the black sphere, brightest near the event horizon
        const frontDisk = (coreDisk * 0.86 + innerHotLine) * radialEnv * plasmaFlow * doppler;

        // 3. Quiet distant deep-space stars (kept clear of the black shadow & bright disk)
        const starBoost =
          dist > R + 28 && dDisk > 20 && hash01(c, r, 1) > 0.990 ? 0.34 : 0;

        // Composite: frontDisk passes IN FRONT of the black hole shadow; lensed & shoulder wrap AROUND shadow!
        let intensity = 0;
        if (dist < R - 1.5) {
          // Inside black hole shadow: ONLY the blazing front accretion disk crosses here (creates upper dome + lower crescent!)
          const edgeDarken = Math.min(1, (R - dist) / 4);
          intensity = Math.max(frontDisk, lensed * (1 - edgeDarken * 0.9));
        } else {
          intensity = Math.max(frontDisk, lensed, shoulder) + Math.min(frontDisk, lensed) * 0.28 + starBoost;
        }

        intensity = Math.min(1, Math.max(0, intensity));
        if (intensity < 0.062) continue;

        const scaled = intensity * (levels - 1);
        const lo = Math.floor(scaled);
        const frac = scaled - lo;
        const thr = (bayer[r & 3][c & 3] + 0.5) / 16;
        grid[r][c] = Math.min(levels - 1, lo + (frac > thr ? 1 : 0));
      }
    }
    grids.push(grid);
  }

  // Delta-compression: emit static pixels once, animate only changing pixels across 8 RLE frames
  const isDynamic = Array.from({ length: rows }, () => new Uint8Array(cols));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v0 = grids[0][r][c];
      for (let k = 1; k < FRAMES; k++) {
        if (grids[k][r][c] !== v0) {
          isDynamic[r][c] = 1;
          break;
        }
      }
    }
  }

  const staticMarkup = buildRleBuckets(t, grids[0], ox, oy, cell, (r, c) => isDynamic[r][c] === 0);

  const frameGroups = grids.map((grid, k) => {
    const paths = buildRleBuckets(t, grid, ox, oy, cell, (r, c) => isDynamic[r][c] === 1);
    const tStart = (k / FRAMES).toFixed(5);
    const tEnd = ((k + 1) / FRAMES).toFixed(5);
    let initialVis = "hidden";
    let visVals = "";
    let visKeys = "";
    if (k === 0) {
      initialVis = "visible";
      visVals = "visible;hidden;hidden";
      visKeys = `0;${tEnd};1`;
    } else if (k === FRAMES - 1) {
      visVals = "hidden;visible;visible";
      visKeys = `0;${tStart};1`;
    } else {
      visVals = "hidden;visible;hidden;hidden";
      visKeys = `0;${tStart};${tEnd};1`;
    }
    return `
  <g visibility="${initialVis}" shape-rendering="crispEdges">
    <animate attributeName="visibility" values="${visVals}" keyTimes="${visKeys}" calcMode="discrete" dur="${DUR}s" repeatCount="indefinite"/>
    ${paths}
  </g>`;
  });

  return `
  <g shape-rendering="crispEdges">
    ${staticMarkup}
  </g>
  ${frameGroups.join("")}`;
}

/**
 * Synchronized 4px Bayer Horizontal Accretion Stream for Section Header Bars (860 x 44)
 * Straight horizontal gravitational plasma filaments (zero sine-wave wobble!) flowing L -> R
 * in exact 4x harmonic sync (9.6s = 4 * 2.4s) with the Hero Gargantua Black Hole!
 */
function buildSectionBarPixelRibbonDef(t) {
  const W = 860;
  const H = 44;
  const cell = 4;
  const cols = Math.ceil(W / cell); // 215 exact
  const rows = Math.ceil(H / cell); // 11 exact
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const bucketsA = t.eclipse.map(() => []);
  const bucketsB = t.eclipse.map(() => []);
  const hash01 = (c, r, seed) => {
    const v = Math.sin(c * 137.3 + r * 293.1 + seed * 41.7) * 43758.5453;
    return v - Math.floor(v);
  };

  for (let r = 0; r < rows; r++) {
    const py = (r + 0.5) * cell;
    const dMid = Math.abs(py - H * 0.5);
    for (let c = 0; c < cols; c++) {
      const u = c / cols; // 0..1 exact periodic domain

      // Straight horizontal accretion plasma stream with subtle periodic brightness pulses (matches Hero disk!)
      const pulse = 0.58 + 0.34 * Math.sin(u * Math.PI * 4) + 0.16 * Math.cos(u * Math.PI * 8 + 0.7);
      const bandH = 3.2 + 3.4 * Math.max(0, pulse);
      const streamA = Math.exp(-Math.pow(dMid / bandH, 2)) * (0.42 + 0.38 * Math.max(0, pulse));
      const starA = dMid > 10 && hash01(c, r, 1) > 0.986 ? 0.34 : 0;
      const intA = Math.min(1, Math.max(streamA, starA));

      if (intA >= 0.11) {
        const levels = t.eclipse.length;
        const scaled = intA * (levels - 1);
        const lo = Math.floor(scaled);
        const frac = scaled - lo;
        const thr = (bayer[r & 3][c & 3] + 0.5) / 16;
        const idx = Math.min(levels - 1, lo + (frac > thr ? 1 : 0));
        if (idx > 0 || starA > 0) {
          const x1 = c * cell;
          const x2 = x1 + W;
          const y = r * cell;
          bucketsA[idx].push(`M${x1} ${y}h${cell}v${cell}h-${cell}zM${x2} ${y}h${cell}v${cell}h-${cell}z`);
        }
      }

      // Secondary fast bright accretion sparks flowing L -> R along the straight equatorial plane
      const sparkB = (dMid < 6 && hash01(c, r, 2) > 0.95) || (dMid > 8 && hash01(c, r, 3) > 0.993) ? 0.84 : 0;
      if (sparkB > 0) {
        const idx = t.eclipse.length - 3;
        const x1 = c * cell;
        const x2 = x1 + W;
        const y = r * cell;
        bucketsB[idx].push(`M${x1} ${y}h${cell}v${cell}h-${cell}zM${x2} ${y}h${cell}v${cell}h-${cell}z`);
      }
    }
  }

  const renderBuckets = (buckets) =>
    buckets
      .map((cmds, i) => (cmds.length ? `<path d="${cmds.join("")}" fill="${t.eclipse[i]}"/>` : ""))
      .filter(Boolean)
      .join("\n      ");

  return `
    <clipPath id="sec-bar-clip">
      <rect x="0.5" y="2" width="${W - 1}" height="${H - 4}" rx="10"/>
    </clipPath>
    <linearGradient id="sec-edge-mask" x1="0%" y1="50%" x2="100%" y2="50%">
      <stop offset="0%" stop-color="${t.bannerBg}" stop-opacity="0.96"/>
      <stop offset="32%" stop-color="${t.bannerBg}" stop-opacity="0.78"/>
      <stop offset="56%" stop-color="${t.bannerBg}" stop-opacity="0.08"/>
      <stop offset="82%" stop-color="${t.bannerBg}" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="${t.bannerBg}" stop-opacity="0.96"/>
    </linearGradient>
    <g id="sec-pixel-bg-1">
      <rect x="0" y="0" width="${W}" height="${H}" fill="${t.bannerBg}"/>
      <g class="sec-flow-1" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.74" : "0.66"}">
        ${renderBuckets(bucketsA)}
      </g>
      <g class="sec-spark-1" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.86" : "0.70"}">
        ${renderBuckets(bucketsB)}
      </g>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#sec-edge-mask)"/>
    </g>
    <g id="sec-pixel-bg-2">
      <rect x="0" y="0" width="${W}" height="${H}" fill="${t.bannerBg}"/>
      <g class="sec-flow-2" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.74" : "0.66"}">
        ${renderBuckets(bucketsA)}
      </g>
      <g class="sec-spark-2" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.86" : "0.70"}">
        ${renderBuckets(bucketsB)}
      </g>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#sec-edge-mask)"/>
    </g>`;
}

/**
 * Orbit Buddy 2D Multi-Waypoint Full-README Explorer (10 stops across 860 x 858 canvas)
 * Roams up, down, left, right, and diagonally across Hero, Projects, and Experience & Open Source,
 * waving & showing context-aware speech bubbles whenever he stops.
 */
function buildFullReadmeOrbitRoamer(t, stats, orbitStripUri, dyShift = 0) {
  const spr = 52;
  const half = spr / 2;
  const sheetW = spr * 12;
  const totalDownloads = (stats.npmDownloads || 0) + (stats.grubDownloads || 0);
  const npmLabel = fmtCompact(stats.npmDownloads);

  // 10 organic 2D waypoints distributed across the ENTIRE README (Hero + Projects + Experience)
  const stops = [
    { x: 754, y: 162 + dyShift, say: "hey, i'm orbit", bxOffset: -18 },
    { x: 214, y: 112, say: "shipping daily", bxOffset: 0 },
    { x: 428, y: 348 + dyShift, say: "built from scratch", bxOffset: -8 },
    { x: 678, y: 298 + dyShift, say: `${fmtCompact(totalDownloads)}+ downloads`, bxOffset: 0 },
    { x: 760, y: 506 + dyShift, say: "edge canvas", bxOffset: -20 },
    { x: 368, y: 590 + dyShift, say: `${npmLabel}+ npm installs`, bxOffset: -4 },
    { x: 760, y: 730 + dyShift, say: "voice ai pipelines", bxOffset: -28 },
    { x: 368, y: 812 + dyShift, say: "11 linux themes", bxOffset: -4 },
    { x: 760, y: 812 + dyShift, say: "say hi on discord", bxOffset: -28 },
    { x: 104, y: 164 + dyShift, say: "open to build", bxOffset: 24 },
  ];

  const pauseDur = 3.0;
  const travelDur = 2.6;
  const legDur = pauseDur + travelDur; // 5.6s per stop
  const DUR = stops.length * legDur;   // 56.0s seamless loop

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

    posValues.push(`${cur.x - half} ${cur.y - half}`);
    posKeyTimes.push((tStart / DUR).toFixed(5));
    posValues.push(`${cur.x - half} ${cur.y - half}`);
    posKeyTimes.push((tPauseEnd / DUR).toFixed(5));

    // Wave frames while stopped
    const waveFrames = [0, 1, 2, 3, 2, 1, 2, 3, 1, 0];
    const waveStep = pauseDur / waveFrames.length;
    waveFrames.forEach((f, idx) => pushSprite(tStart + idx * waveStep, f));

    // Direction-aware glide frames while flying to next waypoint
    const movingRight = next.x >= cur.x;
    const runSeq = movingRight ? [8, 9, 10, 11, 8, 9, 10, 11] : [4, 5, 6, 7, 4, 5, 6, 7];
    const runStep = travelDur / runSeq.length;
    runSeq.forEach((f, idx) => pushSprite(tPauseEnd + idx * runStep, f));

    // Speech bubble visible ONLY during this stop
    const bStart = ((tStart + 0.22) / DUR).toFixed(5);
    const bEnd = ((tPauseEnd - 0.15) / DUR).toFixed(5);
    const bw = Math.max(92, Math.round(cur.say.length * 6.8 + 22));
    const bh = 23;
    const bx = Math.round(half - bw / 2 + cur.bxOffset);
    const by = -bh - 7;
    const tailX = half;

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
 * Helper to render a Section Bar inside the Unified Master SVG
 * Features dark-first animated Bayer pixel-ribbon backdrop (matching Footer) + crisp 2D pixel heading + pixel arrow!
 */
function sectionBarFragment(t, y, title, rightHint, variant = 1) {
  const W = 860;
  const H = 44;
  const px = 2; // 7 * 2 = 14px crisp 2D pixel heading
  const textY = Math.round((H - 7 * px) / 2);
  const arrowY = Math.round((H - 5 * px) / 2);
  const textGeo = buildPixelTextPath(title.toUpperCase(), 18, textY, px);
  const textShadow = buildPixelTextPath(title.toUpperCase(), 20, textY + 2, px);
  const arrowGeo = buildPixelGridPath(PIXEL_ARROW_NE, W - 26, arrowY, px);
  const bgHref = variant === 2 ? "#sec-pixel-bg-2" : "#sec-pixel-bg-1";
  return `
  <g transform="translate(0, ${y})">
    <g clip-path="url(#sec-bar-clip)">
      <use href="${bgHref}"/>
    </g>
    <rect x="0.5" y="2" width="${W - 1}" height="${H - 4}" rx="10" stroke="${t.border}" stroke-width="1" fill="none"/>
    <g shape-rendering="crispEdges">
      <path d="${textShadow.path}" fill="${t.pixelShadow}" opacity="${t.name === "dark" ? "0.9" : "0.6"}"/>
      <path d="${textGeo.path}" fill="${t.fg}"/>
      <path d="${arrowGeo.path}" fill="${t.accent}"/>
    </g>
    <text x="${W - 36}" y="25.5" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-weight="400" fill="${t.fgSoft}">${esc(rightHint)}</text>
  </g>`;
}

/**
 * Helper to render a Directory Card inside the Unified Master SVG (426 x 84, 8px center gutter)
 */
function cardFragment(t, x, y, w, item) {
  const H = 84;
  const logoPath = t.name === "light" && item.logoLight ? item.logoLight : item.logo;
  const inner = logoPath.endsWith(".svg")
    ? inlineSvg(logoPath, 22, 29, 26, 26, { color: t.fg })
    : `<image href="${pngDataUri(logoPath)}" x="${item.logoWide ? 19 : 22}" y="29" width="${item.logoWide ? 32 : 26}" height="26" preserveAspectRatio="xMidYMid meet"/>`;

  return `
  <g transform="translate(${x}, ${y})">
    <rect x="0.5" y="4" width="${w - 1}" height="${H - 8}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
    <rect x="14" y="21" width="42" height="42" rx="10" fill="${t.iconBg}" stroke="${t.border}" stroke-width="1"/>
    ${inner}
    <text x="70" y="38" font-family="${FONT_SANS}" font-size="15.5" font-weight="600" letter-spacing="-0.2" fill="${t.fg}">${esc(item.name)}</text>
    <text x="70" y="58" font-family="${FONT_SANS}" font-size="12.5" font-weight="400" fill="${t.muted}">${esc(item.desc)}</text>
    <path d="M${w - 24} 35 L${w - 16} 27 M${w - 21.6} 27 H${w - 16} V32.6" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

/**
 * 1. Unified Master Profile SVG (860 x 858)
 * Houses Hero + Projects (2x2) + Experience & Open Source (2x2) so Orbit Buddy roams freely across the ENTIRE README!
 */
function renderMasterProfileSvg(t, stats, content) {
  const W = 860;
  const topBarH = 42;
  const bannerY = topBarH;
  const bannerH = 176;             // Clean breathing room above & below Gargantua lensed arches!
  const dyShift = bannerH - 158;   // +18px offset for lower elements & Orbit Buddy stops
  const bodyY = bannerY + bannerH; // 218
  const bodyH = 204;
  const heroH = bodyY + bodyH;     // 422
  const splitX = 486;

  // Section Y coordinates
  const projBarY = heroH + 14;         // 436
  const projRow1Y = projBarY + 44;     // 480
  const projRow2Y = projRow1Y + 84;    // 564
  const expBarY = projRow2Y + 84 + 14; // 662
  const expRow1Y = expBarY + 44;       // 706
  const expRow2Y = expRow1Y + 84;      // 790
  const H = expRow2Y + 84 + 4;         // 878

  const colW = 426;
  const col2X = 434;

  const orbitStripUri = pngDataUri("orbit/orbit-strip.png");
  const totalDownloads = (stats.npmDownloads || 0) + (stats.grubDownloads || 0);
  const eclipseMarkup = buildPixelEclipseBanner(t, 0, bannerY, W, bannerH);
  const secRibbonDef = buildSectionBarPixelRibbonDef(t);
  const orbitMarkup = buildFullReadmeOrbitRoamer(t, stats, orbitStripUri, dyShift);

  const rowH = bodyH / 3;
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
      <rect x="0.5" y="0.5" width="${W - 1}" height="${heroH - 1}" rx="14"/>
    </clipPath>
    <clipPath id="banner-clip">
      <rect x="0" y="${bannerY}" width="${W}" height="${bannerH}"/>
    </clipPath>
    ${secRibbonDef}
    <style>
      /* Harmonically synced L -> R accretion flow (9.6s = 4x Hero 2.4s beat; 7.2s = 3x beat) */
      .sec-flow-1  { animation: flowLR 9.6s linear infinite; }
      .sec-spark-1 { animation: flowLR 7.2s linear infinite; }
      .sec-flow-2  { animation: flowLR 9.6s linear -4.8s infinite; }
      .sec-spark-2 { animation: flowLR 7.2s linear -3.6s infinite; }
      @keyframes flowLR {
        from { transform: translateX(-860px); }
        to   { transform: translateX(0px); }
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

  <!-- HERO CARD -->
  <g clip-path="url(#hero-clip)">
    <rect x="0" y="0" width="${W}" height="${heroH}" fill="${t.card}"/>

    <!-- Top Header Strip -->
    <text x="24" y="26" font-family="${FONT_MONO}" font-size="14" font-weight="700" letter-spacing="-0.3" fill="${t.fg}">&lt;HS<tspan fill="${t.accent}">/&gt;</tspan></text>

    <g transform="translate(740, 16)">
      <path d="M0.5 1 L4.8 5.2 L0.5 9.4 M6.2 9.4 H11.2" fill="none" stroke="${t.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g font-family="${FONT_MONO}" font-size="11.5" font-weight="500" letter-spacing="1.4" fill="${t.fgSoft}">
      <text class="status-1" x="760" y="25.5">BUILDING</text>
      <text class="status-2" x="760" y="25.5">SHIPPING</text>
      <text class="status-3" x="760" y="25.5">CRAFTING</text>
    </g>

    <line x1="0" y1="${bannerY}" x2="${W}" y2="${bannerY}" stroke="${t.hairline}" stroke-width="1"/>

    <!-- Bayer Pixel-Dithered Orange Black Hole Eclipse -->
    <rect x="0" y="${bannerY}" width="${W}" height="${bannerH}" fill="${t.bannerBg}"/>
    <g clip-path="url(#banner-clip)">
      ${eclipseMarkup}
    </g>

    <line x1="0" y1="${bodyY}" x2="${W}" y2="${bodyY}" stroke="${t.hairline}" stroke-width="1"/>

    <!-- Left Identity Column -->
    <text x="28" y="${bodyY + 62}" font-family="${FONT_SANS}" font-size="44" font-weight="700" letter-spacing="-1.6" fill="${t.fg}">Hashir <tspan fill="${t.accent}">Sajid</tspan></text>
    <text x="28" y="${bodyY + 96}" font-family="${FONT_SANS}" font-size="14.5" font-weight="400" fill="${t.muted}">I build full-stack web apps, voice AI pipelines,</text>
    <text x="28" y="${bodyY + 118}" font-family="${FONT_SANS}" font-size="14.5" font-weight="400" fill="${t.muted}">mobile tools, and open-source software.</text>
    <text x="28" y="${bodyY + 168}" font-family="${FONT_MONO}" font-size="11.5" font-weight="400" fill="${t.dim}">full-stack &amp; ai engineer</text>

    <line x1="${splitX}" y1="${bodyY}" x2="${splitX}" y2="${heroH}" stroke="${t.hairline}" stroke-width="1"/>
    ${ledgerMarkup}
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${heroH - 1}" rx="14" stroke="${t.border}" stroke-width="1" fill="none"/>

  <!-- PROJECTS BLOCK -->
  ${sectionBarFragment(t, projBarY, "Projects", "View more", 1)}
  ${cardFragment(t, 0, projRow1Y, colW, content.projects[0])}
  ${cardFragment(t, col2X, projRow1Y, colW, content.projects[1])}
  ${cardFragment(t, 0, projRow2Y, colW, content.projects[2])}
  ${cardFragment(t, col2X, projRow2Y, colW, content.projects[3])}

  <!-- EXPERIENCE & OPEN SOURCE BLOCK -->
  ${sectionBarFragment(t, expBarY, "Experience & Open Source", "View more", 2)}
  ${cardFragment(t, 0, expRow1Y, colW, content.experienceAndOss[0])}
  ${cardFragment(t, col2X, expRow1Y, colW, content.experienceAndOss[1])}
  ${cardFragment(t, 0, expRow2Y, colW, content.experienceAndOss[2])}
  ${cardFragment(t, col2X, expRow2Y, colW, content.experienceAndOss[3])}

  <!-- FULL-README 2D ROAMING ORBIT BUDDY (flies freely across Hero, Projects, and Experience!) -->
  ${orbitMarkup}
</svg>
`;
}

/**
 * 2. Clean Single-Row Mono Link Tile (6 balanced tiles, 143 x 46) — Original clean monospace typography
 */
function renderFooterTileSvg(t, link, width) {
  const W = width;
  const H = 46;
  const label = link.label.toUpperCase();
  const textX = Math.round(W / 2 - 7);
  const arrowX = Math.round(textX + label.length * 4.2 + 12);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
  <text x="${textX}" y="27.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="500" letter-spacing="1.1" fill="${t.fg}">${esc(label)}</text>
  <path d="M${arrowX} 26.5 L${arrowX + 6.5} 20 M${arrowX + 1.8} 20 H${arrowX + 6.5} V24.7" fill="none" stroke="${t.accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
}

/**
 * Crisp 5x7 Pixel-Art Bitmap Font (Full A-Z + &) + Pixel NE Arrow + Modern Pixel-Blocked Patreon Mark
 */
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

// Crisp 5x5 diagonal pixel arrow (↗)
const PIXEL_ARROW_NE = [
  "01111",
  "00011",
  "00101",
  "01001",
  "10000",
];

// Pixel-blocked modern Patreon silhouette (11x11 crisp pixel grid)
const PATREON_PIXEL_GRID = [
  "00011111000",
  "01111111110",
  "11111111111",
  "11111111111",
  "11111111111",
  "11111111110",
  "11111110000",
  "11111000000",
  "11110000000",
  "01110000000",
  "00110000000",
];

function buildPixelTextPath(text, startX, startY, px) {
  let x = startX;
  const cmds = [];
  for (const ch of text) {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[" "];
    const cols = glyph[0].length;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (glyph[r][c] === "1") {
          cmds.push(`M${x + c * px} ${startY + r * px}h${px}v${px}h-${px}z`);
        }
      }
    }
    x += (cols + 1) * px;
  }
  return { path: cmds.join(""), width: x - startX - px };
}

function buildPixelGridPath(grid, startX, startY, px) {
  const cmds = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === "1") {
        cmds.push(`M${startX + c * px} ${startY + r * px}h${px}v${px}h-${px}z`);
      }
    }
  }
  return { path: cmds.join(""), width: grid[0].length * px, height: grid.length * px };
}

/**
 * 3. Synchronized 4px Bayer Horizontal Accretion Horizon Patreon Footer Banner (860 x 108)
 * Matches the Hero Gargantua Black Hole's straight horizontal equatorial plasma disk & 4px pixel grid,
 * flowing L -> R in exact 4x harmonic sync (9.6s = 4 * 2.4s), cleanly parting around centered "TIP MY WORK".
 */
function renderPatreonBannerSvg(t) {
  const W = 860;
  const H = 108;
  const cell = 4;
  const cols = Math.ceil(W / cell); // 215 exact
  const rows = Math.ceil(H / cell); // 27 exact
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const bucketsA = t.eclipse.map(() => []);
  const bucketsB = t.eclipse.map(() => []);

  const hash01 = (c, r, seed) => {
    const v = Math.sin(c * 149.3 + r * 263.9 + seed * 53.1) * 43758.5453;
    return v - Math.floor(v);
  };

  for (let r = 0; r < rows; r++) {
    const py = (r + 0.5) * cell;
    const dMid = Math.abs(py - H * 0.5);
    for (let c = 0; c < cols; c++) {
      const u = c / cols; // 0..1 exact periodic domain

      // Straight multi-filament horizontal accretion plane (same language as Gargantua front disk!)
      const pulse = 0.64 + 0.28 * Math.sin(u * Math.PI * 4) + 0.14 * Math.cos(u * Math.PI * 8 + 0.8);
      const bandH = 4.6 + 4.8 * Math.max(0, pulse);
      const coreLine = Math.exp(-Math.pow(dMid / bandH, 2)) * (0.48 + 0.40 * Math.max(0, pulse));
      const hotCore = Math.exp(-Math.pow(dMid / 3.4, 2)) * 0.34 * Math.max(0, pulse);
      const starA = dMid > 20 && hash01(c, r, 1) > 0.988 ? 0.34 : 0;
      const intA = Math.min(1, Math.max(coreLine + hotCore, starA));

      if (intA >= 0.09) {
        const levels = t.eclipse.length;
        const scaled = intA * (levels - 1);
        const lo = Math.floor(scaled);
        const frac = scaled - lo;
        const thr = (bayer[r & 3][c & 3] + 0.5) / 16;
        const idx = Math.min(levels - 1, lo + (frac > thr ? 1 : 0));
        if (idx > 0 || starA > 0) {
          const x1 = c * cell;
          const x2 = x1 + W;
          const y = r * cell;
          bucketsA[idx].push(`M${x1} ${y}h${cell}v${cell}h-${cell}zM${x2} ${y}h${cell}v${cell}h-${cell}z`);
        }
      }

      // Secondary fast bright accretion sparks flowing L -> R (7.2s = 3x Hero beat)
      const sparkB =
        (dMid < 12 && hash01(c, r, 2) > 0.945) || (dMid > 18 && hash01(c, r, 3) > 0.993) ? 0.86 : 0;
      if (sparkB > 0) {
        const idx = hash01(c, r, 4) > 0.65 ? t.eclipse.length - 2 : t.eclipse.length - 3;
        const x1 = c * cell;
        const x2 = x1 + W;
        const y = r * cell;
        bucketsB[idx].push(`M${x1} ${y}h${cell}v${cell}h-${cell}zM${x2} ${y}h${cell}v${cell}h-${cell}z`);
      }
    }
  }

  const renderBuckets = (buckets) =>
    buckets
      .map((cmds, i) => (cmds.length ? `<path d="${cmds.join("")}" fill="${t.eclipse[i]}"/>` : ""))
      .filter(Boolean)
      .join("\n    ");

  // Compute exact optical centering for [PIXEL PATREON MARK] + gap + [PIXEL "TIP MY WORK"]
  const iconPx = 3; // 33px tall
  const textPx = 4; // 28px tall
  const gap = 18;
  const dummyText = buildPixelTextPath("TIP MY WORK", 0, 0, textPx);
  const iconW = PATREON_PIXEL_GRID[0].length * iconPx;
  const totalW = iconW + gap + dummyText.width;
  const startX = Math.round((W - totalW) / 2);
  const iconY = Math.round((H - PATREON_PIXEL_GRID.length * iconPx) / 2);
  const textY = Math.round((H - 7 * textPx) / 2);

  const iconGeo = buildPixelGridPath(PATREON_PIXEL_GRID, startX, iconY, iconPx);
  const iconShadow = buildPixelGridPath(PATREON_PIXEL_GRID, startX + 3, iconY + 3, iconPx);
  const textGeo = buildPixelTextPath("TIP MY WORK", startX + iconW + gap, textY, textPx);
  const textShadow = buildPixelTextPath("TIP MY WORK", startX + iconW + gap + 3, textY + 3, textPx);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <defs>
    <clipPath id="pat-clip">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14"/>
    </clipPath>
    <radialGradient id="pat-center-mask" cx="50%" cy="50%" r="36%">
      <stop offset="0%" stop-color="${t.bannerBg}" stop-opacity="0.98"/>
      <stop offset="66%" stop-color="${t.bannerBg}" stop-opacity="0.86"/>
      <stop offset="100%" stop-color="${t.bannerBg}" stop-opacity="0"/>
    </radialGradient>
    <style>
      /* Harmonically synced L-to-R flow matching Hero (2.4s) and Section Bars (9.6s) */
      .foot-flow  { animation: footLR 9.6s linear infinite; }
      .foot-spark { animation: footLR 7.2s linear infinite; }
      @keyframes footLR {
        from { transform: translateX(-860px); }
        to   { transform: translateX(0px); }
      }
    </style>
  </defs>

  <g clip-path="url(#pat-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="${t.bannerBg}"/>
    <!-- Synchronized Horizontal Accretion Plasma Stream (L -> R) -->
    <g class="foot-flow" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.86" : "0.78"}">
      ${renderBuckets(bucketsA)}
    </g>
    <g class="foot-spark" shape-rendering="crispEdges" opacity="${t.name === "dark" ? "0.90" : "0.74"}">
      ${renderBuckets(bucketsB)}
    </g>

    <!-- Soft borderless dark/light void halo behind center so pixel icon & text float crisply -->
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#pat-center-mask)"/>

    <!-- Crisp Pixel-Blocked Patreon Icon + Pixel-Block "TIP MY WORK" -->
    <g shape-rendering="crispEdges">
      <path d="${iconShadow.path}" fill="${t.pixelShadow}" opacity="${t.name === "dark" ? "0.9" : "0.65"}"/>
      <path d="${iconGeo.path}" fill="${t.accent}"/>
      <path d="${textShadow.path}" fill="${t.pixelShadow}" opacity="${t.name === "dark" ? "0.9" : "0.65"}"/>
      <path d="${textGeo.path}" fill="${t.fg}"/>
    </g>
  </g>

  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" stroke="${t.border}" stroke-width="1" fill="none"/>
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
  const masterImg = `<a href="https://hashirsajid.vercel.app">${mediaTag("profile", "100%", "Hashir Sajid — Full-Stack & AI Engineer", hashes, enabledThemes)}</a>`;

  const footRow = content.footer
    .map((f, i) => `<a href="${f.url}">${mediaTag(`foot-${i + 1}`, "16%", f.label, hashes, enabledThemes)}</a>`)
    .join("");

  const patreonBanner = `<a href="${content.patreonUrl}">${mediaTag("patreon", "100%", "Tip My Work on Patreon", hashes, enabledThemes)}</a>`;

  return `<p align="center">${masterImg}</p>

<p align="center">${footRow}</p>

<p align="center">${patreonBanner}</p>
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

    hashes[`profile-${themeKey}`] = writeSvg(
      `profile-${themeKey}.svg`,
      renderMasterProfileSvg(t, stats, content)
    );

    content.footer.forEach((link, idx) => {
      hashes[`foot-${idx + 1}-${themeKey}`] = writeSvg(
        `foot-${idx + 1}-${themeKey}.svg`,
        renderFooterTileSvg(t, link, link.width)
      );
    });

    hashes[`patreon-${themeKey}`] = writeSvg(`patreon-${themeKey}.svg`, renderPatreonBannerSvg(t));
  }

  const readme = buildReadme(hashes, content, enabledThemes);
  fs.writeFileSync(README_PATH, readme, "utf8");
  console.log(`[done] Generated ${Object.keys(hashes).length} SVGs (${enabledThemes.join(", ")}) and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
