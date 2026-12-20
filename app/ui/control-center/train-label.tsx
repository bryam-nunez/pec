import { translate, type Language } from "../language";
import type { JSX } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { formatDelay } from "./railway-map/train-preview";

type Label = {
  badge: string;
  style: { backgroundColor: string; color: string };
  destination: string;
  next: string;
  delay: string;
  reference: string;
};

function linear(value: string): number {
  const component = Number.parseInt(value, 16) / 255;
  return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
}

function badgeStyle(color?: string): Label["style"] {
  const backgroundColor = color && /^#[\da-f]{6}$/i.test(color) ? color : "#000000";
  const red = linear(backgroundColor.slice(1, 3));
  const green = linear(backgroundColor.slice(3, 5));
  const blue = linear(backgroundColor.slice(5, 7));
  // Choose whichever of black and white has greater contrast against the service color.
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return { backgroundColor, color: luminance > 0.179 ? "#000" : "#fff" };
}

function reference(train: TrainPosition, number: string): string {
  if (train.line && train.productName && train.productName !== train.line) {
    return train.productName + " · " + number;
  }
  return number;
}

export function trainLabel(train: TrainPosition, language: Language): Label {
  const service = train.line || train.productName;
  const destination = train.destinationName || train.destinationCode;
  const next = train.nextStationName || train.nextStationCode;
  const number = translate(language, "Train ", "Tren ") + train.trainCode;
  return {
    badge: service || "",
    style: badgeStyle(train.productColor),
    destination:
      destination ||
      (service ? translate(language, "Destination unknown", "Destino desconocido") : number),
    next: next ? translate(language, "Next · ", "Próxima · ") + next : "",
    delay: formatDelay(train.delayMinutes, language),
    reference: service || destination ? reference(train, number) : "",
  };
}

export function TrainHeading({ label }: { label: Label }): JSX.Element {
  return (
    <span className="flex items-start gap-2 font-semibold wrap-anywhere">
      {label.badge && (
        <span
          className="max-w-[45%] shrink-0 rounded px-1.5 py-0.5 text-xs font-bold"
          style={label.style}
        >
          {label.badge}
        </span>
      )}
      <span>{label.destination}</span>
    </span>
  );
}

export function TrainSummary({ label }: { label: Label }): JSX.Element {
  return (
    <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
      {label.next && <span className="wrap-anywhere">{label.next}</span>}
      <span className="font-medium">{label.delay}</span>
      {label.reference && <span className="w-full text-muted-foreground">{label.reference}</span>}
    </span>
  );
}
