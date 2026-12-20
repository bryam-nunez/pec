import { type JSX, useState } from "react";
import { Schema } from "effect";
import {
  checkResponse,
  modelOptions,
  type CheckResult,
  type Connection,
  type ModelOptions,
} from "@/app/interfaces/model";

const messages: Record<CheckResult, string> = {
  connected: "Connected",
  unauthorized: "Token rejected. Check provider access.",
  limited: "Provider rate limit reached. Try later.",
  invalid: "Check the approved URL, model and token.",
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

export function ModelSettings(): JSX.Element {
  const [options, setOptions] = useState<ModelOptions>();
  const [error, setError] = useState(false);
  function open(): void {
    setError(false);
    void load()
      .then(setOptions)
      .catch(() => setError(true));
  }
  return (
    <details
      className="mx-4 rounded-xl border p-3 text-sm"
      onToggle={(event) => {
        if (event.currentTarget.open && !options) open();
      }}
    >
      <summary className="cursor-pointer font-semibold">Model settings</summary>
      {options ? (
        <Settings options={options} />
      ) : error ? (
        <button onClick={open}>Retry loading settings</button>
      ) : (
        <p>Loading…</p>
      )}
    </details>
  );
}

const field = "block w-full min-w-0 rounded-lg border p-2 text-sm";
type SettingsState = {
  custom: boolean;
  switchSource: (tab: boolean) => void;
  status: string;
  connection: Connection;
  update: FieldsProps["update"];
  test: () => void;
};
function useSettings(options: ModelOptions): SettingsState {
  const { server, endpoints } = options;
  const [custom, setCustom] = useState(!server);
  const [status, setStatus] = useState("");
  const [connection, setConnection] = useState<Connection>({
    provider: server?.provider ?? "openai",
    url: endpoints[0] ?? "",
    model: server?.model ?? "",
    name: server?.name ?? "",
    token: "",
  });
  function update(patch: Partial<Connection>): void {
    setStatus("");
    setConnection({ ...connection, ...patch });
  }
  function test(): void {
    setStatus("Testing…");
    void verify(custom ? connection : "server")
      .then(setStatus)
      .catch(() => setStatus(messages.unavailable));
  }
  function switchSource(tab: boolean): void {
    setCustom(tab);
    setStatus("");
  }
  return { custom, switchSource, status, connection, update, test };
}

function Settings({ options }: { options: ModelOptions }): JSX.Element {
  const { server, endpoints } = options;
  const { custom, switchSource, status, connection, update, test } = useSettings(options);
  if (!endpoints.length) return <p>Set PEC_AI_URL or PEC_AI_ALLOWED_URLS on the server first.</p>;
  return (
    <form
      className="mt-3"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        test();
      }}
    >
      <fieldset disabled={status === "Testing…"} className="grid min-w-0 gap-3">
        {server && (
          <select
            aria-label="Configuration source"
            className={field}
            value={custom ? "tab" : "server"}
            onChange={(event) => {
              switchSource(event.target.value === "tab");
            }}
          >
            <option value="server">Server · {server.name}</option>
            <option value="tab">This tab · own token</option>
          </select>
        )}
        {custom ? (
          <Fields value={connection} endpoints={endpoints} update={update} />
        ) : (
          <p className="break-all text-xs">
            {server?.provider} · {server?.model}
            <br />
            {server?.url}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Sends only “Reply with OK.” to the provider. Your draft stays here.
        </p>
        <button className="rounded-lg bg-teal-800 p-2 font-semibold text-white disabled:opacity-60">
          Test connection
        </button>
      </fieldset>
      <p role="status" className="mt-1 text-xs">
        {status}
      </p>
    </form>
  );
}

type FieldsProps = {
  value: Connection;
  endpoints: readonly string[];
  update: (patch: Partial<Connection>) => void;
};
function Fields({ value, endpoints, update }: FieldsProps): JSX.Element {
  return (
    <>
      <Endpoint value={value} endpoints={endpoints} update={update} />
      <label>
        Model ID
        <input
          className={field}
          required
          value={value.model}
          onChange={(event) => update({ model: event.target.value, name: event.target.value })}
        />
      </label>
      <label>
        Token
        <input
          type="password"
          autoComplete="off"
          className={field}
          required
          value={value.token}
          onChange={(event) => update({ token: event.target.value })}
        />
      </label>
      <button
        type="button"
        className="justify-self-start text-xs underline"
        onClick={() => update({ token: "" })}
      >
        Clear token
      </button>
      <p className="text-xs">Only in this tab until reload.</p>
    </>
  );
}
function Endpoint({ value, endpoints, update }: FieldsProps): JSX.Element {
  return (
    <>
      <label>
        API
        <select
          className={field}
          value={value.provider}
          onChange={(event) =>
            update({ provider: event.target.value === "anthropic" ? "anthropic" : "openai" })
          }
        >
          <option value="openai">OpenAI Chat Completions</option>
          <option value="anthropic">Anthropic Messages</option>
        </select>
      </label>
      <label>
        Base URL
        <select
          className={field}
          value={value.url}
          onChange={(event) => update({ url: event.target.value, token: "" })}
        >
          {endpoints.map((url) => (
            <option key={url}>{url}</option>
          ))}
        </select>
      </label>
    </>
  );
}
