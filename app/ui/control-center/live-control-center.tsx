"use client";

import { subscribe } from "./subscribe";
import { Option, Schema } from "effect";
import { type JSX, useEffect, useState } from "react";
import { FleetSnapshot } from "@/app/interfaces/fleet";
import { ControlCenter } from "./control-center";

const decode = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.NullOr(FleetSnapshot)));

export function subscribeToFleet(
  onFleet: (fleet: FleetSnapshot | null) => void,
  onWarning: (message: string) => void,
): () => void {
  return subscribe(
    "/api/fleet",
    (data) => {
      if (data === '"unavailable"') {
        onWarning("Feed interrupted · Reconnecting…");
        return;
      }
      const snapshot = decode(data);
      if (Option.isNone(snapshot)) {
        onWarning("Invalid fleet update");
        return;
      }
      onFleet(snapshot.value);
    },
    () => onWarning("Reconnecting…"),
  );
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
      subscribeToFleet(
        (snapshot) => {
          setFleet(snapshot);
          setWarning(undefined);
        },
        (message) => {
          setFleet(null);
          setWarning(message);
        },
      ),
    [],
  );

  const source = recorded ? "Recording" : "Live feed";
  return <ControlCenter source={source} fleet={fleet} warning={warning} />;
}
