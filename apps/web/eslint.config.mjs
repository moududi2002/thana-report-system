// apps/web/eslint.config.mjs
import base from "@repo/config-eslint";

export default [...base, { ignores: [".next", "next-env.d.ts"] }];