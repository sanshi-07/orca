import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  decodeHTMLAttribute
} from "./chunk-FLJUAHZW.js";

// ../parsers/dist/assetResolution.js
import { closeSync, constants, existsSync, fstatSync, openSync, readFileSync } from "fs";
import { isAbsolute as isAbsolute2, join as join2, parse, posix as posix2, relative as relative2, resolve as resolve3, sep } from "path";
import { fileURLToPath } from "url";
import { posix } from "path";
function readAttributeValue(html, at) {
  while (/[\t\n\f\r ]/.test(html.charAt(at))) at++;
  const quote = ['"', "'"].includes(html.charAt(at)) ? html.charAt(at) : "";
  if (quote) at++;
  const valueStart = at;
  if (quote) {
    const closing = html.indexOf(quote, at);
    at = closing === -1 ? html.length : closing;
  } else {
    while (at < html.length && !/[\t\n\f\r >]/.test(html[at])) at++;
  }
  const valueEnd = at;
  const end = quote ? Math.min(valueEnd + 1, html.length) : valueEnd;
  return { value: html.slice(valueStart, valueEnd), valueStart, valueEnd, quote, end };
}
function readAttribute(html, start) {
  let at = start;
  while (at < html.length && !/[\t\n\f\r =/>]/.test(html[at])) at++;
  if (at === start) return null;
  const name = html.slice(start, at).toLowerCase();
  const nameEnd = at;
  while (/[\t\n\f\r ]/.test(html[at] ?? "")) at++;
  if (html[at] !== "=") return { kind: "boolean", name, start, end: nameEnd };
  return { kind: "value", name, start, ...readAttributeValue(html, at + 1) };
}
function readOpeningTag(html, start, name, at) {
  const attributes = [];
  while (at < html.length) {
    while (/[\t\n\f\r /]/.test(html[at] ?? "")) at++;
    if (at >= html.length || html[at] === ">") break;
    const attribute = readAttribute(html, at);
    if (attribute === null) {
      at++;
      continue;
    }
    attributes.push(attribute);
    at = attribute.end;
  }
  const closed = html[at] === ">";
  return {
    name: name.toLowerCase(),
    start,
    bodyEnd: at,
    end: closed ? at + 1 : at,
    closed,
    rawTextEnd: null,
    attributes
  };
}
function scanHtmlOpeningTags(html) {
  const tags = [];
  const opening = /<!--[\s\S]*?(?:--!?>|$)|<([a-z][^\t\n\f\r />]*)/gi;
  let match;
  while ((match = opening.exec(html)) !== null) {
    if (!match[1]) continue;
    const tag = readOpeningTag(html, match.index, match[1], opening.lastIndex);
    tags.push(tag);
    opening.lastIndex = tag.end;
    if ([
      "script",
      "style",
      "textarea",
      "title",
      "xmp",
      "iframe",
      "noembed",
      "noframes",
      "plaintext"
    ].includes(tag.name)) {
      if (tag.name === "plaintext") {
        tag.rawTextEnd = html.length;
        break;
      }
      const closing = new RegExp(`</${tag.name}(?=[\\t\\n\\f\\r />])`, "gi");
      closing.lastIndex = tag.end;
      const end = closing.exec(html);
      tag.rawTextEnd = end?.index ?? html.length;
      opening.lastIndex = tag.rawTextEnd;
    }
  }
  return tags;
}
function decodeAuthoredAttribute(value) {
  return decodeHTMLAttribute(value);
}
function decodeUrlPathVariants(path) {
  const decoded = decodeWellFormedEscapes(path);
  return decoded === path ? [path] : [decoded, path];
}
function decodeWellFormedEscapes(path) {
  return path.replace(/(?:%[0-9A-Fa-f]{2})+/g, (run) => {
    try {
      return decodeURIComponent(run);
    } catch {
      return run;
    }
  });
}
function splitUrlSuffix(urlValue) {
  const queryIdx = urlValue.indexOf("?");
  const hashIdx = urlValue.indexOf("#");
  if (queryIdx < 0 && hashIdx < 0) return { basePath: urlValue, suffix: "" };
  let cutIdx = urlValue.length;
  if (queryIdx >= 0) cutIdx = Math.min(cutIdx, queryIdx);
  if (hashIdx >= 0) cutIdx = Math.min(cutIdx, hashIdx);
  return { basePath: urlValue.slice(0, cutIdx), suffix: urlValue.slice(cutIdx) };
}
function decodedUrlPath(url) {
  return decodeWellFormedEscapes(splitUrlSuffix(url).basePath);
}
function encodeUrlPath(path) {
  return encodeURIComponent(path).replace(/%2F/g, "/").replace(/['()]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
var URL_SCHEME_OF_TWO_OR_MORE_CHARS_RE = /^[a-z][a-z0-9+.-]+:/i;
function isNonRelativeUrl(val) {
  return !val || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("//") || val.startsWith("data:") || val.startsWith("#") || val.startsWith("/") || URL_SCHEME_OF_TWO_OR_MORE_CHARS_RE.test(val);
}
var { join, resolve: resolve2, dirname } = posix;
var isAbsoluteOrSpecial = isNonRelativeUrl;
function needsRewrite(val) {
  return val.startsWith("../") || val === "..";
}
function rewriteAssetPath(compSrcPath, relativePath, assetExists, charge) {
  if (isAbsoluteOrSpecial(relativePath)) return relativePath;
  const compDir = dirname(compSrcPath);
  if (!compDir || compDir === ".") return relativePath;
  const { basePath, suffix } = splitUrlSuffix(relativePath);
  const slashed = basePath.replace(/\\/g, "/");
  if (!slashed || slashed.startsWith("/")) return relativePath;
  const filePath = decodeWellFormedEscapes(slashed);
  const sibling = resolve2("/", join(compDir, filePath)).slice(1);
  if (!needsRewrite(filePath) && (!assetExists || !assetExists(sibling))) return relativePath;
  const rebased = encodeUrlPath(sibling) + suffix;
  charge?.(rebased.length - relativePath.length);
  return rebased;
}
function isRemoteOrInlineUrl(url) {
  return /^(https?:|data:|blob:|\/\/|#)/i.test(url);
}
function hasUnresolvedTemplatingToken(url) {
  return /<<[^<>]+>>|\{\{[^{}]+\}\}|\$\{[^{}]+\}/.test(url);
}
function isUnresolvedAssetPlaceholder(rawSrc) {
  return /^__[A-Z_]+__$/.test(rawSrc.trim()) || hasUnresolvedTemplatingToken(rawSrc);
}
function collectSubCompositionSrcs(html) {
  const srcs = [];
  const seen = /* @__PURE__ */ new Set();
  for (const tag of scanHtmlOpeningTags(html)) {
    if (!tag.closed) continue;
    const attribute = tag.attributes.find((attr) => attr.name === "data-composition-src");
    if (attribute?.kind !== "value") continue;
    const src = decodeAuthoredAttribute(attribute.value).trim();
    if (!src || seen.has(src)) continue;
    if (isUnresolvedAssetPlaceholder(src)) continue;
    if (isRemoteOrInlineUrl(src)) continue;
    seen.add(src);
    srcs.push(src);
  }
  return srcs;
}
function cleanAssetUrl(url) {
  return url.trim().split(/[?#]/, 1)[0] ?? "";
}
var LEADING_PARENT_SEGMENT = /^\.\.(?:[\\/]|$)/;
function isWithinProjectRoot(projectDir, candidate, pathModule = { resolve: resolve3, relative: relative2, isAbsolute: isAbsolute2 }) {
  const projectRoot = pathModule.resolve(projectDir);
  const relativePath = pathModule.relative(projectRoot, candidate);
  return !LEADING_PARENT_SEGMENT.test(relativePath) && !pathModule.isAbsolute(relativePath);
}
function addCandidate(candidates, candidate) {
  if (!candidates.includes(candidate)) candidates.push(candidate);
}
function resolveLocalAssetCandidates(projectDir, url) {
  const cleanUrl = cleanAssetUrl(url);
  const projectRoot = resolve3(projectDir);
  const candidates = [];
  for (const variant of decodeUrlPathVariants(cleanUrl)) {
    const projectRelative = variant.startsWith("/") ? variant.slice(1) : variant;
    const resolved = resolve3(projectRoot, projectRelative);
    if (isWithinProjectRoot(projectRoot, resolved)) {
      addCandidate(candidates, resolved);
      continue;
    }
    const normalized = posix2.normalize(projectRelative.replace(/\\/g, "/"));
    const clamped = normalized.replace(/^(\.\.\/)+/, "");
    if (!clamped || clamped.startsWith("..")) continue;
    const reanchored = resolve3(projectRoot, clamped);
    if (isWithinProjectRoot(projectRoot, reanchored)) addCandidate(candidates, reanchored);
  }
  return candidates;
}
function namesAnotherNetworkRoot(base, target) {
  const root = parse(resolve3(target)).root;
  return /^[\\/]{2}/.test(root) && root.toLowerCase() !== parse(resolve3(base)).root.toLowerCase();
}
function projectAssetExists(projectDir) {
  return (path) => {
    const file = resolve3(projectDir, path);
    return isWithinProjectRoot(projectDir, file) && existsSync(file);
  };
}
function srcOnAnotherNetworkRoot(projectDir, src) {
  const path = fileUrlAsPath(cleanAssetUrl(src));
  return isAbsolute2(path) && namesAnotherNetworkRoot(projectDir, path);
}
function resolveCompositionSrc(projectDir, src) {
  const rooted = (value) => resolve3(projectDir, value.replace(/^(?:\.?[\\/])+/, ""));
  const decoded = rooted(decodedUrlPath(src));
  if (!isWithinProjectRoot(projectDir, decoded)) return null;
  const raw = rooted(src);
  return !existsSync(decoded) && isWithinProjectRoot(projectDir, raw) && existsSync(raw) ? raw : decoded;
}
function localAbsoluteAssetFile(projectDir, src) {
  const path = cleanAssetUrl(src);
  if (isNonRelativeUrl(path) || !isAbsolute2(path)) return null;
  const file = resolve3(projectDir, path);
  return !namesAnotherNetworkRoot(projectDir, file) && existsSync(file) ? file : null;
}
function resolveExistingLocalAsset(projectDir, url) {
  const projectRoot = resolve3(projectDir);
  const resolved = resolveLocalAssetCandidates(projectRoot, url).find(existsSync);
  if (!resolved) return null;
  return { resolved, rootRelativePath: relative2(projectRoot, resolved) };
}
function resolveAuthoredAssetFile(projectDir, compositionFile, src) {
  const cleanSrc = cleanAssetUrl(src.trim());
  if (!cleanSrc) return null;
  const rootRelative = cleanSrc.startsWith("/") ? cleanSrc : rewriteAssetPath(compositionFile, cleanSrc, (path) => existsSync(join2(projectDir, path)));
  return resolveExistingLocalAsset(projectDir, rootRelative)?.resolved ?? localAbsoluteAssetFile(projectDir, cleanSrc);
}
function reanchoredCandidates(variant, baseDir, compiledDir) {
  const baseAbs = resolve3(baseDir);
  const joinedAbs = resolve3(join2(baseDir, variant));
  if (joinedAbs === baseAbs || joinedAbs.startsWith(baseAbs + sep)) return [];
  const stripped = posix2.normalize(variant.replace(/\\/g, "/")).replace(/^(\.\.\/)+/, "");
  if (!stripped || stripped === variant || stripped.startsWith("..")) return [];
  return compiledDir ? [join2(compiledDir, stripped), join2(baseDir, stripped)] : [join2(baseDir, stripped)];
}
function fileUrlAsPath(src) {
  if (!/^file:/i.test(src)) return src;
  try {
    return fileURLToPath(src);
  } catch {
    return src;
  }
}
function gitBashFile(src) {
  if (process.platform !== "win32" || !/^\/[a-zA-Z]\//.test(src)) return void 0;
  const path = resolve3(`${src[1]}:${src.slice(2)}`);
  return existsSync(path) ? path : void 0;
}
function resolveProjectRelativeSrc(src, relativeOrAbsoluteBase, relativeOrAbsoluteCompiled) {
  const baseDir = resolve3(relativeOrAbsoluteBase);
  const compiledDir = relativeOrAbsoluteCompiled && resolve3(relativeOrAbsoluteCompiled);
  const cleanSrc = fileUrlAsPath(cleanAssetUrl(src));
  if (isAbsolute2(cleanSrc) && !namesAnotherNetworkRoot(baseDir, cleanSrc) && existsSync(cleanSrc)) {
    return cleanSrc;
  }
  const candidates = /* @__PURE__ */ new Set();
  for (const variant of decodeUrlPathVariants(cleanSrc)) {
    for (const candidate of reanchoredCandidates(variant, baseDir, compiledDir)) {
      candidates.add(candidate);
    }
    if (compiledDir) candidates.add(join2(compiledDir, variant));
    candidates.add(join2(baseDir, variant));
  }
  const inside = (path) => isWithinProjectRoot(baseDir, path) || compiledDir !== void 0 && isWithinProjectRoot(compiledDir, path);
  return [...candidates].filter(inside).find(existsSync) ?? gitBashFile(cleanSrc) ?? join2(baseDir, cleanSrc);
}
function maskRange(src, pattern) {
  return src.replace(pattern, (m) => " ".repeat(m.length));
}
function maskHtmlComments(src) {
  const chunks = [];
  let cursor = 0;
  while (true) {
    const start = src.indexOf("<!--", cursor);
    if (start === -1) break;
    const end = src.indexOf("-->", start + 4);
    if (end === -1) break;
    const afterComment = end + 3;
    chunks.push(src.slice(cursor, start), " ".repeat(afterComment - start));
    cursor = afterComment;
  }
  return chunks.length === 0 ? src : chunks.join("") + src.slice(cursor);
}
function maskNonScannableRanges(html) {
  let out = maskHtmlComments(html);
  out = maskRange(out, /<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi);
  out = maskRange(out, /<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi);
  return out;
}
function decodeTextHonoringBom(bytes) {
  if (bytes[0] === 255 && bytes[1] === 254) return bytes.subarray(2).toString("utf16le");
  if (bytes[0] === 254 && bytes[1] === 255)
    return Buffer.from(bytes.subarray(2, bytes.length - bytes.length % 2)).swap16().toString("utf16le");
  return bytes.toString("utf-8").replace(/^\uFEFF/, "");
}
var readTextFile = (path) => decodeTextHonoringBom(readFileSync(path));
function readProjectFile(path) {
  let fd;
  try {
    fd = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0), 384);
  } catch (error) {
    const code = error.code ?? "";
    if (["EISDIR", "ENXIO"].includes(code)) return { kind: "folder" };
    if (["ENOENT", "ENOTDIR", "ELOOP", "ENAMETOOLONG"].includes(code)) return { kind: "missing" };
    throw error;
  }
  try {
    if (!fstatSync(fd).isFile()) return { kind: "folder" };
    return { kind: "file", text: decodeTextHonoringBom(readFileSync(fd)) };
  } finally {
    closeSync(fd);
  }
}

// ../parsers/dist/privatePath.js
import { realpathSync } from "fs";
import { isAbsolute, relative, resolve, sep as sep2 } from "path";
function realpath(path) {
  try {
    return realpathSync.native(path);
  } catch (error) {
    if (error.code === "EISDIR") return realpathSync(path);
    throw error;
  }
}
function projectPathSegments(relPath) {
  return relPath.normalize("NFKC").toUpperCase().toLowerCase().replace(new RegExp("\\p{Default_Ignorable_Code_Point}", "gu"), "").split(/[\\/]/).map((segment) => withoutTrailingDotsOrSpaces(segment.split(":", 1)[0] ?? ""));
}
function withoutTrailingDotsOrSpaces(segment) {
  let end = segment.length;
  while (end > 0 && (segment[end - 1] === "." || segment[end - 1] === " ")) end--;
  return segment.slice(0, end);
}
var anyDepth = String.raw`(?:[^/]*/)*`;
var vcsOrEnv = String.raw`(?:\.git|\.env[^/]*)(?:/.*)?`;
var credentialNames = [
  ".npmrc",
  ".yarnrc",
  ".yarnrc.yml",
  ".pypirc",
  "pip.conf",
  "pip.ini",
  ".netrc",
  "_netrc",
  ".git-credentials",
  ".gitconfig",
  ".mcp.json",
  "credentials.json",
  "serviceaccountkey.json",
  "service-account.json",
  "service_account.json"
];
var toolFolders = [
  ".ssh",
  ".aws",
  ".gnupg",
  ".docker",
  ".kube",
  ".azure",
  ".claude",
  ".codex",
  ".cursor",
  ".agents",
  ".gemini",
  ".vscode",
  ".idea"
];
var alternatives = (names) => names.map((name) => name.replaceAll(".", "\\.")).join("|");
var keyOrStore = String.raw`id_(?:rsa|dsa|ecdsa|ed25519)[^/]*|[^/]*\.(?:pem|key|p12|pfx|p8|ppk|jks|keystore|kdbx|tfstate(?:\.backup)?|tfvars(?:\.json)?)`;
var folders = String.raw`(?:${alternatives(toolFolders)}|\.config/(?:gcloud|gh))(?:/.*)?`;
var credentials = [alternatives(credentialNames), keyOrStore, folders].join("|");
var portablePrivatePattern = `${anyDepth}(?:${vcsOrEnv}|${credentials})`;
var vcsOrSecret = new RegExp(`^${anyDepth}(?:${vcsOrEnv})$`, "su");
var credentialOrToolState = new RegExp(`^${anyDepth}(?:${credentials})$`, "su");
function isVcsOrSecretPath(relPath) {
  return vcsOrSecret.test(projectPathSegments(relPath).join("/"));
}
var STUDIO_FILES = /* @__PURE__ */ new Set([
  ".hyperframes/studio-motion.json",
  ".hyperframes/studio-manual-edits.json"
]);
var STUDIO_FOLDERS = [".hyperframes/prepared-assets", ".hyperframes/requests"];
var UNCONVERTED_PREVIEW_DOWNLOADS = ".hyperframes/prepared-assets/downloads";
function isCredentialOrToolStatePath(relPath) {
  return credentialOrToolState.test(projectPathSegments(relPath).join("/"));
}
function isStudioPrivatePath(relPath) {
  if (isVcsOrSecretPath(relPath) || isCredentialOrToolStatePath(relPath)) return true;
  const segments = projectPathSegments(relPath);
  const inside = !isAbsolute(relPath) && !/^\.\.[. ]*$/.test(relPath.split(/[\\/]/, 1)[0] ?? "");
  const name = segments.at(-1) ?? "";
  const loadedType = !name.startsWith(".") && LOADED_ASSET_TYPE.test(name);
  const firstNamed = segments.findIndex((segment) => segment !== "");
  return segments.some((segment, at) => {
    const atRoot = firstNamed === -1 || at <= firstNamed;
    if (segment === ".hyperframes")
      return !atRoot || !isStudioOwnFile(segments.slice(at).join("/"));
    if (BUILD_OUTPUT_FOLDERS.has(segment)) return inside;
    const mediaFolder = atRoot && segment === MEDIA_FOLDER;
    return inside && segment.startsWith(".") && !mediaFolder && !loadedType;
  });
}
var MEDIA_FOLDER = ".media";
var BUILD_OUTPUT_FOLDERS = /* @__PURE__ */ new Set([
  ".next",
  ".nuxt",
  ".output",
  ".svelte-kit",
  ".vercel",
  ".netlify",
  ".wrangler",
  ".astro",
  ".turbo"
]);
var LOADED_ASSET_TYPE = /.\.(?:png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?|heic|heif|mp4|m4v|mov|webm|mkv|mxf|avi|mp3|wav|m4a|aac|ogg|oga|opus|flac|woff2?|ttf|otf|css|m?js|cjs)$/;
function isStudioOwnFile(path) {
  if (path === UNCONVERTED_PREVIEW_DOWNLOADS || path.startsWith(`${UNCONVERTED_PREVIEW_DOWNLOADS}/`))
    return false;
  return STUDIO_FILES.has(path) || STUDIO_FOLDERS.some((folder) => path === folder || path.startsWith(`${folder}/`));
}
function isPrivateFileUnder(projectDir, filePath, isPrivate) {
  const rel = (from, to) => relative(from, to).split(sep2).join("/");
  if (isPrivate(rel(resolve(projectDir), resolve(filePath)))) return true;
  try {
    return isPrivate(rel(realpath(resolve(projectDir)), realpath(filePath)));
  } catch {
    return false;
  }
}

export {
  isRemoteOrInlineUrl,
  isUnresolvedAssetPlaceholder,
  collectSubCompositionSrcs,
  cleanAssetUrl,
  isWithinProjectRoot,
  resolveLocalAssetCandidates,
  namesAnotherNetworkRoot,
  projectAssetExists,
  srcOnAnotherNetworkRoot,
  resolveCompositionSrc,
  localAbsoluteAssetFile,
  resolveExistingLocalAsset,
  resolveAuthoredAssetFile,
  resolveProjectRelativeSrc,
  maskNonScannableRanges,
  decodeTextHonoringBom,
  readTextFile,
  readProjectFile,
  projectPathSegments,
  isVcsOrSecretPath,
  isCredentialOrToolStatePath,
  isStudioPrivatePath,
  isPrivateFileUnder
};
