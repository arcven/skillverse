const readOnly = names => Object.fromEntries(names.split(" ").map(name => [name, "readonly"]));
const common = readOnly("URL console structuredClone setTimeout clearTimeout");

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: common },
    rules: {
      "no-constant-binary-expression": "error",
      "no-debugger": "error",
      "no-dupe-keys": "error",
      "no-fallthrough": "error",
      "no-redeclare": "error",
      "no-undef": "error",
      "no-unreachable": "error",
      "no-unsafe-finally": "error",
      "no-unused-vars": ["error", { args: "after-used", caughtErrors: "none" }]
    }
  },
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: readOnly("window document navigator location CSS Event FormData Blob matchMedia indexedDB confirm") }
  },
  {
    files: ["scripts/**/*.mjs", "tests/**/*.mjs"],
    languageOptions: { globals: readOnly("process Buffer fetch WebSocket") }
  }
];
