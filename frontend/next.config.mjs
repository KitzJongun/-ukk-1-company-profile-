/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "**" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/portfolio-pgim",
        destination: "/portfolio-pgim/index.html",
        permanent: false,
      },
      {
        source: "/portfolio-pgim/projects/portal-berita",
        destination: "/portfolio-pgim/projects/portal-berita/index.html",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
