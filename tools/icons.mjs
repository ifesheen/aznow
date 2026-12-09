// Writes app/icons.js: only the Lucide icons this project uses, so everything works offline.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const LIB = "/Users/feshi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/lucide/dist/esm/";
const lib = await import(LIB + "lucide.js");
const sources = ["app/app.js", "app/data.js", "app/motion.js", "app/index.html", "system/index.html", "brand/build_book.py"].map((f) => readFileSync(ROOT + f, "utf8")).join("\n");
const pascal = (n) => n.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("");
const found = {};
// any quoted or data-lucide kebab word that is a real Lucide icon name
const words = new Set([...sources.matchAll(/["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)["'`]/g)].map((m) => m[1]));
for (const m of sources.matchAll(/data-lucide="([a-z0-9-]+)"/g)) words.add(m[1]);
for (const w of words) { const node = lib[pascal(w)] || lib.icons?.[pascal(w)]; if (Array.isArray(node)) found[w] = node; }
const asked = new Set([...sources.matchAll(/(?:icon\(|data-lucide=)["']([a-z0-9-]+)["']/g)].map((m) => m[1]));
const missing = [...asked].filter((n) => !found[n]);
const js = `/* Lucide icons (ISC License, © Lucide Icons and Contributors) — the subset used by «از نو». */
window.lucide = (() => {
  const I = ${JSON.stringify(found)};
  const attrs = (o) => Object.entries(o).map(([k, v]) => k + '="' + v + '"').join(" ");
  const createIcons = () => document.querySelectorAll("i[data-lucide]").forEach((el) => {
    const node = I[el.getAttribute("data-lucide")];
    if (!node) return;
    const t = document.createElement("template");
    t.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + node.map(([tag, a]) => "<" + tag + " " + attrs(a) + "></" + tag + ">").join("") + "</svg>";
    const svg = t.content.firstChild;
    for (const a of el.attributes) svg.setAttribute(a.name, a.value);
    svg.classList.add("lucide", "lucide-" + el.getAttribute("data-lucide"));
    el.replaceWith(svg);
  });
  return { createIcons, icons: I };
})();
`;
writeFileSync(ROOT + "app/icons.js", js);
console.log("icons", Object.keys(found).length, "missing", missing.join(",") || "none", (js.length / 1024).toFixed(0) + "KB");
