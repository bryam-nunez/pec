import { useRef, useState, useEffect } from "react";
import { Schema } from "effect";
import {
  checkResponse,
  connection as connectionSchema,
  modelOptions,
  type CheckResult,
  type Connection,
  type ModelOptions,
} from "@/app/interfaces/model";

const messages: Record<CheckResult, string> = {
  connected: "Connected",
  unauthorized: "Token rejected. Check provider access.",
  limited: "Provider rate limit reached. Try later.",
  invalid: "Check the approved URL, model ID, display name and token.",
  unavailable: "No usable reply. Check the URL, model and provider.",
};

async function load(): Promise<ModelOptions> {
  const response = await fetch("/api/model", { cache: "no-store" });
  if (!response.ok) throw new Error("Missing settings");
  const data: unknown = await response.json();
  if (!Schema.is(modelOptions)(data)) throw new Error("Invalid settings");
  return data;
}

async function verify(input: Connection | "server"): Promise<string> {
  const response = await fetch("/api/model", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PEC-Action": "test-model" },
    body: JSON.stringify(input),
  });
  const result: unknown = await response.json();
  return Schema.is(checkResponse)(result) ? messages[result.status] : messages.unavailable;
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
  const settings = useSettings(options ?? { endpoints: [] });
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
  status: string;
  connection: Connection;
  update: (patch: Partial<Connection>) => void;
  test: () => void;
};
function useSettings(options: ModelOptions): SettingsState {
  const { server, endpoints } = options;
  const [revision, setRevision] = useState(0);
  const [tabSelected, setCustom] = useState(false);
  const custom = tabSelected || !server;
  const [status, setStatus] = useState("");
  const [edited, setConnection] = useState<Connection>();
  const connection: Connection = edited ?? {
    provider: server?.provider ?? "openai",
    url: endpoints[0] ?? "",
    model: server?.model ?? "",
    name: "",
    token: "",
  };
  const complete =
    !custom || (Schema.is(connectionSchema)(connection) && !!connection.model.trim());
  function update(patch: Partial<Connection>): void {
    setRevision((n) => n + 1);
    setStatus("");
    setConnection({ ...connection, ...patch });
  }
  function test(): void {
    if (!complete) return;
    setStatus("Testing…");
    void verify(custom ? connection : "server")
      .then(setStatus)
      .catch(() => setStatus(messages.unavailable));
  }
  function switchSource(tab: boolean): void {
    setRevision((n) => n + 1);
    setCustom(tab);
    setStatus("");
  }
  return { complete, revision, custom, switchSource, status, connection, update, test };
}
