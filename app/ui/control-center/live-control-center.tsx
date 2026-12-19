"use client";

import { Option, Schema } from "effect";
import { useEffect, useState } from "react";
import { FleetSnapshot } from "@/app/interfaces/fleet";
import { ControlCenter } from "./control-center";

const decode = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.NullOr(FleetSnapshot)));

export function subscribeToFleet(
  onFleet: (fleet: FleetSnapshot | null) => void,
  onWarning: (message: string) => void,
) {
  const source = new EventSource("/api/fleet");
  source.onmessage = (event: MessageEvent<string>) => {
    const snapshot = decode(event.data);
    if (Option.isNone(snapshot)) {
      onWarning("Invalid fleet update");
      return;
    }
    onFleet(snapshot.value);
  };
  source.onerror = () => {
    onWarning(source.readyState === EventSource.CLOSED ? "Disconnected" : "Reconnecting…");
  };
  return () => source.close();
}

export function LiveControlCenter({ initialFleet }: { initialFleet: FleetSnapshot | null }) {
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

  return <ControlCenter fleet={fleet} warning={warning} />;
}
