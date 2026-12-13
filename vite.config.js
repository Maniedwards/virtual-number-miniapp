import { defineConfig } from "vite";
export default defineConfig(({ mode }) => ({
  define: { __STAGING__: JSON.stringify(mode === "staging") },
  plugins: [
    {
      name: "sandbox-entry",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          if (mode === "production")
            return html.replace(
              /<script[\s\S]*?<\/script>/,
              '<script type="module" src="/src/main.tsx"></script>',
            );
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
