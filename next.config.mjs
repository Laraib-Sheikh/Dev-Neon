const hiddenPages = ["services", "work", "templates", "blog", "about", "contact"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The games section first launched at /games.
    return [
      { source: "/games", destination: "/devsneongames", permanent: true },
      { source: "/games/:slug", destination: "/devsneongames/:slug", permanent: true },

      // PORTFOLIO HIDDEN: these pages still exist but send visitors to the games.
      // Comment out this line to show them again. The redirects are temporary (307),
      // so browsers do not remember them.
      ...hiddenPages.map((page) => ({ source: `/${page}/:path*`, destination: "/", permanent: false })),
    ];
  },
};

export default nextConfig;
