import { copyFile, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";

const rootDir = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const distDir = join(rootDir, "dist");
const assetsDir = join(distDir, "assets");
const publicDir = join(rootDir, "public");

await rm(distDir, { recursive: true, force: true });
await mkdir(assetsDir, { recursive: true });

await build({
  entryPoints: [join(rootDir, "src/main.tsx")],
  bundle: true,
  outfile: join(assetsDir, "main.js"),
  format: "esm",
  platform: "browser",
  jsx: "automatic",
  loader: { ".css": "css" },
  minify: true,
  logLevel: "info",
});

if (existsSync(publicDir)) {
  await copyDir(publicDir, distDir);
}

await writeFile(
  join(distDir, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#050708" />
    <title>RoleScout</title>
    <link rel="icon" href="/favicon.svg" />
    <link rel="stylesheet" href="/assets/main.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/main.js"></script>
  </body>
</html>
`,
);

stop();

async function copyDir(source, target) {
  await mkdir(target, { recursive: true });
  const entries = await readdir(source);

  for (const entry of entries) {
    const sourcePath = join(source, entry);
    const targetPath = join(target, entry);
    const info = await stat(sourcePath);

    if (info.isDirectory()) {
      await copyDir(sourcePath, targetPath);
    } else {
      await copyFile(sourcePath, targetPath);
    }
  }
}
