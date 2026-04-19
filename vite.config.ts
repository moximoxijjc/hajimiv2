import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  server: {
    port: 3000,
    host: true,
    allowedHosts: true
  },
  optimizeDeps: {
    exclude: ["pdfjs-dist"],
    include: ["react", "react-dom", "zustand", "framer-motion"]
  },
  ssr: {
    noExternal: ["pdfjs-dist"]
  },
  build: {
    chunkSizeWarningLimit: 1000,
    sourcemap: false,
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ["console.log", "console.info", "console.debug"]
      },
      format: {
        comments: false
      }
    },
    rollupOptions: {
      output: (format) => {
        // Only apply manualChunks for client build, not SSR
        if (format === 'es' && process.env.BUILD_TARGET !== 'ssr') {
          return {
            manualChunks: {
              "vendor-ui": [
                "@radix-ui/react-dialog",
                "@radix-ui/react-dropdown-menu",
                "@radix-ui/react-select",
                "@radix-ui/react-popover",
                "@radix-ui/react-tabs"
              ],
              "vendor-tiptap": [
                "@tiptap/core",
                "@tiptap/react",
                "@tiptap/starter-kit",
                "@tiptap/extension-color",
                "@tiptap/extension-highlight"
              ],
              "vendor-utils": ["lodash", "date-fns", "dayjs", "clsx", "tailwind-merge"],
              "vendor-store": ["zustand"],
              "vendor-motion": ["framer-motion"]
            },
            chunkFileNames: "assets/js/[name]-[hash].js",
            entryFileNames: "assets/js/[name]-[hash].js",
            assetFileNames: "assets/[ext]/[name]-[hash].[ext]"
          };
        }
        return {
          chunkFileNames: "assets/js/[name]-[hash].js",
          entryFileNames: "assets/js/[name]-[hash].js",
          assetFileNames: "assets/[ext]/[name]-[hash].[ext]"
        };
      }
    },
    target: "es2020",
    cssCodeSplit: true,
    reportCompressedSize: true
  },
  plugins: [
    tsconfigPaths(),
    tanstackStart({
      srcDirectory: "src",
      router: {
        routesDirectory: "routes"
      }
    }),
    viteReact()
  ]
});
