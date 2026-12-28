"use client";

import { useState } from "react";
import type { ContestItem, Progress, Status } from "@/lib/types";
import { shrinkImage } from "@/lib/shrinkImage";

const LABELS: Record<Status, string> = {
  todo: "Not started",
  working: "Working",
  pr: "PR opened",
  merged: "Merged",
};

const BADGE: Record<Status, string> = {
  todo: "bg-zinc-800 text-zinc-300",
  working: "bg-sky-500/15 text-sky-300",
  pr: "bg-amber-500/15 text-amber-300",
  merged: "bg-emerald-500/15 text-emerald-300",
};

type Props = {
  item: ContestItem;
  progress: Progress;
  pin?: string;
  onChange: () => void;
};

export default function ItemCard({ item, progress, pin, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [prUrl, setPrUrl] = useState(progress.prUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: item.id, pin, ...body }),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Something went wrong.");
      return;
    }
    onChange();
  }

  async function upload(files: FileList | null) {
    if (!files?.length || !pin) return;
    setBusy(true);
    setError(null);
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.set("id", item.id);
      form.set("pin", pin);
      form.set("file", await shrinkImage(file));
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) {
        setError((await res.json().catch(() => null))?.error ?? "Upload failed.");
        break;
      }
    }
    setBusy(false);
    onChange();
  }

  return (
    <li className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <button onClick={() => setOpen(!open)} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="mt-0.5 font-mono text-xs text-zinc-500">{item.id}</span>
        <span className="flex-1">
          <span className="block font-medium">{item.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-zinc-400">
            <span>
              {item.repo}#{item.issue}
            </span>
            <span>{item.language}</span>
            <span>{item.difficulty}</span>
            <span>{item.estimate}</span>
            <span>{item.platform}</span>
          </span>
        </span>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${BADGE[progress.status]}`}>
          {LABELS[progress.status]}
        </span>
      </button>

      {open ? (
        <div className="space-y-4 border-t border-zinc-800 p-4 text-sm">
          <a href={item.url} target="_blank" rel="noreferrer" className="text-emerald-400 underline">
            Open the issue
          </a>
          <Detail label="The challenge" text={item.whyHard} />
          <Detail label="How to test" text={item.howToTest} />
          <Detail label="Screenshot as proof" text={item.evidence} />
          <Detail label="Repo rules" text={item.rules} />

          {progress.prUrl ? (
            <p>
              PR:{" "}
              <a href={progress.prUrl} target="_blank" rel="noreferrer" className="text-emerald-400 underline">
                {progress.prUrl.replace("https://github.com/", "")}
              </a>
            </p>
          ) : null}

          {progress.screenshots.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {progress.screenshots.map((src) => (
                <div key={src} className="relative">
                  <a href={src} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Test screenshot for ${item.id}`} className="h-28 rounded-md border border-zinc-700 object-cover" />
                  </a>
                  {pin ? (
                    <button
                      onClick={() => send({ removeScreenshot: src })}
                      className="absolute right-1 top-1 rounded bg-black/70 px-1.5 text-xs"
                      aria-label="Remove screenshot"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {pin ? (
            <div className="space-y-3 rounded-lg bg-zinc-950/60 p-3">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(LABELS) as Status[]).map((status) => (
                  <button
                    key={status}
                    disabled={busy || progress.status === status}
                    onClick={() => send({ status, prUrl })}
                    className={`rounded-full px-3 py-1 text-xs disabled:opacity-50 ${BADGE[status]}`}
                  >
                    {LABELS[status]}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={prUrl}
                  onChange={(event) => setPrUrl(event.target.value)}
                  placeholder="https://github.com/owner/repo/pull/123"
                  className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-xs"
                />
                <button
                  disabled={busy}
                  onClick={() => send({ prUrl })}
                  className="rounded-md bg-zinc-100 px-3 py-1 text-xs text-zinc-900 disabled:opacity-50"
                >
                  Save link
                </button>
              </div>
              <label className="block text-xs text-zinc-400">
                Add test screenshots
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={busy}
                  onChange={(event) => upload(event.target.files)}
                  className="mt-1 block text-xs"
                />
              </label>
              {busy ? <p className="text-xs text-zinc-400">Saving…</p> : null}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">Unlock editing with this player&apos;s PIN to update it.</p>
          )}
          {error ? <p className="text-xs text-red-400">{error}</p> : null}
        </div>
      ) : null}
    </li>
  );
}

function Detail({ label, text }: { label: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 text-zinc-300">{text}</p>
    </div>
  );
}
