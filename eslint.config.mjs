import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Never let the service-role Supabase client leak outside Route Handlers /
    // server-only scripts — by any import path, any file, any directive.
    files: ["**/*.{ts,tsx}"],
    ignores: ["app/api/**", "scripts/**", "lib/supabase/server.ts", "lib/rag/**", "lib/chat/**", "lib/rate-limit.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/lib/supabase/server", "@/lib/supabase/server"],
              message:
                "lib/supabase/server holds the service-role key — only Route Handlers (app/api/**), scripts/, and the server-only lib/rag, lib/chat and lib/rate-limit modules may import it. Use lib/supabase/client instead.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
