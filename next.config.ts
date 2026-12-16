import type { NextConfig } from "next";

// Old WordPress addresses → their pages on this site, so links and rankings the
// old pages earned carry over instead of ending on a 404. Add the rest of the
// old addresses from Google Search Console (Pages → "Not found (404)").
const WORDPRESS_REDIRECTS: Array<[string, string]> = [
  ["/us-visa", "/countries/us"],
  ["/about-us", "/about"],
  ["/contact-us", "/contact"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return WORDPRESS_REDIRECTS.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
