// PUMO GAMES on Next.js (app router), deployed on Vercel.
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep the idle badge off full-screen game controls.
  devIndicators: false,
};

export default nextConfig;
