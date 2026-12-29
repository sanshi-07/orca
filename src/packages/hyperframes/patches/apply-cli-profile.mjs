// Restrict the vendored HyperFrames CLI to the commands orca-agent actually uses.
//
// Kept: preview / render / lint / check / validate / timeline / doctor.
// Removed loaders stay dead code in dist but are unreachable from the CLI.
// Re-run after replacing `dist/` from a new upstream build:
//
//   npm run patch:hyperframes   (in src/packages/hyperframes)
//   or: node patches/apply-cli-profile.mjs && node patches/apply-runtime-fallbacks.mjs && node patches/apply-studio-profile.mjs && node patches/apply-studio-cn.mjs
//
// Every edit is idempotent; a missing anchor fails loudly.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, "..", "dist");

const KEEP = [
  "preview",
  "render",
  "lint",
  "check",
  "validate",
  "timeline",
  "doctor",
];
const keepSet = new Set(KEEP);

const HELP = `var GROUPS = [
  {
    title: "Getting Started",
    commands: [
      ["preview", "Start the studio for previewing compositions"],
      ["render", "Render a composition to MP4 or WebM"]
    ]
  },
  {
    title: "Project",
    commands: [
      ["lint", "Validate a composition for common mistakes"],
      ["check", "Run lint, runtime validation, and layout inspection as one gate"],
      [
        "validate",
        "Runtime-validate a composition in headless Chrome (JS errors, missing assets, contrast)"
      ],
      ["timeline", "Print the project's tracks and clips"]
    ]
  },
  {
    title: "Tooling",
    commands: [
      ["doctor", "Check system dependencies and environment"]
    ]
  },
];`;

const EXAMPLES = `var ROOT_EXAMPLES = [
  ["Start the live preview studio", "hyperframes preview"],
  ["Render to MP4", "hyperframes render -o out.mp4"],
  ["Validate your composition", "hyperframes lint"],
  ["Check system dependencies", "hyperframes doctor"]
];`;

function rewriteLoaders() {
  const file = path.join(distDir, "cli.js");
  let text = fs.readFileSync(file, "utf8");
  const match = /var commandLoaders = \{([\s\S]*?)\n\};/.exec(text);
  if (!match) {
    throw new Error("[cli-profile] commandLoaders anchor not found; re-derive the patch");
  }
  const lines = match[1].split("\n").filter((line) => line.trim());
  const kept = [];
  const found = new Set();
  for (const line of lines) {
    const keyMatch = /^\s*(?:"([^"]+)"|([a-zA-Z-]+))\s*:/.exec(line);
    if (!keyMatch) continue;
    const key = keyMatch[1] ?? keyMatch[2];
    if (keepSet.has(key)) {
      kept.push(line);
      found.add(key);
    }
  }
  for (const key of KEEP) {
    if (!found.has(key)) {
      throw new Error(`[cli-profile] loader "${key}" not found; re-derive the patch`);
    }
  }
  const block = `var commandLoaders = {\n${kept.join("\n")}\n};`;
  if (match[0] !== block) {
    text = text.slice(0, match.index) + block + text.slice(match.index + match[0].length);
    fs.writeFileSync(file, text);
    return true;
  }
  return false;
}

function rewriteHelp() {
  const file = fs
    .readdirSync(distDir)
    .filter((name) => /^help-.*\.js$/.test(name))
    .map((name) => path.join(distDir, name))
    .find((candidate) => fs.readFileSync(candidate, "utf8").includes("var GROUPS = ["));
  if (!file) throw new Error("[cli-profile] help module with GROUPS not found");

  let text = fs.readFileSync(file, "utf8");
  let changed = false;
  for (const [name, replacement] of [
    ["GROUPS", HELP],
    ["ROOT_EXAMPLES", EXAMPLES],
  ]) {
    const pattern = new RegExp(`var ${name} = \\[[\\s\\S]*?\\n\\];`);
    const match = pattern.exec(text);
    if (!match) {
      throw new Error(`[cli-profile] ${name} anchor not found; re-derive the patch`);
    }
    if (match[0] !== replacement) {
      text = text.slice(0, match.index) + replacement + text.slice(match.index + match[0].length);
      changed = true;
    }
  }
  if (changed) fs.writeFileSync(file, text);

  const groups = /var GROUPS = \[[\s\S]*?\n\];/.exec(text)?.[0] ?? "";
  for (const key of KEEP) {
    if (!groups.includes(`"${key}"`)) {
      throw new Error(`[cli-profile] help is missing kept command "${key}"`);
    }
  }
  for (const key of ["audio", "beats", "capture", "inspect", "keyframes", "snapshot", "add", "open", "layout", "info", "compositions", "normalize-audio"]) {
    if (groups.includes(`"${key}"`)) {
      throw new Error(`[cli-profile] help still lists removed command "${key}"`);
    }
  }
  return changed;
}

const loaders = rewriteLoaders();
const help = rewriteHelp();
console.log(
  `[cli-profile] ${loaders ? "filtered command loaders" : "command loaders already filtered"}; ` +
    `${help ? "rewrote help" : "help already lean"} -> ${path.relative(process.cwd(), distDir)}`,
);