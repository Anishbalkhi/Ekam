import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Keep the project root on this folder even when a parent folder has its own lockfile.
  turbopack: { root: path.join(__dirname) },
  // The idle dev badge sits on top of the hero's bottom-left corner. Errors still show.
  devIndicators: false,
  // 90 is for the photographs in section 2, which must stay sharp; 75 is the default for the rest.
  images: { qualities: [75, 90] },
};

export default nextConfig;
