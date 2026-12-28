import { pinMatches } from "@/lib/auth";

// Body: { player, pin }. Lets the unlock dialog say "wrong PIN" right away.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const player = body?.player === 1 || body?.player === 2 ? body.player : null;
  if (!player) {
    return Response.json({ error: "Unknown player." }, { status: 400 });
  }
  if (!pinMatches(player, body.pin)) {
    return Response.json({ error: "That PIN isn't right." }, { status: 403 });
  }
  return Response.json({ ok: true });
}
