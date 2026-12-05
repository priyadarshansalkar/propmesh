import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@propmesh/contracts", "@propmesh/design-tokens", "@propmesh/ui"],
};

export default config;
