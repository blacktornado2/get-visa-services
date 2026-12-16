import type { NextConfig } from "next";
import { WORDPRESS_REDIRECTS } from "./src/data/wordpress-redirects";

const nextConfig: NextConfig = {
  async redirects() {
    return WORDPRESS_REDIRECTS.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
