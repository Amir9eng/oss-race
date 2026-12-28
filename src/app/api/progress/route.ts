import { connection } from "next/server";
import { pinMatches } from "@/lib/auth";
import { itemById, items, playerName } from "@/lib/contest";
import { getAllProgress, getProgress, setProgress, usingMemoryStore } from "@/lib/store";
import type { Progress, Status } from "@/lib/types";

const STATUSES: Status[] = ["todo", "working", "pr", "merged"];

export async function GET() {
  await connection();
  return Response.json({
    progress: await getAllProgress(),
    players: { 1: playerName(1), 2: playerName(2) },
    total: items.length,
    usingMemoryStore,
  });
}

// Body: { id, pin, status?, prUrl?, removeScreenshot? }
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const item = body && typeof body.id === "string" ? itemById(body.id) : undefined;
  if (!item) {
    return Response.json({ error: "Unknown item." }, { status: 404 });
  }
  if (!pinMatches(item.player, body.pin)) {
    return Response.json({ error: `Wrong PIN for ${playerName(item.player)}.` }, { status: 403 });
  }

  const current = await getProgress(item.id);
  const next: Progress = { ...current, screenshots: [...current.screenshots] };

  if (typeof body.prUrl === "string") {
    const prUrl = body.prUrl.trim();
    if (prUrl && !/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+\/?$/.test(prUrl)) {
      return Response.json({ error: "Use a GitHub pull request link, like https://github.com/owner/repo/pull/123." }, { status: 400 });
    }
    next.prUrl = prUrl || undefined;
  }

  if (typeof body.removeScreenshot === "string") {
    next.screenshots = next.screenshots.filter((src) => src !== body.removeScreenshot);
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return Response.json({ error: "Unknown status." }, { status: 400 });
    }
    next.status = body.status;
  }

  // A PR only counts with its link and test screenshots.
  if ((next.status === "pr" || next.status === "merged") && (!next.prUrl || next.screenshots.length === 0)) {
    return Response.json(
      { error: "Add the PR link and at least one test screenshot before marking it PR opened or merged." },
      { status: 400 },
    );
  }

  if ((next.status === "pr" || next.status === "merged") && !next.prAt) {
    next.prAt = new Date().toISOString();
  }
  if (next.status === "todo" || next.status === "working") {
    next.prAt = undefined;
  }
  next.updatedAt = new Date().toISOString();

  await setProgress(item.id, next);
  return Response.json({ progress: next });
}
