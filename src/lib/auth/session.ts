"use client";
/**
 * Admin sign-in, checked on the server.
 *
 * The password is verified by the server (scrypt hash in the database); the browser only receives an
 * HTTP-only, SameSite=Strict session cookie that scripts cannot read. Wrong passwords are counted on
 * the server and lock sign-in after five attempts.
 */
import { useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/api/client";
import type { AdminProfile } from "@/lib/data/types";

type State = { status: "unknown" } | { status: "signed-out" } | { status: "signed-in"; profile: AdminProfile };

let state: State = { status: "unknown" };
/** False when the website has no database connected (shown on the sign-in screen). */
export let databaseConnected = true;
const listeners = new Set<() => void>();
const set = (s: State) => { state = s; listeners.forEach((l) => l()); };

export type LoginResult =
  | { ok: true }
  | { ok: false; twoFactor: true }
  | { ok: false; message: string; attemptsLeft?: number; locked?: boolean; retryAfter?: number; restart?: boolean };

/** Asks the server whether this browser has a valid session. */
export async function checkSession() {
  try {
    const r = await api.get<{ profile: AdminProfile | null; database?: boolean }>("/api/v1/auth/session");
    databaseConnected = r.database !== false;
    set(r.profile ? { status: "signed-in", profile: r.profile } : { status: "signed-out" });
  } catch {
    set({ status: "signed-out" });
  }
  return state;
}

function failure(e: unknown): LoginResult {
  if (e instanceof ApiError)
    return { ok: false, message: e.message, attemptsLeft: e.data.attemptsLeft as number | undefined, locked: !!e.data.locked, retryAfter: e.data.retryAfter as number | undefined, restart: !!e.data.restart };
  return { ok: false, message: "Could not reach the server. Please try again." };
}

export async function login(username: string, password: string): Promise<LoginResult> {
  try {
    const r = await api.post<{ profile?: AdminProfile; twoFactor?: boolean }>("/api/v1/auth/login", { username, password });
    if (r.twoFactor) return { ok: false, twoFactor: true };
    set({ status: "signed-in", profile: r.profile! });
    return { ok: true };
  } catch (e) {
    return failure(e);
  }
}

export async function loginSecondStep(code: string): Promise<LoginResult> {
  try {
    const r = await api.post<{ profile: AdminProfile }>("/api/v1/auth/2fa", { code });
    set({ status: "signed-in", profile: r.profile });
    return { ok: true };
  } catch (e) {
    return failure(e);
  }
}

export async function logout() {
  try { await api.post("/api/v1/auth/logout"); } catch { /* signed out locally anyway */ }
  set({ status: "signed-out" });
}

/** The server ended the session (expired or signed out elsewhere). */
export const markSignedOut = () => set({ status: "signed-out" });

export function useSession() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
    () => state,
  );
}
