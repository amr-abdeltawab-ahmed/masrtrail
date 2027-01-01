import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Inlined so that builds made outside Vercel drop the tracking imports completely
  env: { VERCEL: process.env.VERCEL ?? "" },
};

export default config;
