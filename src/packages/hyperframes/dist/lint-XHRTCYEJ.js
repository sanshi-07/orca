import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  formatLintFindings
} from "./chunk-YFBUXPQB.js";
import {
  trackLintRun
} from "./chunk-FVFRJZSR.js";
import {
  isUnderCompositions,
  resolveLintTarget
} from "./chunk-4YLCMYG7.js";
import {
  withMeta
} from "./chunk-NWOZEDHU.js";
import "./chunk-XUXSGJ5D.js";
import "./chunk-ZAS4AJ56.js";
import "./chunk-PXVQOMKL.js";
import "./chunk-OWF6AKM6.js";
import "./chunk-DMW5SSUN.js";
import "./chunk-BR2JQQC5.js";
import "./chunk-6EM3TFCW.js";
import {
  defineCommand
} from "./chunk-DL4OD7IA.js";
import "./chunk-S3S4TGEH.js";
import "./chunk-NZ277IF4.js";
import {
  getRunId
} from "./chunk-54HJ63Q2.js";
import "./chunk-ISN5GRYI.js";
import "./chunk-GR2E54E6.js";
import {
  failureMessage,
  jsonFailure
} from "./chunk-V76GJYCS.js";
import {
  setCommandExitCode
} from "./chunk-U7M4SZUB.js";
import {
  c
} from "./chunk-JCNPHRGX.js";
import "./chunk-CPHQTXP5.js";
import "./chunk-3ZATKOWR.js";
import "./chunk-QBXDU24O.js";
import "./chunk-Q5X2B5WT.js";
import "./chunk-KELWYH4G.js";
import "./chunk-HXHK7FSQ.js";
import "./chunk-LW33P24U.js";
import "./chunk-XT6MXC7A.js";
import "./chunk-TQF4S2S5.js";
import {
  lintProject,
  unmountedNotice
} from "./chunk-VB45WH2L.js";
import "./chunk-Z4ZWVGVR.js";
import "./chunk-NH5B42KQ.js";
import "./chunk-RADFYYSJ.js";
import "./chunk-LEC4V7YB.js";
import "./chunk-FR7YBU3H.js";
import "./chunk-DZWAYZG2.js";
import "./chunk-R5GEQYQY.js";
import "./chunk-6A42AIMO.js";
import "./chunk-WC4MTXGN.js";
import "./chunk-2CXND3TV.js";
import {
  terminalLines,
  terminalText
} from "./chunk-GN46B4SM.js";
import "./chunk-Z3JTZVMR.js";
import "./chunk-FLJUAHZW.js";
import "./chunk-RQVDTPGD.js";
import "./chunk-WFQJ6EJ6.js";
import "./chunk-7KDQAD2W.js";
import "./chunk-UFJ6ITCI.js";
import "./chunk-OHXZRXE5.js";
import "./chunk-M2WBOQ2Q.js";

// src/commands/lint.ts
var examples = [
  ["Lint the current project", "hyperframes lint"],
  ["Lint a specific directory", "hyperframes lint ./my-video"],
  ["Lint one composition file", "hyperframes lint ./my-video/compositions/intro.html"],
  ["Output findings as JSON", "hyperframes lint --json"],
  ["Include info-level findings", "hyperframes lint --verbose"]
];
var lint_default = defineCommand({
  meta: {
    name: "lint",
    description: "Validate a composition for common mistakes"
  },
  args: {
    dir: {
      type: "positional",
      description: "Project directory, or one composition .html file",
      required: false
    },
    json: {
      type: "boolean",
      description: "Output findings as JSON",
      default: false
    },
    verbose: {
      type: "boolean",
      description: "Show info-level findings (hidden by default)",
      default: false
    },
    "include-unmounted": {
      type: "boolean",
      description: "Also lint compositions/ files that index.html never mounts",
      default: false
    },
    "lint-verbose": {
      type: "boolean",
      description: "Same as --verbose (render, preview and publish spell it --lint-verbose)",
      default: false
    }
  },
  async run({ args }) {
    try {
      const verbose = Boolean(args.verbose || args["lint-verbose"]);
      const { project, entryFile } = resolveLintTarget(args.dir);
      const startedAt = Date.now();
      const lintResult = await lintProject(
        project.dir,
        entryFile,
        entryFile && isUnderCompositions(project.dir, entryFile) ? { isSubComposition: true } : void 0,
        { includeUnmounted: Boolean(args["include-unmounted"]) }
      );
      const unmounted = lintResult.unmountedCompositions ?? [];
      trackLintRun(project.dir, lintResult, {
        command: "lint",
        durationMs: Date.now() - startedAt,
        ...getRunId() !== void 0 ? { runId: getRunId() } : {}
      });
      if (args.json) {
        const allFindings = lintResult.results.flatMap((r) => r.result.findings);
        const combined = {
          ok: lintResult.totalErrors === 0,
          errorCount: lintResult.totalErrors,
          warningCount: lintResult.totalWarnings,
          infoCount: lintResult.totalInfos,
          findings: verbose ? allFindings : allFindings.filter((f) => f.severity !== "info"),
          filesScanned: lintResult.results.length,
          unmountedCompositions: unmounted
        };
        console.log(JSON.stringify(withMeta(combined), null, 2));
        setCommandExitCode(combined.ok ? 0 : 1);
        return;
      }
      const fileCount = lintResult.results.length;
      const fileLabel = fileCount === 1 ? lintResult.results[0]?.file ?? "index.html" : `${fileCount} files`;
      console.log(
        `${c.accent("\u25C6")}  Linting ${c.accent(terminalText(`${project.name}/${fileLabel}`))}`
      );
      if (unmounted.length > 0) console.log(c.dim(unmountedNotice(unmounted.length)));
      console.log();
      if (lintResult.totalErrors === 0 && lintResult.totalWarnings === 0) {
        console.log(`${c.success("\u25C7")}  ${c.success("0 errors, 0 warnings")}`);
        return;
      }
      const lines = formatLintFindings(lintResult, {
        showElementId: true,
        showSummary: true,
        verbose
      });
      for (const line of lines) console.log(line);
      setCommandExitCode(lintResult.totalErrors > 0 ? 1 : 0);
      return;
    } catch (err) {
      const message = failureMessage(err);
      if (args.json) {
        console.log(
          JSON.stringify(
            withMeta({
              ...jsonFailure("runtime_error", message),
              findings: [],
              errorCount: 0,
              warningCount: 0,
              infoCount: 0,
              filesScanned: 0
            }),
            null,
            2
          )
        );
        setCommandExitCode(1);
        return;
      }
      console.error(terminalLines(message));
      setCommandExitCode(1);
    }
  }
});
export {
  lint_default as default,
  examples
};
