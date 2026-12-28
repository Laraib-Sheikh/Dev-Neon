const hiddenPages = ["services", "work", "templates", "blog", "contact"];
const oldGenres = [
  "puzzle", "strategy", "arcade", "aiming", "adventure", "word", "sport", "runner", "reflex", "racing",
  "platform", "number", "music", "memory", "flying", "balance", "crossing", "cooking", "board",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The admin page only runs this site's own code, so ads and other outside scripts never load there.
  async headers() {
    const policy = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'none'",
    ].join("; ");
    return [
      {
        source: "/admin",
        headers: [
          { key: "Content-Security-Policy", value: policy },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
  async redirects() {
    // The games section first launched at /games.
    return [
      { source: "/games", destination: "/devsneongames", permanent: true },
      { source: "/games/:slug", destination: "/devsneongames/:slug", permanent: true },

      // Categories were first shown at /?genre=puzzle.
      ...["/", "/devsneongames"].map((source) => ({
        source,
        has: [{ type: "query", key: "genre", value: `(?<genre>${oldGenres.join("|")})` }],
        destination: "/category/:genre-games",
        permanent: true,
      })),

      // PORTFOLIO HIDDEN: these pages still exist but send visitors to the games.
      // Comment out this line to show them again. The redirects are temporary (307),
      // so browsers do not remember them.
      ...hiddenPages.map((page) => ({ source: `/${page}/:path*`, destination: "/", permanent: false })),
    ];
  },
};

export default nextConfig;
