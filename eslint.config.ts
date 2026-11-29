import eslint from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import importOrder from "eslint-plugin-import";
import prettierPlugin from "eslint-plugin-prettier/recommended";
import tseslint from "typescript-eslint";
import type { Config } from "eslint/config";

const prettierRule = {
  semi: true,
  useTabs: false,
  tabWidth: 2,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 120,
  endOfLine: "auto",
  bracketSpacing: true,
  quoteProps: "as-needed",
  arrowParens: "always",
};

const importOrderRule = {
  groups: [["builtin", "external"], ["internal", "parent", "sibling", "index"], ["type"]],
  pathGroups: [
    {
      pattern: "@core/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@repo/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@service/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@option/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@res/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@type/*",
      group: "internal",
      position: "before",
    },
    {
      pattern: "@util/*",
      group: "internal",
      position: "before",
    },
  ],
  "newlines-between": "never",
};

const config: Config[] = [
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  prettierPlugin,
  importOrder.flatConfigs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: [
      "src/**/*.{ts,tsx,cts,mts,js,cjs,mjs}",
      "tests/**/*.{ts,tsx,cts,mts,js,cjs,mjs}",
      "tmp/**/*.{ts,tsx,cts,mts,js,cjs,mjs}",
      "temp/**/*.{ts,tsx,cts,mts,js,cjs,mjs}",
      "eslint.config.{ts,js}",
    ],
    rules: {
      "prettier/prettier": ["error", prettierRule],
      "import/order": ["error", importOrderRule],
      "import/no-dynamic-require": "warn",
      "import/no-nodejs-modules": "warn",
      "import/no-unresolved": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "no-unused-private-class-members": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
];

export default config;
