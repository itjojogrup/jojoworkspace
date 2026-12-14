import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
const compile = async (entry, options = {}) =>
  (
    await build({
      entryPoints: [entry],
      minify: true,
      write: false,
      bundle: true,
      ...options,
    })
  ).outputFiles[0].text;
const js = await compile("preview.jsx", {
  jsx: "automatic",
  jsxImportSource: "preact",
  // Resolve the shared Admin component’s JSX runtime from this pilot package.
  alias: { react: "preact/compat", preact: "preact" },
});
const css = await compile("../workspace/app/style.css");
await writeFile(
  "assets.mjs",
  "export const js=" +
    JSON.stringify(js) +
    ", css=" +
    JSON.stringify(css) +
    ";\n",
);
