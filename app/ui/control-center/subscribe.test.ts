import { expect, test, vi } from "vite-plus/test";
import { subscribe } from "./subscribe";

test("hidden tabs free live connections and reconnect once when visible", ({ onTestFinished }) => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  const close = vi.fn<() => void>();
  const open = vi.fn<() => { close: typeof close }>(function () {
    return { close };
  });
  vi.stubGlobal("document", page);
  vi.stubGlobal("EventSource", open);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const stop = subscribe(
    "/api/fleet",
    () => undefined,
    () => undefined,
  );
  expect(open).toHaveBeenCalledOnce();
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(close).toHaveBeenCalledOnce();
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  page.dispatchEvent(new Event("visibilitychange"));
  expect(open).toHaveBeenCalledTimes(2);
  stop();
  page.dispatchEvent(new Event("visibilitychange"));
  expect(open).toHaveBeenCalledTimes(2);
  expect(close).toHaveBeenCalledTimes(2);
});
