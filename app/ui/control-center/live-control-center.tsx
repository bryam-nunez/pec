"use client";

import { Option, Schema } from "effect";
import { type JSX, useEffect, useState } from "react";
import { FleetSnapshot } from "@/app/interfaces/fleet";
import { ControlCenter } from "./control-center";

const decode = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.NullOr(FleetSnapshot)));

export function subscribeToFleet(
  onFleet: (fleet: FleetSnapshot | null) => void,
  onWarning: (message: string) => void,
): () => void {
  const source = new EventSource("/api/fleet");
  source.onmessage = (event: MessageEvent<string>): void => {
    const snapshot = decode(event.data);
    if (Option.isNone(snapshot)) {
      onWarning("Invalid fleet update");
      return;
    }
    onFleet(snapshot.value);
  };
  source.onerror = (): void => {
    onWarning(source.readyState === EventSource.CLOSED ? "Disconnected" : "Reconnecting…");
  };
  return () => source.close();
}

export function LiveControlCenter({
  initialFleet,
  recorded,
}: {
  initialFleet: FleetSnapshot | null;
  recorded: boolean;
}): JSX.Element {
  const [fleet, setFleet] = useState(initialFleet);
  const [warning, setWarning] = useState<string>();

  useEffect(
    () =>
      subscribeToFleet((snapshot) => {
        setFleet(snapshot);
        setWarning(undefined);
      }, setWarning),
    [],
  );

  const source = recorded ? "Recording" : "Live feed";
  const label = fleet ? source + " · " + fleet.updatedAt.slice(11, 19) + " UTC" : source;
  return <ControlCenter source={label} fleet={fleet} warning={warning} />;
}
