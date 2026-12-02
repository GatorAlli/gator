import type { NextConfig } from "next";

const pagesBasePath = process.env.GITHUB_PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BASE_PATH: pagesBasePath ?? "" },
  ...(pagesBasePath === undefined
    ? {}
    : { basePath: pagesBasePath, output: "export", trailingSlash: true }),
};

export default nextConfig;
