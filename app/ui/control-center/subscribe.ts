export function subscribe(
  url: string,
  receive: (data: string) => void,
  interrupted: () => void,
): () => void {
  // Hidden tabs must leave HTTP connections available for tiles and other requests.
  const page = typeof document === "undefined" ? undefined : document;
  let stop: (() => void) | undefined;
  function refresh(): void {
    if (page?.hidden) {
      stop?.();
      stop = undefined;
    } else {
      stop ??= openStream(url, receive, interrupted);
    }
  }
  page?.addEventListener("visibilitychange", refresh);
  refresh();
  return (): void => {
    page?.removeEventListener("visibilitychange", refresh);
    stop?.();
  };
}

function openStream(
  url: string,
  receive: (data: string) => void,
  interrupted: () => void,
): () => void {
  let source: EventSource;
  let retry: ReturnType<typeof setTimeout> | undefined;
  function connect(): void {
    source = new EventSource(url);
    source.onmessage = (event: MessageEvent<string>): void => receive(event.data);
    source.onerror = (): void => {
      interrupted();
      // EventSource retries transient failures itself. A closed source needs a new subscription.
      if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, 5000);
    };
  }
  connect();
  return (): void => {
    clearTimeout(retry);
    source.close();
  };
}
