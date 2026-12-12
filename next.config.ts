import type { NextConfig } from "next";

// Dominio exacto del almacén de fotos (spec 005, R11): un comodín dejaría usar nuestra cuota con fotos ajenas.
const blobHostname = process.env.BLOB_PUBLIC_HOSTNAME;

const nextConfig: NextConfig = {
  async headers() {
    const privateRoutes = ["/admin/:path*", "/login", "/register", "/mi-perfil/:path*", "/sugerir", "/onboarding/:path*", "/calificar/:path*", "/api/:path*"];
    const sources = process.env.VERCEL_ENV === "preview" ? ["/:path*"] : privateRoutes;
    return sources.map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  // Fotos de perfil de las cuentas de Google (avatar del menú y de "Mi perfil") y de las pollerías subidas por admins.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      ...(blobHostname ? [{ protocol: "https" as const, hostname: blobHostname, pathname: "/pollerias/**" }] : []),
    ],
  },
  experimental: {
    // Foto de hasta 4 MB más el resto del formulario. Vercel corta en 4,5 MB.
    serverActions: { bodySizeLimit: "4.2mb" },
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
