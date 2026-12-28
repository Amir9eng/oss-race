"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { POINTS, type ContestItem, type Player, type Progress, type Status } from "@/lib/types";
import { usePins } from "@/lib/usePins";
import ItemCard from "./ItemCard";
import PinDialog from "./PinDialog";

type State = {
  progress: Record<string, Progress>;
  players: Record<Player, string>;
  usingMemoryStore: boolean;
};

const EMPTY: Progress = { status: "todo", screenshots: [] };

export default function Board({ items }: { items: ContestItem[] }) {
  const [state, setState] = useState<State | null>(null);
  const [pins, setPin] = usePins();
  const [tab, setTab] = useState<Player>(1);
  const [unlocking, setUnlocking] = useState<Player | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/progress", { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }, []);

  useEffect(() => {
    // Load now, then poll so each player sees the other's progress.
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  const progressOf = useCallback((id: string) => state?.progress[id] ?? EMPTY, [state]);

  const scores = useMemo(() => {
    return ([1, 2] as Player[]).map((player) => {
      const own = items.filter((item) => item.player === player);
      const counts: Record<Status, number> = { todo: 0, working: 0, pr: 0, merged: 0 };
      let points = 0;
      for (const item of own) {
        const status = progressOf(item.id).status;
        counts[status] += 1;
        points += POINTS[status];
      }
      const done = counts.pr + counts.merged;
      return { player, total: own.length, counts, points, done };
    });
  }, [items, progressOf]);

  const leader =
    scores[0].points === scores[1].points ? null : scores[0].points > scores[1].points ? 1 : 2;


  function lock(player: Player) {
    setPin(player, null);
  }

  const shown = items.filter((item) => item.player === tab);
  const name = (player: Player) => state?.players[player] ?? `Player ${player}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">OSS Race</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
          {name(1)} vs {name(2)}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Open-source issues, split evenly. A PR counts once it has its link and screenshots of the
          tests: 2 points for a PR opened, 3 once it&apos;s merged.
        </p>
        {state?.usingMemoryStore ? (
          <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            No Redis configured: progress is kept in memory and resets when the server restarts.
          </p>
        ) : null}
      </header>

      <section className="mb-8 grid gap-4 sm:grid-cols-2">
        {scores.map((score) => (
          <div
            key={score.player}
            className={`rounded-xl border p-5 ${
              leader === score.player ? "border-emerald-500/60 bg-emerald-500/5" : "border-zinc-800 bg-zinc-900/50"
            }`}
          >
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-medium">
                {name(score.player)}
                {leader === score.player ? <span className="ml-2 text-xs text-emerald-400">leading</span> : null}
              </h2>
              <span className="font-mono text-3xl font-semibold">{score.points}</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${score.total ? (score.done / score.total) * 100 : 0}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-xs text-zinc-400">
              {score.done}/{score.total} PRs · {score.counts.merged} merged · {score.counts.working} in progress
            </p>
            <div className="mt-3">
              {pins[score.player] ? (
                <button onClick={() => lock(score.player)} className="text-xs text-zinc-400 underline">
                  Lock editing
                </button>
              ) : (
                <button onClick={() => setUnlocking(score.player)} className="text-xs text-emerald-400 underline">
                  I&apos;m {name(score.player)}: unlock editing
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      <nav className="mb-4 flex gap-2">
        {([1, 2] as Player[]).map((player) => (
          <button
            key={player}
            onClick={() => setTab(player)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab === player ? "bg-zinc-100 text-zinc-900" : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {name(player)}&apos;s list
          </button>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="text-sm text-zinc-400">No issues yet.</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              progress={progressOf(item.id)}
              pin={pins[item.player]}
              onChange={refresh}
            />
          ))}
        </ul>
      )}
      <PinDialog
        player={unlocking}
        name={unlocking ? name(unlocking) : ""}
        onClose={() => setUnlocking(null)}
        onUnlock={(player, pin) => {
          setPin(player, pin);
          setUnlocking(null);
        }}
      />
    </main>
  );
}
