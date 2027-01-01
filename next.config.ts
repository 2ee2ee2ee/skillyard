import type { NextConfig } from "next";

/**
 * The site is exported as plain files, so any static host can serve it.
 * Set SITE_BASE_PATH when it lives below a domain's root, for example "/skillyard"
 * on GitHub Pages. Leave it unset for a domain of its own.
 */
const basePath = (process.env.SITE_BASE_PATH ?? "").replace(/\/+$/, "");
if (basePath && !basePath.startsWith("/")) throw new Error('SITE_BASE_PATH must start with "/".');

const config: NextConfig = {
  output: "export",
  basePath,
  // Writes /skills/index.html instead of /skills.html, which every host understands.
  trailingSlash: true,
  reactStrictMode: true,
  // For the one file the pages load by themselves, upstream-status.json.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default config;
