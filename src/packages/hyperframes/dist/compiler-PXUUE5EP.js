import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  CompositionExpansionBudget,
  ENTRY_PAGE,
  FLATTENED_INNER_ROOT_STRIP_ATTRS,
  MAX_COMPOSITION_VARIABLE_STYLE_BYTES,
  MAX_EXPANDED_ELEMENTS,
  REMOTE_SCRIPTS,
  REMOTE_STYLESHEETS,
  addScenePartsManifest,
  assertCompositionFileSize,
  assignBundledRuntimeCompositionIds,
  boundMediaSrc,
  bundleToSingleHtml,
  compileHtml,
  dropAuthoredSvgReferenceAliases,
  emitMountedModuleScripts,
  emitRootCompositionVariableStyles,
  ensureExternalLinkTag,
  ensureExternalScriptTag,
  extractCompiledHtmlParityContract,
  extractStandaloneEntryFromIndex,
  inlineSubCompositions,
  isCompositionTooLargeError,
  parsesAsScript,
  prepareFlattenedInnerRoot,
  validateHyperframeHtmlContract
} from "./chunk-VL7BLEA5.js";
import {
  MAX_COMPOSITION_HTML_BYTES,
  MAX_EXPANDED_COMPOSITION_BYTES
} from "./chunk-VB45WH2L.js";
import {
  AFTER_FONTS_SCRIPT_TYPE,
  AUDIO_GROUP_RENDER_ID_ATTR,
  INLINED_FILE_ATTR,
  MEDIA_RENDER_ID_ATTR,
  RUNTIME_BOOTSTRAP_ATTR,
  assignMediaRenderIds,
  buildVariablesByCompScript,
  clampDurations,
  compileTimingAttrs,
  compositionStyle,
  cssStyleMergeKey,
  dedupeFontFaceRules,
  deferScriptsUntilFonts,
  emitVariablesByCompScript,
  extractResolvedMedia,
  headStyleRuns,
  injectDurations,
  injectScriptsAtHeadStart,
  injectScriptsIntoHtml,
  injectTagsAtHeadStart,
  inlineScriptRuns,
  insertBeforeCloseTag,
  insertRuntimeTag,
  isAlwaysAppliedStyle,
  isJavaScriptType,
  isRuntimeFileUrl,
  isTemplateEntry,
  parseHTMLContent,
  parseHostVariableValues,
  readDeclaredDefaults,
  resolveTimings,
  scopeCssToComposition,
  shouldClampMediaDuration,
  shouldClampResolvedMediaDuration,
  stripEmbeddedRuntimeScripts,
  styleElementsFor,
  wrapScopedCompositionScript
} from "./chunk-NH5B42KQ.js";
import {
  CSS_URL_RE,
  PATH_ATTRS,
  checkSubCompositionUsability,
  isNonRelativeUrl,
  isPathInside
} from "./chunk-RADFYYSJ.js";
import "./chunk-LEC4V7YB.js";
import "./chunk-FR7YBU3H.js";
import "./chunk-DZWAYZG2.js";
import "./chunk-R5GEQYQY.js";
import "./chunk-6A42AIMO.js";
import "./chunk-WC4MTXGN.js";
import "./chunk-2CXND3TV.js";
import "./chunk-GN46B4SM.js";
import "./chunk-Z3JTZVMR.js";
import "./chunk-FLJUAHZW.js";
import "./chunk-WFQJ6EJ6.js";
import "./chunk-OHXZRXE5.js";
import "./chunk-M2WBOQ2Q.js";
export {
  AFTER_FONTS_SCRIPT_TYPE,
  AUDIO_GROUP_RENDER_ID_ATTR,
  CSS_URL_RE,
  CompositionExpansionBudget,
  ENTRY_PAGE,
  FLATTENED_INNER_ROOT_STRIP_ATTRS,
  INLINED_FILE_ATTR,
  MAX_COMPOSITION_HTML_BYTES,
  MAX_COMPOSITION_VARIABLE_STYLE_BYTES,
  MAX_EXPANDED_COMPOSITION_BYTES,
  MAX_EXPANDED_ELEMENTS,
  MEDIA_RENDER_ID_ATTR,
  PATH_ATTRS,
  REMOTE_SCRIPTS,
  REMOTE_STYLESHEETS,
  RUNTIME_BOOTSTRAP_ATTR,
  addScenePartsManifest,
  assertCompositionFileSize,
  assignBundledRuntimeCompositionIds,
  assignMediaRenderIds,
  boundMediaSrc,
  buildVariablesByCompScript,
  bundleToSingleHtml,
  checkSubCompositionUsability,
  clampDurations,
  compileHtml,
  compileTimingAttrs,
  compositionStyle,
  cssStyleMergeKey,
  dedupeFontFaceRules,
  deferScriptsUntilFonts,
  dropAuthoredSvgReferenceAliases,
  emitMountedModuleScripts,
  emitRootCompositionVariableStyles,
  emitVariablesByCompScript,
  ensureExternalLinkTag,
  ensureExternalScriptTag,
  extractCompiledHtmlParityContract,
  extractResolvedMedia,
  extractStandaloneEntryFromIndex,
  headStyleRuns,
  injectDurations,
  injectScriptsAtHeadStart,
  injectScriptsIntoHtml,
  injectTagsAtHeadStart,
  inlineScriptRuns,
  inlineSubCompositions,
  insertBeforeCloseTag,
  insertRuntimeTag,
  isAlwaysAppliedStyle,
  isCompositionTooLargeError,
  isJavaScriptType,
  isNonRelativeUrl,
  isPathInside,
  isRuntimeFileUrl,
  isTemplateEntry,
  parseHTMLContent,
  parseHostVariableValues,
  parsesAsScript,
  prepareFlattenedInnerRoot,
  readDeclaredDefaults,
  resolveTimings,
  scopeCssToComposition,
  shouldClampMediaDuration,
  shouldClampResolvedMediaDuration,
  stripEmbeddedRuntimeScripts,
  styleElementsFor,
  validateHyperframeHtmlContract,
  wrapScopedCompositionScript
};
