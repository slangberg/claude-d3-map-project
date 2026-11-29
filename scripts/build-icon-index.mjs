// Builds src/generated/icons/<style>.json from @material-design-icons/svg.
// Each file maps icon name → inner SVG markup (all icons share viewBox 0 0 24 24).
// The server looks icons up by name to draw them inline; the editor's gallery
// lazy-loads one style at a time through the same files (src/lib/materialIcons.ts).
// Runs on postinstall; output is gitignored.
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const STYLES = ["filled", "outlined", "round", "sharp"];

const require = createRequire(import.meta.url);
const pkgDir = path.dirname(require.resolve("@material-design-icons/svg/package.json"));
const outDir = path.join(process.cwd(), "src", "generated", "icons");
await mkdir(outDir, { recursive: true });

for (const style of STYLES) {
  const dir = path.join(pkgDir, style);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".svg")).sort();
  const index = {};
  for (const file of files) {
    const svg = await readFile(path.join(dir, file), "utf8");
    const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    index[file.slice(0, -4)] = inner;
  }
  await writeFile(path.join(outDir, `${style}.json`), JSON.stringify(index));
  console.log(`icons: ${style} → ${files.length} icons`);
}
