import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // This app loads data from the backend in effects, which intentionally
      // flips loading state synchronously. Keep the React Compiler advisory as
      // a warning instead of failing the build for that pattern.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored MapLibre worker served as a static asset.
    "public/maplibre/**",
  ]),
]);

export default eslintConfig;
