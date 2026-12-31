import type { RoundActionInput } from "@/lib/rooms";

export type ActFn = (action: Omit<RoundActionInput, "actionId">) => Promise<void>;

export interface StageBaseProps {
  me: { id: number; name: string; chips: number };
  isHost: boolean;
  mode: "PARTY" | "SOLO";
  act: ActFn;
  busy: boolean;
  serverNow: number;
}
