import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El cliente Prisma generado vive en src/generated y su motor
  // nativo (.so.node) no siempre entra en el trazado de archivos
  // de las funciones serverless: sin él, las rutas de agenda
  // fallan al consultar. Se incluye a mano en esas rutas.
  outputFileTracingIncludes: {
    "/api/disponibilidad": ["./src/generated/prisma/**/*"],
    "/api/panel/bloqueos": ["./src/generated/prisma/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
