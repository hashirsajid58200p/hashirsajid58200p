#!/usr/bin/env node
/**
 * Custom Retro OS Window GitHub Profile Generator for Hashir Sajid (@hashirsajid58200p)
 * - Zero external dependencies (Node.js >= 18)
 * - Fetches live GitHub + NPM stats with graceful cached fallback (data/stats.json)
 * - Generates Dual-Theme (Dark + Light) SVGs matching Portfolio-Website's exact OKLCH palette
 * - Auto-updates README.md with <picture> dark/light sources and cache-busting hashes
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
const OUT_DIR = path.join(ROOT, "assets", "generated");
const README_PATH = path.join(ROOT, "README.md");

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

// Exact Portfolio-Website OKLCH -> sRGB Hex palettes
const THEMES = {
  dark: {
    name: "dark",
    bg: "#0a0a0a",
    surface: "#111111",
    surfaceAlt: "#161616",
    border: "#353535",
    borderSubtle: "#222222",
    fg: "#f8f8f8",
    muted: "#9a9a9a",
    dim: "#686868",
    accent: "#e75c3a",
    accentSoft: "rgba(231, 92, 58, 0.16)",
    accentBorder: "rgba(231, 92, 58, 0.45)",
    accentFg: "#ffffff",
    barBg: "#f2f2f2",
    barFg: "#0a0a0a",
    barMuted: "#4a4a4a",
    dotBase: "#ffffff",
    pillBg: "#1a1a1a",
    pillBorder: "#2e2e2e",
  },
  light: {
    name: "light",
    bg: "#fcfcfb",
    surface: "#f3f3f1",
    surfaceAlt: "#ebebea",
    border: "#c7c7c6",
    borderSubtle: "#dfdfd9",
    fg: "#0d0d0d",
    muted: "#484848",
    dim: "#727272",
    accent: "#e75c3a",
    accentSoft: "rgba(231, 92, 58, 0.11)",
    accentBorder: "rgba(231, 92, 58, 0.45)",
    accentFg: "#fcfcfb",
    barBg: "#121212",
    barFg: "#fcfcfb",
    barMuted: "#a8a8a8",
    dotBase: "#181818",
    pillBg: "#ebebea",
    pillBorder: "#d2d2ce",
  },
};

const FONT_SANS =
  "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', monospace";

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
    publicRepos: 53,
    followers: 23,
    grubStars: 101,
    npmDownloads: 4967,
    updatedAt: new Date().toISOString(),
  };
}

async function fetchLiveStats() {
  const cached = loadCachedStats();
  const next = { ...cached };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

  // 1. GitHub GraphQL (when token is available)
  if (token) {
    try {
      const query = `
        query($login: String!) {
          user(login: $login) {
            followers { totalCount }
            repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
              totalCount
              nodes {
                name
                stargazerCount
              }
            }
            contributionsCollection {
              contributionCalendar {
                totalContributions
              }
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
          const grubStars = repos
            .filter((r) => /grub-theme/i.test(r.name))
            .reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
          const contributions = user.contributionsCollection?.contributionCalendar?.totalContributions;

          if (typeof contributions === "number" && contributions > 0) next.contributions = contributions;
          if (totalStars > 0) next.totalStars = totalStars;
          if (typeof user.repositories?.totalCount === "number") next.publicRepos = user.repositories.totalCount;
          if (typeof user.followers?.totalCount === "number") next.followers = user.followers.totalCount;
          if (grubStars > 0) next.grubStars = grubStars;
          console.log(
            `[github] contributions=${next.contributions} stars=${next.totalStars} repos=${next.publicRepos} grubStars=${next.grubStars}`
          );
        }
      } else {
        console.warn(`[github] GraphQL HTTP ${res.status}, using cached stats`);
      }
    } catch (err) {
      console.warn(`[github] GraphQL fetch failed (${err.message}), using cached stats`);
    }
  } else {
    // Fallback to public REST API when running locally without GITHUB_TOKEN
    try {
      const uRes = await fetch(`https://api.github.com/users/${config.username}`, {
        headers: { "User-Agent": "hashirsajid58200p-profile-generator" },
      });
      if (uRes.ok) {
        const u = await uRes.json();
        if (typeof u.public_repos === "number") next.publicRepos = u.public_repos;
        if (typeof u.followers === "number") next.followers = u.followers;
      }
      const rRes = await fetch(
        `https://api.github.com/users/${config.username}/repos?per_page=100&type=owner`,
        { headers: { "User-Agent": "hashirsajid58200p-profile-generator" } }
      );
      if (rRes.ok) {
        const repos = await rRes.json();
        if (Array.isArray(repos)) {
          const owned = repos.filter((r) => !r.fork);
          next.totalStars = owned.reduce((s, r) => s + (r.stargazers_count || 0), 0);
          next.grubStars = owned
            .filter((r) => /grub-theme/i.test(r.name))
            .reduce((s, r) => s + (r.stargazers_count || 0), 0);
        }
      }
    } catch (err) {
      console.warn(`[github] REST fallback skipped (${err.message})`);
    }
  }

  // 2. NPM Registry Downloads (public, no key needed)
  if (config.npmPackage) {
    try {
      const npmRes = await fetch(
        `https://api.npmjs.org/downloads/point/last-year/${encodeURIComponent(config.npmPackage)}`,
        { headers: { "User-Agent": "hashirsajid58200p-profile-generator" } }
      );
      if (npmRes.ok) {
        const npmJson = await npmRes.json();
        if (typeof npmJson.downloads === "number" && npmJson.downloads >= 0) {
          next.npmDownloads = npmJson.downloads;
          console.log(`[npm] ${config.npmPackage} downloads(1y)=${next.npmDownloads}`);
        }
      }
    } catch (err) {
      console.warn(`[npm] fetch failed (${err.message}), using cached downloads`);
    }
  }

  next.updatedAt = new Date().toISOString();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATS_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return next;
}

/**
 * Generates the signature dotted 3D particle wave from Hashir's Portfolio hero
 */
