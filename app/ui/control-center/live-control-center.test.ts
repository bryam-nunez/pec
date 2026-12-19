import { expect, test, vi } from "vite-plus/test";
import { subscribeToFleet } from "./live-control-center";

function mockSource() {
  const source = {
    readyState: 0,
    onmessage: vi.fn<(event: { data: string }) => void>(),
    onerror: vi.fn<() => void>(),
    close: vi.fn<() => void>(),
  };
  const constructor = vi.fn<(url: string) => typeof source>(function () {
    return source;
  });
  vi.stubGlobal("EventSource", constructor);
  return { source, constructor };
}

test("keeps the subscription through errors and closes it on cleanup", ({ onTestFinished }) => {
  const { source, constructor } = mockSource();
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const receive = vi.fn<Parameters<typeof subscribeToFleet>[0]>();
  const warn = vi.fn<(message: string) => void>();
  const cleanup = subscribeToFleet(receive, warn);

  expect(constructor).toHaveBeenCalledWith("/api/fleet");
  source.onerror();
  expect(warn).toHaveBeenCalledWith("Reconnecting…");
  source.onmessage({ data: "broken" });
  expect(receive).not.toHaveBeenCalled();
  source.onmessage({ data: "null" });
  expect(receive).toHaveBeenCalledWith(null);
  const empty = { updatedAt: "2026-12-16T22:00:00Z", trains: [] };
  source.onmessage({ data: JSON.stringify(empty) });
  expect(receive).toHaveBeenLastCalledWith(empty);
  expect(source.close).not.toHaveBeenCalled();
  cleanup();
  expect(source.close).toHaveBeenCalledOnce();
});
