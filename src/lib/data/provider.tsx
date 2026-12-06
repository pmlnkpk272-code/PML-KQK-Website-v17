"use client";

import { createContext, useState, type ReactNode } from "react";
import { store, type DataMap } from "./store";

export interface PublicStats {
  applications: number;
}
export interface Snapshot {
  data: Partial<DataMap>;
  stats: PublicStats;
}

export const SnapshotContext = createContext<Snapshot | null>(null);

/** Gives every page the content the server rendered it with (published items, settings, page copy). */
export function DataProvider({ snapshot, children }: { snapshot: Snapshot; children: ReactNode }) {
  useState(() => {
    // first client render: load the server's content unless the admin dashboard already loaded more
    if (typeof window !== "undefined" && !store.has("settings")) store.prime(snapshot.data);
    return true;
  });
  return <SnapshotContext.Provider value={snapshot}>{children}</SnapshotContext.Provider>;
}
