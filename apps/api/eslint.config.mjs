// apps/api/eslint.config.mjs
import base from "@repo/config-eslint";

export default [
  ...base,
  // NestJS DI-এ ক্লাস টাইপ runtime-এ লাগে, তাই type-only import বাধ্য করা চলবে না
  { rules: { "@typescript-eslint/consistent-type-imports": "off" } },
];