function buildParticleWave(t, ox, oy, w, h) {
  const cols = 26;
  const rows = 11;
  const dots = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1); // 0..1 depth
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1); // 0..1 horizontal
      const wave1 = Math.sin(u * Math.PI * 2.4 + v * 2.2) * 16;
      const wave2 = Math.cos(u * Math.PI * 1.4 - v * 3.1) * 10;
      const x = ox + 14 + u * (w - 28) + (v - 0.5) * 12;
      const y = oy + 28 + v * (h - 62) + (wave1 + wave2) * 0.58;
      const ridge = (wave1 + wave2 + 26) / 52; // 0..1 height
      const isAccent = ridge > 0.72 && (c + r) % 3 === 0;
      const radius = (0.9 + ridge * 1.25).toFixed(2);
      const opacity = (0.16 + ridge * 0.74).toFixed(2);
      const fill = isAccent ? t.accent : t.dotBase;
      const cls = isAccent ? ' class="pulse-dot"' : "";
      dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="${fill}" opacity="${opacity}"${cls}/>`);
    }
  }
  return dots.join("\n    ");
}

/**
 * 1. Hero + Live Telemetry + Tech Stack (Top Retro OS Window)
 */
function renderHeroSvg(t, stats) {
  const W = 860;
  const H = 512;

  const waveDots = buildParticleWave(t, 574, 52, 258, 152);

  // Build Tech Stack rows
  const stackStartY = 368;
  const stackRowGap = 27;
  const stackRowsSvg = config.techStack
    .map((group, idx) => {
      const y = stackStartY + idx * stackRowGap;
      const line = group.items.join("  ·  ");
      return `
    <g transform="translate(28, ${y})">
      <rect x="0" y="-12" width="64" height="18" rx="3" fill="${t.accentSoft}" stroke="${t.accentBorder}" stroke-width="1"/>
      <text x="32" y="1" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="700" letter-spacing="0.8" fill="${t.accent}">${esc(group.label)}</text>
      <text x="80" y="1" font-family="${FONT_MONO}" font-size="12.5" font-weight="500" fill="${t.fg}">${esc(line)}</text>
    </g>`;
    })
    .join("");

  const metrics = [
    { label: "CONTRIBUTIONS · 1Y", value: fmtNum(stats.contributions), accent: true },
    { label: "GITHUB STARS", value: fmtNum(stats.totalStars), accent: false },
    { label: "PUBLIC REPOS", value: fmtNum(stats.publicRepos), accent: false },
    { label: "NPM DOWNLOADS · 1Y", value: fmtNum(stats.npmDownloads), accent: false },
  ];

  const colW = (W - 56) / 4;
  const metricsSvg = metrics
    .map((m, idx) => {
      const x = 28 + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${x - 10}" y1="258" x2="${x - 10}" y2="306" stroke="${t.borderSubtle}" stroke-width="1"/>`
          : "";
      return `
    ${divider}
    <text x="${x}" y="272" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="0.9" fill="${t.muted}">${esc(m.label)}</text>
    <text x="${x}" y="302" font-family="${FONT_SANS}" font-size="25" font-weight="800" letter-spacing="-0.6" fill="${m.accent ? t.accent : t.fg}">${esc(m.value)}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <style>
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes pulseDot {
      0%, 100% { opacity: 0.95; }
      50% { opacity: 0.35; }
    }
    .cursor-blink { animation: blink 1.1s steps(1, end) infinite; }
    .pulse-dot { animation: pulseDot 2.8s ease-in-out infinite; }
    .status-pulse { animation: pulseDot 2s ease-in-out infinite; }
  </style>

  <!-- Outer Retro OS Window Frame -->
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>

  <!-- Subtle background dot texture in hero -->
  <defs>
    <pattern id="grid-${t.name}" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="0.7" fill="${t.borderSubtle}" opacity="0.7"/>
    </pattern>
    <clipPath id="titleClip-${t.name}">
      <path d="M1.5 6.5 Q1.5 1.5 6.5 1.5 L${W - 6.5} 1.5 Q${W - 1.5} 1.5 ${W - 1.5} 6.5 L${W - 1.5} 34 L1.5 34 Z"/>
    </clipPath>
    <clipPath id="waveClip-${t.name}">
      <rect x="574" y="52" width="258" height="152" rx="4"/>
    </clipPath>
  </defs>

  <rect x="2" y="34" width="${W - 4}" height="186" fill="url(#grid-${t.name})"/>

  <!-- Retro OS Title Bar -->
  <g clip-path="url(#titleClip-${t.name})">
    <rect x="1" y="1" width="${W - 2}" height="33" fill="${t.barBg}"/>
    <!-- Window app icon -->
    <rect x="14" y="10" width="14" height="14" rx="2" fill="${t.accent}"/>
    <path d="M18 14 L24 17 L18 20 Z" fill="${t.accentFg}"/>
    <text x="36" y="21.5" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" letter-spacing="0.4" fill="${t.barFg}">${esc(config.windowTitle)}</text>
    <rect x="120" y="12" width="6" height="11" fill="${t.accent}" class="cursor-blink"/>
    <!-- Brand mark centered-right -->
    <text x="720" y="21" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${t.barMuted}">&lt;HS<tspan fill="${t.accent}">/&gt;</tspan></text>
    <!-- Window controls -->
    <line x1="786" y1="19" x2="796" y2="19" stroke="${t.barFg}" stroke-width="1.6"/>
    <rect x="807" y="13" width="10" height="9" fill="none" stroke="${t.barFg}" stroke-width="1.5"/>
    <path d="M829 13 L838 22 M838 13 L829 22" stroke="${t.accent}" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <line x1="1" y1="34" x2="${W - 1}" y2="34" stroke="${t.border}" stroke-width="1"/>

  <!-- Hero Left Identity -->
  <text x="28" y="64" font-family="${FONT_MONO}" font-size="12.5" font-weight="500" fill="${t.muted}">${esc(config.handle)}</text>
  <!-- Open to Work pill -->
  <rect x="184" y="49" width="114" height="20" rx="10" fill="${t.pillBg}" stroke="${t.accentBorder}" stroke-width="1"/>
  <circle cx="197" cy="59" r="3.2" fill="${t.accent}" class="status-pulse"/>
  <text x="206" y="62.5" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="0.7" fill="${t.fg}">${esc(config.statusBadge)}</text>

  <!-- Big Stacked Name -->
  <text x="26" y="114" font-family="${FONT_SANS}" font-size="46" font-weight="900" letter-spacing="-1.6" fill="${t.fg}">${esc(config.firstName)}</text>
  <text x="26" y="158" font-family="${FONT_SANS}" font-size="46" font-weight="900" letter-spacing="-1.6" fill="${t.accent}">${esc(config.lastName)}</text>

  <!-- Role + Subtitle -->
  <text x="28" y="185" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" letter-spacing="0.8" fill="${t.fg}">${esc(config.role)}<tspan fill="${t.accent}">  //  </tspan><tspan fill="${t.muted}" font-weight="500">&lt;HS/&gt;</tspan></text>
  <text x="28" y="205" font-family="${FONT_MONO}" font-size="10.8" font-weight="500" letter-spacing="0.8" fill="${t.dim}">${esc(config.subRole)}</text>

  <!-- Hero Right: Portfolio Dotted Particle Wave Visual -->
  <rect x="574" y="52" width="258" height="152" rx="4" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  <g clip-path="url(#waveClip-${t.name})">
    ${waveDots}
  </g>
  <!-- Corner accent brackets -->
  <path d="M574 64 L574 52 L586 52" stroke="${t.accent}" stroke-width="2" fill="none"/>
  <path d="M820 52 L832 52 L832 64" stroke="${t.accent}" stroke-width="2" fill="none"/>
  <path d="M574 192 L574 204 L586 204" stroke="${t.accent}" stroke-width="2" fill="none"/>
  <path d="M820 204 L832 204 L832 192" stroke="${t.accent}" stroke-width="2" fill="none"/>
  <!-- Small HUD label inside art frame -->
  <rect x="582" y="182" width="66" height="15" rx="2" fill="${t.bg}" opacity="0.88"/>
  <text x="588" y="193" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.8" fill="${t.muted}">WAVE<tspan fill="${t.accent}">.GL</tspan></text>
  <rect x="774" y="182" width="50" height="15" rx="2" fill="${t.bg}" opacity="0.88"/>
  <text x="818" y="193" text-anchor="end" font-family="${FONT_MONO}" font-size="9" font-weight="600" fill="${t.dim}">ONLINE</text>

  <!-- Divider: Hero -> Live Telemetry -->
  <line x1="1" y1="222" x2="${W - 1}" y2="222" stroke="${t.border}" stroke-width="1"/>

  <!-- Live Telemetry Strip -->
  <rect x="1.5" y="222.5" width="${W - 3}" height="96" fill="${t.surface}"/>
  <circle cx="32" cy="241" r="3" fill="${t.accent}"/>
  <text x="42" y="244.5" font-family="${FONT_MONO}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${t.muted}">LIVE TELEMETRY  //  GITHUB + NPM</text>
  <text x="832" y="244.5" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-style="italic" fill="${t.dim}">"${esc(config.tagline)}"</text>
  <line x1="28" y1="252" x2="${W - 28}" y2="252" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${metricsSvg}

  <!-- Divider: Telemetry -> Tech Stack -->
  <line x1="1" y1="319" x2="${W - 1}" y2="319" stroke="${t.border}" stroke-width="1"/>

  <!-- Tech Stack Section Header -->
  <rect x="1.5" y="319.5" width="${W - 3}" height="27" fill="${t.barBg}"/>
  <text x="28" y="337" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" letter-spacing="1.4" fill="${t.barFg}">TECH STACK</text>
  <text x="832" y="337" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1" fill="${t.barMuted}">FULL-STACK · AI · CLOUD · LINUX</text>
  <line x1="1" y1="347" x2="${W - 1}" y2="347" stroke="${t.border}" stroke-width="1"/>

  <!-- Tech Stack Rows -->
  ${stackRowsSvg}
</svg>
`;
}

