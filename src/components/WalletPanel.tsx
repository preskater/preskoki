"use client";

import { useEffect, useState } from "react";
import * as m from "motion/react-m";
import { Button } from "@ui-sdk/react/button";
import { ApiError, postJson } from "@/lib/client";
import { TOP_UP_AMOUNT, TOP_UP_THRESHOLD } from "@/lib/games/types";
import { springGentle } from "@/lib/motion-tokens";
import { useI18n } from "@/components/i18n/MessagesProvider";

interface LedgerRow {
  id: number;
  amount: number;
  kind: string;
  note: string | null;
  createdAt: string;
}

interface MePayload {
  me: { id: number; name: string; chips: number } | null;
  ledger?: LedgerRow[];
}

export function WalletPanel({
  refreshKey,
  onChanged,
}: {
  refreshKey: number;
  onChanged: () => Promise<void> | void;
}) {
  const { messages, t, formatNumber, formatDateTime, translateError } = useI18n();
  const copy = messages.wallet;
  const [payload, setPayload] = useState<MePayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/me", { cache: "no-store" });
      const data = (await response.json()) as MePayload;
      setPayload(data);
    } catch {
      setError(messages.common.genericError);
    }
  }

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((response) => response.json() as Promise<MePayload>)
      .then((data) => {
        if (alive) setPayload(data);
      })
      .catch(() => {
        if (alive) setError(messages.common.genericError);
      });
    return () => {
      alive = false;
    };
  }, [refreshKey, messages.common.genericError]);

  async function topUp() {
    setBusy(true);
    setError("");
    try {
      await postJson("/api/me/topup", {});
      await load();
      await onChanged();
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "ERROR";
      setError(
        translateError(
          code,
          caught instanceof Error ? caught.message : messages.table.topupError,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const chips = payload?.me?.chips ?? 0;
  const ledger = payload?.ledger ?? [];
  const ledgerCopy = messages.ledger as Record<string, string>;

  return (
    <div>
      <div className="wallet-balance">
        <div>
          <div className="eyebrow">{copy.stack}</div>
          <strong>
            {formatNumber(chips)} <span aria-hidden="true">🪙</span>
          </strong>
        </div>
        {chips < TOP_UP_THRESHOLD ? (
          <Button className="btn btn-primary btn-sm" onClick={topUp} disabled={busy}>
            {busy
              ? copy.toppingUp
              : t(copy.freeTopup, { amount: formatNumber(TOP_UP_AMOUNT) })}
          </Button>
        ) : (
          <span className="pill">{copy.feelingFlush}</span>
        )}
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <p className="form-hint">{copy.hint}</p>
      <div className="ledger-list">
        {ledger.length === 0 ? (
          <p className="poll-note">{copy.empty}</p>
        ) : (
          ledger.map((entry, index) => {
            const raw = entry.note ?? entry.kind;
            const key = raw.startsWith("ledger.") ? raw.slice("ledger.".length) : raw;
            const note = ledgerCopy[key] ?? raw;
            return (
              <m.div
                className="ledger-row"
                key={entry.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  ...springGentle,
                  delay: Math.min(index * 0.035, 0.2),
                }}
              >
                <span className="ledger-note">
                  {note}
                  <small>{formatDateTime(entry.createdAt)}</small>
                </span>
                <span
                  className={`ledger-amount${entry.amount >= 0 ? " pos" : " neg"}`}
                >
                  {entry.amount >= 0 ? "+" : ""}
                  {formatNumber(entry.amount)}
                </span>
              </m.div>
            );
          })
        )}
      </div>
    </div>
  );
}
