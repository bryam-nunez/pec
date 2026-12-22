import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { ConnectionNotice } from "./model-settings";

test.each(["", "connected", "testing"] as const)("no reconnect for %s", (status) => {
  const page = renderToStaticMarkup(<ConnectionNotice status={status} test={() => undefined} />);
  expect(page).not.toContain("Reconnect");
});

test.each(["unavailable", "unauthorized", "limited", "invalid", "replyFailed"] as const)(
  "a failed connection (%s) offers a retry",
  (status) => {
    const page = renderToStaticMarkup(<ConnectionNotice status={status} test={() => undefined} />);
    expect(page).toContain('role="alert"');
    expect(page).toContain("Reconnect");
  },
);