/**
 * 2. Projects Section Header Bar
 */
function renderProjectsHeaderSvg(t) {
  const W = 860;
  const H = 32;
  const count = String(config.projects.length).padStart(2, "0");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="5" fill="${t.barBg}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="14" y="10" width="5" height="12" rx="1" fill="${t.accent}"/>
  <text x="27" y="20" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" letter-spacing="1.4" fill="${t.barFg}">PROJECTS  //  ${count} SHIPPED</text>
  <text x="842" y="20" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="0.9" fill="${t.barMuted}">CLICK ANY CARD TO OPEN ↗</text>
</svg>
`;
}

/**
 * 3. Individual Clickable Project Card (3-up grid: 286 x 110)
 */
function renderProjectCardSvg(t, project, index, stats) {
  const W = 286;
  const H = 110;
  const num = String(index + 1).padStart(2, "0");

  // Dynamic tag enrichment for live projects
  let tag = project.tag;
  if (project.id === "grub-themes" && stats.grubStars > 0) {
    tag = `${stats.grubStars} STARS`;
  } else if (project.id === "aptus-ai" && stats.npmDownloads > 0) {
    const k =
      stats.npmDownloads >= 1000
        ? `${(stats.npmDownloads / 1000).toFixed(1)}K NPM/YR`
        : `${stats.npmDownloads} NPM/YR`;
    tag = k;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1.25"/>
  <!-- Top accent corner bar -->
  <rect x="3" y="14" width="3" height="16" rx="1" fill="${t.accent}"/>
  <!-- Project Name -->
  <text x="16" y="27" font-family="${FONT_SANS}" font-size="14" font-weight="800" letter-spacing="0.2" fill="${t.fg}">${esc(project.name)}</text>
  <!-- Launch arrow -->
  <text x="${W - 16}" y="27" text-anchor="end" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${t.accent}">↗</text>
  <!-- Description lines -->
  <text x="16" y="49" font-family="${FONT_SANS}" font-size="11.5" font-weight="500" fill="${t.muted}">${esc(project.desc1)}</text>
  <text x="16" y="66" font-family="${FONT_MONO}" font-size="10.2" font-weight="500" fill="${t.dim}">${esc(project.desc2)}</text>
  <!-- Footer row: tag pill + index -->
  <rect x="16" y="77" width="${Math.max(70, tag.length * 7.2 + 16)}" height="18" rx="3" fill="${t.accentSoft}" stroke="${t.accentBorder}" stroke-width="0.9"/>
  <text x="${16 + Math.max(70, tag.length * 7.2 + 16) / 2}" y="89.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.2" font-weight="700" letter-spacing="0.7" fill="${t.accent}">${esc(tag)}</text>
  <text x="${W - 16}" y="89.5" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" fill="${t.dim}">#${num}</text>
</svg>
`;
}

