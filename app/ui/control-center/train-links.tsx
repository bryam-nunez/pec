import { useLanguage } from "../language";
import {
  Children,
  createContext,
  useContext,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import type { ApplyView, LocalList } from "@/app/interfaces/chat-map";
import type { FleetSnapshot } from "@/app/interfaces/fleet";

type Links = {
  show: (code: string) => string;
  codes: Set<string>;
  map: ApplyView;
  open: (code: string, id?: string) => void;
};
const References = createContext<Links | undefined>(undefined);

export function TrainLinks({
  children,
  fleet,
  map,
  close,
}: {
  children: ReactNode;
  fleet?: FleetSnapshot | null;
  map?: ApplyView;
  close: () => void;
}): JSX.Element {
  const { t } = useLanguage();
  const show = (code: string): string =>
    t("Show train " + code + " on map", "Mostrar el tren " + code + " en el mapa");
  const [message, setMessage] = useState("");
  const codes = useMemo(
    () => new Set(fleet?.trains.map((train) => train.trainCode.toUpperCase())),
    [fleet],
  );
  function open(trainCode: string, id?: string): void {
    const result = map?.({ trainCode }, { id });
    if (result?.startsWith("Selected train ") || result?.startsWith("Tren seleccionado ")) {
      setMessage("");
      close();
    } else setMessage(result || t("Train unavailable.", "Tren no disponible."));
  }
  return (
    <References.Provider value={map ? { codes, open, map, show } : undefined}>
      {children}
      {message && (
        <div role="status" className="p-3 text-sm whitespace-pre-line">
          {message}
          <button className="ml-2 underline" onClick={() => setMessage("")}>
            {t("Dismiss", "Cerrar")}
          </button>
        </div>
      )}
    </References.Provider>
  );
}

export function linkTrains(children: ReactNode, links: Links | undefined): ReactNode {
  if (!links) return children;
  return Children.map(children, (child) =>
    typeof child !== "string"
      ? child
      : child.split(/([\p{L}\d_]+)/u).map((token, i) => {
          if (!/\d/.test(token) || !links.codes.has(token.toUpperCase())) return token;
          return (
            <button
              key={i}
              type="button"
              className="cursor-pointer font-semibold underline underline-offset-2"
              aria-label={links.show(token)}
              onClick={(event) => {
                event.stopPropagation();
                links.open(token);
              }}
            >
              {token}
            </button>
          );
        }),
  );
}

export function TrainText({ children }: { children?: ReactNode }): JSX.Element {
  return <>{linkTrains(children, useContext(References))}</>;
}

export function ResultList({ list }: { list: LocalList }): JSX.Element {
  const { t } = useLanguage();
  const links = useContext(References);
  const [answer, setAnswer] = useState<LocalList>();
  const result = answer ?? list;
  function choose(item: LocalList["items"][number]): void {
    if (!links) return;
    if ("trainCode" in item.view) return links.open(item.view.trainCode, item.id);
    setAnswer(resume(links.map, item, t("No results.", "Sin resultados.")));
  }
  return (
    <div className="chat-answer">
      <strong>{result.heading}</strong>
      <ul>
        {result.items.map((item, index) => (
          <li key={index}>
            <button
              type="button"
              className="cursor-pointer font-semibold underline underline-offset-2"
              aria-label={item.id && links ? links.show(item.text) : item.text}
              onClick={(event) => {
                event.stopPropagation();
                choose(item);
              }}
            >
              {item.text}
            </button>
            {item.detail && " · " + item.detail}
          </li>
        ))}
      </ul>
      {answer && (
        <button
          type="button"
          className="text-xs underline"
          onClick={(event) => {
            event.stopPropagation();
            setAnswer(undefined);
          }}
        >
          {t("Change station", "Cambiar estación")}
        </button>
      )}
    </div>
  );
}

function resume(map: ApplyView, item: LocalList["items"][number], empty: string): LocalList {
  let next: LocalList | undefined;
  const text = map(item.view, {
    list: (value): void => {
      next = value;
    },
  });
  return next ?? { heading: text || empty, items: [] };
}
