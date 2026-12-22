import { useRef, useState, useEffect } from "react";
import { Schema } from "effect";
import {
  checkResponse,
  connection as connectionSchema,
  modelOptions,
  providerUrl,
  type CheckResult,
  type Connection,
  type ModelOptions,
} from "@/app/interfaces/model";

export const messages: Record<CheckResult | "testing" | "replyFailed", [string, string]> = {
  replyFailed: [
    "Couldn’t get a reply from the provider.",
    "No se recibió respuesta del proveedor.",
  ],
  testing: ["Testing…", "Probando…"],
  connected: ["Connected", "Conexión establecida"],
  unauthorized: [
    "Token rejected. Check provider access.",
    "Token rechazado. Comprueba el acceso al proveedor.",
  ],
  limited: [
    "Provider rate limit reached. Try later.",
    "Se alcanzó el límite de solicitudes. Inténtalo más tarde.",
  ],
  invalid: [
    "Check the HTTPS URL, model ID, display name and token.",
    "Comprueba la URL HTTPS, el ID del modelo, el nombre visible y el token.",
  ],
  unavailable: [
    "No usable reply. Check the URL, model and provider.",
    "Respuesta no válida. Comprueba la URL, el modelo y el proveedor.",
  ],
};

async function load(): Promise<ModelOptions> {
  const response = await fetch("/api/model", { cache: "no-store" });
  if (!response.ok) throw new Error("Missing settings");
  const data: unknown = await response.json();
  if (!Schema.is(modelOptions)(data)) throw new Error("Invalid settings");
  return data;
}

async function verify(input: Connection | "server"): Promise<CheckResult> {
  const response = await fetch("/api/model", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PEC-Action": "test-model" },
    body: JSON.stringify(input),
  });
  const result: unknown = await response.json();
  return Schema.is(checkResponse)(result) ? result.status : "unavailable";
}

export type ModelState = {
  options?: ModelOptions;
  settings: SettingsState;
  dialog: React.RefObject<HTMLDialogElement | null>;
  open: () => void;
  state: "checking" | "unavailable" | "missing" | "configured";
};

export function useModelSettings(): ModelState {
  const dialog = useRef<HTMLDialogElement>(null);
  const [options, setOptions] = useState<ModelOptions>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void load()
      .then((data) => {
        if (current) setOptions(data);
      })
      .catch(() => {
        if (current) setError(true);
      });
    return (): void => {
      current = false;
    };
  }, [attempt]);
  const settings = useSettings(options ?? { endpoints: [] }, () => dialog.current?.close());
  function open(): void {
    if (error) {
      setError(false);
      setAttempt((n) => n + 1);
    }
    dialog.current?.showModal();
  }
  const state = error
    ? "unavailable"
    : !options
      ? "checking"
      : settings.complete
        ? "configured"
        : "missing";
  return { options, settings, dialog, open, state };
}

export type SettingsState = {
  complete: boolean;
  revision: number;
  custom: boolean;
  switchSource: (tab: boolean) => void;
  status: keyof typeof messages | "";
  connection: Connection;
  update: (patch: Partial<Connection>) => void;
  test: () => void;
  reportReply: (success: boolean) => void;
};
function useSettings(options: ModelOptions, onConnected: () => void): SettingsState {
  const { server, endpoints } = options;
  const [revision, setRevision] = useState(0);
  const [tabSelected, setCustom] = useState(false);
  const custom = tabSelected || !server;
  const [status, setStatus] = useState<SettingsState["status"]>("");
  const [edited, setConnection] = useState<Connection>();
  const connection: Connection = edited ?? {
    provider: server?.provider ?? "openai",
    url: endpoints[0] ?? "",
    model: server?.model ?? "",
    name: "",
    token: "",
  };
  const complete = !custom || validProfile(connection);
  function update(patch: Partial<Connection>): void {
    setRevision((n) => n + 1);
    setStatus("");
    setConnection({ ...connection, ...patch });
  }
  function test(): void {
    if (!complete) return;
    setStatus("testing");
    void verify(custom ? connection : "server")
      .then((result) => {
        setStatus(result);
        if (result === "connected") onConnected();
      })
      .catch(() => setStatus("unavailable"));
  }
  function switchSource(tab: boolean): void {
    setRevision((n) => n + 1);
    setCustom(tab);
    setStatus("");
  }
  function reportReply(success: boolean): void {
    setStatus((current) => (current === "testing" ? current : success ? "" : "replyFailed"));
  }
  return {
    complete,
    revision,
    custom,
    switchSource,
    status,
    connection,
    update,
    test,
    reportReply,
  };
}

function validProfile(connection: Connection): boolean {
  return (
    Schema.is(connectionSchema)(connection) &&
    !!connection.model.trim() &&
    !!providerUrl(connection.url)
  );
}
