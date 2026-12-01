import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Shared CommonJS interop must not pull Markdown onto every route.
          if (id.includes("commonjsHelpers.js")) return "vendor-react";
          // These controls are co-loaded on home/name pages. Keep the route
          // split from creating a request for every small shared component.
          if (["/src/components/NameCard.tsx", "/src/components/MuslimNameHoverCard.tsx", "/src/components/RandomSettingsDropdown.tsx", "/src/hooks/useCountry.ts"].some(file => id.endsWith(file))) return "name-controls";
          // Small presentation primitives share the already-loaded UI runtime;
          // keep them separate from name data so informational routes stay lean.
          if (["/src/components/ui/badge.tsx", "/src/components/ui/input.tsx", "/src/components/ui/button.tsx", "/src/components/ui/tooltip.tsx", "/src/components/ui/dropdown-menu.tsx", "/src/lib/nameFont.ts", "/src/lib/utils.ts", "/src/lib/storage.ts", "/src/lib/prefetch.ts", "/src/contexts/ProfileContext.tsx", "/src/hooks/useProfile.ts"].some(file => id.endsWith(file))) return "vendor-ui";
          if (id.includes("node_modules")) {
            if (["/@radix-ui/", "/@floating-ui/", "/react-remove-scroll", "/aria-hidden/", "/react-style-singleton/", "/use-sidecar/"].some(part => id.includes(part))) return "vendor-ui";
            if (id.includes("react-dom") || id.includes("react/") || id.includes("react-router")) return "vendor-react";
            if (id.includes("framer-motion") || id.includes("lucide-react")) return "vendor-ui";
            if (id.includes("react-markdown") || id.includes("remark-") || id.includes("rehype-")) return "vendor-markdown";
          }
          if (id.includes("legalNameChange")) return "data-legal";
          if (id.includes("blogs.ts")) return "data-blogs";
          if (id.includes("/names.ts") || id.includes("quranicNames") || id.includes("companionsAndProphets")) return "data-names";
          if (id.includes("nameMappingData") || id.includes("nameMapping.ts")) return "data-mapping";
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
