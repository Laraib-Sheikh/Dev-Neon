// The page this visit began on. The site layout loads this file, so it is read before any other page opens.
const first = typeof location === "undefined" ? "" : location.pathname;

// True when the visitor chose this page on the site, instead of arriving on it.
export const cameFromSite = () => location.pathname !== first;
