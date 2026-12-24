#!/usr/bin/env node
"use strict";

/**
 * Deterministically inline the application's reviewed static assets.  This
 * builder is deliberately restricted to local stylesheet/classic-script tags
 * in our authored index. It does not follow remote sources, inline arbitrary
 * files, or evaluate the HTML.
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const out = path.resolve(process.argv[2] || path.join(root, "..", "Kompas-Evidence-v1.0.1-Offline.html"));
const allowedScripts = new Set(["core.js", "demo-data.js", "journal-core.js", "journal-resources.js", "scan-viewer.js", "evidence-lab.js", "journal-ui.js", "match-core.js", "match-demo.js", "match-ui.js", "research-time.js", "research-ui.js", "search-core.js", "privacy-core.js", "search-ui.js", "app.js"]);
const allowedStyles = new Set(["styles.css", "journal.css", "journal-resources.css", "evidence-lab.css", "scan-viewer.css", "match.css", "research.css", "search.css"]);
const scripts = [];
const inlineScripts = [];
const styles = [];
const seen = new Set();

function readAsset(name, allowed) {
  if (!allowed.has(name) || seen.has(name)) {
    throw new Error("Unexpected or duplicate asset: " + name);
  }
  seen.add(name);
  return fs.readFileSync(path.join(dist, name), "utf8").replace(/\r\n?/g, "\n");
}

function hash(content) {
  return "'sha256-" + crypto.createHash("sha256").update(content, "utf8").digest("base64") + "'";
}

let html = fs.readFileSync(path.join(dist, "index.html"), "utf8").replace(/\r\n?/g, "\n");

// Remove the original metadata policy before installing the stricter offline
// policy suitable for inline hashed assets.
html = html.replace(/<meta\b(?=[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'])[^>]*>/gi, "");
html = html.replace(/<link\b(?=[^>]*rel\s*=\s*["']stylesheet["'])(?=[^>]*href\s*=\s*["']([^"']+)["'])[^>]*>/gi,
  (_, name) => {
    const content = "\n" + readAsset(name, allowedStyles) + "\n";
    if (/<\/style\b/i.test(content)) throw new Error("Unexpected style end tag in asset");
    styles.push(hash(content));
    return "<style>" + content + "</style>";
  });
html = html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*["']([^"']+)["'])[^>]*>\s*<\/script\s*>/gi,
  (_, name) => {
    // There are no inline end tags in the known sources; reject instead of
    // rewriting JavaScript syntax.
    const content = "\n" + readAsset(name, allowedScripts) + "\n";
    if (/<\/script\b/i.test(content)) throw new Error("Unexpected script end tag in asset");
    scripts.push(hash(content));
    inlineScripts.push("<script>" + content + "</script>");
    return "";
  });
for (const name of [...allowedScripts, ...allowedStyles]) {
  if (!seen.has(name)) throw new Error("Missing application asset: " + name);
}
if (/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\brel\s*=\s*["']stylesheet["']/i.test(html)) {
  throw new Error("Unresolved external asset found");
}
if (/<(?:img|audio|video|source|iframe|embed|object)\b[^>]*\bsrc\s*=\s*["'](?!data:)/i.test(html)) {
  throw new Error("Nonembedded media found");
}
if (/\s(?:on[a-z]+|style)\s*=\s*["']/i.test(html.replace(/<script>[\s\S]*?<\/script>/gi, "").replace(/<style>[\s\S]*?<\/style>/gi, ""))) {
  throw new Error("Inline handler or style attribute found");
}
const policy = [
  "default-src 'none'", "script-src " + scripts.join(" "), "style-src " + styles.join(" "),
  "img-src data: blob:", "connect-src 'none'", "font-src 'none'",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'"
].join("; ");
if (!/<head\b[^>]*>/i.test(html)) throw new Error("Missing head");
if (!/<\/body\s*>/i.test(html)) throw new Error("Missing body close tag");
// External deferred scripts originally run after parsing. Inline scripts
// do not honor defer, so preserve their order at the end of the body.
html = html.replace(/<\/body\s*>/i, m => inlineScripts.join("\n") + "\n" + m);
html = html.replace(/<head\b[^>]*>/i, m => m + '\n<meta http-equiv="Content-Security-Policy" content="' + policy + '">');
// Hashes are computed from exact inline text including its line breaks.
fs.writeFileSync(out, html, {encoding: "utf8", mode: 0o644});
console.log("Offline HTML assembled:", path.basename(out), Buffer.byteLength(html), "bytes");
console.log("Hashed assets:", seen.size);
