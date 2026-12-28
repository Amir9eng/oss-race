import data from "@/data/contest.json";
import type { ContestItem, Player } from "./types";

export const items = data as ContestItem[];

export function itemById(id: string): ContestItem | undefined {
  return items.find((item) => item.id === id);
}

export function playerName(player: Player): string {
  return (player === 1 ? process.env.PLAYER1_NAME : process.env.PLAYER2_NAME) ?? `Player ${player}`;
}
