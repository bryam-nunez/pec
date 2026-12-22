import ipaddr from "ipaddr.js";

export function publicAddress(address: string): boolean {
  return ipaddr.isValid(address) && ipaddr.parse(address).range() === "unicast";
}

export function publicHost(url: string): boolean {
  const host = new URL(url).hostname.replace(/\.$/, "");
  if (!host || host === "localhost" || host.endsWith(".localhost")) return false;
  if (host.startsWith("[")) return publicAddress(host.slice(1, -1));
  return !/^[0-9.]+$/.test(host) || publicAddress(host);
}
