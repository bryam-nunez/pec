import { subscribeToNotices } from "./use-notices";
import { expect, type Mock, test, vi } from "vite-plus/test";
import { exampleFleet } from "./example-fleet";
import { subscribeToFleet } from "./live-control-center";

type MockSource = {
  readyState: number;
  onmessage: Mock<(event: { data: string }) => void>;
  onerror: Mock<() => void>;
  close: Mock<() => void>;
};

function mockSource(): { source: MockSource; constructor: Mock<(url: string) => MockSource> } {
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
  source.onmessage({ data: '"unavailable"' });
  expect(warn).toHaveBeenLastCalledWith("Feed interrupted · Reconnecting…");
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

test("delivers changed positions even when the fleet count stays the same", ({
  onTestFinished,
}) => {
  const { source } = mockSource();
  const receive = vi.fn<Parameters<typeof subscribeToFleet>[0]>();
  const cleanup = subscribeToFleet(receive, vi.fn<(message: string) => void>());
  onTestFinished(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const first = exampleFleet(1);
  const moved = {
    ...first,
    trains: first.trains.map((train) => ({ ...train, longitude: -4.59103 })),
  };
  source.onmessage({ data: JSON.stringify(first) });
  source.onmessage({ data: JSON.stringify(moved) });

  expect(receive).toHaveBeenNthCalledWith(1, first);
  expect(receive).toHaveBeenNthCalledWith(2, moved);
});

test("replace a closed EventSource and cancel pending retries on cleanup", ({ onTestFinished }) => {
  vi.useFakeTimers();
  const { source, constructor } = mockSource();
  onTestFinished(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  Object.assign(constructor, { CLOSED: 2 });
  const stop = subscribeToFleet(
    vi.fn<Parameters<typeof subscribeToFleet>[0]>(),
    vi.fn<(warning: string) => void>(),
  );
  source.readyState = 2;
  source.onerror();
  vi.advanceTimersByTime(5000);
  expect(constructor).toHaveBeenCalledTimes(2);
  source.onerror();
  stop();
  vi.advanceTimersByTime(5000);
  expect(constructor).toHaveBeenCalledTimes(2);
});

test("alerts expire without a refresh, recover and close independently", ({ onTestFinished }) => {
  vi.useFakeTimers();
  const { source, constructor } = mockSource();
  const receive = vi.fn<Parameters<typeof subscribeToNotices>[0]>();
  const stop = subscribeToNotices(receive);
  onTestFinished(() => {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  expect(constructor).toHaveBeenCalledWith("/api/notices");
  const report = { status: "published", items: [], asOf: new Date().toISOString() };
  source.onmessage({ data: JSON.stringify(report) });
  expect(receive).toHaveBeenLastCalledWith(report);
  vi.advanceTimersByTime(120000);
  expect(receive).toHaveBeenLastCalledWith({ status: "outdated" });
  source.onerror();
  expect(receive).toHaveBeenLastCalledWith({ status: "unavailable" });
  const fresh = { ...report, asOf: new Date().toISOString() };
  source.onmessage({ data: JSON.stringify(fresh) });
  expect(receive).toHaveBeenLastCalledWith(fresh);
  stop();
  expect(source.close).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(120000);
  expect(receive).toHaveBeenLastCalledWith(fresh);
});
