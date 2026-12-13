import { readFileSync, copyFileSync } from "node:fs";
import { defineConfig } from "vite";
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/miniapp-v2/" : "/",
  define: { __STAGING__: JSON.stringify(mode === "staging") },
  plugins: [
    ...(mode === "production"
      ? [
          {
            name: "infinityfree-files",
            closeBundle() {
              for (const file of [".htaccess", "midline-config.json"])
                copyFileSync("deploy/infinityfree/" + file, "dist/" + file);
            },
          },
        ]
      : []),
    {
      name: "sandbox-entry",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          if (mode === "production")
            return readFileSync("deploy/infinityfree/index.html", "utf8");
          return mode === "staging"
            ? html.replace(
                /<script[\s\S]*?<\/script>/,
                '<meta name="mdln-staging" content="true"><link rel="preload" href="/ring.webp" as="image"><script type="module" src="/src/main.tsx"></script>',
              )
            : html;
        },
      },
    },
  ],
}));
