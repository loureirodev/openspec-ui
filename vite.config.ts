import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { DEFAULT_PORT } from "./src/shared/ports.js";

const webRoot = fileURLToPath(new URL("./src/web", import.meta.url));
const webOutDir = fileURLToPath(new URL("./dist/web", import.meta.url));

export default defineConfig({
  root: webRoot,
  plugins: [react()],
  build: {
    outDir: webOutDir,
    emptyOutDir: true,
  },
  // Dev only: needs the server `pnpm dev` starts alongside. If its port is taken, that server
  // falls back to the next one and this proxy answers 502.
  server: {
    proxy: {
      // Nothing in `src/web` may live under `api/`: Vite would serve it here and the proxy catch it.
      "/api": `http://localhost:${DEFAULT_PORT}`,
    },
  },
});
