import type { JSX } from "react";
import type { Connection, ModelOptions } from "@/app/interfaces/model";
import type { ModelState, SettingsState } from "./use-model-settings";

export function SettingsButton({ open }: { open: () => void }): JSX.Element {
  return (
    <button
      type="button"
      aria-label="Model settings"
      title="Model settings"
      aria-haspopup="dialog"
      className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      onClick={open}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="M10 2h4l.6 2.5 2 .9 2.3-1.3 2.9 4.8-2.1 1.6v3l2.1 1.6-2.9 4.8-2.3-1.3-2 .9L14 22h-4l-.6-2.5-2-.9-2.3 1.3-2.9-4.8 2.1-1.6v-3L2.2 8.9l2.9-4.8 2.3 1.3 2-.9Z" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
    </button>
  );
}

export function ModelSettings({ model }: { model: ModelState }): JSX.Element {
  const { dialog, options, settings, state } = model;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="model-title"
      onKeyDown={(event) => event.stopPropagation()}
      className="m-auto max-h-[90dvh] w-[min(26rem,92vw)] overflow-y-auto rounded-2xl border bg-background p-5 text-sm text-foreground shadow-xl backdrop:bg-black/35"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 id="model-title" className="text-base font-semibold">
          Model settings
        </h2>
        <button
          type="button"
          aria-label="Close model settings"
          className="size-9 rounded-lg hover:bg-muted"
          onClick={() => dialog.current?.close()}
        >
          ✕
        </button>
      </div>
      {options ? (
        <Settings options={options} settings={settings} />
      ) : state === "unavailable" ? (
        <p role="status">
          Settings are unavailable. Check your connection, then reopen Model settings.
        </p>
      ) : (
        <p>Loading…</p>
      )}
    </dialog>
  );
}

const field = "block w-full min-w-0 rounded-lg border p-2 text-sm";
type SettingsProps = { options: ModelOptions; settings: SettingsState };
function Settings({ options, settings }: SettingsProps): JSX.Element {
  const { server, endpoints } = options;
  const { custom, switchSource, status, connection, update, test } = settings;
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
            onChange={(event) => switchSource(event.target.value === "tab")}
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
        <button
          disabled={!settings.complete}
          className="rounded-lg bg-primary p-2 font-semibold text-primary-foreground disabled:opacity-60"
        >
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
          onChange={(event) => update({ model: event.target.value })}
        />
      </label>
      <label>
        Display name
        <input
          className={field}
          required
          maxLength={512}
          value={value.name}
          onChange={(event) => update({ name: event.target.value })}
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
