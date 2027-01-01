import { readdir, readFile } from "node:fs/promises";
import { dirname, join, posix, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = dirname(fileURLToPath(import.meta.url));

/**
 * Which folders of `src/` each folder may import from, besides itself. A folder missing from
 * this table may not import from any other, nor be imported.
 */
const ALLOWED: Record<string, string[]> = {
  shared: [],
  backend: ["shared"],
  cli: ["backend", "shared"],
  web: ["shared"],
};

/**
 * Every relative specifier in `code`: `import`, `import type`, side-effect imports,
 * `export … from`, and dynamic or type-position `import("…")`.
 */
const SPECIFIER = /\b(?:from|import)\s*(?:\(\s*)?["'`](\.[^"'`]*)["'`]/g;

/** The imports in `code` that the table forbids. `path` is relative to `src/`, with `/`. */
function forbiddenImports(path: string, code: string): string[] {
  const from = path.split("/")[0] ?? "";

  return [...code.matchAll(SPECIFIER)].flatMap(([, specifier = ""]) => {
    const target = posix.join(posix.dirname(path), specifier);
    const to = target.split("/")[0] ?? "";
    // Outside `src/` altogether: not a matter of folder directions.
    if (to === "..") return [];
    return to === from || ALLOWED[from]?.includes(to) ? [] : [`${path} → ${specifier}`];
  });
}

describe("imports between the folders of src/", () => {
  it("follow the allowed directions in every file", async () => {
    const paths = (await readdir(SRC, { recursive: true }))
      .map((path) => path.split(sep).join("/"))
      .filter((path) => /\.tsx?$/.test(path) && path.includes("/"));
    // Guards against a scan that silently finds nothing.
    for (const folder of Object.keys(ALLOWED)) {
      expect(paths.some((path) => path.startsWith(`${folder}/`))).toBe(true);
    }

    const forbidden = await Promise.all(
      paths.map(async (path) => forbiddenImports(path, await readFile(join(SRC, path), "utf8"))),
    );
    expect(forbidden.flat()).toEqual([]);
  });

  it.each([
    ["shared/api.ts", "../backend/api.js"],
    ["shared/api.ts", "../web/App.js"],
    ["backend/api.ts", "../cli/server.js"],
    ["backend/api.ts", "../web/App.js"],
    ["cli/server.ts", "../web/App.js"],
    ["web/App.tsx", "../backend/api.js"],
    ["web/queries/changes.ts", "../../cli/server.js"],
    ["web/App.tsx", "../unlisted/module.js"],
    ["unlisted/module.ts", "../shared/api.js"],
  ])("%s may not import %s", (path, specifier) => {
    expect(forbiddenImports(path, `import { x } from "${specifier}";`)).toHaveLength(1);
  });

  it.each([
    ["backend/api.ts", "../shared/api.js"],
    ["backend/api.ts", "./health.js"],
    ["cli/server.ts", "../backend/api.js"],
    ["cli/cli.ts", "../shared/ports.js"],
    ["web/queries/changes.ts", "../../shared/api.js"],
    ["web/pages/SpecsPage.tsx", "../queries/specs.js"],
    ["cli/cli.ts", "../../package.json"],
  ])("%s may import %s", (path, specifier) => {
    expect(forbiddenImports(path, `import { x } from "${specifier}";`)).toEqual([]);
  });

  it.each([
    'import type { X } from "../backend/api.js";',
    'import {\n  type X,\n  y,\n} from "../backend/api.js";',
    'import "../backend/api.js";',
    'export { x } from "../backend/api.js";',
    'export type { X } from "../backend/api.js";',
    'export * from "../backend/api.js";',
    'const x = await import("../backend/api.js");',
    'const x = await import(\n  "../backend/api.js"\n);',
    'type X = import("../backend/api.js").X;',
  ])("detects %j", (code) => {
    expect(forbiddenImports("web/App.tsx", code)).toHaveLength(1);
  });
});
