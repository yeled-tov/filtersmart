import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mcpPlugin(), mode === "development" && componentTagger()].filter(Boolean),
  build: {
    // scripts/prerender.mjs reads this to preload each page's own chunk, then deletes it.
    manifest: !isSsrBuild,
    // The server build (src/entry-server.tsx) is only run at build time to write
    // each page's HTML; it needs none of the public files.
    copyPublicDir: !isSsrBuild,
  },
  ssr: {
    // Bundled into the server build rather than imported from node_modules at
    // render time: these ship CommonJS that Node will not import by name.
    noExternal: ["react-helmet-async"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
