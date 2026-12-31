"use client";

import { useEffect, useState } from "react";
import * as m from "motion/react-m";
import { Button } from "@ui-sdk/react/button";
import { postJson } from "@/lib/client";
import { TOP_UP_AMOUNT, TOP_UP_THRESHOLD } from "@/lib/games/types";
import { springGentle } from "@/lib/motion-tokens";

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
  const [payload, setPayload] = useState<MePayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/me", { cache: "no-store" });
      const data = (await response.json()) as MePayload;
      setPayload(data);
    } catch {
      setError("Could not load your wallet.");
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
        if (alive) setError("Could not load your wallet.");
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  async function topUp() {
    setBusy(true);
    setError("");
    try {
      await postJson("/api/me/topup", {});
      await load();
      await onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Top-up failed.");
    } finally {
      setBusy(false);
    }
  }

  const chips = payload?.me?.chips ?? 0;
  const ledger = payload?.ledger ?? [];

  return (
    <div>
      <div className="wallet-balance">
        <div>
          <div className="eyebrow">Your stack</div>
          <strong>{chips.toLocaleString("en-US")} 🪙</strong>
        </div>
        {chips < TOP_UP_THRESHOLD ? (
          <Button className="btn btn-primary btn-sm" onClick={topUp} disabled={busy}>
            {busy ? "Topping up…" : `Free +${TOP_UP_AMOUNT}`}
          </Button>
        ) : (
          <span className="pill">Feeling flush</span>
        )}
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <p className="form-hint">
        Preskoins are pretend. No buying, no cashing out, no sad bank manager.
      </p>
      <div className="ledger-list">
        {ledger.length === 0 ? (
          <p className="poll-note">Your Preskoin history will show up here.</p>
        ) : (
          ledger.map((entry, index) => (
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
                {entry.note ?? entry.kind}
                <small>
                  {new Date(entry.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </small>
              </span>
              <span
                className={`ledger-amount${entry.amount >= 0 ? " pos" : " neg"}`}
              >
                {entry.amount >= 0 ? "+" : ""}
                {entry.amount.toLocaleString("en-US")}
              </span>
            </m.div>
          ))
        )}
      </div>
    </div>
  );
}
