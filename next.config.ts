import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is on from day one. Partial Prefetching stays off until
  // its flag-off instant() navigation baseline exists (see the repo skill).
  cacheComponents: true,
  partialPrefetching: false,
};

export default nextConfig;
