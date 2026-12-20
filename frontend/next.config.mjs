/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required for the Docker standalone build (copies only what's needed to run)
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
};

export default nextConfig;
