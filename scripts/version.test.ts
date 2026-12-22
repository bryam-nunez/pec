import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { version } from "../package.json";

const compose = readFileSync("compose.yaml", "utf8").replaceAll("\r\n", "\n");

test("PEC uses a normal SemVer release number without leading zeroes", () => {
  expect(version).toMatch(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  expect(version).not.toBe("0.0.0");
});

test.each(["pec", "setup"])(
  "%s builds the checked-out code with the package version",
  (service) => {
    const block = compose.split("\n  " + service + ":\n")[1]?.split(/\n  \S/)[0];
    expect(block).toContain("    image: ${COMPOSE_PROJECT_NAME}-" + service + ":" + version + "\n");
    expect(block).toContain("    pull_policy: build\n");
  },
);
