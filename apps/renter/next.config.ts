import type { NextConfig } from "next";
import { apiOrigin } from "./src/lib/api-origin";

const target = apiOrigin(process.env.API_ORIGIN, process.env.VERCEL === "1");
const config: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@propmesh/contracts", "@propmesh/ui", "@propmesh/design-tokens"],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${target}/api/:path*` }];
  },
};

export default config;
