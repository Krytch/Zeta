import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const packages = fileURLToPath(new URL("../../packages", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@platform/shared-types", replacement: `${packages}/shared-types/src/index.ts` },
      { find: "@platform/config", replacement: `${packages}/config/src/index.ts` },
      { find: "@platform/core", replacement: `${packages}/core/src/index.ts` },
      { find: "@platform/curriculum", replacement: `${packages}/curriculum/src/index.ts` },
      { find: "@platform/database", replacement: `${packages}/database/src/index.ts` },
      { find: "@platform/sync-engine", replacement: `${packages}/sync-engine/src/index.ts` },
      {
        find: "@platform/learning-engine",
        replacement: `${packages}/learning-engine/src/index.ts`,
      },
      { find: "@platform/assessment", replacement: `${packages}/assessment/src/index.ts` },
      { find: "@platform/ai-tutor", replacement: `${packages}/ai-tutor/src/index.ts` },
      { find: "@platform/stl-docs", replacement: `${packages}/stl-docs/src/index.ts` },
      { find: "@platform/knowledge", replacement: `${packages}/knowledge/src/index.ts` },
      {
        find: "@platform/visualization-engine",
        replacement: `${packages}/visualization-engine/src/index.ts`,
      },
    ],
  },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
  },
  server: {
    port: 5173,
    strictPort: true,
    host: "127.0.0.1",
  },
});
