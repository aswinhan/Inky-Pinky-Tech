/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: "npm",
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  mutate: [
    "src/**/schemas/**/*.{ts,tsx}",
    "src/**/*-schema.ts",
    "src/lib/problem-details.ts",
    "src/lib/auth.ts",
    "!src/**/*.test.{ts,tsx}",
  ],
  thresholds: {
    high: 85,
    low: 70,
    break: 60,
  },
  reporters: ["html", "clear-text", "progress"],
  ignoreStatic: true,
};

export default config;
