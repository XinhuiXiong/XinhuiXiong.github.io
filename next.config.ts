import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep production builds from overwriting the running dev server's files.
  ...(process.env.NODE_ENV === 'development' ? { distDir: '.next-dev' } : { output: 'export' }),
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  /* config options here */
  webpack: (config) => {
    config.module.rules.push({
      test: /\.bib$/,
      type: 'asset/source',
    });
    return config;
  },
};

export default nextConfig;
