import { useFormats } from "./formats";
import type { JSX } from "react";
import type { Overview } from "../../interfaces/monitoring";

type Signal = { label: string; value: string; warn?: boolean };
function uptime(seconds: number): string {
  if (seconds < 60) return Math.floor(seconds) + " s";
  return Math.floor(seconds / 3600) + " h " + Math.floor((seconds % 3600) / 60) + " min";
}
function Signals({ data: d }: { data: Overview }): JSX.Element {
  const { t, number } = useFormats();
  const idle = t("Idle", "En espera");
  const signals: Signal[] = [
    { label: t("Server uptime", "Tiempo en línea"), value: uptime(d.host.uptime) },
    {
      label: t("Resident memory", "Memoria residente"),
      value: Math.round(d.host.rss / 1048576) + " MiB",
    },
    {
      label: t("Request queue", "Cola de solicitudes"),
      value: d.operations.jobs ? number(d.operations.jobs) + t(" in progress", " en curso") : idle,
    },
    {
      label: t("AI assistant", "Asistente de IA"),
      value: d.ai.active ? number(d.ai.active) + t(" answering", " en curso") : idle,
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 @min-[740px]:grid-cols-4">
      {signals.map(({ label, value, warn }) => (
        <div key={label} className="rounded-xl border bg-card px-4 py-3">
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={
                "size-2 shrink-0 rounded-full " +
                (warn ? "bg-amber-500" : value === idle ? "bg-muted-foreground" : "bg-emerald-500")
              }
            />
            {label}
          </dt>
          <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Timing({
  label,
  ms,
  peak,
}: {
  label: string;
  ms: number | null;
  peak: number;
}): JSX.Element {
  const { number } = useFormats();
  return (
    <div className="grid grid-cols-[6rem_1fr_5rem] items-center gap-2 text-sm">
      <span>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-foreground"
          style={{ width: ((ms ?? 0) / peak) * 100 + "%" }}
        />
      </div>
      <strong className="text-right font-medium">{ms === null ? "—" : number(ms) + " ms"}</strong>
    </div>
  );
}
function insight(
  { waitMs, providerMs }: Overview["operations"],
  t: ReturnType<typeof useFormats>["t"],
): string {
  if (waitMs === null || providerMs === null)
    return t("Waiting for a railway request", "Esperando una consulta ferroviaria");
  if (waitMs === providerMs)
    return t(
      "Queue and provider times are equal",
      "La espera en cola y la respuesta del proveedor tardan lo mismo",
    );
  return waitMs > providerMs
    ? t("Waiting in the queue takes longer", "La espera en cola tarda más")
    : t("Provider responses take longer", "La respuesta del proveedor tarda más");
}
export function Health({ data }: { data: Overview }): JSX.Element {
  const { t, number } = useFormats();
  const op = data.operations;
  const peak = Math.max(1, op.waitMs ?? 0, op.providerMs ?? 0);

  return (
    <section className="grid gap-4">
      <Signals data={data} />
      <div className="rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {t("Outbound requests", "Solicitudes salientes")}
          </h2>
          <span className="text-xs text-muted-foreground">
            {t(
              "Effect metrics · since server start",
              "Métricas de Effect · desde el inicio del servidor",
            )}
          </span>
        </div>
        <div className="mt-4 grid gap-5 @min-[690px]:grid-cols-[3fr_2fr]">
          <div className="grid content-start gap-3">
            <p className="text-sm font-medium">{insight(op, t)}</p>
            <Timing label={t("Queue wait", "En cola")} ms={op.waitMs} peak={peak} />
            <Timing label={t("Provider", "Proveedor")} ms={op.providerMs} peak={peak} />
            <p className="text-xs text-muted-foreground">
              {t("Mean per attempt · Calls", "Media por intento · Llamadas")} {number(op.requests)}{" "}
              · {t("Errors", "Errores")} {number(op.errors)} · {t("Retries", "Reintentos")}{" "}
              {number(op.retries)}
            </p>
          </div>
          <Cache op={op} />
        </div>
      </div>
    </section>
  );
}
function Cache({ op }: { op: Overview["operations"] }): JSX.Element {
  const { t, number } = useFormats();
  const total = op.hits + op.misses;
  return (
    <div className="grid content-start gap-2 rounded-xl bg-muted p-4 text-sm">
      <span>{t("Railway lookup cache hit rate", "Tasa de aciertos de la caché ferroviaria")}</span>
      <strong className="text-2xl">
        {total ? Math.round((op.hits / total) * 100) + "%" : "—"}
      </strong>
      <p className="text-xs text-muted-foreground">
        {number(op.hits)} {t("hits", "aciertos")} · {number(op.misses)} {t("misses", "fallos")} ·{" "}
        {number(op.stale)} {t("stale fallbacks", "respuestas caducadas")}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("Shared lookups", "Consultas compartidas")} · {number(op.joined)}
      </p>
    </div>
  );
}
