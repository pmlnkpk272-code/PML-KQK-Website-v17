import { LEADER_RANKS, ORG_LEVELS, PROVINCES, type Leader, type LeaderRank, type OrgLevel, type Province } from "./types";

const rankIdx = (r: LeaderRank) => { const i = LEADER_RANKS.findIndex((x) => x.value === r); return i < 0 ? 99 : i; };
const levelIdx = (l: OrgLevel) => { const i = ORG_LEVELS.findIndex((x) => x.value === l); return i < 0 ? 99 : i; };

/** Order of precedence: level, then rank, then the admin's manual order. */
export function sortLeaders<T extends Leader>(list: T[]): T[] {
  return [...list].sort((a, b) => levelIdx(a.level) - levelIdx(b.level) || rankIdx(a.rank) - rankIdx(b.rank) || a.order - b.order);
}

/** Group leaders by rank, keeping the order of precedence; empty ranks are dropped. */
export function groupByRank<T extends Leader>(list: T[]) {
  const sorted = sortLeaders(list);
  return LEADER_RANKS.map((r) => ({ ...r, items: sorted.filter((l) => l.rank === r.value) })).filter((g) => g.items.length);
}

export const rankLabel = (r: LeaderRank) => LEADER_RANKS.find((x) => x.value === r)?.label ?? r;
export const levelLabel = (l: OrgLevel) => ORG_LEVELS.find((x) => x.value === l)?.label ?? l;
export const provinceLabel = (p?: Province) => PROVINCES.find((x) => x.value === p)?.label ?? "";
