export function subscribe(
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
