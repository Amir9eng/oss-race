"use client";

import { useSyncExternalStore } from "react";
import type { Player } from "./types";

// PINs live in localStorage so a player stays unlocked on their own device.
const EVENT = "oss-race-pins";
const key = (player: Player) => `oss-race-pin-${player}`;

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function snapshot() {
  return `${localStorage.getItem(key(1)) ?? ""}\n${localStorage.getItem(key(2)) ?? ""}`;
}

export function usePins(): [Partial<Record<Player, string>>, (player: Player, pin: string | null) => void] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "\n");
  const [one, two] = raw.split("\n");
  const pins = { 1: one || undefined, 2: two || undefined };
  const setPin = (player: Player, pin: string | null) => {
    if (pin) localStorage.setItem(key(player), pin);
    else localStorage.removeItem(key(player));
    window.dispatchEvent(new Event(EVENT));
  };
  return [pins, setPin];
}
