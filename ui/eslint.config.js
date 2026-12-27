import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import pluginQuery from "@tanstack/eslint-plugin-query";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactYouMightNotNeedAnEffect from "eslint-plugin-react-you-might-not-need-an-effect";
import importX from "eslint-plugin-import-x";

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "src/api/generated/**",
      "src/app/routeTree.gen.ts",
      "coverage/**",
      "e2e/**",
      "*.config.{js,ts}",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.strictTypeChecked,
      ...pluginQuery.configs["flat/recommended"],
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      "jsx-a11y": jsxA11y,
      "react-you-might-not-need-an-effect": reactYouMightNotNeedAnEffect,
      "import-x": importX,
    },
    settings: {
      "import-x/resolver": {
        typescript: {
          project: "./tsconfig.app.json",
        },
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      "react-you-might-not-need-an-effect/no-empty-effect": "error",
      "react-you-might-not-need-an-effect/no-adjust-state-on-prop-change": "error",
      "react-you-might-not-need-an-effect/no-reset-all-state-on-prop-change": "error",
      "react-you-might-not-need-an-effect/no-event-handler": "error",
      "react-you-might-not-need-an-effect/no-pass-live-state-to-parent": "error",
      "react-you-might-not-need-an-effect/no-pass-data-to-parent": "error",
      "react-you-might-not-need-an-effect/no-manage-parent": "error",
      "react-you-might-not-need-an-effect/no-initialize-state": "error",
      "react-you-might-not-need-an-effect/no-chain-state-updates": "error",
      "react-you-might-not-need-an-effect/no-derived-state": "error",
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML is banned (XSS risk). Use the audited DOMPurify <SafeHtml /> component in src/components/feedback/SafeHtml.tsx.",
        },
        {
          selector:
            "CallExpression[callee.property.name='setItem'][callee.object.name='localStorage'][arguments.0.value=/token|auth|jwt|bearer|session|secret|credential/i]",
          message:
            "Storing auth tokens or credentials in localStorage is strictly banned (Pillar 6). Auth uses Duende BFF __Host- cookies exclusively.",
        },
        {
          selector:
            "CallExpression[callee.property.name='setItem'][callee.object.property.name='localStorage'][arguments.0.value=/token|auth|jwt|bearer|session|secret|credential/i]",
          message:
            "Storing auth tokens or credentials in window.localStorage is strictly banned (Pillar 6). Auth uses Duende BFF __Host- cookies exclusively.",
        },
      ],
      "import-x/no-restricted-paths": [
        "error",
        {
          zones: [
            // Shared layer cannot import from features or app
            {
              target: "./src/{components,lib,api,stores,styles}/**",
              from: "./src/features/**",
              message: "Shared layer must not import from features (shared -> features -> app).",
            },
            {
              target: "./src/{components,lib,api,stores,styles}/**",
              from: "./src/app/**",
              message: "Shared layer must not import from app (shared -> features -> app).",
            },
            // Features cannot import from app
            {
              target: "./src/features/**",
              from: "./src/app/**",
              message: "Features must not import from app (shared -> features -> app).",
            },
            // Prevent cross-feature imports between sibling features
            {
              target: "./src/features/public-blog/**",
              from: "./src/features/!(public-blog)/**",
              message:
                "Feature 'public-blog' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/portfolio/**",
              from: "./src/features/!(portfolio)/**",
              message:
                "Feature 'portfolio' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/command-palette/**",
              from: "./src/features/!(command-palette)/**",
              message:
                "Feature 'command-palette' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/auth-gateway/**",
              from: "./src/features/!(auth-gateway)/**",
              message:
                "Feature 'auth-gateway' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-dashboard/**",
              from: "./src/features/!(admin-dashboard)/**",
              message:
                "Feature 'admin-dashboard' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-posts/**",
              from: "./src/features/!(admin-posts)/**",
              message:
                "Feature 'admin-posts' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-media/**",
              from: "./src/features/!(admin-media)/**",
              message:
                "Feature 'admin-media' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-taxonomy/**",
              from: "./src/features/!(admin-taxonomy)/**",
              message:
                "Feature 'admin-taxonomy' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-seo/**",
              from: "./src/features/!(admin-seo)/**",
              message:
                "Feature 'admin-seo' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-audience/**",
              from: "./src/features/!(admin-audience)/**",
              message:
                "Feature 'admin-audience' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-rbac/**",
              from: "./src/features/!(admin-rbac)/**",
              message:
                "Feature 'admin-rbac' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-ops/**",
              from: "./src/features/!(admin-ops)/**",
              message:
                "Feature 'admin-ops' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-settings/**",
              from: "./src/features/!(admin-settings)/**",
              message:
                "Feature 'admin-settings' must not import from sibling features. Share code via src/components or src/lib.",
            },
            {
              target: "./src/features/admin-audit/**",
              from: "./src/features/!(admin-audit)/**",
              message:
                "Feature 'admin-audit' must not import from sibling features. Share code via src/components or src/lib.",
            },
          ],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*/index", "@/features/*/index.ts", "@/features/*/index.tsx"],
              message: "Feature index.ts barrel files are forbidden (Pillar 7).",
            },
          ],
        },
      ],
    },
  },
  // Allow dangerouslySetInnerHTML ONLY inside the audited DOMPurify SafeHtml component
  {
    files: ["src/components/feedback/SafeHtml.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.property.name='setItem'][callee.object.name='localStorage'][arguments.0.value=/token|auth|jwt|bearer|session|secret|credential/i]",
          message:
            "Storing auth tokens or credentials in localStorage is strictly banned (Pillar 6).",
        },
      ],
    },
  },
  // Disable fast-refresh warning for UI primitives & route definitions
  {
    files: [
      "src/components/ui/**/*.{ts,tsx}",
      "src/app/providers.tsx",
      "src/app/routes/**/*.{ts,tsx}",
      "src/test/**/*.{ts,tsx}",
    ],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
);
