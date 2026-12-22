import { expect, test } from "vite-plus/test";
import { publicAddress } from "./public-address";

test.each([
  "127.0.0.1",
  "10.0.0.1",
  "172.16.0.1",
  "192.168.1.1",
  "169.254.169.254",
  "::1",
  "fc00::1",
  "fe80::1",
  "::ffff:127.0.0.1",
])("rejects non-public DNS answer %s", (address) => {
  expect(publicAddress(address)).toBe(false);
});
test.each(["8.8.8.8", "2606:4700:4700::1111"])("accepts public DNS answer %s", (address) => {
  expect(publicAddress(address)).toBe(true);
});
