import type { NextConfig } from "next";

function getStockmindOrigin(): string | undefined {
  const configuredOrigin = process.env.STOCKMIND_ORIGIN?.trim();

  if (!configuredOrigin) {
    return undefined;
  }

  if (/[?#]/.test(configuredOrigin)) {
    throw new Error(
      "STOCKMIND_ORIGIN must be an HTTPS origin without query strings or fragments."
    );
  }

  const normalizedOrigin = configuredOrigin.replace(/\/+$/, "");
  const parsedOrigin = new URL(normalizedOrigin);

  if (
    parsedOrigin.protocol !== "https:" ||
    parsedOrigin.username ||
    parsedOrigin.password ||
    parsedOrigin.search ||
    parsedOrigin.hash ||
    parsedOrigin.pathname !== "/"
  ) {
    throw new Error(
      "STOCKMIND_ORIGIN must be a valid HTTPS origin without credentials, paths, query strings, or fragments."
    );
  }

  const selfHosts = new Set(["kartal.dev", "www.kartal.dev"]);

  for (const deploymentHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (deploymentHost) {
      selfHosts.add(
        new URL(`https://${deploymentHost}`)
          .hostname.toLowerCase()
          .replace(/\.$/, "")
      );
    }
  }

  const hostname = parsedOrigin.hostname.toLowerCase().replace(/\.$/, "");

  if (selfHosts.has(hostname)) {
    throw new Error(
      "STOCKMIND_ORIGIN must not point to this website's own host."
    );
  }

  return parsedOrigin.origin;
}

const stockmindOrigin = getStockmindOrigin();

const nextConfig: NextConfig = {
  async rewrites() {
    if (!stockmindOrigin) {
      return [];
    }

    return {
      beforeFiles: [
        {
          source: "/stockmind",
          destination: `${stockmindOrigin}/`,
        },
        {
          source: "/stockmind/:path*",
          destination: `${stockmindOrigin}/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
