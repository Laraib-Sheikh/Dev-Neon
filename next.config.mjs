/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The games section first launched at /games.
    return [
      { source: "/games", destination: "/devsneongames", permanent: true },
      { source: "/games/:slug", destination: "/devsneongames/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
