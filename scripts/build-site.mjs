import { cp, mkdir, rm } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, "dist");
const vercel = process.argv.includes("--vercel");
const publish = vercel ? resolve(output, "llm-knowledge") : output;

// Only recreate this project's generated publishing directory.
if (dirname(output) !== resolve(root) || basename(output) !== "dist") {
  throw new Error("Unexpected publishing directory");
}

await rm(output, { recursive: true, force: true });
await mkdir(publish, { recursive: true });

// Publish website files only; keep Git metadata and tooling out of the site.
for (const entry of ["index.html", "pages", "static"]) {
  await cp(resolve(root, entry), resolve(publish, entry), { recursive: true });
}

const directory = vercel ? "dist/llm-knowledge/" : "dist/";
console.log(`Website files prepared in ${directory}; public path: /llm-knowledge/`);
