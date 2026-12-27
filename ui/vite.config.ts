import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

const bffTarget =
  process.env.services__bff__https__0 ??
  process.env.services__bff__http__0 ??
  "https://localhost:7001";

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      routesDirectory: "./src/app/routes",
      generatedRouteTree: "./src/app/routeTree.gen.ts",
      autoCodeSplitting: true,
    }),
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler"]],
      },
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: Number(process.env.PORT ?? 5173),
    strictPort: true,
    proxy: {
      "/api": { target: bffTarget, changeOrigin: false, secure: false },
      "/bff": { target: bffTarget, changeOrigin: false, secure: false },
      "/signin-oidc": { target: bffTarget, changeOrigin: false, secure: false },
      "/signout-callback-oidc": { target: bffTarget, changeOrigin: false, secure: false },
    },
  },
});
