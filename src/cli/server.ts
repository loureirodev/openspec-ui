import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { type ApiOptions, createApi } from "../backend/api.js";
import { contentTypeFor, readAsset, readIndexHtml } from "./static-files.js";

/** The SPA build, as laid out in `dist/` next to the compiled server. */
export const DEFAULT_CLIENT_DIR = fileURLToPath(new URL("../web", import.meta.url));

export interface AppOptions extends ApiOptions {
  /** The directory holding the built SPA assets. */
  clientDir?: string;
}

/**
 * Builds the HTTP application without binding a port, so tests can dispatch requests
 * in-process with `app.request(...)`.
 *
 * The API is mounted first: it answers everything under `/api`, unknown paths included, so
 * the fallback after it never hands back the SPA for an API path.
 */
export function createApp(options: AppOptions = {}) {
  const { clientDir = DEFAULT_CLIENT_DIR, ...apiOptions } = options;
  const app = new Hono();

  app.route("/", createApi(apiOptions));

  app.get("*", async (c) => {
    const asset = await readAsset(clientDir, c.req.path);
    if (asset !== null) {
      return new Response(asset, { headers: { "Content-Type": contentTypeFor(c.req.path) } });
    }

    // Any non-`/api` path that is not a file is a client route: hand back the SPA and
    // let the router resolve it. A missing asset lands here too, by design.
    const indexHtml = await readIndexHtml(clientDir);
    if (indexHtml === null) {
      return c.text("The dashboard client has not been built. Run `pnpm build`.", 500);
    }
    return c.html(indexHtml);
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
