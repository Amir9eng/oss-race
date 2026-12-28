import { timingSafeEqual } from "node:crypto";
import type { Player } from "./types";

// Each player has a PIN that lets them change only their own items.
export function pinMatches(player: Player, pin: unknown): boolean {
  const expected = player === 1 ? process.env.PLAYER1_PIN : process.env.PLAYER2_PIN;
  if (!expected || typeof pin !== "string") {
    return false;
  }
  const a = Buffer.from(pin);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
