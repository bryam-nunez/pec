import type { NextConfig } from "next";

// Revalidating cached partial tiles can turn a range read into a full archive response.
const mapHeaders = [
  { source: "/maps/spain.pmtiles", headers: [{ key: "Cache-Control", value: "no-store" }] },
];

const nextConfig: NextConfig = {
  async headers(): Promise<typeof mapHeaders> {
    return mapHeaders;
  },
};

export default nextConfig;
