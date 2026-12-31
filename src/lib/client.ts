"use client";

import { authClient } from "@/lib/auth-client";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "ERROR", status = 400) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export async function ensureGuest(name?: string) {
  const session = await authClient.getSession();
  if (!session?.data) {
    const result = await authClient.signIn.anonymous();
    if (result.error) {
      throw new ApiError(result.error.message ?? "Could not start a guest session.", "AUTH", 401);
    }
  }
  if (name) {
    const response = await fetch("/api/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new ApiError(
        payload?.error?.message ?? "Could not save your name.",
        payload?.error?.code ?? "BAD_NAME",
        response.status,
      );
    }
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? "That did not work. Try again.",
      payload?.error?.code ?? "ERROR",
      response.status,
    );
  }
  return payload as T;
}

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  return apiFetch<T>(url, { method: "POST", body: JSON.stringify(body) });
}

export function newActionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
