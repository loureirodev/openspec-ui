import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { HealthResponse } from "../shared/health.js";
import { createApp } from "./server.js";

const INDEX_HTML = '<!doctype html><html><body><div id="root"></div></body></html>';
const ASSET_JS = "console.log('spa');";

let clientDir: string;

beforeAll(async () => {
  clientDir = await mkdtemp(join(tmpdir(), "openspec-ui-"));
  await mkdir(join(clientDir, "assets"), { recursive: true });
  await writeFile(join(clientDir, "index.html"), INDEX_HTML);
  await writeFile(join(clientDir, "assets", "index-abc123.js"), ASSET_JS);
});

afterAll(async () => {
  await rm(clientDir, { recursive: true, force: true });
});

function appWithHealth(health: HealthResponse) {
  return createApp({ clientDir, checkHealth: async () => health });
}

describe("the SPA fallback", () => {
  it("serves index.html for a deep link to a client route", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/changes/some-change");

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe(INDEX_HTML);
  });

  it("serves a built asset with its own MIME type rather than the fallback", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/assets/index-abc123.js");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/javascript");
    await expect(response.text()).resolves.toBe(ASSET_JS);
  });

  it("falls back to index.html for a missing asset, because only /api paths 404", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/assets/missing-000000.js");

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe(INDEX_HTML);
  });

  it("refuses to traverse out of the build directory", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/../package.json");

    await expect(response.text()).resolves.toBe(INDEX_HTML);
  });

  it("falls back to index.html for a malformed percent-encoded path instead of 500", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/%zz");

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe(INDEX_HTML);
  });
});

describe("the mounted API", () => {
  it("answers an unknown /api path with the JSON 404 and its full path, not the SPA", async () => {
    const response = await appWithHealth({ status: "ok" }).request("/api/does/not-exist");

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({
      error: "Not Found",
      path: "/api/does/not-exist",
    });
  });
});
