#!/usr/bin/env node
/**
 * Custom Retro OS Window GitHub Profile Generator for Hashir Sajid (@hashirsajid58200p)
 * - Zero external dependencies (Node.js >= 18)
 * - Uses real project logos, real Portfolio <HS/> brand mark, Iconify vector icons, and live Orbit Buddy sprite
 * - Fetches live GitHub, NPM, and GRUB Theme download stats with cached fallback (data/stats.json)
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

// Exact Portfolio-Website OKLCH -> sRGB Hex palettes
const THEMES = {
  dark: {
    name: "dark",
    bg: "#0a0a0a",
    surface: "#111111",
    surfaceAlt: "#161616",
    tileBg: "#141414",
    border: "#2e2e2e",
    borderSubtle: "#1f1f1f",
    fg: "#f8f8f8",
    muted: "#9a9a9a",
    dim: "#6b6b6b",
    accent: "#e75c3a",
    accentFg: "#ffffff",
    titleBg: "#131313",
    headerBg: "#141414",
    dotBase: "#ffffff",
    brandLogo: "logos/brand-dark.png",
  },
  light: {
    name: "light",
    bg: "#fcfcfb",
    surface: "#f4f4f2",
    surfaceAlt: "#ebebea",
    tileBg: "#f0f0ee",
    border: "#cfcfcc",
    borderSubtle: "#e2e2de",
    fg: "#0d0d0d",
    muted: "#4a4a4a",
    dim: "#757575",
    accent: "#e75c3a",
    accentFg: "#fcfcfb",
    titleBg: "#f2f2f0",
    headerBg: "#f2f2f0",
    dotBase: "#181818",
    brandLogo: "logos/brand-light.png",
  },
};

const FONT_SANS =
  "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', monospace";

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

function fmtNum(n) {
  return new Intl.NumberFormat("en-US").format(Number(n || 0));
}

function shortHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 10);
}

function pngDataUri(relPath) {
  const full = path.join(ASSETS_DIR, relPath);
  const b64 = fs.readFileSync(full).toString("base64");
  return `data:image/png;base64,${b64}`;
}

/**
 * Inlines a local SVG asset inside a nested <svg>, safely scoping internal IDs
 * and adapting monochrome currentColor/dark fills for the active theme.
 */
function inlineSvg(relPath, x, y, w, h, { color = null, darkFix = false } = {}) {
  const full = path.join(ASSETS_DIR, relPath);
  let raw = fs.readFileSync(full, "utf8");
  const vbMatch = raw.match(/viewBox="([^"]+)"/i);
  const viewBox = vbMatch ? vbMatch[1] : "0 0 24 24";

  // Extract inner content between <svg ...> and </svg>
  let inner = raw
    .replace(/^[\s\S]*?<svg[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "")
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<metadata>[\s\S]*?<\/metadata>/gi, "")
    .trim();

  // Scope internal IDs so multiple icons in one SVG never collide
  const uid = nextUid();
  const ids = [...inner.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  for (const oldId of new Set(ids)) {
    const newId = `${uid}_${oldId}`;
    inner = inner
      .replaceAll(`id="${oldId}"`, `id="${newId}"`)
      .replaceAll(`url(#${oldId})`, `url(#${newId})`)
      .replaceAll(`href="#${oldId}"`, `href="#${newId}"`);
  }

  if (color) {
    inner = inner.replaceAll("currentColor", color);
  }
  if (darkFix) {
    inner = inner
      .replaceAll('fill="#252f3e"', `fill="${color || "#f8f8f8"}"`)
      .replaceAll('fill="#232f3e"', `fill="${color || "#f8f8f8"}"`)
      .replaceAll('fill="#000"', `fill="${color || "#f8f8f8"}"`)
      .replaceAll('fill="#000000"', `fill="${color || "#f8f8f8"}"`);
  }

  const rootTagMatch = raw.match(/<svg[^>]*>/i);
  const rootHasFillNone = rootTagMatch ? /fill="none"/i.test(rootTagMatch[0]) : false;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}" fill="${rootHasFillNone ? "none" : "#000000"}">${inner}</svg>`;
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
    contributions: 3446,
    totalStars: 130,
    npmDownloads: 4967,
    grubDownloads: 5515,
    updatedAt: new Date().toISOString(),
  };
}

