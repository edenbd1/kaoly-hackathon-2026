import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  devIndicators: false,
  partialPrefetching: true,
  // Fichiers lus via fs à l'exécution : à embarquer explicitement dans les fonctions.
  outputFileTracingIncludes: {
    "/api/clients": ["./data/clients.json"], "/api/cloture": ["./data/clients.json"],
    "/api/demande": ["./data/clients.json", "./data/parts_model.json", "./data/stock_magasins.json"],
    "/*": ["./data/meta.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
