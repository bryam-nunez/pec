import { useLanguage } from "../language";
import type { JSX } from "react";
import type { Connection, ModelOptions } from "@/app/interfaces/model";
import { messages, type ModelState, type SettingsState } from "./use-model-settings";

export function SettingsButton({ open }: { open: () => void }): JSX.Element {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      aria-label={t("Model settings", "Ajustes del modelo")}
      title={t("Model settings", "Ajustes del modelo")}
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
  const { t } = useLanguage();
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
          {t("Model settings", "Ajustes del modelo")}
        </h2>
        <button
          type="button"
          aria-label={t("Close model settings", "Cerrar ajustes del modelo")}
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
          {t(
            "Settings are unavailable. Check your connection, then reopen Model settings.",
            "Ajustes no disponibles. Revisa la conexión y vuelve a abrir los ajustes del modelo.",
          )}
        </p>
      ) : (
        <p>{t("Loading…", "Cargando…")}</p>
      )}
    </dialog>
  );
}

const field = "block w-full min-w-0 rounded-lg border p-2 text-sm";
type SettingsProps = { options: ModelOptions; settings: SettingsState };
function Settings({ options, settings }: SettingsProps): JSX.Element {
  const { t } = useLanguage();
  const { endpoints } = options;
  const { status, test } = settings;
  if (!endpoints.length && !options.customUrl)
    return (
      <p>
        {t(
          "The server has no valid provider URLs. Check the configured HTTPS addresses.",
          "El servidor no tiene proveedores válidos. Revisa las direcciones HTTPS configuradas.",
        )}
      </p>
    );
  return (
    <form
      className="mt-3"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        test();
      }}
    >
      <fieldset disabled={status === "testing"} className="grid min-w-0 gap-3">
        <ConnectionFields options={options} settings={settings} />
        <p className="text-xs text-muted-foreground">
          {t(
            "Sends only “Reply with OK.” to the provider. Your draft stays here.",
            "Solo se envía «Reply with OK.» al proveedor. El borrador se queda aquí.",
          )}
        </p>
        <button
          disabled={!settings.complete}
          className="rounded-lg bg-primary p-2 font-semibold text-primary-foreground disabled:opacity-60"
        >
          {t("Test connection", "Probar conexión")}
        </button>
      </fieldset>
      <p role="status" className="mt-1 text-xs">
        {status && t(...messages[status])}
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
  const { t } = useLanguage();
  return (
    <>
      <Endpoint value={value} endpoints={endpoints} update={update} />
      <label>
        {t("Model ID", "ID del modelo")}
        <input
          className={field}
          required
          value={value.model}
          onChange={(event) => update({ model: event.target.value })}
        />
      </label>
      <label>
        {t("Display name", "Nombre visible")}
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
        {t("Clear token", "Borrar token")}
      </button>
      <p className="text-xs">
        {t("Only in this tab until reload.", "Solo en esta pestaña hasta que se recargue.")}
      </p>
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
      <BaseUrl value={value} endpoints={endpoints} update={update} />
    </>
  );
}
function BaseUrl({ value, endpoints, update }: FieldsProps): JSX.Element {
  const { t } = useLanguage();
  return (
    <label>
      {t("Base URL", "URL base")}
      {endpoints.length ? (
        <select
          className={field}
          value={value.url}
          onChange={(event) => update({ url: event.target.value, token: "" })}
        >
          {endpoints.map((url) => (
            <option key={url}>{url}</option>
          ))}
        </select>
      ) : (
        <input
          type="url"
          required
          className={field}
          placeholder="https://provider.example/v1"
          autoCapitalize="none"
          spellCheck={false}
          value={value.url}
          onChange={(event) => update({ url: event.target.value, token: "" })}
        />
      )}
      {!endpoints.length && (
        <span className="text-xs text-muted-foreground">
          {t(
            "Use a trusted public HTTPS URL, including the API version.",
            "Usa una URL HTTPS pública de confianza con la versión de la API.",
          )}
        </span>
      )}
    </label>
  );
}

function ConnectionFields({ options, settings }: SettingsProps): JSX.Element {
  const { t } = useLanguage();
  const { server, endpoints } = options;
  const { custom, switchSource, connection, update } = settings;
  return (
    <>
      {server && (
        <select
          aria-label={t("Configuration source", "Origen de la configuración")}
          className={field}
          value={custom ? "tab" : "server"}
          onChange={(event) => switchSource(event.target.value === "tab")}
        >
          <option value="server">
            {t("Server", "Servidor")} · {server.name}
          </option>
          <option value="tab">{t("This tab · own token", "Esta pestaña · token propio")}</option>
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
    </>
  );
}

export function ConnectionNotice({
  status,
  test,
}: Pick<SettingsState, "status" | "test">): JSX.Element | null {
  const { t } = useLanguage();
  if (!status || status === "connected") return null;
  if (status === "testing")
    return (
      <p role="status" className="mx-3 mb-2 text-xs">
        {t(...messages.testing)}
      </p>
    );
  return (
    <div
      role="alert"
      className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl border bg-muted px-3 py-2 text-xs"
    >
      <span>{t(...messages[status])}</span>
      <button
        type="button"
        className="shrink-0 rounded-lg bg-primary px-3 py-2 font-semibold text-primary-foreground"
        onClick={test}
      >
        {t("Reconnect", "Reconectar")}
      </button>
    </div>
  );
}
