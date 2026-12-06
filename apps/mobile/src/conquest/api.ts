import type {
  GameHome,
  GameplayReceipt,
  GameTerritory,
  TerritoryBounds,
  ChallengeTicket,
  ChallengeKind,
} from "@funrun/shared";
import { supabase } from "../auth";
import type { submission } from "./submission";

async function call<T>(token: string, name: string, args = {}) {
  if (!supabase) throw Error("Territory service unavailable.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const { data, error } = await supabase
      .rpc(name, args)
      .setHeader("Authorization", `Bearer ${token}`)
      .abortSignal(controller.signal);
    if (error) {
      if (error.code === "22023" || error.code === "42501")
        throw Error(error.message);
      throw Error("Territory service unavailable. Try again when connected.");
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}
export const territoryApi = {
  home: (token: string) => call<GameHome>(token, "funrun_game_home"),
  detail: (token: string, id: string) =>
    call<GameTerritory | null>(token, "funrun_territory_detail", { p_id: id }),
  viewport: (token: string, [west, south, east, north]: TerritoryBounds) =>
    call<GameTerritory[]>(token, "funrun_territories", {
      west,
      south,
      east,
      north,
    }),
  configure: (token: string, id: string, name: string, target: number) =>
    call<GameTerritory>(token, "funrun_configure", {
      p_territory: id,
      p_name: name,
      p_target_m: target,
    }),
  begin: (token: string, id: string, kind: ChallengeKind) =>
    call<ChallengeTicket>(token, "funrun_begin_challenge", {
      p_territory: id,
      p_kind: kind,
    }),
  cancel: (token: string, id: string) =>
    call<void>(token, "funrun_cancel_attack", { p_territory: id }),
  submit: (token: string, args: ReturnType<typeof submission>) =>
    call<GameplayReceipt>(token, "funrun_submit", args),
};
