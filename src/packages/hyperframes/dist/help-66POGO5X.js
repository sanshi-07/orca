import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  renderUsage
} from "./chunk-S3S4TGEH.js";
import {
  c,
  isColorSupported
} from "./chunk-JCNPHRGX.js";
import "./chunk-CPHQTXP5.js";
import {
  VERSION
} from "./chunk-3ZATKOWR.js";
import "./chunk-LW33P24U.js";
import "./chunk-XT6MXC7A.js";
import "./chunk-7KDQAD2W.js";
import "./chunk-M2WBOQ2Q.js";

// src/help.ts
import { stripVTControlCharacters } from "util";
var GROUPS = [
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
];
var ROOT_EXAMPLES = [
  ["Start the live preview studio", "hyperframes preview"],
  ["Render to MP4", "hyperframes render -o out.mp4"],
  ["Validate your composition", "hyperframes lint"],
  ["Check system dependencies", "hyperframes doctor"]
];
async function loadExamples(name, parentName) {
  if (parentName && parentName !== "hyperframes") {
    const examples = await tryLoadExamples(`./commands/${parentName}/${name}.js`);
    if (examples) return examples;
  }
  return await tryLoadExamples(`./commands/${name}.js`);
}
async function tryLoadExamples(modulePath) {
  try {
    const mod = await import(modulePath);
    return mod.examples;
  } catch (err) {
    if (err.code === "ERR_MODULE_NOT_FOUND") return void 0;
    throw err;
  }
}
var STATIC_EXAMPLES = {
  skills: [["Install all skills to all supported AI tools", "hyperframes skills"]]
};
function renderRootHelp() {
  const NAME_COL = 19;
  const CMD_COL = 46;
  const lines = [];
  lines.push(
    `${c.bold("hyperframes")} ${c.dim(`v${VERSION}`)} \u2014 Create and render HTML video compositions`
  );
  lines.push("");
  lines.push(`${c.bold("Usage:")}  hyperframes ${c.cyan("<command>")} [options]`);
  lines.push("");
  for (const group of GROUPS) {
    lines.push(c.bold(`${group.title}:`));
    for (const [name, desc] of group.commands) {
      lines.push(`  ${c.cyan(name.padEnd(NAME_COL))}${desc}`);
    }
    lines.push("");
  }
  lines.push(c.bold("Examples:"));
  for (const [comment, command] of ROOT_EXAMPLES) {
    lines.push(`  ${c.dim("$")} ${command.padEnd(CMD_COL)} ${c.dim(comment)}`);
  }
  lines.push("");
  lines.push(
    `Run ${c.cyan("hyperframes help <command>")} (or ${c.cyan("<command> --help")}) for more information about a command.`
  );
  return lines.join("\n");
}
function formatExamples(examples) {
  const lines = [];
  lines.push(c.bold("Examples:"));
  for (const [comment, command] of examples) {
    lines.push(`  ${c.gray(`# ${comment}`)}`);
    lines.push(`  ${command}`);
    lines.push("");
  }
  return lines.join("\n");
}
async function showUsage(cmd, parent, print = console.log) {
  if (!parent) {
    print(renderRootHelp() + "\n");
    return;
  }
  const meta = await (typeof cmd.meta === "function" ? cmd.meta() : cmd.meta);
  const usage = await renderUsage(cmd, parent);
  print((isColorSupported ? usage : stripVTControlCharacters(usage)) + "\n");
  const name = meta?.name;
  if (name) {
    const parentMeta = await (typeof parent.meta === "function" ? parent.meta() : parent.meta);
    const parentName = parentMeta?.name;
    const examples = STATIC_EXAMPLES[name] ?? await loadExamples(name, parentName);
    if (examples) {
      print(formatExamples(examples) + "\n");
    }
  }
}
export {
  showUsage
};
