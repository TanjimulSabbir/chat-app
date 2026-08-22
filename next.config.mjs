/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },

  allowedDevOrigins: ["10.146.74.235"],
};

export default nextConfig;