/**
 * 4. Linux Fastfetch Loadout Section
 */
function renderFastfetchSvg(t) {
  const W = 860;
  const H = 228;

  // Clean Ubuntu ASCII emblem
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

  // Two-tone Ubuntu ASCII emblem: orange circle + foreground white/dark spokes
  const asciiSvg = asciiLines
    .map((line, i) => {
      const spans = line
        .replace(/([yhdmnMN]+)/g, `§§FG§§$1§§END§§`)
        .split(/(§§FG§§.*?§§END§§)/g)
        .filter(Boolean)
        .map((chunk) => {
          if (chunk.startsWith("§§FG§§")) {
            const inner = chunk.slice(6, -7);
            return `<tspan fill="${t.fg}">${esc(inner)}</tspan>`;
          }
          return esc(chunk);
        })
        .join("");
      return `<text x="128" y="${55 + i * 8.4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" xml:space="preserve" fill="${t.accent}">${spans}</text>`;
    })
    .join("\n  ");

  const [userPart, hostPart] = config.fastfetch.userHost.split("@");
  const rowsSvg = config.fastfetch.rows
    .map((r, i) => {
      const y = 84 + i * 19;
      return `
  <text x="272" y="${y}" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${t.muted}">${esc(r.key)}</text>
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
      <path d="M1.5 6.5 Q1.5 1.5 6.5 1.5 L${W - 6.5} 1.5 Q${W - 1.5} 1.5 ${W - 1.5} 6.5 L${W - 1.5} 30 L1.5 30 Z"/>
    </clipPath>
  </defs>

  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>

  <!-- Header Bar -->
  <g clip-path="url(#ffHead-${t.name})">
    <rect x="1" y="1" width="${W - 2}" height="29" fill="${t.barBg}"/>
    <rect x="14" y="9" width="5" height="12" rx="1" fill="${t.accent}"/>
    <text x="27" y="19.5" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" letter-spacing="1.4" fill="${t.barFg}">LINUX LOADOUT</text>
    <text x="842" y="19.5" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1" fill="${t.barMuted}">FASTFETCH  //  DAILY DRIVER</text>
  </g>
  <line x1="1" y1="30" x2="${W - 1}" y2="30" stroke="${t.border}" stroke-width="1"/>

  <!-- Left ASCII Panel -->
  <rect x="16" y="42" width="224" height="172" rx="4" fill="${t.surface}" stroke="${t.borderSubtle}" stroke-width="1"/>
  ${asciiSvg}

  <!-- Right Spec Sheet -->
  <text x="272" y="58" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${t.accent}">${esc(userPart)}<tspan fill="${t.dim}">@</tspan><tspan fill="${t.fg}">${esc(hostPart || "")}</tspan></text>
  <line x1="272" y1="66" x2="520" y2="66" stroke="${t.border}" stroke-width="1"/>
  ${rowsSvg}

  <!-- Color Swatches -->
  ${swatchSvg}
</svg>
`;
}

/**
 * 5. Bottom Link Button Card (4-up grid: 215 x 44)
 */
function renderLinkCardSvg(t, link) {
  const W = 215;
  const H = 44;
  const isPrimary = Boolean(link.primary);

  const bg = isPrimary ? t.accent : t.surface;
  const border = isPrimary ? t.accent : t.border;
  const fg = isPrimary ? t.accentFg : t.fg;
  const arrow = isPrimary ? t.accentFg : t.accent;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <rect x="2.5" y="2.5" width="${W - 5}" height="${H - 5}" rx="5" fill="${bg}" stroke="${border}" stroke-width="1.25"/>
  <text x="16" y="26.5" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" letter-spacing="0.2" fill="${fg}">${esc(link.label)}</text>
  <text x="${W - 16}" y="26.5" text-anchor="end" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${arrow}">↗</text>
</svg>
`;
}

function writeSvg(filename, content) {
  const fullPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(fullPath, content, "utf8");
  return shortHash(content);
}

function pictureTag(baseName, widthAttr, alt, hashes) {
  const darkSrc = `./assets/generated/${baseName}-dark.svg?v=${hashes[`${baseName}-dark`]}`;
  const lightSrc = `./assets/generated/${baseName}-light.svg?v=${hashes[`${baseName}-light`]}`;
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${darkSrc}"><source media="(prefers-color-scheme: light)" srcset="${lightSrc}"><img src="${darkSrc}" width="${widthAttr}" alt="${esc(alt)}"></picture>`;
}

function buildReadme(hashes, stats) {
  const heroBlock = `<a href="${config.links[0].url}">${pictureTag("hero", "100%", `${config.firstName} ${config.lastName} — ${config.role}`, hashes)}</a>`;

  const projectsHeader = pictureTag("projects-header", "100%", "Projects Shipped", hashes);

  // 3x3 projects grid
  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 3) {
    const row = config.projects
      .slice(i, i + 3)
      .map((p, offset) => {
        const idx = i + offset + 1;
        return `<a href="${p.url}">${pictureTag(`project-${idx}`, "33.333%", `${p.name}: ${p.desc1}`, hashes)}</a>`;
      })
      .join("");
    projectRows.push(row);
  }
  const projectsGrid = projectRows.join("<br>");

  const fastfetchBlock = `<a href="https://github.com/${config.username}/grub-themes">${pictureTag("fastfetch", "100%", `Linux Loadout — ${config.fastfetch.userHost}`, hashes)}</a>`;

  // 2x4 links grid
  const linkRows = [];
  for (let i = 0; i < config.links.length; i += 4) {
    const row = config.links
      .slice(i, i + 4)
      .map((l, offset) => {
        const idx = i + offset + 1;
        return `<a href="${l.url}">${pictureTag(`link-${idx}`, "25%", l.label, hashes)}</a>`;
      })
      .join("");
    linkRows.push(row);
  }
  const linksGrid = linkRows.join("<br>");

  const updatedDate = stats.updatedAt.slice(0, 10);

  return `<!-- Auto-generated by scripts/generate.mjs from profile.config.json -->
<div align="center">

${heroBlock}

${projectsHeader}<br>${projectsGrid}

${fastfetchBlock}

${linksGrid}

<sub>Auto-synced with GitHub &amp; NPM via GitHub Actions · Last updated ${updatedDate}</sub>

</div>
`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stats = await fetchLiveStats();
  const hashes = {};

  for (const theme of [THEMES.dark, THEMES.light]) {
    hashes[`hero-${theme.name}`] = writeSvg(`hero-${theme.name}.svg`, renderHeroSvg(theme, stats));
    hashes[`projects-header-${theme.name}`] = writeSvg(
      `projects-header-${theme.name}.svg`,
      renderProjectsHeaderSvg(theme)
    );
    config.projects.forEach((p, idx) => {
      const name = `project-${idx + 1}-${theme.name}`;
      hashes[name] = writeSvg(`${name}.svg`, renderProjectCardSvg(theme, p, idx, stats));
    });
    hashes[`fastfetch-${theme.name}`] = writeSvg(`fastfetch-${theme.name}.svg`, renderFastfetchSvg(theme));
    config.links.forEach((l, idx) => {
      const name = `link-${idx + 1}-${theme.name}`;
      hashes[name] = writeSvg(`${name}.svg`, renderLinkCardSvg(theme, l));
    });
  }

  const readme = buildReadme(hashes, stats);
  fs.writeFileSync(README_PATH, readme, "utf8");
  console.log(`[done] Generated ${Object.keys(hashes).length} SVGs and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
