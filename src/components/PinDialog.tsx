"use client";

import { useEffect, useRef, useState } from "react";
import type { Player } from "@/lib/types";

type Props = {
  player: Player | null;
  name: string;
  onClose: () => void;
  onUnlock: (player: Player, pin: string) => void;
};

export default function PinDialog({ player, name, onClose, onUnlock }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (player && !element.open) element.showModal();
    if (!player && element.open) element.close();
  }, [player]);

  function close() {
    setPin("");
    setError(null);
    onClose();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!player || !pin) return;
    setChecking(true);
    setError(null);
    const res = await fetch("/api/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ player, pin }),
    });
    setChecking(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Couldn't check the PIN.");
      return;
    }
    onUnlock(player, pin);
    setPin("");
  }

  return (
    <dialog
      ref={dialog}
      onClose={close}
      onClick={(event) => event.target === dialog.current && close()}
      className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-zinc-800 bg-zinc-950 p-0 text-zinc-100 shadow-2xl shadow-black/60 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={submit} className="p-6">
        <div className="mb-5 flex size-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5" aria-hidden>
            <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
            <path d="M8 10.5V7.5a4 4 0 0 1 8 0" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold">Unlock {name}&apos;s list</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Enter your PIN to update your issues. This browser remembers it until you lock again.
        </p>

        <label htmlFor="pin" className="mt-5 block font-mono text-xs uppercase tracking-wider text-zinc-500">
          PIN
        </label>
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          value={pin}
          onChange={(event) => {
            setPin(event.target.value);
            setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "pin-error" : undefined}
          className={`mt-2 w-full rounded-lg border bg-zinc-900 px-3 py-2.5 text-center font-mono text-xl tracking-[0.5em] outline-none transition focus:ring-2 ${
            error ? "border-red-500/70 focus:ring-red-500/30" : "border-zinc-700 focus:border-emerald-500 focus:ring-emerald-500/25"
          }`}
        />
        <p id="pin-error" role="alert" className="mt-2 h-4 text-xs text-red-400">
          {error}
        </p>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={close}
            className="flex-1 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-900"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!pin || checking}
            className="flex-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
          >
            {checking ? "Checking…" : "Unlock"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
