import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "packages/validation/src/**/*.test.ts",
      "packages/core/src/**/*.test.ts",
      "apps/web/src/lib/**/*.test.ts",
    ],
  },
  resolve: {
    alias: {
      "@": path.join(root, "apps/web/src"),
    },
  },
});
