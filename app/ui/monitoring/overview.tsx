"use client";
import { useEffect, useState, type JSX } from "react";
import { Schema } from "effect";
import {
  overviewReport,
  type Overview as Dashboard,
  type Point,
} from "../../interfaces/monitoring";
import { Health } from "./health";

import { useFormats } from "./formats";
function useOverview(hours: number): { data?: Dashboard; failed: boolean } {
  const [data, setData] = useState<Dashboard>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh(): Promise<void> {
      try {
        const response = await fetch("/api/monitoring?hours=" + hours, {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        if (!response.ok) throw new Error();
        const overview: unknown = await response.json();
        if (!Schema.is(overviewReport)(overview) || !overview.points.length) throw new Error();
        if (!controller.signal.aborted) {
          setData(overview);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void refresh();
    const interval = setInterval(() => void refresh(), 30000);
    return (): void => {
      clearInterval(interval);
      controller.abort();
    };
  }, [hours]);
  return { data: data?.hours === hours ? data : undefined, failed };
}

type ChartProps = {
  title: string;
  value: string;
  points: readonly Point[];
  field: "requests" | "errors" | "calls" | "latency";
};
function Chart({ title, value, points, field }: ChartProps): JSX.Element {
  const { t, time, duration, number } = useFormats();
  const peak = Math.max(1, ...points.map((p) => p[field] ?? 0));
  const color = field === "errors" ? "bg-amber-500" : "bg-foreground";
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <strong className="my-2 block text-3xl tracking-tight">{value}</strong>
      <div className="flex h-16 items-end gap-px border-b">
        {points.map((p) => {
          const n = p[field];
          const label = time(p.at);
          return (
            <div
              key={p.at}
              title={label + " · " + (field === "latency" ? duration(n) : number(n))}
              className="flex h-full flex-1 items-end hover:bg-muted"
            >
              {n !== null && (
                <div
                  className={color + " w-full rounded-t-sm"}
                  style={{ height: n ? Math.max(4, (n / peak) * 100) + "%" : "1px" }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>{time(points[0].at)}</span>
        <span>{t("Now", "Ahora")}</span>
      </div>
    </section>
  );
}
type Detail = [string, string | number];
function Panel({ title, items }: { title: string; items: Detail[] }): JSX.Element {
  const { number } = useFormats();
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <dl className="divide-y">
        {items.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">
              {typeof value === "number" ? number(value) : value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function Details({ data: d }: { data: Dashboard }): JSX.Element {
  const { traffic, ai } = d;
  const { t, time, duration, number, percent } = useFormats();
  return (
    <div className="grid gap-4 @min-[820px]:grid-cols-3">
      <Panel
        title={t("System", "Sistema")}
        items={[
          [t("Median response", "Mediana de respuesta"), duration(traffic.p50)],
          [t("P95 response", "P95 de respuesta"), duration(traffic.p95)],
          [
            t("Error rate", "Tasa de errores"),
            traffic.requests ? percent(traffic.errors / traffic.requests) : "—",
          ],
          [t("Resident memory", "Memoria residente"), mib(d.host.rss)],
          [t("Heap used", "Memoria dinámica usada"), mib(d.host.heapUsed)],
          [t("Heap allocated", "Memoria dinámica asignada"), mib(d.host.heapTotal)],
          [t("Monitoring since", "Inicio de la monitorización"), time(d.started)],
        ]}
      />
      <Panel
        title={t("AI assistant", "Asistente de IA")}
        items={[
          [t("Active answers", "Respuestas en curso"), ai.active],
          [t("Completed", "Completadas"), ai.completed],
          [t("Failed", "Fallidas"), ai.failed],
          [t("Cancelled", "Canceladas"), ai.cancelled],
          [t("Median first text", "Mediana hasta el primer texto"), duration(ai.firstText)],
          [t("Median completion", "Mediana hasta finalizar"), duration(ai.duration)],
          [t("Reported tokens", "Tokens declarados"), ai.usage ? number(ai.tokens) : "—"],
          [t("Usage reports", "Informes de uso"), ai.usage],
        ]}
      />
      <Connections data={d} />
    </div>
  );
}
function Connections({ data: d }: { data: Dashboard }): JSX.Element {
  const { t, time, status } = useFormats();
  return (
    <Panel
      title={t("Connections", "Conexiones")}
      items={[
        [t("Fleet streams opened", "Flujos de flota abiertos"), d.streams],
        [t("Connected now", "Conexiones activas"), d.connections],
        [t("Upstream interruptions", "Cortes del proveedor"), d.disconnects],
        [t("Snapshots received", "Instantáneas recibidas"), d.snapshots],
        [
          t("Feed update", "Actualización de la flota"),
          d.railway ? time(d.railway.at) : t("Waiting", "En espera"),
        ],
        [t("Alert source", "Fuente de alertas"), status(d.notices?.status)],
        [
          t("Alert retry interval", "Reintento de alertas"),
          d.notices?.retrySeconds ? d.notices.retrySeconds + " s" : "—",
        ],
      ]}
    />
  );
}
function Routes({ data }: { data: Dashboard }): JSX.Element {
  const { t, number, duration } = useFormats();
  return (
    <section className="overflow-auto rounded-2xl border bg-card p-5">
      <h2 className="text-lg font-semibold">{t("API traffic", "Tráfico de la API")}</h2>
      <table className="mt-3 w-full whitespace-nowrap text-right text-sm">
        <thead className="text-muted-foreground">
          <tr>
            {[
              t("Route", "Ruta"),
              t("Requests", "Solicitudes"),
              t("Errors", "Errores"),
              t("Median", "Mediana"),
              "P95",
            ].map((label) => (
              <th key={label} className="py-2 pl-4 font-medium first:pl-0 first:text-left">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.routes.map((row) => (
            <tr key={row.name} className="border-t">
              <th className="py-2 text-left font-mono font-normal">/api/{row.name}</th>
              <td>{number(row.requests)}</td>
              <td>{number(row.errors)}</td>
              <td>{duration(row.p50)}</td>
              <td>{duration(row.p95)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function Summary({ data: d }: { data: Dashboard }): JSX.Element {
  const { t, number, duration } = useFormats();
  return (
    <>
      <div className="grid gap-4 @min-[420px]:grid-cols-2 @min-[830px]:grid-cols-4">
        <Chart
          title={t("API requests", "Solicitudes a la API")}
          value={number(d.traffic.requests)}
          points={d.points}
          field="requests"
        />
        <Chart
          title={t("HTTP errors", "Errores HTTP")}
          value={number(d.traffic.errors)}
          points={d.points}
          field="errors"
        />
        <Chart
          title={t("Model calls", "Llamadas al modelo")}
          value={number(d.ai.calls)}
          points={d.points}
          field="calls"
        />
        <Chart
          title={t("P95 response", "P95 de respuesta")}
          value={duration(d.traffic.p95)}
          points={d.points}
          field="latency"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          `Each bar covers ${d.hours} min. Response time gaps indicate no requests.`,
          `Cada barra representa ${d.hours} min. Los huecos en la gráfica de tiempos indican que no hubo solicitudes.`,
        )}
      </p>
      <Details data={d} />
      <Routes data={d} />
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t(
          "Response times measure time to response headers. Percentiles use approximate upper bounds. Token totals include only reported usage. This server keeps up to 24 hours in memory and clears metrics on restart.",
          "Los tiempos miden la espera hasta recibir las cabeceras de respuesta. Los percentiles usan límites superiores aproximados. Solo se cuentan los tokens declarados. El servidor conserva hasta 24 horas de métricas en memoria y las borra al reiniciarse.",
        )}
      </p>
    </>
  );
}
export function OverviewPanel(): JSX.Element {
  const { t, time } = useFormats();
  const [hours, setHours] = useState(1);
  const { data, failed } = useOverview(hours);
  return (
    <div className="@container mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            PEC <span className="text-muted-foreground">/</span> {t("Monitoring", "Monitorización")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data
              ? t("Updated ", "Actualizado a las ") + time(data.now) + " · Madrid"
              : t("Waiting for data", "Esperando datos")}{" "}
            · {t("Refresh every 30 s", "Actualización cada 30 s")}
          </p>
        </div>
        <div className="flex rounded-full border bg-card p-1">
          {[1, 6, 24].map((h) => (
            <button
              type="button"
              key={h}
              aria-pressed={hours === h}
              onClick={() => setHours(h)}
              className="cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {h}h
            </button>
          ))}
        </div>
      </header>
      {failed && (
        <p role="alert">
          {t(
            "Refresh failed. Displayed readings may be stale. Retrying automatically.",
            "No se pudo actualizar. Los datos pueden estar desactualizados. Se volverá a intentar automáticamente.",
          )}
        </p>
      )}
      {data && (
        <>
          <Health data={data} />
          <Summary data={data} />
        </>
      )}
    </div>
  );
}
function mib(bytes: number): string {
  return Math.round(bytes / 1048576) + " MiB";
}
