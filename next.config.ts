import type { NextConfig } from "next";

// Next.js configuration
const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.edamam.com" },
      { protocol: "https", hostname: "images.edamam.com" },
      { protocol: "https", hostname: "edamam-product-images.s3.amazonaws.com" },
      { protocol: "https", hostname: "img.edamam.com" },
      // TheMealDB host (free recipe provider)
      { protocol: "https", hostname: "www.themealdb.com" },
    ],
  },
};

export default nextConfig;