async function fetchLiveStats() {
  const cached = loadCachedStats();
  const next = { ...cached };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

  // 1. GitHub GraphQL (Contributions + Total Stars)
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

  // 2. NPM Downloads (aptus-ai-chatbot-widget)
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

  // 3. GRUB Theme Downloads (live badge JSON from grub-themes stats branch)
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
  console.log(
    `[stats] contributions=${next.contributions} stars=${next.totalStars} npm=${next.npmDownloads} grub=${next.grubDownloads}`
  );
  return next;
}

/**
 * Portfolio dotted particle wave background motif (minimal, zero text clutter)
 */
function buildParticleWave(t, ox, oy, w, h) {
  const cols = 26;
  const rows = 10;
  const dots = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const wave1 = Math.sin(u * Math.PI * 2.3 + v * 2.1) * 14;
      const wave2 = Math.cos(u * Math.PI * 1.4 - v * 2.8) * 9;
      const x = ox + 12 + u * (w - 24) + (v - 0.5) * 10;
      const y = oy + 24 + v * (h - 48) + (wave1 + wave2) * 0.55;
      const ridge = (wave1 + wave2 + 23) / 46;
      const isAccent = ridge > 0.74 && (c + r) % 3 === 0;
      const radius = (0.85 + ridge * 1.15).toFixed(2);
      const opacity = (0.14 + ridge * 0.65).toFixed(2);
      dots.push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="${isAccent ? t.accent : t.dotBase}" opacity="${opacity}"/>`
      );
    }
  }
  return dots.join("\n    ");
}

/**
 * 1. Hero + 4 Live Stats + Categorized Tech Stack (Iconify Icons) + Floating Live Orbit Buddy
 */
function renderHeroSvg(t, stats) {
  const W = 860;
  const stackHeaderY = 279;
  const stackStartY = 324;
  const rowStep = 38;
  const H = stackStartY + config.techStack.length * rowStep + 10;

  const orbitUri = pngDataUri("orbit/orbit-strip.png");
  const waveDots = buildParticleWave(t, 560, 52, 274, 134);

  // 4 Exact Stats: Total Contributions, GitHub Stars, NPM Downloads, GRUB Downloads
  const statsY = 200;
  const metrics = [
    { label: "TOTAL CONTRIBUTIONS", value: fmtNum(stats.contributions), accent: true },
    { label: "GITHUB STARS", value: fmtNum(stats.totalStars), accent: false },
    { label: "NPM DOWNLOADS", value: fmtNum(stats.npmDownloads), accent: false },
    { label: "GRUB DOWNLOADS", value: fmtNum(stats.grubDownloads), accent: false },
  ];

  const colW = (W - 56) / 4;
  const metricsSvg = metrics
    .map((m, idx) => {
      const x = 28 + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${x - 12}" y1="${statsY + 14}" x2="${x - 12}" y2="${statsY + 62}" stroke="${t.borderSubtle}" stroke-width="1"/>`
          : "";
      return `
    ${divider}
    <text x="${x}" y="${statsY + 26}" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="0.8" fill="${t.muted}">${esc(m.label)}</text>
    <text x="${x}" y="${statsY + 57}" font-family="${FONT_SANS}" font-size="25" font-weight="800" letter-spacing="-0.6" fill="${m.accent ? t.accent : t.fg}">${esc(m.value)}</text>`;
    })
    .join("");

  // Categorized Tech Stack with real Iconify icons
  const tileW = 109;
  const tileH = 30;
  const gapX = 8;
  const tilesStartX = 136;

  const techRowsSvg = config.techStack
    .map((group, rIdx) => {
      const ry = stackStartY + rIdx * rowStep;
      const rowSep =
        rIdx > 0
          ? `<line x1="24" y1="${ry - 4}" x2="${W - 24}" y2="${ry - 4}" stroke="${t.borderSubtle}" stroke-width="1" opacity="0.55"/>`
          : "";
      const tiles = group.items
        .map((item, cIdx) => {
          const tx = tilesStartX + cIdx * (tileW + gapX);
          const iconSvg = inlineSvg(`icons/${item.icon}.svg`, tx + 9, ry + 7, 16, 16, {
            color: t.fg,
            darkFix: t.name === "dark" && item.icon === "aws",
          });
          const fontSize = item.name.length >= 11 ? "9.8" : "10.6";
          return `
      <rect x="${tx}" y="${ry}" width="${tileW}" height="${tileH}" rx="5" fill="${t.tileBg}" stroke="${t.border}" stroke-width="1"/>
      ${iconSvg}
      <text x="${tx + 30}" y="${ry + 19}" font-family="${FONT_MONO}" font-size="${fontSize}" font-weight="500" fill="${t.fg}">${esc(item.name)}</text>`;
        })
        .join("");

      return `
    ${rowSep}
    <text x="24" y="${ry + 19}" font-family="${FONT_MONO}" font-size="10.2" font-weight="700" letter-spacing="1" fill="${t.muted}">${esc(group.category)}</text>
    ${tiles}`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <style>
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    /* Floating Orbit Buddy roaming directly over the profile window (no dead space!) */
    @keyframes orbitRoam {
      0%   { transform: translate(764px, 148px); }
      14%  { transform: translate(764px, 148px); }
      50%  { transform: translate(310px, 148px); }
      64%  { transform: translate(310px, 148px); }
      100% { transform: translate(764px, 148px); }
    }
    @keyframes orbitBob {
      0%, 100% { transform: translateY(0px); }
      50%      { transform: translateY(-2.5px); }
    }
    @keyframes orbitSprite {
      /* Wave on right (0% -> 14%) */
      0%, 3.5%       { transform: translateX(0px); }
      3.51%, 7%      { transform: translateX(-72px); }
      7.01%, 10.5%   { transform: translateX(-144px); }
      10.51%, 14%    { transform: translateX(-216px); }
      /* Run left (14% -> 50%) */
      14.01%, 16.25% { transform: translateX(-288px); }
      16.26%, 18.5%  { transform: translateX(-360px); }
      18.51%, 20.75% { transform: translateX(-432px); }
      20.76%, 23%    { transform: translateX(-504px); }
      23.01%, 25.25% { transform: translateX(-288px); }
      25.26%, 27.5%  { transform: translateX(-360px); }
      27.51%, 29.75% { transform: translateX(-432px); }
      29.76%, 32%    { transform: translateX(-504px); }
      32.01%, 34.25% { transform: translateX(-288px); }
      34.26%, 36.5%  { transform: translateX(-360px); }
      36.51%, 38.75% { transform: translateX(-432px); }
      38.76%, 41%    { transform: translateX(-504px); }
      41.01%, 43.25% { transform: translateX(-288px); }
      43.26%, 45.5%  { transform: translateX(-360px); }
      45.51%, 47.75% { transform: translateX(-432px); }
      47.76%, 50%    { transform: translateX(-504px); }
      /* Wave on left (50% -> 64%) */
      50.01%, 53.5%  { transform: translateX(0px); }
      53.51%, 57%    { transform: translateX(-72px); }
      57.01%, 60.5%  { transform: translateX(-144px); }
      60.51%, 64%    { transform: translateX(-216px); }
      /* Run right (64% -> 100%) */
      64.01%, 66.25% { transform: translateX(-576px); }
      66.26%, 68.5%  { transform: translateX(-648px); }
      68.51%, 70.75% { transform: translateX(-720px); }
      70.76%, 73%    { transform: translateX(-792px); }
      73.01%, 75.25% { transform: translateX(-576px); }
      75.26%, 77.5%  { transform: translateX(-648px); }
      77.51%, 79.75% { transform: translateX(-720px); }
      79.76%, 82%    { transform: translateX(-792px); }
      82.01%, 84.25% { transform: translateX(-576px); }
      84.26%, 86.5%  { transform: translateX(-648px); }
      86.51%, 88.75% { transform: translateX(-720px); }
      88.76%, 91%    { transform: translateX(-792px); }
      91.01%, 93.25% { transform: translateX(-576px); }
      93.26%, 95.5%  { transform: translateX(-648px); }
      95.51%, 97.75% { transform: translateX(-720px); }
      97.76%, 100%   { transform: translateX(-792px); }
    }
    .cursor-blink { animation: blink 1.1s steps(1, end) infinite; }
    .orbit-roam   { animation: orbitRoam 18s linear infinite; }
    .orbit-bob    { animation: orbitBob 1.1s ease-in-out infinite; }
    .orbit-frames { animation: orbitSprite 18s steps(1, end) infinite; }
  </style>

  <defs>
    <clipPath id="winHead-${t.name}">
      <path d="M1.5 6.5 Q1.5 1.5 6.5 1.5 L${W - 6.5} 1.5 Q${W - 1.5} 1.5 ${W - 1.5} 6.5 L${W - 1.5} 38 L1.5 38 Z"/>
    </clipPath>
    <clipPath id="waveClip-${t.name}">
      <rect x="560" y="52" width="274" height="134" rx="5"/>
    </clipPath>
  </defs>

  <!-- Outer Window Frame -->
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>

  <!-- Retro OS Title Bar (Clean hashir.exe on left, window controls on right) -->
  <g clip-path="url(#winHead-${t.name})">
    <rect x="1" y="1" width="${W - 2}" height="37" fill="${t.titleBg}"/>
    <rect x="16" y="12" width="14" height="14" rx="2" fill="${t.accent}"/>
    <path d="M20.5 16 L26 19 L20.5 22 Z" fill="${t.accentFg}"/>
    <text x="38" y="23.5" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" fill="${t.fg}">${esc(config.windowTitle)}</text>
    <rect x="120" y="13.5" width="6" height="11" fill="${t.accent}" class="cursor-blink"/>
    <!-- Classic OS Window Controls -->
    <line x1="786" y1="21" x2="796" y2="21" stroke="${t.muted}" stroke-width="1.6"/>
    <rect x="807" y="15" width="10" height="9" fill="none" stroke="${t.muted}" stroke-width="1.5"/>
    <path d="M829 15 L838 24 M838 15 L829 24" stroke="${t.accent}" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <line x1="1" y1="38" x2="${W - 1}" y2="38" stroke="${t.border}" stroke-width="1"/>

  <!-- Hero Identity (Left) -->
  <text x="28" y="80" font-family="${FONT_MONO}" font-size="12" font-weight="500" fill="${t.muted}">${esc(config.handle)}</text>

  <text x="26" y="130" font-family="${FONT_SANS}" font-size="44" font-weight="900" letter-spacing="-1.5" fill="${t.fg}">${esc(config.firstName)} <tspan fill="${t.accent}">${esc(config.lastName)}</tspan></text>

  <text x="28" y="162" font-family="${FONT_MONO}" font-size="16" font-weight="600" fill="${t.fg}">${esc(config.role)}</text>

  <!-- Hero Right: Subtle Portfolio Dotted Particle Wave -->
  <rect x="560" y="52" width="274" height="134" rx="5" fill="${t.surface}" stroke="${t.borderSubtle}" stroke-width="1"/>
  <g clip-path="url(#waveClip-${t.name})">
    ${waveDots}
  </g>

  <!-- Divider -> 4 Live Stats -->
  <line x1="1" y1="${statsY}" x2="${W - 1}" y2="${statsY}" stroke="${t.border}" stroke-width="1"/>
  <rect x="1.5" y="${statsY + 0.5}" width="${W - 3}" height="78" fill="${t.surface}"/>
  ${metricsSvg}

  <!-- Divider -> Categorized Tech Stack -->
  <line x1="1" y1="${stackHeaderY}" x2="${W - 1}" y2="${stackHeaderY}" stroke="${t.border}" stroke-width="1"/>
  <rect x="1.5" y="${stackHeaderY + 0.5}" width="${W - 3}" height="32" fill="${t.headerBg}"/>
  <text x="24" y="${stackHeaderY + 20.5}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${t.fg}">TECH STACK</text>
  <line x1="1" y1="${stackHeaderY + 33}" x2="${W - 1}" y2="${stackHeaderY + 33}" stroke="${t.border}" stroke-width="1"/>

  <!-- Categorized Tech Stack Rows -->
  ${techRowsSvg}

  <!-- Live Orbit Buddy Overlay (floats directly over window, zero extra blank space) -->
  <g class="orbit-roam">
    <g class="orbit-bob">
      <ellipse cx="26" cy="51" rx="15" ry="3" fill="#000000" opacity="0.55"/>
      <svg x="0" y="0" width="52" height="52" viewBox="0 0 72 72" overflow="hidden">
        <image href="${orbitUri}" x="0" y="0" width="864" height="72" class="orbit-frames"/>
      </svg>
    </g>
  </g>
</svg>
`;
}

/**
 * 2. Projects Section Header Bar
 */
function renderProjectsHeaderSvg(t) {
  const W = 860;
  const H = 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.headerBg}" stroke="${t.border}" stroke-width="1.5"/>
  <text x="16" y="21" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${t.fg}">PROJECTS</text>
</svg>
`;
}

/**
 * 3. Individual Clickable Project Card with Real App Logo (3-up grid: 286 x 96)
 */
function renderProjectCardSvg(t, project) {
  const W = 286;
  const H = 96;

  const logoPath = t.name === "light" && project.logoLight ? project.logoLight : project.logo;
  let logoMarkup = "";
  if (logoPath.endsWith(".svg")) {
    logoMarkup = inlineSvg(logoPath, 19, 19, 28, 28, {
      color: t.fg,
      darkFix: false,
    });
  } else {
    const uri = pngDataUri(logoPath);
    if (project.logoWide) {
      logoMarkup = `<image href="${uri}" x="16" y="19" width="34" height="28" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      logoMarkup = `<image href="${uri}" x="19" y="19" width="28" height="28" preserveAspectRatio="xMidYMid meet"/>`;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1.25"/>
  <!-- Real App Logo Slot -->
  <rect x="14" y="14" width="38" height="38" rx="7" fill="${t.tileBg}" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${logoMarkup}
  <!-- Name + Arrow -->
  <text x="62" y="30" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="${t.fg}">${esc(project.name)}</text>
  <text x="${W - 15}" y="30" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="${t.accent}">↗</text>
  <!-- Concise Description -->
  <text x="62" y="48" font-family="${FONT_SANS}" font-size="11.2" font-weight="400" fill="${t.muted}">${esc(project.desc)}</text>
  <!-- Subtle Stack Line -->
  <line x1="14" y1="62" x2="${W - 14}" y2="62" stroke="${t.borderSubtle}" stroke-width="1"/>
  <text x="15" y="79" font-family="${FONT_MONO}" font-size="10.2" font-weight="500" fill="${t.dim}">${esc(project.stack)}</text>
</svg>
`;
}

/**
 * 4. Linux Fastfetch Section
 */
function renderFastfetchSvg(t) {
  const W = 860;
  const H = 228;

  const asciiLines = [
    "            .-/+oossssoo+/-.            ",
    "        `:+ssssssssssssssssss+:`        ",
    "      -+ssssssssssssssssssyyssss+-      ",
    "    .ossssssssssssssssssdMMMNysssso.    ",
    "   /ssssssssssshdmmNNmmyNMMMMhssssss/   ",
    "  +ssssssssshmydMMMMMMMNddddyssssssss+  ",
    " /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/ ",
    ".ssssssssdMMMNhsssssssssshNMMMdssssssss.",
    "+sssshhhyNMMNyssssssssssssyNMMMysssssss+",
    "ossyNMMMNyMMhsssssssssssssshmmmhssssssso",
    "+sssshhhyNMMNyssssssssssssyNMMMysssssss+",
    ".ssssssssdMMMNhsssssssssshNMMMdssssssss.",
    " /sssssssshNMMMyhhyyyyhdNMMMNhssssssss/ ",
    "  +sssssssssdmydMMMMMMMMddddyssssssss+  ",
    "   /ssssssssssshdmNNNNmyNMMMMhssssss/   ",
    "    .ossssssssssssssssssdMMMNysssso.    ",
    "      -+sssssssssssssssssyyyssss+-      ",
    "        `:+ssssssssssssssssss+:`        ",
    "            .-/+oossssoo+/-.            ",
  ];

  const asciiSvg = asciiLines
    .map((line, i) => {
      const spans = line
        .replace(/([yhdmnMN]+)/g, `§§FG§§$1§§END§§`)
        .split(/(§§FG§§.*?§§END§§)/g)
        .filter(Boolean)
        .map((chunk) => {
          if (chunk.startsWith("§§FG§§")) {
            return `<tspan fill="${t.fg}">${esc(chunk.slice(6, -7))}</tspan>`;
          }
          return esc(chunk);
        })
        .join("");
      return `<text x="128" y="${56 + i * 8.4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" xml:space="preserve" fill="${t.accent}">${spans}</text>`;
    })
    .join("\n  ");

  const [userPart, hostPart] = config.fastfetch.userHost.split("@");
  const rowsSvg = config.fastfetch.rows
    .map((r, i) => {
      const y = 85 + i * 19;
      return `
  <text x="272" y="${y}" font-family="${FONT_MONO}" font-size="12" font-weight="600" fill="${t.muted}">${esc(r.key)}</text>
  <text x="374" y="${y}" font-family="${FONT_MONO}" font-size="12" font-weight="500" fill="${t.fg}">${esc(r.value)}</text>`;
    })
    .join("");

  const swatches = ["#181818", "#e75c3a", "#f08a6b", "#9a9a9a", "#525252", "#c7c7c6", "#f8f8f8"];
  const swatchSvg = swatches
    .map(
      (c, i) =>
        `<rect x="${666 + i * 24}" y="196" width="18" height="10" rx="2" fill="${c}" stroke="${t.border}" stroke-width="0.6"/>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <defs>
    <clipPath id="ffHead-${t.name}">
      <path d="M1.5 6.5 Q1.5 1.5 6.5 1.5 L${W - 6.5} 1.5 Q${W - 1.5} 1.5 ${W - 1.5} 6.5 L${W - 1.5} 32 L1.5 32 Z"/>
    </clipPath>
  </defs>

  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>

  <!-- Header Bar -->
  <g clip-path="url(#ffHead-${t.name})">
    <rect x="1" y="1" width="${W - 2}" height="31" fill="${t.headerBg}"/>
    <text x="18" y="20.5" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${t.fg}">FASTFETCH</text>
  </g>
  <line x1="1" y1="32" x2="${W - 1}" y2="32" stroke="${t.border}" stroke-width="1"/>

  <!-- Left ASCII Panel -->
  <rect x="16" y="43" width="224" height="171" rx="5" fill="${t.surface}" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${asciiSvg}

  <!-- Right Spec Sheet -->
  <text x="272" y="59" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${t.accent}">${esc(userPart)}<tspan fill="${t.dim}">@</tspan><tspan fill="${t.fg}">${esc(hostPart || "")}</tspan></text>
  <line x1="272" y1="67" x2="520" y2="67" stroke="${t.border}" stroke-width="1"/>
  ${rowsSvg}

  <!-- Color Swatches -->
  ${swatchSvg}
</svg>
`;
}

/**
 * 5. Bottom Link Button Card with Real Iconify Icon (2x3 grid: 286 x 46)
 */
function renderLinkCardSvg(t, link) {
  const W = 286;
  const H = 46;
  const isPrimary = Boolean(link.primary);

  const bg = isPrimary ? t.accent : t.surface;
  const border = isPrimary ? t.accent : t.border;
  const fg = isPrimary ? t.accentFg : t.fg;
  const arrow = isPrimary ? t.accentFg : t.accent;
  const iconColor = isPrimary ? t.accentFg : t.fg;

  const iconSvg = inlineSvg(`icons/${link.icon}.svg`, 16, 15, 16, 16, {
    color: iconColor,
    darkFix: false,
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="${bg}" stroke="${border}" stroke-width="1.25"/>
  ${iconSvg}
  <text x="41" y="27.5" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="${fg}">${esc(link.label)}</text>
  <text x="${W - 16}" y="27.5" text-anchor="end" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${arrow}">↗</text>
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

function buildReadme(hashes, enabledThemes) {
  const heroBlock = `<a href="${config.links[0].url}">${mediaTag("hero", "100%", `${config.firstName} ${config.lastName} — ${config.role}`, hashes, enabledThemes)}</a>`;
  const projectsHeader = mediaTag("projects-header", "100%", "Projects", hashes, enabledThemes);

  // 3x3 projects grid
  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 3) {
    const row = config.projects
      .slice(i, i + 3)
      .map((p, offset) => {
        const idx = i + offset + 1;
        return `<a href="${p.url}">${mediaTag(`project-${idx}`, "33.333%", `${p.name}: ${p.desc}`, hashes, enabledThemes)}</a>`;
      })
      .join("");
    projectRows.push(row);
  }
  const projectsGrid = projectRows.join("<br>");

  const fastfetchBlock = `<a href="https://github.com/${config.username}/grub-themes">${mediaTag("fastfetch", "100%", `Fastfetch — ${config.fastfetch.userHost}`, hashes, enabledThemes)}</a>`;

  // 2x3 links grid (exact 6 links)
  const linkRows = [];
  for (let i = 0; i < config.links.length; i += 3) {
    const row = config.links
      .slice(i, i + 3)
      .map((l, offset) => {
        const idx = i + offset + 1;
        return `<a href="${l.url}">${mediaTag(`link-${idx}`, "33.333%", l.label, hashes, enabledThemes)}</a>`;
      })
      .join("");
    linkRows.push(row);
  }
  const linksGrid = linkRows.join("<br>");

  return `<!-- Generated by scripts/generate.mjs from profile.config.json -->
<div align="center">

${heroBlock}

${projectsHeader}<br>${projectsGrid}

${fastfetchBlock}

${linksGrid}

</div>
`;
}

async function main() {
  const themesArg = process.argv.find((a) => a.startsWith("--themes="));
  const enabledNames = themesArg
    ? themesArg.replace("--themes=", "").split(",").filter((n) => THEMES[n])
    : ["dark", "light"];

  // Clean previous generated SVGs so stale files don't linger
  if (fs.existsSync(OUT_DIR)) {
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (f.endsWith(".svg")) fs.unlinkSync(path.join(OUT_DIR, f));
    }
  } else {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const stats = await fetchLiveStats();
  const hashes = {};

  for (const name of enabledNames) {
    const theme = THEMES[name];
    hashes[`hero-${name}`] = writeSvg(`hero-${name}.svg`, renderHeroSvg(theme, stats));
    hashes[`projects-header-${name}`] = writeSvg(
      `projects-header-${name}.svg`,
      renderProjectsHeaderSvg(theme)
    );
    config.projects.forEach((p, idx) => {
      const base = `project-${idx + 1}-${name}`;
      hashes[base] = writeSvg(`${base}.svg`, renderProjectCardSvg(theme, p));
    });
    hashes[`fastfetch-${name}`] = writeSvg(`fastfetch-${name}.svg`, renderFastfetchSvg(theme));
    config.links.forEach((l, idx) => {
      const base = `link-${idx + 1}-${name}`;
      hashes[base] = writeSvg(`${base}.svg`, renderLinkCardSvg(theme, l));
    });
  }

  const readme = buildReadme(hashes, enabledNames);
  fs.writeFileSync(README_PATH, readme, "utf8");
  console.log(`[done] Generated ${Object.keys(hashes).length} SVGs (${enabledNames.join(", ")}) and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
