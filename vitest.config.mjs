import { defineConfig } from "vitest/config";

const sourceCoverageThresholds = {
  statements: 80,
  branches: 80,
  functions: 80,
  lines: 80,
};

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.js"],
      reporter: ["text", "lcov"],
      reportsDirectory: "coverage",
      thresholds: {
        ...sourceCoverageThresholds,
        perFile: true,
      },
    },
  },
});
