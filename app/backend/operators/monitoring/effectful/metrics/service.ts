import { Context } from "effect";
import type { Dashboard, Endpoint, NoticeStatus } from "../../../../../interfaces/monitoring";
import type { FleetSnapshot } from "../../../../../interfaces/fleet";
export type ChatTimer = {
  call: () => void;
  first: () => void;
  tokens: (count: number) => void;
  finish: (outcome: "completed" | "cancelled" | "failed") => void;
};
export type Monitor = {
  request: (name: Endpoint) => (status: number) => void;
  chat: () => ChatTimer;
  subscribe: () => () => void;
  fleet: (snapshot: FleetSnapshot | null) => void;
  notices: (status: NoticeStatus) => void;
  read: (hours: number, recorded: boolean) => Dashboard;
};
export class Metrics extends Context.Service<Metrics, Monitor>()("pec/monitoring/Metrics") {}
