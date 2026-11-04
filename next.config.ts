import type { NextConfig } from "next";
import { apiBaseUrl } from "./src/lib/api-base";

const API_BASE_URL = apiBaseUrl();

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_BASE_URL}/v1/:path*`,
      },
      {
        source: "/v1/:path*",
        destination: `${API_BASE_URL}/v1/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/login",
        destination: "/sign-in",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
